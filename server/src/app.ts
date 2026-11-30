import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import { aiRouter } from './routes/ai.js';
import { authRouter } from './routes/auth.js';
import { learningRouter } from './routes/learning.js';
import { systemRouter } from './routes/system.js';
import { teacherRouter } from './routes/teacher.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  const allowedOrigins = config.clientOrigin
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes(origin) ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:') ||
          origin.startsWith('capacitor://localhost') ||
          origin.startsWith('https://localhost') ||
          origin.endsWith('.vercel.app')
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '16mb' }));
  app.use('/api', generalApiLimiter);

  app.use('/api', systemRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api', learningRouter);
  app.use('/api/teacher', teacherRouter);

  // Serve built React PWA static files in standalone Node mode (Vercel CDN serves web/dist directly)
  if (process.env.VERCEL !== '1' && fs.existsSync(config.webDistDir)) {
    app.use(
      express.static(config.webDistDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.apk')) {
            res.setHeader('Content-Type', 'application/vnd.android.package-archive');
            res.setHeader('Content-Disposition', 'attachment; filename="SikshaVoice-AI.apk"');
          }
        },
      }),
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/downloads/')) return next();
      res.sendFile(path.join(config.webDistDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
