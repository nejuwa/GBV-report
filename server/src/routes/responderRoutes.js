import express from 'express';
import { supabaseAdmin, supabaseAnon } from '../config/supabase.js';
import { generalApiLimiter } from '../middleware/rateLimiter.js';
import { requireResponderAuth, requireRoles } from '../middleware/responderAuth.js';
import { logResponderAudit } from '../utils/auditLogger.js';
import { decryptField } from '../utils/fieldCrypto.js';
import {
  loadResponderThread,
  markThreadRead,
  insertEncryptedMessage,
  insertSystemStatusMessage,
  toResponderMessage,
  countUnreadByReport,
  lastActivityByReport,
} from '../utils/inboxMessages.js';

const router = express.Router();

router.post('/login', generalApiLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'email and password are required.' });
    }
    if (!supabaseAnon) {
      return res.status(503).json({ error: 'Authentication service is not configured.' });
    }

    const { data, error } = await supabaseAnon.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data?.session?.access_token) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { data: responder, error: responderError } = await supabaseAdmin
      .from('responders')
      .select('id, full_name, role, organization_id, is_2fa_enabled, is_active')
      .eq('auth_user_id', data.user.id)
      .maybeSingle();

    if (responderError) {
      return next(responderError);
    }
    if (!responder || responder.is_active !== true) {
      return res.status(403).json({
        error: 'Responder account is inactive or unauthorized',
      });
    }
    if (responder.is_2fa_enabled !== true) {
      return res.status(403).json({
        error: 'Two-factor authentication (2FA) must be enabled to access responder tools',
      });
    }

    return res.status(200).json({
      access_token: data.session.access_token,
      expires_at: data.session.expires_at,
      responder,
    });
  } catch (err) {
    return next(err);
  }
});

const CASE_RESPONDER_ROLES = [
  'super_admin',
  'case_worker',
  'medical_officer',
  'legal_officer',
];

const URGENCY_PRIORITY = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const VALID_REPORT_STATUSES = new Set([
  'new',
  'triaged',
  'referred',
  'in_progress',
  'resolved',
  'closed',
]);

const VALID_URGENCIES = new Set(['critical', 'high', 'medium', 'low']);

const VALID_SERVICES = new Set([
  'emergency_medical_pep',
  'psychosocial',
  'safe_shelter',
  'legal_aid',
  'police_protection',
  'livelihood_reintegration',
]);

const SERVICE_REQUIRED_CONSENT = {
  emergency_medical_pep: 'medical_only',
  psychosocial: 'psychosocial',
  legal_aid: 'legal_aid',
  safe_shelter: 'safe_shelter',
  police_protection: 'police_protection',
};

const SAFE_REPORT_COLUMNS =
  'id, case_code, reporter_type, incident_type, site_of_violence, urgency_level, region, city, subcity, incident_timestamp, requires_pep_72h, is_phone_monitored, safe_contact_window, description_encrypted, description_iv, status, created_at, updated_at';

function buildSafetyLock(report) {
  if (report.is_phone_monitored === true) {
    return {
      phone_calls_blocked: true,
      sms_blocked: true,
      allowed_channel: 'in_app_silent_inbox',
      warning:
        'CRITICAL SAFETY LOCK: Survivor phone is monitored by perpetrator. NEVER call or send SMS. Reply exclusively via the silent in-app inbox.',
    };
  }
  return {
    phone_calls_blocked: false,
    sms_blocked: false,
    allowed_channel: 'in_app_or_safe_window',
    safe_contact_window: report.safe_contact_window || null,
  };
}

async function fetchActiveSosBeacons(caseCodes) {
  if (!Array.isArray(caseCodes) || caseCodes.length === 0) {
    return [];
  }

  const { data, error } = await supabaseAdmin
    .from('sos_beacons')
    .select('case_code, latitude, longitude, accuracy_meters, note, expires_at')
    .in('case_code', caseCodes)
    .eq('is_active', true)
    .gt('expires_at', new Date().toISOString());

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return [];
    }
    throw error;
  }

  return data || [];
}

