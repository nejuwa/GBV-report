import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { supabaseAdmin } from './config/supabase.js';
import { privacyGuard } from './middleware/privacyGuard.js';
import { generalApiLimiter } from './middleware/rateLimiter.js';
import publicRoutes from './routes/publicRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import sosRoutes from './routes/sosRoutes.js';
import responderRoutes from './routes/responderRoutes.js';

const app = express();

// Security headers & CORS
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// SRS NFR-1: Strip identifying proxy/client headers before any route or rate limiter
app.use(privacyGuard);

// SRS NFR-2: General API rate limiting
app.use('/api', generalApiLimiter);

/**
 * Health check verifying Express server and Supabase PostgreSQL connectivity.
 */
app.get('/api/health', async (_req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from('support_resources')
      .select('id')
      .limit(1);

    if (error) {
      return res.status(503).json({
        status: 'degraded',
        db: 'unreachable',
      });
    }

    return res.status(200).json({
      status: 'ok',
      service: 'gasha-api',
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return res.status(503).json({
      status: 'degraded',
      db: 'unreachable',
    });
  }
});

// Side A Public & Zero-Login Survivor APIs
app.use('/api', publicRoutes);
app.use('/api', reportRoutes);
app.use('/api', sosRoutes);

// Side B Responder Portal APIs
app.use('/api/responder', responderRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Sanitized global error handler (never leaks stack traces or DB internals)
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  const statusCode =
    Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 500;

  return res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal server error' : err.message || 'Request failed',
  });
});

const isDirectExecution =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  const PORT = Number(process.env.PORT) || 5000;
  app.listen(PORT, () => {
    console.log(`Gasha API listening on port ${PORT}`);
  });
}

export { app };
export default app;
