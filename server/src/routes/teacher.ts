import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { getStore } from '../services/storage/index.js';

export const teacherRouter = Router();
teacherRouter.use(requireAuth);

const createResourceSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(180),
  subject: z.string().trim().min(2).max(100).default('General'),
  gradeLevel: z.string().trim().min(1).max(80).default('All Grades'),
  language: z.enum(['hi', 'en', 'hinglish']).default('hinglish'),
  resourceType: z.enum(['explanation', 'practice_questions', 'lesson_plan', 'summary']).default('explanation'),
  content: z.string().trim().min(10, 'Resource content is too short').max(25_000),
  isShared: z.boolean().default(false),
});

teacherRouter.get('/resources', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const resources = await store.listTeacherResources(req.user!.id, req.accessToken);
    res.json({ resources });
  } catch (error) {
    next(error);
  }
});

teacherRouter.post('/resources', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = createResourceSchema.parse(req.body);
    const store = await getStore();
    const resource = await store.createTeacherResource(req.user!.id, input, req.accessToken);
    await store.recordLearningActivity(
      req.user!.id,
      'teacher_resource_saved',
      { title: input.title, subject: input.subject, isShared: input.isShared },
      req.accessToken,
    );
    res.status(201).json({ resource });
  } catch (error) {
    next(error);
  }
});

teacherRouter.delete('/resources/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const store = await getStore();
    const deleted = await store.deleteTeacherResource(req.user!.id, String(req.params.id), req.accessToken);
    if (!deleted) {
      res.status(404).json({ error: 'Teacher resource not found or unauthorized.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