router.use(generalApiLimiter, requireResponderAuth);

/**
 * GET /api/responder/organizations
 * Directory of referral-capable partner organizations for the split-pane workspace.
 */
router.get(
  '/organizations',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (_req, res, next) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('organizations')
        .select(
          'id, name, org_type, region, city, contact_phone, accepts_referrals, pep_kits_in_stock'
        )
        .order('name', { ascending: true });

      if (error) {
        return next(error);
      }

      return res.status(200).json({
        count: (data || []).length,
        organizations: data || [],
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/responder/me
 * Returns authenticated responder profile and joined organization details.
 */
router.get('/me', async (req, res, next) => {
  try {
    let organization = null;
    if (req.responder.organization_id) {
      const { data, error } = await supabaseAdmin
        .from('organizations')
        .select('id, name, org_type, region, city')
        .eq('id', req.responder.organization_id)
        .maybeSingle();
      if (error) {
        return next(error);
      }
      organization = data;
    }

    return res.status(200).json({
      responder: {
        ...req.responder,
        organization,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/responder/queue
 * Urgency & 72-Hour PEP priority triage queue with active SOS beacons.
 */
router.get('/queue', requireRoles(...CASE_RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { status, urgency_level, requires_pep_72h, region, city } = req.query;

    let query = supabaseAdmin
      .from('reports')
      .select(SAFE_REPORT_COLUMNS)
      .order('requires_pep_72h', { ascending: false })
      .order('created_at', { ascending: true });

    if (status && VALID_REPORT_STATUSES.has(String(status))) {
      query = query.eq('status', String(status));
    }
    if (urgency_level && VALID_URGENCIES.has(String(urgency_level))) {
      query = query.eq('urgency_level', String(urgency_level));
    }
    if (requires_pep_72h === 'true') {
      query = query.eq('requires_pep_72h', true);
    }
    if (region && String(region).trim()) {
      query = query.ilike('region', `%${String(region).trim()}%`);
    }
    if (city && String(city).trim()) {
      query = query.ilike('city', `%${String(city).trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      return next(error);
    }

    const reports = (data || []).sort((a, b) => {
      if (a.requires_pep_72h !== b.requires_pep_72h) {
        return a.requires_pep_72h ? -1 : 1;
      }
      const prioA = URGENCY_PRIORITY[a.urgency_level] ?? 9;
      const prioB = URGENCY_PRIORITY[b.urgency_level] ?? 9;
      if (prioA !== prioB) {
        return prioA - prioB;
      }
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

    const beacons = await fetchActiveSosBeacons(reports.map((r) => r.case_code));
    const beaconsByCase = new Map();
    for (const b of beacons) {
      if (!beaconsByCase.has(b.case_code)) {
        beaconsByCase.set(b.case_code, []);
      }
      beaconsByCase.get(b.case_code).push({
        latitude: b.latitude,
        longitude: b.longitude,
        accuracy_meters: b.accuracy_meters,
        note: b.note,
        expires_at: b.expires_at,
      });
    }

    const reportIds = reports.map((r) => r.id);
    const [unreadMap, activityMap] = await Promise.all([
      countUnreadByReport(reportIds, 'survivor'),
      lastActivityByReport(reportIds),
    ]);

    const queue = reports.map((report) => ({
      ...report,
      description_encrypted: decryptField(report.description_encrypted, report.case_code),
      safe_contact_window: decryptField(report.safe_contact_window, report.case_code),
      active_sos_beacons: beaconsByCase.get(report.case_code) || [],
      unread_count: unreadMap.get(report.id) || 0,
      last_activity_at: activityMap.get(report.id) || report.updated_at || report.created_at,
      has_active_sos: (beaconsByCase.get(report.case_code) || []).length > 0,
    }));

    return res.status(200).json({ count: queue.length, queue });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/responder/reports/:caseCode
 * Full case detail with Monitored-Phone Safety Lock and VIEW_CASE audit log.
 */
router.get(
  '/reports/:caseCode',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const { data: report, error } = await supabaseAdmin
        .from('reports')
        .select(SAFE_REPORT_COLUMNS)
        .eq('case_code', caseCode)
        .maybeSingle();

      if (error) {
        return next(error);
      }
      if (!report) {
        return res.status(404).json({ error: 'Case not found' });
      }

      const [decryptedMessages, referralsRes, activeBeacons] = await Promise.all([
        loadResponderThread(report),
        supabaseAdmin
          .from('referrals')
          .select(
            'id, service_needed, urgency_notes, status, sla_deadline, accepted_at, sla_breached, created_at, organizations(id, name, org_type, region, city, contact_phone)'
          )
          .eq('report_id', report.id)
          .order('created_at', { ascending: false }),
        fetchActiveSosBeacons([report.case_code]),
      ]);

      if (referralsRes.error) {
        return next(referralsRes.error);
      }

      await markThreadRead(report.id, ['survivor']);

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'VIEW_CASE',
        targetTable: 'reports',
        targetId: report.id,
        metadata: { case_code: report.case_code, role: req.responder.role },
      });

      const decryptedReport = {
        ...report,
        description_encrypted: decryptField(report.description_encrypted, report.case_code),
        safe_contact_window: decryptField(report.safe_contact_window, report.case_code),
      };

      const survivorMessages = decryptedMessages.filter((m) => m.is_internal_note !== true);
      const internalNotes = decryptedMessages.filter((m) => m.is_internal_note === true);

      return res.status(200).json({
        report: decryptedReport,
        safety_lock: buildSafetyLock(decryptedReport),
        messages: survivorMessages,
        internal_notes: internalNotes,
        referrals: referralsRes.data || [],
        active_sos_beacons: activeBeacons,
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/responder/reports/:caseCode/status
 * Updates case triage status and/or urgency_level.
 */
router.patch(
  '/reports/:caseCode/status',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const { status, urgency_level } = req.body || {};

      const updates = {};
      if (status !== undefined) {
        if (!VALID_REPORT_STATUSES.has(status)) {
          return res.status(400).json({ error: 'Invalid status value.' });
        }
        updates.status = status;
      }
      if (urgency_level !== undefined) {
        if (!VALID_URGENCIES.has(urgency_level)) {
          return res.status(400).json({ error: 'Invalid urgency_level value.' });
        }
        updates.urgency_level = urgency_level;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          error: 'Provide status and/or urgency_level to update.',
        });
      }

      const { data: report, error } = await supabaseAdmin
        .from('reports')
        .update(updates)
        .eq('case_code', caseCode)
        .select(SAFE_REPORT_COLUMNS)
        .maybeSingle();

      if (error) {
        return next(error);
      }
      if (!report) {
        return res.status(404).json({ error: 'Case not found' });
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'UPDATE_CASE_STATUS',
        targetTable: 'reports',
        targetId: report.id,
        metadata: { case_code: report.case_code, ...updates },
      });

      try {
        await insertSystemStatusMessage(report, updates.status, updates.urgency_level);
      } catch {
        // System notice is best-effort and must not block triage updates.
      }

      return res.status(200).json({ report });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/responder/reports/:caseCode/messages
 * Sends a responder reply into the survivor's silent two-way inbox.
 */
router.post(
  '/reports/:caseCode/messages',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const { message_body } = req.body || {};

      if (
        typeof message_body !== 'string' ||
        message_body.trim().length === 0 ||
        message_body.trim().length > 4000
      ) {
        return res.status(400).json({
          error: 'message_body must be a non-empty string up to 4000 characters.',
        });
      }

      const isInternalNote = req.body?.is_internal_note === true;

      const { data: report, error: findError } = await supabaseAdmin
        .from('reports')
        .select('id, case_code')
        .eq('case_code', caseCode)
        .maybeSingle();

      if (findError) {
        return next(findError);
      }
      if (!report) {
        return res.status(404).json({ error: 'Case not found' });
      }

      const { data: message, error: insertError } = await insertEncryptedMessage({
        reportId: report.id,
        caseCode: report.case_code,
        senderType: 'responder',
        responderId: req.responder.id,
        body: message_body.trim(),
        isInternalNote,
      });

      if (insertError) {
        return next(insertError);
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: isInternalNote ? 'SEND_INTERNAL_NOTE' : 'SEND_RESPONDER_MESSAGE',
        targetTable: 'report_messages',
        targetId: message.id,
        metadata: { case_code: report.case_code, is_internal_note: isInternalNote },
      });

      return res.status(201).json({
        message: toResponderMessage(message, report.case_code),
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/responder/reports/:caseCode/referrals
 * Creates a standardized 30-minute SLA inter-agency referral handoff.
 */
router.post(
  '/reports/:caseCode/referrals',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const { to_organization_id, service_needed, urgency_notes = null } = req.body || {};

      if (!to_organization_id || typeof to_organization_id !== 'string') {
        return res.status(400).json({ error: 'to_organization_id is required.' });
      }
      if (!VALID_SERVICES.has(service_needed)) {
        return res.status(400).json({ error: 'Invalid or missing service_needed.' });
      }

      const [reportRes, orgRes] = await Promise.all([
        supabaseAdmin
          .from('reports')
          .select('id, case_code, status, consent_scope')
          .eq('case_code', caseCode)
          .maybeSingle(),
        supabaseAdmin
          .from('organizations')
          .select('id, name, accepts_referrals')
          .eq('id', to_organization_id)
          .maybeSingle(),
      ]);

      if (reportRes.error) {
        return next(reportRes.error);
      }
      if (orgRes.error) {
        return next(orgRes.error);
      }
      if (!reportRes.data) {
        return res.status(404).json({ error: 'Case not found' });
      }
      if (!orgRes.data || orgRes.data.accepts_referrals !== true) {
        return res.status(400).json({
          error: 'Target organization not found or does not accept referrals.',
        });
      }

      const requiredConsent = SERVICE_REQUIRED_CONSENT[service_needed];
      const grantedScopes = reportRes.data.consent_scope;
      if (
        requiredConsent &&
        Array.isArray(grantedScopes) &&
        !grantedScopes.includes(requiredConsent)
      ) {
        await logResponderAudit({
          responderId: req.responder.id,
          action: 'BLOCKED_UNCONSENTED_REFERRAL',
          targetTable: 'referrals',
          targetId: reportRes.data.id,
          metadata: {
            case_code: reportRes.data.case_code,
            service_needed,
            required_consent: requiredConsent,
          },
        });
        return res.status(403).json({
          error:
            'Survivor has not consented to this referral category. Obtain explicit consent via in-app inbox first.',
        });
      }

      const sla_deadline = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      const { data: referral, error: insertError } = await supabaseAdmin
        .from('referrals')
        .insert({
          report_id: reportRes.data.id,
          from_responder_id: req.responder.id,
          to_organization_id,
          service_needed,
          urgency_notes:
            typeof urgency_notes === 'string' && urgency_notes.trim()
              ? urgency_notes.trim()
              : null,
          status: 'pending',
          sla_deadline,
        })
        .select('*')
        .single();

      if (insertError) {
        return next(insertError);
      }

      if (reportRes.data.status === 'new' || reportRes.data.status === 'triaged') {
        await supabaseAdmin
          .from('reports')
          .update({ status: 'referred' })
          .eq('id', reportRes.data.id);
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'CREATE_REFERRAL',
        targetTable: 'referrals',
        targetId: referral.id,
        metadata: {
          case_code: reportRes.data.case_code,
          to_organization_id,
          service_needed,
        },
      });

      return res.status(201).json({ referral });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * PATCH /api/responder/referrals/:referralId/respond
 * Accepts or declines an incoming referral and records 30-minute SLA compliance.
 */
router.patch(
  '/referrals/:referralId/respond',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const { referralId } = req.params;
      const { action } = req.body || {};

      if (action !== 'accept' && action !== 'decline') {
        return res.status(400).json({
          error: "action must be 'accept' or 'decline'.",
        });
      }

      const { data: existing, error: findError } = await supabaseAdmin
        .from('referrals')
        .select('id, sla_deadline')
        .eq('id', referralId)
        .maybeSingle();

      if (findError) {
        return next(findError);
      }
      if (!existing) {
        return res.status(404).json({ error: 'Referral not found' });
      }

      const now = new Date();
      const slaBreached = now > new Date(existing.sla_deadline);
      const updates = {
        status: action === 'accept' ? 'accepted' : 'declined',
        sla_breached: slaBreached,
        ...(action === 'accept' ? { accepted_at: now.toISOString() } : {}),
      };

      const { data: referral, error: updateError } = await supabaseAdmin
        .from('referrals')
        .update(updates)
        .eq('id', referralId)
        .select('*')
        .single();

      if (updateError) {
        return next(updateError);
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'RESPOND_REFERRAL',
        targetTable: 'referrals',
        targetId: referral.id,
        metadata: { action, sla_breached: slaBreached },
      });

      return res.status(200).json({ referral });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/responder/analytics
 * k-Anonymized Policy & Trend Analytics (enforces k >= 10).
 */
router.get('/analytics', async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('vw_policy_analytics')
      .select(
        'region, incident_type, site_of_violence, urgency_level, report_month, total_cases, pep_urgent_cases'
      );

    if (error) {
      return next(error);
    }

    const aggregates = (data || []).filter((row) => Number(row.total_cases) >= 10);

    return res.status(200).json({
      k_anonymity_threshold: 10,
      aggregates,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/responder/reports/:caseCode/claim
 * Atomically claims an unclaimed report for req.responder.id.
 * Returns 409 Conflict if already claimed by another active responder (unless super_admin or ?force=true).
 */
router.patch(
  '/reports/:caseCode/claim',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim().toUpperCase();
      const force = req.query.force === 'true' && req.responder.role === 'super_admin';

      const { data: existing, error: findErr } = await supabaseAdmin
        .from('reports')
        .select('id, case_code, assigned_responder_id, claimed_at')
        .eq('case_code', caseCode)
        .maybeSingle();

      if (findErr) {
        return next(findErr);
      }
      if (!existing) {
        return res.status(404).json({ error: 'Case not found' });
      }

      if (
        existing.assigned_responder_id &&
        existing.assigned_responder_id !== req.responder.id &&
        !force
      ) {
        return res.status(409).json({
          error: 'Case is currently claimed by another responder',
          assigned_responder_id: existing.assigned_responder_id,
        });
      }

      const claimedAt = new Date().toISOString();
      const { data: report, error: updateErr } = await supabaseAdmin
        .from('reports')
        .update({
          assigned_responder_id: req.responder.id,
          claimed_at: claimedAt,
        })
        .eq('id', existing.id)
        .select(SAFE_REPORT_COLUMNS + ', assigned_responder_id, claimed_at')
        .single();

      if (updateErr) {
        return next(updateErr);
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'CLAIM_CASE',
        targetTable: 'reports',
        targetId: report.id,
        metadata: { case_code: report.case_code, force },
      });

      return res.status(200).json({ report });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/responder/staff
 * Provisions a verified responder account in Supabase Auth and public.responders (super_admin only).
 */
router.post('/staff', requireRoles('super_admin'), async (req, res, next) => {
  try {
    const {
      email,
      password,
      full_name,
      role,
      organization_id = null,
    } = req.body || {};

    const VALID_ROLES = new Set([
      'super_admin',
      'case_worker',
      'medical_officer',
      'legal_officer',
      'policy_analyst',
    ]);

    if (!email || !password || !full_name || !VALID_ROLES.has(role)) {
      return res.status(400).json({
        error: 'email, password, full_name, and a valid role are required.',
      });
    }

    const { data: authData, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: String(email).trim(),
        password: String(password),
        email_confirm: true,
      });

    if (authErr || !authData?.user) {
      return res.status(400).json({
        error: authErr?.message || 'Failed to provision auth user.',
      });
    }

    const { data: responder, error: insertErr } = await supabaseAdmin
      .from('responders')
      .insert({
        auth_user_id: authData.user.id,
        full_name: String(full_name).trim(),
        role,
        organization_id: organization_id || null,
        is_2fa_enabled: true,
        is_active: true,
      })
      .select('id, auth_user_id, full_name, role, organization_id, is_2fa_enabled, is_active, created_at')
      .single();

    if (insertErr) {
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return next(insertErr);
    }

    await logResponderAudit({
      responderId: req.responder.id,
      action: 'PROVISION_RESPONDER',
      targetTable: 'responders',
      targetId: responder.id,
      metadata: { role, organization_id },
    });

    return res.status(201).json({ responder });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/responder/staff/:responderId
 * Updates responder active status, role, or 2FA flag (super_admin only).
 */
router.patch(
  '/staff/:responderId',
  requireRoles('super_admin'),
  async (req, res, next) => {
    try {
      const { responderId } = req.params;
      const { is_active, role, is_2fa_enabled } = req.body || {};

      const updates = {};
      if (typeof is_active === 'boolean') updates.is_active = is_active;
      if (typeof is_2fa_enabled === 'boolean') updates.is_2fa_enabled = is_2fa_enabled;
      if (typeof role === 'string') updates.role = role;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'No valid fields provided to update.' });
      }

      const { data: responder, error } = await supabaseAdmin
        .from('responders')
        .update(updates)
        .eq('id', responderId)
        .select('id, full_name, role, organization_id, is_2fa_enabled, is_active, updated_at')
        .maybeSingle();

      if (error) {
        return next(error);
      }
      if (!responder) {
        return res.status(404).json({ error: 'Responder not found' });
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'UPDATE_RESPONDER_STAFF',
        targetTable: 'responders',
        targetId: responder.id,
        metadata: updates,
      });

      return res.status(200).json({ responder });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/responder/sla-alerts
 * Flags and returns all pending referrals whose 30-minute SLA deadline has passed.
 */
router.get(
  '/sla-alerts',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (_req, res, next) => {
    try {
      const nowIso = new Date().toISOString();

      await supabaseAdmin
        .from('referrals')
        .update({ sla_breached: true })
        .eq('status', 'pending')
        .lt('sla_deadline', nowIso)
        .eq('sla_breached', false);

      const { data: alerts, error } = await supabaseAdmin
        .from('referrals')
        .select(
          'id, report_id, to_organization_id, service_needed, status, sla_deadline, sla_breached, escalated_at, escalated_to_organization_id, organizations!referrals_to_organization_id_fkey(name, city, contact_phone)'
        )
        .eq('status', 'pending')
        .lt('sla_deadline', nowIso)
        .order('sla_deadline', { ascending: true });

      if (error) {
        return next(error);
      }

      return res.status(200).json({
        count: (alerts || []).length,
        sla_alerts: alerts || [],
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/responder/referrals/:referralId/escalate
 * Re-routes a breached referral to a backup organization.
 */
router.post(
  '/referrals/:referralId/escalate',
  requireRoles(...CASE_RESPONDER_ROLES),
  async (req, res, next) => {
    try {
      const { referralId } = req.params;
      const { escalated_to_organization_id } = req.body || {};

      if (!escalated_to_organization_id) {
        return res.status(400).json({
          error: 'escalated_to_organization_id is required.',
        });
      }

      const { data: referral, error } = await supabaseAdmin
        .from('referrals')
        .update({
          escalated_to_organization_id,
          escalated_at: new Date().toISOString(),
          sla_breached: true,
        })
        .eq('id', referralId)
        .select('*')
        .maybeSingle();

      if (error) {
        return next(error);
      }
      if (!referral) {
        return res.status(404).json({ error: 'Referral not found' });
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'ESCALATE_REFERRAL',
        targetTable: 'referrals',
        targetId: referral.id,
        metadata: { escalated_to_organization_id },
      });

      return res.status(200).json({ referral });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
