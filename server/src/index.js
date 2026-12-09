import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { supabaseAdmin } from './config/supabase.js';
import { verifyEncryptionSelfTest } from './utils/fieldCrypto.js';
import { privacyGuard } from './middleware/privacyGuard.js';
import { generalApiLimiter } from './middleware/rateLimiter.js';
import publicRoutes from './routes/publicRoutes.js';
import evidenceRoutes from './routes/evidenceRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import sosRoutes from './routes/sosRoutes.js';
import syncRoutes from './routes/syncRoutes.js';
import responderRoutes from './routes/responderRoutes.js';
import { runRetentionCleanup } from './jobs/retentionCleanup.js';

const app = express();

const allowedClientOrigins = (
  process.env.CLIENT_ORIGINS ||
  process.env.CLIENT_ORIGIN ||
  'http://localhost:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Security headers & CORS
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedClientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// SRS NFR-1: Strip identifying proxy/client headers before any route or rate limiter
app.use(privacyGuard);

// SRS NFR-2: General API rate limiting
app.use('/api', generalApiLimiter);

/**
 * Deep Health & Operational Readiness Probe:
 * Verifies encryption_ready, database_ready, and storage_ready.
 */
app.get('/api/health', async (_req, res) => {
  const checks = {
    encryption_ready: verifyEncryptionSelfTest(),
    database_ready: false,
    storage_ready: false,
  };

  try {
    const [dbRes, storageRes] = await Promise.all([
      supabaseAdmin.from('organizations').select('id').limit(1),
      supabaseAdmin.storage.getBucket('case-evidence'),
    ]);

    checks.database_ready = !dbRes.error;
    checks.storage_ready = !storageRes.error && Boolean(storageRes.data);
  } catch {
    // Keep failed check flags as false without leaking internals
  }

  const allReady =
    checks.encryption_ready && checks.database_ready && checks.storage_ready;

  return res.status(allReady ? 200 : 503).json({
    status: allReady ? 'healthy' : 'degraded',
    checks,
    timestamp: new Date().toISOString(),
  });
});

// Side A Public & Zero-Login Survivor APIs
app.use('/api', publicRoutes);
app.use('/api', evidenceRoutes);
app.use('/api', reportRoutes);
app.use('/api', sosRoutes);
app.use('/api/sync', syncRoutes);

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
  const retentionTimer = setInterval(() => {
    runRetentionCleanup();
  }, 15 * 60 * 1000);
  retentionTimer.unref();

  app.listen(PORT, () => {
    console.log(`Gasha API listening on port ${PORT}`);
  });
}

export { app };
export default app;
