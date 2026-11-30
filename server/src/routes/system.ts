import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config/env.js';
import { aiOrchestrator } from '../services/ai/orchestrator.js';
import { getStore } from '../services/storage/index.js';

export const systemRouter = Router();

systemRouter.get('/health', async (_req, res, next) => {
  try {
    const store = await getStore();
    res.json({
      status: 'ok',
      service: 'SikshaVoice AI API',
      storageDriver: store.driverName,
      configuredDriver: config.storageDriver,
      ai: aiOrchestrator.getStatus(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  role: z.enum(['student', 'teacher', 'institution', 'partner', 'other']).default('student'),
  subject: z.string().trim().min(3, 'Please enter a subject').max(180),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

systemRouter.post('/contact', async (req, res, next) => {
  try {
    const input = contactSchema.parse(req.body);
    const store = await getStore();
    const saved = await store.saveContactMessage(input);
    res.status(201).json({
      id: saved.id,
      createdAt: saved.createdAt,
      message: 'Thank you for reaching out to SikshaVoice AI. Your message has been recorded.',
    });
  } catch (error) {
    next(error);
  }
});
