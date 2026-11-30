import { config } from '../../config/env.js';
import { buildEducationalSystemPrompt, buildTeacherPrompt } from './prompts.js';
import { AiProviderError, type AiAskRequest, type AiAskResponse, type TeacherGenerateRequest } from './types.js';

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
}

/**
 * Secondary OpenAI-compatible fallback model adapter.
 * Works with Groq, OpenRouter, Together AI, OpenAI, or self-hosted Ollama/vLLM.
 */
export class FallbackAiProvider {
  public isConfigured(): boolean {
    return config.fallbackAiEnabled;
  }

  public async ask(req: AiAskRequest, fallbackReason: string): Promise<AiAskResponse> {
    if (!this.isConfigured()) {
      throw new AiProviderError(
        'Secondary fallback AI provider is not configured.',
        { code: 'FALLBACK_NOT_CONFIGURED', statusCode: 503, provider: 'fallback', retryable: false },
      );
    }

    const systemPrompt = buildEducationalSystemPrompt(req);
    const messages = [
      { role: 'system', content: systemPrompt },
      ...req.history.slice(-10).map((turn) => ({
        role: turn.role,
        content: turn.content,
      })),
      { role: 'user', content: req.question },
    ];

    const answer = await this.callChatCompletions(messages);

    return {
      answer,
      provider: config.fallbackAiProviderName,
      model: config.fallbackAiModel,
      usedFallback: true,
      fallbackReason,
      responseLanguage: req.responseLanguage,
    };
  }

  public async generateTeacherMaterial(req: TeacherGenerateRequest): Promise<{
    content: string;
    provider: string;
    model: string;
  }> {
    if (!this.isConfigured()) {
      throw new AiProviderError(
        'Secondary fallback AI provider is not configured.',
        { code: 'FALLBACK_NOT_CONFIGURED', statusCode: 503, provider: 'fallback', retryable: false },
      );
    }

    const { systemInstruction, userPrompt } = buildTeacherPrompt(req);
    const content = await this.callChatCompletions([
      { role: 'system', content: systemInstruction },
      { role: 'user', content: userPrompt },
    ]);

    return {
      content,
      provider: config.fallbackAiProviderName,
      model: config.fallbackAiModel,
    };
  }

  private async callChatCompletions(
    messages: Array<{ role: string; content: string }>,
  ): Promise<string> {
    const endpoint = `${config.fallbackAiBaseUrl}/chat/completions`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (config.fallbackAiApiKey) {
      headers.Authorization = `Bearer ${config.fallbackAiApiKey}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: config.fallbackAiModel,
          messages,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as OpenAiChatResponse;
      if (!response.ok) {
        throw new AiProviderError(
          payload.error?.message || `Fallback AI HTTP ${response.status}`,
          {
            code: 'FALLBACK_UPSTREAM_ERROR',
            statusCode: response.status >= 400 && response.status < 600 ? response.status : 502,
            provider: config.fallbackAiProviderName,
            retryable: response.status >= 500 || response.status === 429,
          },
        );
      }

      const text = payload.choices?.[0]?.message?.content?.trim();
      if (!text) {
        throw new AiProviderError(
          'Fallback AI returned an empty response.',
          { code: 'FALLBACK_EMPTY_RESPONSE', statusCode: 502, provider: config.fallbackAiProviderName },
        );
      }

      return text;
    } catch (error) {
      if (error instanceof AiProviderError) throw error;
      const message = error instanceof Error ? error.message : 'Unknown fallback connection error';
      throw new AiProviderError(`Fallback AI request failed: ${message}`, {
        code: 'FALLBACK_NETWORK_ERROR',
        statusCode: 502,
        provider: config.fallbackAiProviderName,
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}
