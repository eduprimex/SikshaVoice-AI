import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/rateLimit.js';
import { aiOrchestrator } from '../services/ai/orchestrator.js';
import type { ConversationTurn } from '../services/ai/types.js';
import { detectLanguage, type SupportedLanguage } from '../services/language/detector.js';
import { getStore } from '../services/storage/index.js';

export const aiRouter = Router();

const askSchema = z.object({
  question: z.string().trim().min(1, 'Please speak or type a question').max(4000),
  conversationId: z.string().uuid().optional(),
  preferredLanguage: z.enum(['hi', 'en', 'hinglish', 'auto']).default('auto'),
  inputSource: z.enum(['voice', 'text']).default('voice'),
  mode: z.enum(['tutor', 'simplify', 'example', 'practice', 'summarize', 'homework']).default('tutor'),
  persist: z.boolean().default(true),
  guestHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      }),
    )
    .max(12)
    .optional(),
});

const transcribeSchema = z.object({
  audioBase64: z.string().min(10, 'Audio recording is empty').max(14_000_000),
  mimeType: z
    .enum(['audio/webm', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/mp4', 'audio/flac'])
    .default('audio/webm'),
  languageHint: z.enum(['hi', 'en', 'hinglish', 'auto']).default('auto'),
});

const ttsSchema = z.object({
  text: z.string().trim().min(1).max(3000),
  language: z.enum(['hi', 'en', 'hinglish']).default('hinglish'),
  voice: z.string().trim().max(80).optional(),
});

const teacherGenSchema = z.object({
  topic: z.string().trim().min(2, 'Please enter a topic').max(240),
  subject: z.string().trim().min(2, 'Please specify a subject').max(120),
  gradeLevel: z.string().trim().min(1, 'Please specify a class or level').max(80),
  language: z.enum(['hi', 'en', 'hinglish']).default('hinglish'),
  mode: z.enum(['explanation', 'practice_questions', 'lesson_plan', 'summary']).default('explanation'),
  additionalNotes: z.string().trim().max(1000).optional(),
});

aiRouter.post('/ask', aiRateLimiter, optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = askSchema.parse(req.body);
    const store = await getStore();
    const user = req.user;
    const token = req.accessToken;
    const shouldPersist = Boolean(user && input.persist);

    let conversationId = shouldPersist ? input.conversationId : undefined;
    let previousInteractionId: string | undefined;
    let history: ConversationTurn[] = input.guestHistory || [];
    let conversationLanguage: SupportedLanguage | undefined;

    if (shouldPersist && user && conversationId) {
      const existing = await store.getConversation(user.id, conversationId, token);
      if (existing) {
        previousInteractionId = existing.conversation.lastInteractionId || undefined;
        if (existing.conversation.language !== 'auto') {
          conversationLanguage = existing.conversation.language;
        }
        history = existing.messages
          .filter((m): m is typeof m & { role: 'user' | 'assistant' } => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({ role: m.role, content: m.content }));
      } else {
        conversationId = undefined;
      }
    }

    const effectivePref =
      input.preferredLanguage !== 'auto'
        ? input.preferredLanguage
        : user?.preferredLanguage || 'auto';

    const langResult = detectLanguage(input.question, effectivePref, conversationLanguage);

    if (shouldPersist && user && !conversationId) {
      const cleanTitle = input.question.replace(/\s+/g, ' ').trim().slice(0, 60);
      const createdConv = await store.createConversation(
        user.id,
        {
          title: cleanTitle || 'Voice Learning Session',
          language: langResult.responseLanguage,
        },
        token,
      );
      conversationId = createdConv.id;
    }

    let savedUserMessageId: string | undefined;
    if (shouldPersist && user && conversationId) {
      const userMsg = await store.addMessage(
        user.id,
        {
          conversationId,
          role: 'user',
          content: input.question,
          language: langResult.detected,
        },
        token,
      );
      savedUserMessageId = userMsg.id;
    }

    const aiResponse = await aiOrchestrator.ask({
      question: input.question,
      responseLanguage: langResult.responseLanguage,
      detectedLanguage: langResult.detected,
      history,
      previousInteractionId,
      mode: input.mode,
      student: user
        ? {
            name: user.name,
            learningLevel: user.learningLevel,
            educationBoard: user.educationBoard,
            learningInterests: user.learningInterests,
            preferredLanguage: user.preferredLanguage,
          }
        : undefined,
    });

    let savedAssistantMessageId: string | undefined;
    if (shouldPersist && user && conversationId) {
      const assistantMsg = await store.addMessage(
        user.id,
        {
          conversationId,
          role: 'assistant',
          content: aiResponse.answer,
          language: aiResponse.responseLanguage,
          modelUsed: aiResponse.model,
          providerUsed: aiResponse.provider,
        },
        token,
      );
      savedAssistantMessageId = assistantMsg.id;

      await store.updateConversationMeta(
        user.id,
        conversationId,
        {
          language: aiResponse.responseLanguage,
          lastInteractionId: aiResponse.interactionId || null,
        },
        token,
      );

      await store.recordLearningActivity(
        user.id,
        input.inputSource === 'voice' ? 'voice_question' : 'text_question',
        {
          topic: input.question.slice(0, 80),
          language: aiResponse.responseLanguage,
          model: aiResponse.model,
          conversationId,
        },
        token,
      );
    }

    res.json({
      conversationId: conversationId || null,
      userMessageId: savedUserMessageId || null,
      assistantMessageId: savedAssistantMessageId || null,
      answer: aiResponse.answer,
      detectedLanguage: langResult.detected,
      responseLanguage: aiResponse.responseLanguage,
      bcp47: langResult.bcp47,
      provider: aiResponse.provider,
      model: aiResponse.model,
      usedFallback: aiResponse.usedFallback,
      fallbackReason: aiResponse.fallbackReason,
    });
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/transcribe', aiRateLimiter, async (req, res, next) => {
  try {
    const input = transcribeSchema.parse(req.body);
    const result = await aiOrchestrator.transcribeAudio(input);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/tts', aiRateLimiter, async (req, res, next) => {
  try {
    const input = ttsSchema.parse(req.body);
    const result = await aiOrchestrator.synthesizeSpeech(input);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/teacher', aiRateLimiter, requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = teacherGenSchema.parse(req.body);
    const result = await aiOrchestrator.generateTeacherMaterial(input);
    const store = await getStore();

    await store.recordLearningActivity(
      req.user!.id,
      'teacher_material_generated',
      {
        topic: input.topic,
        subject: input.subject,
        mode: input.mode,
        language: input.language,
      },
      req.accessToken,
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
});
