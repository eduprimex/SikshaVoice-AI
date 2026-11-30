import { GoogleGenAI } from '@google/genai';
import { config } from '../../config/env.js';
import { detectLanguage, type SupportedLanguage } from '../language/detector.js';
import { buildEducationalSystemPrompt, buildTeacherPrompt } from './prompts.js';
import {
  AiProviderError,
  type AiAskRequest,
  type AiAskResponse,
  type AiTranscriptionResult,
  type AiTtsResult,
  type TeacherGenerateRequest,
} from './types.js';

function formatHistoryInput(req: AiAskRequest): string {
  if (!req.history.length) return req.question;
  const recent = req.history.slice(-8);
  const transcript = recent
    .map((turn) => `${turn.role === 'user' ? 'Student' : 'SikshaVoice Teacher'}: ${turn.content}`)
    .join('\n\n');
  return `Previous conversation context:\n${transcript}\n\nCurrent Student Question:\n${req.question}`;
}

export class GeminiProvider {
  private client: GoogleGenAI | null = null;
  private cachedKey = '';

  public isConfigured(): boolean {
    return Boolean(config.geminiApiKey);
  }

  private getClient(): GoogleGenAI {
    if (!config.geminiApiKey) {
      throw new AiProviderError(
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in .env to enable Gemini 4 Hydrogen.',
        { code: 'GEMINI_NOT_CONFIGURED', statusCode: 503, provider: 'gemini', retryable: false },
      );
    }
    if (!this.client || this.cachedKey !== config.geminiApiKey) {
      this.client = new GoogleGenAI({
        apiKey: config.geminiApiKey,
        apiVersion: 'v1beta',
      });
      this.cachedKey = config.geminiApiKey;
    }
    return this.client;
  }

  public async ask(req: AiAskRequest): Promise<AiAskResponse> {
    const ai = this.getClient();
    const systemInstruction = buildEducationalSystemPrompt(req);
    const model = config.geminiModel;
    const isGemini4 = model.startsWith('gemini-4');

    const basePayload = {
      model,
      system_instruction: systemInstruction,
      store: true,
      generation_config: {
        thinking_level: isGemini4 ? config.geminiThinkingLevel : ('medium' as const),
      },
    };

    try {
      // First attempt: use server-side previous_interaction_id when available
      const interaction = await ai.interactions.create(
        req.previousInteractionId
          ? {
              ...basePayload,
              input: req.question,
              previous_interaction_id: req.previousInteractionId,
            }
          : {
              ...basePayload,
              input: formatHistoryInput(req),
            },
        { timeout: 45_000 },
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new AiProviderError('Gemini returned an empty educational response.', {
          code: 'GEMINI_EMPTY_RESPONSE',
          statusCode: 502,
          provider: 'gemini',
        });
      }

      return {
        answer: text,
        provider: 'Google Gemini API',
        model,
        interactionId: interaction.id,
        usedFallback: false,
        responseLanguage: req.responseLanguage,
      };
    } catch (firstErr) {
      // If previous_interaction_id expired or wasn't found, retry once cleanly with explicit context
      if (req.previousInteractionId) {
        try {
          const retryInteraction = await ai.interactions.create(
            {
              ...basePayload,
              input: formatHistoryInput(req),
            },
            { timeout: 45_000 },
          );
          const retryText = retryInteraction.output_text?.trim();
          if (retryText) {
            return {
              answer: retryText,
              provider: 'Google Gemini API',
              model,
              interactionId: retryInteraction.id,
              usedFallback: false,
              responseLanguage: req.responseLanguage,
            };
          }
        } catch (retryErr) {
          throw this.normalizeError(retryErr);
        }
      }
      throw this.normalizeError(firstErr);
    }
  }

