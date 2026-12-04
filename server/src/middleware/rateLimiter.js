import crypto from 'node:crypto';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const EPHEMERAL_HASH_SECRET = crypto.randomBytes(32);

/**
 * Hashes the normalized client IP with an ephemeral per-process key so even
 * in-memory rate-limit counters never store raw survivor IP addresses.
 */
function createAnonymousRateKey(req) {
  const normalizedIp = ipKeyGenerator(req.ip || req.socket?.remoteAddress || '0.0.0.0');
  return crypto
    .createHmac('sha256', EPHEMERAL_HASH_SECRET)
    .update(normalizedIp)
    .digest('hex');
}

/**
 * SRS NFR-2 Anti-Brute-Force Limiter for PIN unlock & report submission routes.
 * Max 10 requests per 15 minutes.
 */
export const strictAuthLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: createAnonymousRateKey,
  message: {
    error: 'Too many attempts. Please wait 15 minutes before trying again.',
  },
});

/**
 * General API Rate Limiter for public directory, legal guides, and health routes.
 * Max 120 requests per 15 minutes.
 */
export const generalApiLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: createAnonymousRateKey,
  message: {
    error: 'Too many requests. Please wait a moment before trying again.',
  },
});
