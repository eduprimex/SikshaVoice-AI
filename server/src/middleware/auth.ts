import type { NextFunction, Request, Response } from 'express';
import { verifyFirebaseIdToken } from '../services/auth/firebaseVerifier.js';
import { getStore } from '../services/storage/index.js';
import type { UserProfile } from '../services/storage/types.js';

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  accessToken?: string;
  firebaseProvider?: 'google.com' | 'apple.com';
  tokenExp?: number;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

async function resolveAuthenticatedUser(token: string) {
  const store = await getStore();
  if (await store.isRawTokenRevoked(token)) {
    return null;
  }

  const firebaseClaims = await verifyFirebaseIdToken(token);
  if (!firebaseClaims) {
    return null;
  }

  const user = await store.upsertOAuthUser({
    id: firebaseClaims.uid,
    email: firebaseClaims.email,
    name: firebaseClaims.name,
  });

  return { user, provider: firebaseClaims.provider, exp: firebaseClaims.exp };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Authentication required. Please sign in with Google or Apple.',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    const resolved = await resolveAuthenticatedUser(token);
    if (!resolved) {
      res.status(401).json({
        error: 'Your Firebase session has expired or is invalid. Please sign in again.',
        code: 'INVALID_SESSION',
      });
      return;
    }

    req.user = resolved.user;
    req.accessToken = token;
    req.firebaseProvider = resolved.provider;
    req.tokenExp = resolved.exp;
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (token) {
      const resolved = await resolveAuthenticatedUser(token);
      if (resolved) {
        req.user = resolved.user;
        req.accessToken = token;
        req.firebaseProvider = resolved.provider;
        req.tokenExp = resolved.exp;
      }
    }
    next();
  } catch {
    next();
  }
}
