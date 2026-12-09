import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '../config/supabase.js';
import { generalApiLimiter, strictAuthLimiter } from '../middleware/rateLimiter.js';
import { requireResponderAuth, requireRoles } from '../middleware/responderAuth.js';
import { logResponderAudit } from '../utils/auditLogger.js';
import { encryptField, decryptField } from '../utils/fieldCrypto.js';
import {
  canResponderMessageCase,
  enrichMessagesWithAttribution,
  ROLE_LABELS,
} from '../utils/stakeholderAttribution.js';

const router = express.Router();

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

/**
 * POST /api/responder/login
 * Authenticates a verified responder via Supabase Auth and returns their JWT + responder profile.
 */
router.post('/login', strictAuthLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const authClient = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data, error } = await authClient.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data?.session?.access_token || !data?.user) {
      return res.status(401).json({ error: error?.message || 'Invalid email or password.' });
    }

    const { data: responder, error: respError } = await supabaseAdmin
      .from('responders')
      .select('id, full_name, role, organization_id, is_active, is_2fa_enabled, organizations(name)')
      .eq('auth_user_id', data.user.id)
      .maybeSingle();

    if (respError) {
      return next(respError);
    }
    if (!responder || responder.is_active === false) {
      return res.status(403).json({
        error: 'Account not provisioned or deactivated by Super Admin.',
      });
    }
    if (responder.is_2fa_enabled === false) {
      return res.status(403).json({
        error: '2FA verification required before portal access.',
      });
    }

    return res.status(200).json({
      token: data.session.access_token,
      access_token: data.session.access_token,
      responder: {
        id: responder.id,
        full_name: responder.full_name,
        email: data.user.email,
        role: responder.role,
        organization_id: responder.organization_id,
        organization_name: responder.organizations?.name || null,
        is_2fa_enabled: responder.is_2fa_enabled,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.use(generalApiLimiter, requireResponderAuth);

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
/**
 * GET /api/responder/organizations
 * Lists verified Ethiopian support organizations for referral dispatch and staff registration.
 */
router.get('/organizations', requireRoles(...CASE_RESPONDER_ROLES), async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('organizations')
      .select('id, name, org_type, region, city, contact_phone')
      .order('name', { ascending: true });

    if (error) {
      return next(error);
    }

    return res.status(200).json({ organizations: data || [] });
  } catch (err) {
    return next(err);
  }
});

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

    let beacons = [];
    try {
      beacons = await fetchActiveSosBeacons(reports.map((r) => r.case_code));
    } catch {
      beacons = [];
    }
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

    const queue = reports.map((report) => ({
      ...report,
      description_encrypted: decryptField(report.description_encrypted, report.case_code),
      safe_contact_window: decryptField(report.safe_contact_window, report.case_code),
      active_sos_beacons: beaconsByCase.get(report.case_code) || [],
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

      const [messagesRes, referralsRes, activeBeacons] = await Promise.all([
        supabaseAdmin
          .from('report_messages')
          .select('id, sender_type, responder_id, message_body, is_read, created_at')
          .eq('report_id', report.id)
          .order('created_at', { ascending: true }),
        supabaseAdmin
          .from('referrals')
          .select(
            'id, service_needed, urgency_notes, status, sla_deadline, accepted_at, sla_breached, created_at, organizations!referrals_to_organization_id_fkey(id, name, org_type, region, city, contact_phone)'
          )
          .eq('report_id', report.id)
          .order('created_at', { ascending: false }),
        fetchActiveSosBeacons([report.case_code]),
      ]);

      if (messagesRes.error) {
        return next(messagesRes.error);
      }
      if (referralsRes.error) {
        return next(referralsRes.error);
      }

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

      const decryptedMessages = await enrichMessagesWithAttribution(
        (messagesRes.data || []).map((msg) => ({
          ...msg,
          message_body: decryptField(msg.message_body, report.case_code),
        })),
        supabaseAdmin
      );

      return res.status(200).json({
        report: decryptedReport,
        safety_lock: buildSafetyLock(decryptedReport),
        messages: decryptedMessages,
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

      const { data: report, error: findError } = await supabaseAdmin
        .from('reports')
        .select('id, case_code, consent_scope')
        .eq('case_code', caseCode)
        .maybeSingle();

      if (findError) {
        return next(findError);
      }
      if (!report) {
        return res.status(404).json({ error: 'Case not found' });
      }

      const { data: activeReferrals } = await supabaseAdmin
        .from('referrals')
        .select('to_organization_id, status')
        .eq('report_id', report.id);

      const permission = canResponderMessageCase(req.responder, report, activeReferrals || []);
      if (!permission.allowed) {
        return res.status(403).json({ error: permission.reason });
      }

      const { data: message, error: insertError } = await supabaseAdmin
        .from('report_messages')
        .insert({
          report_id: report.id,
          sender_type: 'responder',
          responder_id: req.responder.id,
          message_body: encryptField(message_body.trim(), report.case_code),
        })
        .select('id, sender_type, responder_id, message_body, is_read, created_at')
        .single();

      if (insertError) {
        return next(insertError);
      }

      await logResponderAudit({
        responderId: req.responder.id,
        action: 'SEND_RESPONDER_MESSAGE',
        targetTable: 'report_messages',
        targetId: message.id,
        metadata: {
          case_code: report.case_code,
          role: req.responder.role,
          organization_id: req.responder.organization_id || null,
        },
      });

      return res.status(201).json({
        message: {
          ...message,
          message_body: decryptField(message.message_body, report.case_code),
          sender_role: req.responder.role,
          sender_role_label: ROLE_LABELS[req.responder.role] || 'Verified Responder',
        },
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
      'medical_staff',
      'medical_officer',
      'legal_officer',
      'police_officer',
      'shelter_coordinator',
      'psychosocial_counselor',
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
      return res.status(400).json({ error: insertErr.message || 'Failed to create responder record.' });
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
