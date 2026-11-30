import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AiProviderError } from '../services/ai/types.js';
import { FirebaseAuthError } from '../services/auth/firebaseVerifier.js';
import { StorageAuthError } from '../services/storage/types.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.errors.map((e) => `${e.path.join('.') || 'field'}: ${e.message}`).join('; '),
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  if (err instanceof FirebaseAuthError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof StorageAuthError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof AiProviderError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      provider: err.provider,
      retryable: err.retryable,
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  console.error('[server error]', message);
  res.status(500).json({
    error: 'Something went wrong on our server. Please try again.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
