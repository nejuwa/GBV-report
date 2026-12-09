import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { strictAuthLimiter } from '../middleware/rateLimiter.js';
import {
  generateCaseCode,
  validatePinFormat,
  hashPin,
  verifyPin,
  buildDecoyCasePayload,
} from '../utils/caseCrypto.js';
import { evaluateClinicalTriage } from '../utils/clinicalTriage.js';
import { encryptField, decryptField } from '../utils/fieldCrypto.js';
import { enrichMessagesWithAttribution } from '../utils/stakeholderAttribution.js';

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
const VALID_URGENCIES = new Set(['critical', 'high', 'medium', 'low']);
const VALID_CONSENT_SCOPES = new Set([
  'medical_only',
  'psychosocial',
  'legal_aid',
  'safe_shelter',
  'police_protection',
]);
const SHA256_REGEX = /^[a-fA-F0-9]{64}$/;

const REPORT_SELECT_FIELDS =
  'id, case_code, pin_hash, duress_pin_hash, reporter_type, incident_type, site_of_violence, urgency_level, region, city, subcity, incident_timestamp, requires_pep_72h, is_phone_monitored, safe_contact_window, description_encrypted, description_iv, status, created_at, updated_at';

const REPORT_SELECT_FALLBACK =
  'id, case_code, pin_hash, reporter_type, incident_type, site_of_violence, urgency_level, region, city, subcity, incident_timestamp, requires_pep_72h, is_phone_monitored, safe_contact_window, description_encrypted, description_iv, status, created_at, updated_at';

/**
 * Fetches a report by case_code and verifies primary PIN or optional duress PIN.
 * Returns { mode: 'primary' | 'duress', report } or { errorStatus, errorMessage }.
 */
async function authenticateCaseWithCoercion(rawCaseCode, rawPin) {
  const caseCode = typeof rawCaseCode === 'string' ? rawCaseCode.trim().toUpperCase() : '';
  const pin = typeof rawPin === 'string' ? rawPin.trim() : '';

  if (!caseCode || !pin) {
    return {
      errorStatus: 400,
      errorMessage: 'Both case_code and a 4-digit pin are required.',
    };
  }

  if (!/^\d{4}$/.test(pin)) {
    return {
      errorStatus: 401,
      errorMessage: 'Invalid case code or PIN',
    };
  }

  let { data: report, error } = await supabaseAdmin
    .from('reports')
    .select(REPORT_SELECT_FIELDS)
    .eq('case_code', caseCode)
    .maybeSingle();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const fallback = await supabaseAdmin
      .from('reports')
      .select(REPORT_SELECT_FALLBACK)
      .eq('case_code', caseCode)
      .maybeSingle();
    report = fallback.data;
    error = fallback.error;
  }

  if (error) {
    throw error;
  }

  if (!report) {
    return {
      errorStatus: 401,
      errorMessage: 'Invalid case code or PIN',
    };
  }

  const isPrimary = await verifyPin(pin, report.pin_hash);
  if (isPrimary) {
    return { mode: 'primary', report };
  }

  if (report.duress_pin_hash) {
    const isDuress = await verifyPin(pin, report.duress_pin_hash);
    if (isDuress) {
      return { mode: 'duress', report };
    }
  }

  return {
    errorStatus: 401,
    errorMessage: 'Invalid case code or PIN',
  };
}

/**
 * POST /api/reports
 * Zero-login anonymous/pseudonymous GBV report submission with optional duress PIN.
 */
