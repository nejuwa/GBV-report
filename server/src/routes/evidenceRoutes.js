import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { supabaseAdmin } from '../config/supabase.js';
import { strictAuthLimiter, generalApiLimiter } from '../middleware/rateLimiter.js';
import { requireResponderAuth, requireRoles } from '../middleware/responderAuth.js';
import { verifyPin } from '../utils/caseCrypto.js';
import { stripImageMetadata } from '../utils/exifSanitizer.js';
import { logResponderAudit } from '../utils/auditLogger.js';
import { encryptBuffer, decryptBuffer } from '../utils/fieldCrypto.js';

const router = express.Router();

const EVIDENCE_BUCKET = 'case-evidence';
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['audio/mpeg', 'mp3'],
  ['audio/mp4', 'm4a'],
  ['audio/webm', 'webm'],
  ['application/pdf', 'pdf'],
]);

const VALID_FILE_CATEGORIES = new Set([
  'photo',
  'screenshot',
  'audio',
  'medical_document',
  'police_document',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Unsupported evidence file type.');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

let bucketReadyPromise = null;

async function ensureEvidenceBucket() {
  if (!bucketReadyPromise) {
    bucketReadyPromise = (async () => {
      const { data: buckets, error: listErr } =
        await supabaseAdmin.storage.listBuckets();
      if (listErr) {
        throw listErr;
      }
      const exists = (buckets || []).some((b) => b.name === EVIDENCE_BUCKET);
      if (!exists) {
        const { error: createErr } = await supabaseAdmin.storage.createBucket(
          EVIDENCE_BUCKET,
          { public: false }
        );
        if (createErr && !/already exists/i.test(createErr.message)) {
          throw createErr;
        }
      }
    })().catch((err) => {
      bucketReadyPromise = null;
      throw err;
    });
  }
  return bucketReadyPromise;
}

/**
 * POST /api/reports/:caseCode/evidence
 * Zero-metadata multipart evidence upload (memory-only, EXIF-stripped, SHA-256 hashed).
 */
router.post(
  '/reports/:caseCode/evidence',
  strictAuthLimiter,
  upload.single('file'),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const { pin, file_category } = req.body || {};

      if (!req.file) {
        return res.status(400).json({ error: 'Evidence file is required.' });
      }
      if (!VALID_FILE_CATEGORIES.has(file_category)) {
        return res.status(400).json({ error: 'Invalid or missing file_category.' });
      }
      if (typeof pin !== 'string' || !/^\d{4}$/.test(pin.trim())) {
        return res.status(401).json({ error: 'Invalid case code or PIN' });
      }

      const { data: report, error: findErr } = await supabaseAdmin
        .from('reports')
        .select('id, case_code, pin_hash, duress_pin_hash')
        .eq('case_code', caseCode)
        .maybeSingle();

      if (findErr) {
        return next(findErr);
      }
      if (!report) {
        return res.status(401).json({ error: 'Invalid case code or PIN' });
      }

      const isPrimary = await verifyPin(pin.trim(), report.pin_hash);
      if (!isPrimary) {
        if (report.duress_pin_hash && (await verifyPin(pin.trim(), report.duress_pin_hash))) {
          return res.status(201).json({
            evidence_id: crypto.randomUUID(),
            file_category,
            exif_stripped: true,
            sha256_hash: crypto.createHash('sha256').update(req.file.buffer).digest('hex'),
          });
        }
        return res.status(401).json({ error: 'Invalid case code or PIN' });
      }

      const isImage = req.file.mimetype.startsWith('image/');
      const cleanBuffer = isImage
        ? stripImageMetadata(req.file.buffer, req.file.mimetype)
        : req.file.buffer;

      const sha256_hash = crypto
        .createHash('sha256')
        .update(cleanBuffer)
        .digest('hex');

      const ext = ALLOWED_MIME_TYPES.get(req.file.mimetype);
      const storage_path = `${report.case_code}/${crypto.randomUUID()}.${ext}`;
      const encryptedBuffer = encryptBuffer(cleanBuffer, report.case_code);

      await ensureEvidenceBucket();

      const { error: uploadErr } = await supabaseAdmin.storage
        .from(EVIDENCE_BUCKET)
        .upload(storage_path, encryptedBuffer, {
          contentType: 'application/octet-stream',
          upsert: false,
        });

      if (uploadErr) {
        return next(uploadErr);
      }

      const { data: evidenceRow, error: insertErr } = await supabaseAdmin
        .from('case_evidence')
        .insert({
          case_code: report.case_code,
          storage_path,
          file_category,
          mime_type: req.file.mimetype,
          byte_size: cleanBuffer.length,
          sha256_hash,
          exif_stripped: true,
        })
        .select('id, file_category, exif_stripped, sha256_hash')
        .single();

      if (insertErr) {
        return next(insertErr);
      }

      return res.status(201).json({
        evidence_id: evidenceRow.id,
        file_category: evidenceRow.file_category,
        exif_stripped: evidenceRow.exif_stripped,
        sha256_hash: evidenceRow.sha256_hash,
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/responder/reports/:caseCode/evidence
 * Generates short-lived 5-minute (300s) signed URLs for verified responders.
 */
router.get(
  '/responder/reports/:caseCode/evidence',
  generalApiLimiter,
  requireResponderAuth,
  requireRoles('super_admin', 'case_worker', 'medical_officer', 'legal_officer'),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();

      const { data: report, error: reportErr } = await supabaseAdmin
        .from('reports')
        .select('id, case_code')
        .eq('case_code', caseCode)
        .maybeSingle();

      if (reportErr) {
        return next(reportErr);
      }
      if (!report) {
        return res.status(404).json({ error: 'Case not found' });
      }

      const { data: rows, error: listErr } = await supabaseAdmin
        .from('case_evidence')
        .select(
          'id, case_code, storage_path, file_category, mime_type, byte_size, sha256_hash, exif_stripped, created_at'
        )
        .eq('case_code', report.case_code)
        .order('created_at', { ascending: false });

      if (listErr) {
        return next(listErr);
      }

      const evidence = await Promise.all(
        (rows || []).map(async (row) => {
          const { data: signedData } = await supabaseAdmin.storage
            .from(EVIDENCE_BUCKET)
            .createSignedUrl(row.storage_path, 300);

          return {
            id: row.id,
            file_category: row.file_category,
            mime_type: row.mime_type,
            byte_size: row.byte_size,
            sha256_hash: row.sha256_hash,
            exif_stripped: row.exif_stripped,
            created_at: row.created_at,
            signed_url: signedData?.signedUrl || null,
            expires_in_seconds: 300,
          };
        })
      );

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'VIEW_CASE_EVIDENCE',
        targetTable: 'case_evidence',
        targetId: report.id,
        metadata: { case_code: report.case_code, count: evidence.length },
      });

      return res.status(200).json({ evidence });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/responder/reports/:caseCode/evidence/:evidenceId/stream
 * Downloads encrypted evidence from Supabase Storage, decrypts in memory,
 * logs STREAM_CASE_EVIDENCE, and streams with no-store headers.
 */
router.get(
  '/responder/reports/:caseCode/evidence/:evidenceId/stream',
  generalApiLimiter,
  requireResponderAuth,
  requireRoles('super_admin', 'case_worker', 'medical_officer', 'legal_officer'),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const { evidenceId } = req.params;

      const { data: evidence, error: findErr } = await supabaseAdmin
        .from('case_evidence')
        .select('id, case_code, storage_path, mime_type')
        .eq('id', evidenceId)
        .eq('case_code', caseCode)
        .maybeSingle();

      if (findErr) {
        return next(findErr);
      }
      if (!evidence) {
        return res.status(404).json({ error: 'Evidence record not found' });
      }

      const { data: blob, error: dlErr } = await supabaseAdmin.storage
        .from(EVIDENCE_BUCKET)
        .download(evidence.storage_path);

      if (dlErr || !blob) {
        return next(dlErr || new Error('Failed to download evidence object.'));
      }

      const encryptedBuffer = Buffer.from(await blob.arrayBuffer());
      const decryptedBuffer = decryptBuffer(encryptedBuffer, caseCode);

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'STREAM_CASE_EVIDENCE',
        targetTable: 'case_evidence',
        targetId: evidence.id,
        metadata: { case_code: caseCode },
      });

      res.setHeader('Content-Type', evidence.mime_type);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(decryptedBuffer);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
