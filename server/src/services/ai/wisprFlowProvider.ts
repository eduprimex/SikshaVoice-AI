import { config } from '../../config/env.js';
import { detectLanguage, type SupportedLanguage } from '../language/detector.js';
import { AiProviderError, type AiTranscriptionResult } from './types.js';

/**
 * Optional Wispr Flow Voice Interface Developer API adapter (platform.wisprflow.ai).
 * Note: https://api.wisprflow.ai/connect/mcp is a read-only OAuth MCP server for
 * meeting/scratchpad notes and does NOT accept audio transcription or TTS synthesis requests.
 * Live STT via Wispr Flow requires a developer API URL + API key from platform.wisprflow.ai.
 */
export class WisprFlowSttProvider {
  public isConfigured(): boolean {
    return Boolean(config.wisprFlowApiUrl && config.wisprFlowApiKey);
  }

  public async transcribeAudio(input: {
    audioBase64: string;
    languageHint?: SupportedLanguage | 'auto';
  }): Promise<AiTranscriptionResult> {
    if (!this.isConfigured()) {
      throw new AiProviderError(
        'Wispr Flow Developer Voice API key/URL is not configured.',
        { code: 'WISPR_NOT_CONFIGURED', statusCode: 503, provider: 'wisprflow', retryable: false },
      );
    }

    const languages =
      input.languageHint === 'hi'
        ? ['hi']
        : input.languageHint === 'en'
          ? ['en']
          : ['en', 'hi'];

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    try {
      const response = await fetch(config.wisprFlowApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.wisprFlowApiKey}`,
        },
        body: JSON.stringify({
          audio: input.audioBase64,
          languages,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        text?: string;
        transcript?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new AiProviderError(
          payload.error || `Wispr Flow Voice API returned HTTP ${response.status}`,
          { code: 'WISPR_API_ERROR', statusCode: response.status, provider: 'wisprflow' },
        );
      }

      const transcript = (payload.text || payload.transcript || '').trim();
      if (!transcript) {
        throw new AiProviderError('Wispr Flow returned an empty transcription.', {
          code: 'EMPTY_TRANSCRIPTION',
          statusCode: 422,
          provider: 'wisprflow',
        });
      }

      const detected = detectLanguage(transcript, input.languageHint || 'auto');
      return {
        transcript,
        detectedLanguage: detected.detected,
        provider: 'Wispr Flow Voice API',
        model: 'wispr-flow-stt',
      };
    } catch (error) {
      if (error instanceof AiProviderError) throw error;
      const msg = error instanceof Error ? error.message : 'Wispr Flow connection error';
      throw new AiProviderError(`Wispr Flow request failed: ${msg}`, {
        code: 'WISPR_NETWORK_ERROR',
        statusCode: 502,
        provider: 'wisprflow',
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}