  public async transcribeAudio(input: {
    audioBase64: string;
    mimeType: string;
    languageHint?: SupportedLanguage | 'auto';
  }): Promise<AiTranscriptionResult> {
    const ai = this.getClient();
    const languageCodes =
      input.languageHint === 'hi'
        ? ['hi-IN']
        : input.languageHint === 'en'
          ? ['en-IN']
          : [];

    try {
      const interaction = await ai.interactions.create(
        {
          model: config.geminiTranscribeModel,
          store: false,
          input: [
            {
              type: 'audio',
              data: input.audioBase64,
              mime_type: input.mimeType as
                | 'audio/mp3'
                | 'audio/wav'
                | 'audio/ogg'
                | 'audio/aac'
                | 'audio/flac'
                | 'audio/webm',
            },
          ],
          generation_config: {
            transcription_config: {
              language_codes: languageCodes,
            },
          },
        },
        { timeout: 45_000 },
      );

      const transcript = (interaction.output_text || '').trim();
      if (!transcript) {
        throw new AiProviderError('Could not recognize clear speech in the audio recording.', {
          code: 'EMPTY_TRANSCRIPTION',
          statusCode: 422,
          provider: 'gemini',
          retryable: false,
        });
      }

      const detected = detectLanguage(transcript, input.languageHint || 'auto');
      return {
        transcript,
        detectedLanguage: detected.detected,
        provider: 'Google Gemini API',
        model: config.geminiTranscribeModel,
      };
    } catch (error) {
      throw this.normalizeError(error);
    }
  }

  public async synthesizeSpeech(input: {
    text: string;
    language: SupportedLanguage;
    voice?: string;
  }): Promise<AiTtsResult> {
    const ai = this.getClient();
    const voice = input.voice || config.geminiTtsVoice || 'Kore';
    const style =
      input.language === 'hi'
        ? 'warm, clear, supportive Indian teacher speaking natural Hindi'
        : input.language === 'hinglish'
          ? 'warm, encouraging Indian teacher speaking conversational Hinglish clearly'
          : 'warm, clear, patient Indian teacher speaking simple English';

    // Cap TTS length to keep latency fast for low-bandwidth users
    const safeText = input.text.slice(0, 2400);

    try {
      const interaction = await ai.interactions.create(
        {
          model: config.geminiTtsModel,
          store: false,
          input: [
            {
              type: 'user_input',
              content: [
                {
                  type: 'text',
                  text: safeText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style,
                    },
                  ],
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ voice }],
          },
        },
        { timeout: 45_000 },
      );

      const audioBase64 = interaction.output_audio?.data;
      if (!audioBase64) {
        throw new AiProviderError('Gemini TTS did not return audio data.', {
          code: 'TTS_EMPTY_AUDIO',
          statusCode: 502,
          provider: 'gemini',
        });
      }

      return {
        audioBase64,
        mimeType: interaction.output_audio?.mime_type || 'audio/wav',
        provider: 'Google Gemini API',
        model: config.geminiTtsModel,
        voice,
      };
    } catch (error) {
      throw this.normalizeError(error);
    }
  }

  public async generateTeacherMaterial(req: TeacherGenerateRequest): Promise<{
    content: string;
    provider: string;
    model: string;
  }> {
    const ai = this.getClient();
    const { systemInstruction, userPrompt } = buildTeacherPrompt(req);

    try {
      const interaction = await ai.interactions.create(
        {
          model: config.geminiModel,
          system_instruction: systemInstruction,
          input: userPrompt,
          store: false,
          generation_config: {
            thinking_level: 'high',
          },
        },
        { timeout: 60_000 },
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new AiProviderError('Gemini returned empty teacher material.', {
          code: 'GEMINI_EMPTY_RESPONSE',
          statusCode: 502,
          provider: 'gemini',
        });
      }

      return {
        content: text,
        provider: 'Google Gemini API',
        model: config.geminiModel,
      };
    } catch (error) {
      throw this.normalizeError(error);
    }
  }

  private normalizeError(error: unknown): AiProviderError {
    if (error instanceof AiProviderError) return error;

    const errObj = error as { status?: number; code?: string; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 502;
    const message = errObj?.message || (error instanceof Error ? error.message : 'Gemini request failed');

    if (status === 429) {
      return new AiProviderError('Gemini API rate limit reached. Please retry shortly.', {
        code: 'GEMINI_RATE_LIMIT',
        statusCode: 429,
        provider: 'gemini',
        retryable: true,
      });
    }
    if (status === 401 || status === 403) {
      return new AiProviderError('Gemini API credentials were rejected. Please verify GEMINI_API_KEY.', {
        code: 'GEMINI_AUTH_ERROR',
        statusCode: status,
        provider: 'gemini',
        retryable: false,
      });
    }

    return new AiProviderError(message, {
      code: errObj?.code || 'GEMINI_API_ERROR',
      statusCode: status,
      provider: 'gemini',
      retryable: true,
    });
  }
}
