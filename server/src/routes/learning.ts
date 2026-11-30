import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getStore } from '../services/storage/index.js';

export const learningRouter = Router();
learningRouter.use(requireAuth);

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(160).default('New Voice Session'),
  language: z.enum(['hi', 'en', 'hinglish', 'auto']).default('hinglish'),
});

const saveLearningSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  content: z.string().trim().min(1, 'Content is required').max(15_000),
  language: z.enum(['hi', 'en', 'hinglish']).default('hinglish'),
  topic: z.string().trim().min(1).max(100).default('General'),
});

function buildRecommendedTopics(learningInterests: string[], learningLevel: string) {
  const catalog: Record<string, Array<{ topic: string; subject: string; promptHi: string; promptEn: string; promptHinglish: string }>> = {
    Science: [
      {
        topic: 'Photosynthesis & Plant Nutrition',
        subject: 'Science',
        promptHi: 'प्रकाश संश्लेषण (Photosynthesis) को सरल हिन्दी में उदाहरण सहित समझाओ।',
        promptEn: 'Explain photosynthesis in simple English with everyday examples.',
        promptHinglish: 'Mujhe photosynthesis simple Hinglish mein step by step samjhao.',
      },
      {
        topic: 'Newton’s Laws of Motion',
        subject: 'Physics',
        promptHi: 'न्यूटन के गति के नियम रोज़मर्रा के उदाहरण से समझाओ।',
        promptEn: 'Explain Newton’s three laws of motion using cricket or daily examples.',
        promptHinglish: 'Newton ke laws of motion ko cricket example ke saath easy language mein batao.',
      },
    ],
    Mathematics: [
      {
        topic: 'Fractions, Percentages & Ratios',
        subject: 'Mathematics',
        promptHi: 'प्रतिशत (Percentage) और भिन्न (Fraction) कैसे हल करते हैं?',
        promptEn: 'Teach me fractions and percentages step by step with 2 practice sums.',
        promptHinglish: 'Percentage aur fraction nikalne ka easy tarika example ke saath sikhao.',
      },
      {
        topic: 'Quadratic Equations Basics',
        subject: 'Mathematics',
        promptHi: 'द्विघात समीकरण (Quadratic Equation) हल करने का आसान तरीका बताओ।',
        promptEn: 'Explain how to solve quadratic equations step by step.',
        promptHinglish: 'Quadratic equation solve karne ka simple formula aur ek example samjhao.',
      },
    ],
    'English & Grammar': [
      {
        topic: 'Tenses & Spoken English Confidence',
        subject: 'English',
        promptHi: 'Past, Present और Future Tense का अंतर आसान शब्दों में बताओ।',
        promptEn: 'Help me practice Present and Past tense with simple sentences.',
        promptHinglish: 'Tenses ko daily bolchal ke examples ke saath samjhao.',
      },
    ],
    'Social Studies': [
      {
        topic: 'Indian Constitution & Fundamental Rights',
        subject: 'Civics',
        promptHi: 'भारतीय संविधान के मौलिक अधिकार सरल भाषा में समझाओ।',
        promptEn: 'Summarize the Fundamental Rights in the Indian Constitution clearly.',
        promptHinglish: 'Indian Constitution ke Fundamental Rights easy Hinglish mein batao.',
      },
    ],
    'Computer & Coding': [
      {
        topic: 'How Algorithms & Loops Work',
        subject: 'Computer Science',
        promptHi: 'एल्गोरिदम और लूप (Loop) क्या होते हैं? आसान उदाहरण दो।',
        promptEn: 'Explain algorithms and loops to a beginner with a real-life example.',
        promptHinglish: 'Algorithm aur for-loop kya hota hai, daily life example se samjhao.',
      },
    ],
  };

  const chosen: Array<{ topic: string; subject: string; promptHi: string; promptEn: string; promptHinglish: string }> = [];
  for (const interest of learningInterests) {
    const list = catalog[interest];
    if (list) chosen.push(...list);
  }
  if (!chosen.length) {
    chosen.push(...catalog.Science, catalog.Mathematics[0], catalog['English & Grammar'][0]);
  }
  return {
    levelLabel: learningLevel || 'General Learner',
    items: chosen.slice(0, 4),
  };
}

learningRouter.get('/dashboard', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const user = req.user!;
    const token = req.accessToken;

    const [conversations, savedItems, recentActivity] = await Promise.all([
      store.listConversations(user.id, token),
      store.listSavedLearning(user.id, token),
      store.listLearningActivity(user.id, 30, token),
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayActivityCount = recentActivity.filter((a) => a.createdAt.startsWith(todayStr)).length;
    const totalQuestions = recentActivity.filter(
      (a) => a.activityType === 'voice_question' || a.activityType === 'text_question',
    ).length;

    const recommended = buildRecommendedTopics(user.learningInterests, user.learningLevel);

    res.json({
      stats: {
        conversationsCount: conversations.length,
        savedCount: savedItems.length,
        questionsAskedCount: totalQuestions,
        todayActivityCount,
      },
      recentConversations: conversations.slice(0, 5),
      savedExplanations: savedItems.slice(0, 4),
      recentActivity: recentActivity.slice(0, 10),
      recommended,
    });
  } catch (error) {
    next(error);
  }
});

learningRouter.get('/conversations', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const items = await store.listConversations(req.user!.id, req.accessToken);
    res.json({ conversations: items });
  } catch (error) {
    next(error);
  }
});

learningRouter.post('/conversations', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = createConversationSchema.parse(req.body);
    const store = await getStore();
    const created = await store.createConversation(req.user!.id, input, req.accessToken);
    res.status(201).json({ conversation: created });
  } catch (error) {
    next(error);
  }
});

learningRouter.get('/conversations/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const data = await store.getConversation(req.user!.id, String(req.params.id), req.accessToken);
    if (!data) {
      res.status(404).json({ error: 'Conversation not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json(data);
  } catch (error) {
    next(error);
  }
});

learningRouter.delete('/conversations/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const deleted = await store.deleteConversation(req.user!.id, String(req.params.id), req.accessToken);
    if (!deleted) {
      res.status(404).json({ error: 'Conversation not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

learningRouter.delete('/conversations', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const deletedCount = await store.deleteAllConversations(req.user!.id, req.accessToken);
    res.json({ ok: true, deletedCount });
  } catch (error) {
    next(error);
  }
});

learningRouter.get('/saved', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const items = await store.listSavedLearning(req.user!.id, req.accessToken);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

learningRouter.post('/saved', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = saveLearningSchema.parse(req.body);
    const store = await getStore();
    const created = await store.createSavedLearning(req.user!.id, input, req.accessToken);
    await store.recordLearningActivity(
      req.user!.id,
      'saved_explanation',
      { title: input.title, topic: input.topic, language: input.language },
      req.accessToken,
    );
    res.status(201).json({ item: created });
  } catch (error) {
    next(error);
  }
});

learningRouter.delete('/saved/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const deleted = await store.deleteSavedLearning(req.user!.id, String(req.params.id), req.accessToken);
    if (!deleted) {
      res.status(404).json({ error: 'Saved item not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

learningRouter.get('/activity', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const items = await store.listLearningActivity(req.user!.id, 40, req.accessToken);
    res.json({ activity: items });
  } catch (error) {
    next(error);
  }
});
