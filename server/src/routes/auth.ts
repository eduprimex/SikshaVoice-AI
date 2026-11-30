import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { verifyFirebaseIdToken } from '../services/auth/firebaseVerifier.js';
import { getStore } from '../services/storage/index.js';

export const authRouter = Router();

const sessionInitSchema = z.object({
  accountRole: z.enum(['student', 'teacher']).optional(),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  preferredLanguage: z.enum(['hi', 'en', 'hinglish', 'auto']).optional(),
  learningLevel: z.string().trim().max(100).optional(),
  educationBoard: z.string().trim().max(100).optional(),
  learningInterests: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  preferredMode: z.enum(['voice', 'text', 'both']).optional(),
  accountRole: z.enum(['student', 'teacher']).optional(),
  onboardingCompleted: z.boolean().optional(),
});

// Explicitly disable legacy password/email authentication routes
for (const disabledPath of ['/register', '/login', '/recover', '/reset']) {
  authRouter.post(disabledPath, (_req, res) => {
    res.status(410).json({
      error: 'Only Sign in with Google and Sign in with Apple via Firebase Authentication are enabled.',
      code: 'OAUTH_ONLY_AUTH',
    });
  });
}

authRouter.post('/firebase/session', authRateLimiter, async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Firebase ID token is required.', code: 'UNAUTHORIZED' });
      return;
    }

    const input = sessionInitSchema.parse(req.body || {});
    const claims = await verifyFirebaseIdToken(token);
    if (!claims) {
      res.status(401).json({ error: 'Invalid Firebase ID token.', code: 'INVALID_SESSION' });
      return;
    }

    const store = await getStore();
    const user = await store.upsertOAuthUser({
      id: claims.uid,
      email: claims.email,
      name: claims.name,
      accountRole: input.accountRole,
    });

    res.json({ user, provider: claims.provider });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    if (req.accessToken) {
      await store.revokeRawToken(req.accessToken, req.tokenExp || Math.floor(Date.now() / 1000) + 3600);
    }
    res.json({ ok: true, message: 'Signed out cleanly.' });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user, provider: req.firebaseProvider });
});

authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const updates = profileUpdateSchema.parse(req.body);
    const store = await getStore();
    const wasOnboarded = req.user!.onboardingCompleted;
    const updated = await store.updateProfile(req.user!.id, req.accessToken!, updates);

    if (!wasOnboarded && updated.onboardingCompleted) {
      await store.recordLearningActivity(
        req.user!.id,
        'onboarding_completed',
        {
          preferredLanguage: updated.preferredLanguage,
          learningLevel: updated.learningLevel || 'Not specified',
        },
        req.accessToken,
      );
    }

    res.json({ user: updated });
  } catch (error) {
    next(error);
  }
});
