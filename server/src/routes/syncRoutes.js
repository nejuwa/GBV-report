import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { strictAuthLimiter } from '../middleware/rateLimiter.js';
import {
  generateCaseCode,
  validatePinFormat,
  hashPin,
  verifyPin,
} from '../utils/caseCrypto.js';
import { evaluateClinicalTriage } from '../utils/clinicalTriage.js';
import { encryptField } from '../utils/fieldCrypto.js';

const router = express.Router();

const VALID_REPORTER_TYPES = new Set(['survivor', 'bystander']);
const VALID_INCIDENT_TYPES = new Set([
  'physical_violence',
  'sexual_violence',
  'emotional_psychological',
  'economic_abuse',
  'harmful_practices_fgm_child_marriage',
  'digital_violence_tfgbv',
  'trafficking',
  'other',
]);
const VALID_SITES = new Set([
  'private_space',
  'public_community',
  'digital_space',
  'world_of_work',
]);

async function processReportSyncItem(clientSubmissionId, payload) {
  if (clientSubmissionId) {
    const { data: existing, error: existingErr } = await supabaseAdmin
      .from('reports')
      .select('case_code, status')
      .eq('client_submission_id', clientSubmissionId)
      .maybeSingle();

    if (!existingErr && existing) {
      return {
        client_submission_id: clientSubmissionId,
        type: 'report',
        status: 'deduplicated',
        case_code: existing.case_code,
        report_status: existing.status,
      };
    }
  }

  const {
    reporter_type,
    incident_type,
    site_of_violence,
    urgency_level = 'medium',
    region = 'Unspecified',
    city = 'Unspecified',
    subcity = null,
    incident_timestamp = null,
    is_phone_monitored = false,
    safe_contact_window = null,
    description_encrypted,
    description_iv = null,
    pin,
  } = payload || {};

  if (!VALID_REPORTER_TYPES.has(reporter_type)) {
    throw new Error('Invalid or missing reporter_type.');
  }
  if (!VALID_INCIDENT_TYPES.has(incident_type)) {
    throw new Error('Invalid or missing incident_type.');
  }
  if (!VALID_SITES.has(site_of_violence)) {
    throw new Error('Invalid or missing site_of_violence.');
  }
  if (typeof description_encrypted !== 'string' || !description_encrypted.trim()) {
    throw new Error('description_encrypted is required.');
  }
  validatePinFormat(pin);

  const triage = evaluateClinicalTriage({
    incident_type,
    incident_timestamp,
    urgency_level,
    is_phone_monitored: Boolean(is_phone_monitored),
  });
  const pinHash = await hashPin(pin);

  const caseCode = generateCaseCode();
  const { data: created, error } = await supabaseAdmin
    .from('reports')
    .insert({
      case_code: caseCode,
      pin_hash: pinHash,
      client_submission_id: clientSubmissionId || null,
      reporter_type,
      incident_type,
      site_of_violence,
      urgency_level: triage.effective_urgency,
      region: typeof region === 'string' && region.trim() ? region.trim() : 'Unspecified',
      city: typeof city === 'string' && city.trim() ? city.trim() : 'Unspecified',
      subcity: typeof subcity === 'string' && subcity.trim() ? subcity.trim() : null,
      incident_timestamp: incident_timestamp || null,
      requires_pep_72h: triage.requires_pep_72h,
      is_phone_monitored: Boolean(is_phone_monitored),
      safe_contact_window: safe_contact_window
        ? encryptField(String(safe_contact_window).trim(), caseCode)
        : null,
      description_encrypted: encryptField(description_encrypted.trim(), caseCode),
      description_iv: description_iv || null,
      status: 'new',
    })
    .select('case_code, status, requires_pep_72h, urgency_level')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    client_submission_id: clientSubmissionId,
    type: 'report',
    status: 'created',
    case_code: created.case_code,
    report_status: created.status,
    requires_pep_72h: created.requires_pep_72h,
    urgency_level: created.urgency_level,
  };
}

async function processSafetyPlanSyncItem(clientSubmissionId, payload) {
  const { case_code, pin, encrypted_payload, encryption_iv } = payload || {};
  if (!case_code || !pin || !encrypted_payload || !encryption_iv) {
    throw new Error('case_code, pin, encrypted_payload, and encryption_iv are required.');
  }

  const normalizedCode = String(case_code).trim().toUpperCase();
  const { data: report, error: findErr } = await supabaseAdmin
    .from('reports')
    .select('case_code, pin_hash')
    .eq('case_code', normalizedCode)
    .maybeSingle();

  if (findErr || !report || !(await verifyPin(String(pin).trim(), report.pin_hash))) {
    throw new Error('Invalid case code or PIN.');
  }

  const { data: plan, error: upsertErr } = await supabaseAdmin
    .from('safety_plans')
    .upsert(
      {
        case_code: report.case_code,
        encrypted_payload: encryptField(
          String(encrypted_payload).trim(),
          report.case_code
        ),
        encryption_iv: String(encryption_iv).trim(),
      },
      { onConflict: 'case_code' }
    )
    .select('updated_at')
    .single();

  if (upsertErr) {
    throw new Error(upsertErr.message);
  }

  return {
    client_submission_id: clientSubmissionId,
    type: 'safety_plan',
    status: 'created',
    case_code: report.case_code,
    updated_at: plan.updated_at,
  };
}

/**
 * POST /api/sync/offline-batch
 * Idempotently processes up to 10 queued offline PWA submissions.
 */
router.post('/offline-batch', strictAuthLimiter, async (req, res) => {
  const { items } = req.body || {};

  if (!Array.isArray(items) || items.length === 0 || items.length > 10) {
    return res.status(400).json({
      error: 'items must be a non-empty array with at most 10 entries.',
    });
  }

  const results = [];
  for (const item of items) {
    const clientSubmissionId =
      typeof item?.client_submission_id === 'string' && item.client_submission_id.trim()
        ? item.client_submission_id.trim()
        : null;

    try {
      if (item?.type === 'report') {
        results.push(await processReportSyncItem(clientSubmissionId, item.payload));
      } else if (item?.type === 'safety_plan') {
        results.push(await processSafetyPlanSyncItem(clientSubmissionId, item.payload));
      } else {
        results.push({
          client_submission_id: clientSubmissionId,
          type: item?.type || 'unknown',
          status: 'error',
          error: "Unsupported sync item type. Expected 'report' or 'safety_plan'.",
        });
      }
    } catch (err) {
      results.push({
        client_submission_id: clientSubmissionId,
        type: item?.type || 'unknown',
        status: 'error',
        error: err.message || 'Sync item failed',
      });
    }
  }

  return res.status(200).json({ results });
});

export default router;
