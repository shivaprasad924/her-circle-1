import express from 'express';
import { generateHeraResponse } from './heraAiService.ts';

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'HER CIRCLE API',
      runtime: process.env.VERCEL ? 'vercel' : 'node',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/hera-ai', async (req, res) => {
    try {
      const body = req.body || {};
      const result = await generateHeraResponse({
        message: body.message,
        mode: body.mode === 'personalized' ? 'personalized' : 'general',
        language: body.language === 'te' ? 'te' : 'en',
        aiPersonalizationConsent: body.aiPersonalizationConsent === true,
        personalContext: body.personalContext ?? null,
        history: Array.isArray(body.history) ? body.history : [],
      });
      res.json(result);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj.status === 'number' ? errObj.status : 500;
      const message = errObj.message || 'Unable to reach HERA AI service.';
      console.error('HERA AI route error:', message);
      res.status(status).json({ error: message });
    }
  });

  return app;
}
