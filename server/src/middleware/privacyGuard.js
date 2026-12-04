const IDENTIFYING_HEADERS = [
  'x-forwarded-for',
  'x-real-ip',
  'cf-connecting-ip',
  'true-client-ip',
  'x-client-ip',
  'forwarded',
  'user-agent',
];

/**
 * SRS NFR-1 Zero-Trace Privacy Middleware:
 * Strips identifying proxy/client headers from every incoming request and logs
 * only timestamp, HTTP method, path (without query string), status, and duration.
 */
export function privacyGuard(req, res, next) {
  for (const header of IDENTIFYING_HEADERS) {
    delete req.headers[header];
  }

  const startedAtNs = process.hrtime.bigint();
  const safePath = (req.originalUrl || req.url || '/').split('?')[0];

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAtNs) / 1e6;
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] ${req.method} ${safePath} -> ${res.statusCode} (${durationMs.toFixed(1)}ms)`
    );
  });

  next();
}