router.post('/reports', strictAuthLimiter, async (req, res, next) => {
  try {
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
      duress_pin = null,
      safety_plan = null,
      client_submission_id = null,
      is_minor = false,
      consent_scope = ['medical_only', 'psychosocial'],
    } = req.body || {};

    if (!VALID_REPORTER_TYPES.has(reporter_type)) {
      return res.status(400).json({ error: 'Invalid or missing reporter_type.' });
    }
    if (!VALID_INCIDENT_TYPES.has(incident_type)) {
      return res.status(400).json({ error: 'Invalid or missing incident_type.' });
    }
    if (!VALID_SITES.has(site_of_violence)) {
      return res.status(400).json({ error: 'Invalid or missing site_of_violence.' });
    }
    if (!VALID_URGENCIES.has(urgency_level)) {
      return res.status(400).json({ error: 'Invalid urgency_level.' });
    }
    if (
      !Array.isArray(consent_scope) ||
      consent_scope.length === 0 ||
      consent_scope.some((c) => !VALID_CONSENT_SCOPES.has(c))
    ) {
      return res.status(400).json({
        error:
          'consent_scope must be a non-empty array of valid consent categories.',
      });
    }
    if (typeof description_encrypted !== 'string' || !description_encrypted.trim()) {
      return res.status(400).json({
        error: 'Client-side encrypted description_encrypted is required.',
      });
    }

    try {
      validatePinFormat(pin);
      if (duress_pin !== null && duress_pin !== undefined && duress_pin !== '') {
        validatePinFormat(duress_pin);
        if (duress_pin === pin) {
          return res.status(400).json({
            error: 'duress_pin must be different from primary pin.',
          });
        }
      }
    } catch (pinErr) {
      return res.status(400).json({ error: pinErr.message });
    }

    let parsedIncidentTimestamp = null;
    if (incident_timestamp !== null && incident_timestamp !== '') {
      const dt = new Date(incident_timestamp);
      if (Number.isNaN(dt.getTime())) {
        return res.status(400).json({ error: 'Invalid incident_timestamp format.' });
      }
      parsedIncidentTimestamp = dt.toISOString();
    }

    const normalizedClientSubId =
      typeof client_submission_id === 'string' && client_submission_id.trim()
        ? client_submission_id.trim()
        : null;

    if (normalizedClientSubId) {
      const { data: existingReport, error: existingErr } = await supabaseAdmin
        .from('reports')
        .select('case_code, status')
        .eq('client_submission_id', normalizedClientSubId)
        .maybeSingle();

      if (!existingErr && existingReport) {
        return res.status(200).json({
          deduplicated: true,
          case_code: existingReport.case_code,
          status: existingReport.status,
        });
      }
    }

    const triage = evaluateClinicalTriage({
      incident_type,
      incident_timestamp: parsedIncidentTimestamp,
      urgency_level,
      is_phone_monitored: Boolean(is_phone_monitored),
    });
    const isMinor = Boolean(is_minor);
    const effectiveUrgency = isMinor ? 'critical' : triage.effective_urgency;

    const pinHash = await hashPin(pin);
    const duressPinHash =
      duress_pin !== null && duress_pin !== undefined && duress_pin !== ''
        ? await hashPin(duress_pin)
        : null;

    const normalizedRegion =
      typeof region === 'string' && region.trim() ? region.trim() : 'Unspecified';
    const normalizedCity =
      typeof city === 'string' && city.trim() ? city.trim() : 'Unspecified';

    let createdReport = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidateCaseCode = generateCaseCode();
      const trimmedSafeWindow =
        typeof safe_contact_window === 'string' && safe_contact_window.trim()
          ? encryptField(safe_contact_window.trim(), candidateCaseCode)
          : null;
      const insertPayload = {
        case_code: candidateCaseCode,
        pin_hash: pinHash,
        reporter_type,
        incident_type,
        site_of_violence,
        urgency_level: effectiveUrgency,
        region: normalizedRegion,
        city: normalizedCity,
        subcity: typeof subcity === 'string' && subcity.trim() ? subcity.trim() : null,
        incident_timestamp: parsedIncidentTimestamp,
        requires_pep_72h: triage.requires_pep_72h,
        is_phone_monitored: Boolean(is_phone_monitored),
        is_minor: isMinor,
        consent_scope,
        safe_contact_window: trimmedSafeWindow,
        description_encrypted: encryptField(description_encrypted.trim(), candidateCaseCode),
        description_iv:
          typeof description_iv === 'string' && description_iv.trim()
            ? description_iv.trim()
            : null,
        status: 'new',
      };

      if (duressPinHash) {
        insertPayload.duress_pin_hash = duressPinHash;
      }
      if (normalizedClientSubId) {
        insertPayload.client_submission_id = normalizedClientSubId;
      }

      let { data, error } = await supabaseAdmin
        .from('reports')
        .insert(insertPayload)
        .select(
          'case_code, status, requires_pep_72h, urgency_level, is_phone_monitored, created_at'
        )
        .single();

      if (error && (error.code === '42703' || error.code === 'PGRST204')) {
        delete insertPayload.duress_pin_hash;
        delete insertPayload.is_minor;
        delete insertPayload.consent_scope;
        const retry = await supabaseAdmin
          .from('reports')
          .insert(insertPayload)
          .select(
            'case_code, status, requires_pep_72h, urgency_level, is_phone_monitored, created_at'
          )
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (!error) {
        createdReport = data;
        break;
      }

      if (error.code !== '23505') {
        return next(error);
      }
    }

    if (!createdReport) {
      return res.status(500).json({
        error: 'Unable to allocate unique case code. Please retry.',
      });
    }

    if (
      safety_plan &&
      typeof safety_plan.encrypted_payload === 'string' &&
      safety_plan.encrypted_payload.trim() &&
      typeof safety_plan.encryption_iv === 'string' &&
      safety_plan.encryption_iv.trim()
    ) {
      const { error: planError } = await supabaseAdmin.from('safety_plans').insert({
        case_code: createdReport.case_code,
        encrypted_payload: encryptField(
          safety_plan.encrypted_payload.trim(),
          createdReport.case_code
        ),
        encryption_iv: safety_plan.encryption_iv.trim(),
      });
      if (planError) {
        return next(planError);
      }
    }

    return res.status(201).json({
      case_code: createdReport.case_code,
      status: createdReport.status,
      urgency_level: effectiveUrgency,
      effective_urgency: effectiveUrgency,
      requires_pep_72h: createdReport.requires_pep_72h,
      pep_hours_remaining: triage.pep_hours_remaining,
      clinical_alert: triage.clinical_alert,
      child_protection_flag: isMinor,
      is_phone_monitored: createdReport.is_phone_monitored,
      created_at: createdReport.created_at,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reports/lookup
 * Anonymous case status & two-way inbox unlock with Dual-PIN Coercion Defense.
 */
router.post('/reports/lookup', strictAuthLimiter, async (req, res, next) => {
  try {
    const { case_code, pin } = req.body || {};
    const authResult = await authenticateCaseWithCoercion(case_code, pin);

    if (authResult.errorStatus) {
      return res
        .status(authResult.errorStatus)
        .json({ error: authResult.errorMessage });
    }

    if (authResult.mode === 'duress') {
      return res.status(200).json(buildDecoyCasePayload(authResult.report.case_code));
    }

    const { report } = authResult;
    const [messagesRes, referralsRes] = await Promise.all([
      supabaseAdmin
        .from('report_messages')
        .select('id, sender_type, responder_id, message_body, is_read, created_at')
        .eq('report_id', report.id)
        .order('created_at', { ascending: true }),
      supabaseAdmin
        .from('referrals')
        .select(
          'id, service_needed, status, sla_deadline, organizations!referrals_to_organization_id_fkey(name, org_type, contact_phone)'
        )
        .eq('report_id', report.id)
        .order('created_at', { ascending: false }),
    ]);

    if (messagesRes.error) {
      return next(messagesRes.error);
    }
    if (referralsRes.error) {
      return next(referralsRes.error);
    }

    const decryptedMessages = await enrichMessagesWithAttribution(
      (messagesRes.data || []).map((msg) => ({
        ...msg,
        message_body: decryptField(msg.message_body, report.case_code),
      })),
      supabaseAdmin
    );

    return res.status(200).json({
      mode: 'primary',
      report: {
        case_code: report.case_code,
        reporter_type: report.reporter_type,
        incident_type: report.incident_type,
        site_of_violence: report.site_of_violence,
        urgency_level: report.urgency_level,
        region: report.region,
        city: report.city,
        subcity: report.subcity,
        requires_pep_72h: report.requires_pep_72h,
        is_phone_monitored: report.is_phone_monitored,
        safe_contact_window: decryptField(report.safe_contact_window, report.case_code),
        description_encrypted: decryptField(report.description_encrypted, report.case_code),
        status: report.status,
        created_at: report.created_at,
      },
      messages: decryptedMessages,
      referrals: referralsRes.data || [],
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reports/unlock (Legacy/Phase 4 alias for full vault unlock)
 */
router.post('/reports/unlock', strictAuthLimiter, async (req, res, next) => {
  try {
    const { case_code, pin, decoy_mode = false } = req.body || {};

    if (decoy_mode === true) {
      if (typeof pin === 'string' && /^\d{4}$/.test(pin.trim())) {
        return res.status(200).json({
          case: buildDecoyCasePayload(case_code),
        });
      }
      return res.status(401).json({ error: 'Invalid case code or PIN' });
    }

    const authResult = await authenticateCaseWithCoercion(case_code, pin);
    if (authResult.errorStatus) {
      return res
        .status(authResult.errorStatus)
        .json({ error: authResult.errorMessage });
    }

    if (authResult.mode === 'duress') {
      return res.status(200).json({
        case: buildDecoyCasePayload(authResult.report.case_code),
      });
    }

    const { report } = authResult;
    const [messagesRes, evidenceRes, referralsRes, safetyPlanRes, auditRes] =
      await Promise.all([
        supabaseAdmin
          .from('report_messages')
          .select('id, sender_type, responder_id, message_body, is_read, created_at')
          .eq('report_id', report.id)
          .order('created_at', { ascending: true }),
        supabaseAdmin
          .from('evidence_files')
          .select(
            'id, storage_bucket_path, sha256_hash, encryption_iv, original_mime_type, file_size_bytes, created_at'
          )
          .eq('report_id', report.id)
          .order('created_at', { ascending: false }),
        supabaseAdmin
          .from('referrals')
          .select(
            'id, service_needed, status, sla_deadline, accepted_at, sla_breached, created_at, organizations!referrals_to_organization_id_fkey(name, org_type)'
          )
          .eq('report_id', report.id)
          .order('created_at', { ascending: false }),
        supabaseAdmin
          .from('safety_plans')
          .select('encrypted_payload, encryption_iv, updated_at')
          .eq('case_code', report.case_code)
          .maybeSingle(),
        supabaseAdmin
          .from('audit_logs')
          .select('id, action, target_table, created_at')
          .eq('target_id', report.id)
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

    for (const result of [
      messagesRes,
      evidenceRes,
      referralsRes,
      safetyPlanRes,
      auditRes,
    ]) {
      if (result.error) {
        return next(result.error);
      }
    }

    return res.status(200).json({
      case: {
        case_code: report.case_code,
        reporter_type: report.reporter_type,
        incident_type: report.incident_type,
        site_of_violence: report.site_of_violence,
        urgency_level: report.urgency_level,
        region: report.region,
        city: report.city,
        subcity: report.subcity,
        incident_timestamp: report.incident_timestamp,
        requires_pep_72h: report.requires_pep_72h,
        is_phone_monitored: report.is_phone_monitored,
        safe_contact_window: report.safe_contact_window,
        description_encrypted: report.description_encrypted,
        description_iv: report.description_iv,
        status: report.status,
        created_at: report.created_at,
        updated_at: report.updated_at,
        messages: await enrichMessagesWithAttribution(messagesRes.data || [], supabaseAdmin),
        evidence_files: evidenceRes.data || [],
        referrals: referralsRes.data || [],
        safety_plan: safetyPlanRes.data || null,
        audit_trail: auditRes.data || [],
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reports/:caseCode/messages
 * Two-way safe inbox message posted by the survivor/bystander after PIN auth.
 */
router.post('/reports/:caseCode/messages', strictAuthLimiter, async (req, res, next) => {
  try {
    const { pin, message_body } = req.body || {};
    const authResult = await authenticateCaseWithCoercion(req.params.caseCode, pin);

    if (authResult.errorStatus) {
      return res
        .status(authResult.errorStatus)
        .json({ error: authResult.errorMessage });
    }

    if (
      typeof message_body !== 'string' ||
      message_body.trim().length === 0 ||
      message_body.trim().length > 4000
    ) {
      return res.status(400).json({
        error: 'message_body must be a non-empty string up to 4000 characters.',
      });
    }

    if (authResult.mode === 'duress') {
      return res.status(201).json({
        message: {
          id: '00000000-0000-4000-8000-000000000000',
          sender_type: 'survivor',
          message_body: message_body.trim(),
          is_read: false,
          created_at: new Date().toISOString(),
        },
      });
    }

    const { data, error } = await supabaseAdmin
      .from('report_messages')
      .insert({
        report_id: authResult.report.id,
        sender_type: 'survivor',
        responder_id: null,
        message_body: encryptField(message_body.trim(), authResult.report.case_code),
      })
      .select('id, sender_type, message_body, is_read, created_at')
      .single();

    if (error) {
      return next(error);
    }

    return res.status(201).json({
      message: {
        ...data,
        message_body: decryptField(data.message_body, authResult.report.case_code),
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reports/:caseCode/evidence
 * Registers zero-knowledge client-encrypted evidence metadata and SHA-256 hash.
 */
router.post('/reports/:caseCode/evidence', strictAuthLimiter, async (req, res, next) => {
  try {
    const {
      pin,
      storage_bucket_path,
      sha256_hash,
      encryption_iv,
      original_mime_type,
      file_size_bytes,
    } = req.body || {};

    const authResult = await authenticateCaseWithCoercion(req.params.caseCode, pin);
    if (authResult.errorStatus) {
      return res
        .status(authResult.errorStatus)
        .json({ error: authResult.errorMessage });
    }
    if (authResult.mode !== 'primary') {
      return res.status(401).json({ error: 'Invalid case code or PIN' });
    }

    if (typeof storage_bucket_path !== 'string' || !storage_bucket_path.trim()) {
      return res.status(400).json({ error: 'storage_bucket_path is required.' });
    }
    if (typeof sha256_hash !== 'string' || !SHA256_REGEX.test(sha256_hash.trim())) {
      return res.status(400).json({
        error: 'sha256_hash must be a valid 64-character hexadecimal string.',
      });
    }
    if (typeof encryption_iv !== 'string' || !encryption_iv.trim()) {
      return res.status(400).json({ error: 'encryption_iv is required.' });
    }
    if (typeof original_mime_type !== 'string' || !original_mime_type.trim()) {
      return res.status(400).json({ error: 'original_mime_type is required.' });
    }
    if (!Number.isInteger(file_size_bytes) || file_size_bytes <= 0) {
      return res.status(400).json({
        error: 'file_size_bytes must be a positive integer.',
      });
    }

    const { data, error } = await supabaseAdmin
      .from('evidence_files')
      .insert({
        report_id: authResult.report.id,
        storage_bucket_path: storage_bucket_path.trim(),
        sha256_hash: sha256_hash.trim().toLowerCase(),
        encryption_iv: encryption_iv.trim(),
        original_mime_type: original_mime_type.trim(),
        file_size_bytes,
      })
      .select(
        'id, storage_bucket_path, sha256_hash, encryption_iv, original_mime_type, file_size_bytes, created_at'
      )
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({
          error: 'Evidence file path has already been registered.',
        });
      }
      return next(error);
    }

    return res.status(201).json({ evidence: data });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/reports/:caseCode/safety-plan
 * Upserts encrypted personal safety plan backup for the authenticated case.
 */
router.put('/reports/:caseCode/safety-plan', strictAuthLimiter, async (req, res, next) => {
  try {
    const { pin, encrypted_payload, encryption_iv } = req.body || {};
    const authResult = await authenticateCaseWithCoercion(req.params.caseCode, pin);

    if (authResult.errorStatus) {
      return res
        .status(authResult.errorStatus)
        .json({ error: authResult.errorMessage });
    }
    if (authResult.mode !== 'primary') {
      return res.status(401).json({ error: 'Invalid case code or PIN' });
    }

    if (typeof encrypted_payload !== 'string' || !encrypted_payload.trim()) {
      return res.status(400).json({ error: 'encrypted_payload is required.' });
    }
    if (typeof encryption_iv !== 'string' || !encryption_iv.trim()) {
      return res.status(400).json({ error: 'encryption_iv is required.' });
    }

    const { data, error } = await supabaseAdmin
      .from('safety_plans')
      .upsert(
        {
          case_code: authResult.report.case_code,
          encrypted_payload: encryptField(
            encrypted_payload.trim(),
            authResult.report.case_code
          ),
          encryption_iv: encryption_iv.trim(),
        },
        { onConflict: 'case_code' }
      )
      .select('updated_at')
      .single();

    if (error) {
      return next(error);
    }

    return res.status(200).json({
      saved: true,
      updated_at: data.updated_at,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reports/:caseCode/safety-plan/unlock
 * Unlocks encrypted safety plan on primary PIN or returns empty plan on duress PIN.
 */
router.post(
  '/reports/:caseCode/safety-plan/unlock',
  strictAuthLimiter,
  async (req, res, next) => {
    try {
      const { pin } = req.body || {};
      const authResult = await authenticateCaseWithCoercion(req.params.caseCode, pin);

      if (authResult.errorStatus) {
        return res
          .status(authResult.errorStatus)
          .json({ error: authResult.errorMessage });
      }

      if (authResult.mode === 'duress') {
        return res.status(200).json({
          encrypted_payload: null,
          encryption_iv: null,
        });
      }

      const { data, error } = await supabaseAdmin
        .from('safety_plans')
        .select('encrypted_payload, encryption_iv, updated_at')
        .eq('case_code', authResult.report.case_code)
        .maybeSingle();

      if (error) {
        return next(error);
      }

      if (!data) {
        return res.status(200).json({
          encrypted_payload: null,
          encryption_iv: null,
          updated_at: null,
        });
      }

      return res.status(200).json({
        ...data,
        encrypted_payload: decryptField(
          data.encrypted_payload,
          authResult.report.case_code
        ),
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
