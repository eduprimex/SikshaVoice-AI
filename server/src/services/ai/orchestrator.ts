import { config } from '../../config/env.js';
import { FallbackAiProvider } from './fallbackProvider.js';
import { GeminiProvider } from './geminiProvider.js';
import {
  AiProviderError,
  type AiAskRequest,
  type AiAskResponse,
  type AiTranscriptionResult,
  type AiTtsResult,
  type TeacherGenerateRequest,
} from './types.js';
import { WisprFlowSttProvider } from './wisprFlowProvider.js';
import type { SupportedLanguage } from '../language/detector.js';

export interface AiStatusSummary {
  primaryConfigured: boolean;
  primaryProvider: string;
  primaryModel: string;
  transcribeModel: string;
  ttsModel: string;
  wisprFlowConfigured: boolean;
  fallbackConfigured: boolean;
  fallbackProvider: string;
  fallbackModel: string;
}

/**
 * Centralized AI Orchestrator:
 * Routes requests through Google Gemini (gemini-4-hydrogen) first,
 * and falls back cleanly to a configured secondary OpenAI-compatible model adapter on failure.
 * Never fabricates responses when AI services are unconfigured or unreachable.
 */
export class AiOrchestrator {
  private readonly gemini: GeminiProvider;
  private readonly fallback: FallbackAiProvider;
  private readonly wisprFlow: WisprFlowSttProvider;

  constructor(
    gemini = new GeminiProvider(),
    fallback = new FallbackAiProvider(),
    wisprFlow = new WisprFlowSttProvider(),
  ) {
    this.gemini = gemini;
    this.fallback = fallback;
    this.wisprFlow = wisprFlow;
  }

  public getStatus(): AiStatusSummary {
    return {
      primaryConfigured: this.gemini.isConfigured(),
      primaryProvider: 'Google Gemini API',
      primaryModel: config.geminiModel,
      transcribeModel: config.geminiTranscribeModel,
      ttsModel: config.geminiTtsModel,
      wisprFlowConfigured: this.wisprFlow.isConfigured(),
      fallbackConfigured: this.fallback.isConfigured(),
      fallbackProvider: config.fallbackAiProviderName,
      fallbackModel: config.fallbackAiModel,
    };
  }

  public async ask(req: AiAskRequest): Promise<AiAskResponse> {
    let primaryFailureReason = '';

    if (this.gemini.isConfigured()) {
      try {
        return await this.gemini.ask(req);
      } catch (error) {
        primaryFailureReason = error instanceof Error ? error.message : 'Primary Gemini call failed';
        if (!this.fallback.isConfigured()) {
          throw error;
        }
      }
    } else {
      primaryFailureReason = 'GEMINI_API_KEY is not configured';
      if (!this.fallback.isConfigured()) {
        throw new AiProviderError(
          'AI service is not yet configured. Add GEMINI_API_KEY (or configure a fallback provider) in .env to enable live responses. Your question has been preserved.',
          { code: 'AI_NOT_CONFIGURED', statusCode: 503, provider: 'gemini', retryable: false },
        );
      }
    }

    // Attempt configured secondary fallback provider
    try {
      return await this.fallback.ask(req, primaryFailureReason);
    } catch (fallbackError) {
      const fbMsg = fallbackError instanceof Error ? fallbackError.message : 'Fallback model failed';
      throw new AiProviderError(
        `Primary AI (${primaryFailureReason}) and Fallback AI (${fbMsg}) could not complete your request. Your question has been saved — please retry shortly.`,
        { code: 'ALL_AI_PROVIDERS_FAILED', statusCode: 502, provider: 'orchestrator', retryable: true },
      );
    }
  }

  public async transcribeAudio(input: {
    audioBase64: string;
    mimeType: string;
    languageHint?: SupportedLanguage | 'auto';
  }): Promise<AiTranscriptionResult> {
    if (this.wisprFlow.isConfigured()) {
      try {
        return await this.wisprFlow.transcribeAudio(input);
      } catch (err) {
        if (!this.gemini.isConfigured()) throw err;
      }
    }
    return this.gemini.transcribeAudio(input);
  }

  public async synthesizeSpeech(input: {
    text: string;
    language: SupportedLanguage;
    voice?: string;
  }): Promise<AiTtsResult> {
    return this.gemini.synthesizeSpeech(input);
  }

  public async generateTeacherMaterial(req: TeacherGenerateRequest): Promise<{
    content: string;
    provider: string;
    model: string;
    usedFallback: boolean;
    fallbackReason?: string;
  }> {
    let primaryFailureReason = '';
    if (this.gemini.isConfigured()) {
      try {
        const res = await this.gemini.generateTeacherMaterial(req);
        return { ...res, usedFallback: false };
      } catch (error) {
        primaryFailureReason = error instanceof Error ? error.message : 'Gemini generation failed';
        if (!this.fallback.isConfigured()) throw error;
      }
    } else {
      primaryFailureReason = 'GEMINI_API_KEY is not configured';
      if (!this.fallback.isConfigured()) {
        throw new AiProviderError(
          'Gemini API key is required for AI teacher material generation. Configure GEMINI_API_KEY in .env.',
          { code: 'AI_NOT_CONFIGURED', statusCode: 503, provider: 'gemini', retryable: false },
        );
      }
    }

    const fb = await this.fallback.generateTeacherMaterial(req);
    return {
      ...fb,
      usedFallback: true,
      fallbackReason: primaryFailureReason,
    };
  }
}

export const aiOrchestrator = new AiOrchestrator();
