import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { config } from '../config/env.js';
import { FallbackAiProvider } from '../services/ai/fallbackProvider.js';
import { GeminiProvider } from '../services/ai/geminiProvider.js';
import { AiOrchestrator } from '../services/ai/orchestrator.js';
import { AiProviderError } from '../services/ai/types.js';

test('throws AI_NOT_CONFIGURED when neither Gemini nor fallback is configured (never fabricates)', async () => {
  const fakeGemini = {
    isConfigured: () => false,
    ask: async () => {
      throw new Error('should not be called');
    },
  } as unknown as GeminiProvider;

  const fakeFallback = {
    isConfigured: () => false,
  } as unknown as FallbackAiProvider;

  const orchestrator = new AiOrchestrator(fakeGemini, fakeFallback);
  await assert.rejects(
    () =>
      orchestrator.ask({
        question: 'What is gravity?',
        detectedLanguage: 'en',
        responseLanguage: 'en',
        history: [],
      }),
    (err: unknown) => err instanceof AiProviderError && err.code === 'AI_NOT_CONFIGURED' && err.statusCode === 503,
  );
});

test('switches to configured secondary OpenAI-compatible fallback when Gemini fails', async () => {
  const mockServer = http.createServer((req, res) => {
    if (req.url === '/v1/chat/completions' && req.method === 'POST') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          choices: [
            {
              message: {
                content: 'Gravity woh force hai jo sabhi objects ko Earth ki taraf kheenchti hai.',
              },
            },
          ],
        }),
      );
      return;
    }
    res.writeHead(404).end();
  });

  await new Promise<void>((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
  const address = mockServer.address();
  assert.ok(address && typeof address !== 'string');

  const prevEnabled = config.fallbackAiEnabled;
  const prevUrl = config.fallbackAiBaseUrl;
  const prevModel = config.fallbackAiModel;
  const prevName = config.fallbackAiProviderName;

  config.fallbackAiEnabled = true;
  config.fallbackAiBaseUrl = `http://127.0.0.1:${address.port}/v1`;
  config.fallbackAiModel = 'test-fallback-model';
  config.fallbackAiProviderName = 'Test Fallback LLM';

  try {
    const failingGemini = {
      isConfigured: () => true,
      ask: async () => {
        throw new AiProviderError('Simulated Gemini outage', {
          code: 'GEMINI_RATE_LIMIT',
          statusCode: 429,
          provider: 'gemini',
        });
      },
    } as unknown as GeminiProvider;

    const orchestrator = new AiOrchestrator(failingGemini, new FallbackAiProvider());
    const result = await orchestrator.ask({
      question: 'Gravity kya hai?',
      detectedLanguage: 'hinglish',
      responseLanguage: 'hinglish',
      history: [],
    });

    assert.equal(result.usedFallback, true);
    assert.equal(result.model, 'test-fallback-model');
    assert.match(result.fallbackReason || '', /Simulated Gemini outage/);
    assert.match(result.answer, /Gravity woh force hai/);
  } finally {
    config.fallbackAiEnabled = prevEnabled;
    config.fallbackAiBaseUrl = prevUrl;
    config.fallbackAiModel = prevModel;
    config.fallbackAiProviderName = prevName;
    await new Promise<void>((resolve) => mockServer.close(() => resolve()));
  }
});
