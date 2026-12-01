import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getStore } from '../services/storage/index.js';

export const authRouter = Router();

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

// Login & registration endpoints are removed — workspace access is instant without sign-in
for (const disabledPath of ['/register', '/login', '/recover', '/reset', '/firebase/session', '/logout']) {
  authRouter.post(disabledPath, (_req, res) => {
    res.status(410).json({
      error: 'Login is disabled. SikshaVoice AI opens directly without authentication.',
      code: 'LOGIN_REMOVED',
    });
  });
}

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const updates = profileUpdateSchema.parse(req.body);
    const store = await getStore();
    const updated = await store.updateProfile(req.user!.id, req.accessToken || '', updates);

    res.json({ user: updated });
  } catch (error) {
    next(error);
  }
});
