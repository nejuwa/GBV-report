import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { app } from '../src/index.js';
import { supabaseAdmin } from '../src/config/supabase.js';

const GANDHI_OSC_ORG_ID = '10000000-0000-4000-8000-000000000005';

let server;
let baseUrl;
let authUserId = null;
let responderId = null;
let accessToken = null;
let testCaseCode = null;

describe('Phase 6 — Side B Responder Portal API (Auth, 2FA, Queue, Safety Lock, 30m SLA & k-Anonymity)', () => {
  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    const email = `phase6-responder-${Date.now()}@gasha.test`;
    const password = `TestPass!${crypto.randomBytes(8).toString('hex')}`;

    const { data: createdUser, error: userErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    assert.equal(userErr, null, userErr?.message);
    authUserId = createdUser.user.id;

    const anonClient = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { data: sessionData, error: signInErr } =
      await anonClient.auth.signInWithPassword({ email, password });
    assert.equal(signInErr, null, signInErr?.message);
    accessToken = sessionData.session.access_token;

    const { data: responderRow, error: respErr } = await supabaseAdmin
      .from('responders')
      .insert({
        auth_user_id: authUserId,
        full_name: 'Dr. Tigist Tesfaye (Phase 6 Test)',
        role: 'medical_officer',
        organization_id: GANDHI_OSC_ORG_ID,
        is_2fa_enabled: false,
        is_active: true,
      })
      .select('id')
      .single();
    assert.equal(respErr, null, respErr?.message);
    responderId = responderRow.id;
  });

  after(async () => {
    if (testCaseCode) {
      await supabaseAdmin.from('reports').delete().eq('case_code', testCaseCode);
    }
    if (responderId) {
      await supabaseAdmin.from('responders').delete().eq('id', responderId);
    }
    if (authUserId) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
    }
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('rejects unauthenticated requests with 401 and non-2FA responders with 403', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/responder/queue`);
    assert.equal(unauthRes.status, 401);

    const no2faRes = await fetch(`${baseUrl}/api/responder/queue`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(no2faRes.status, 403);
    const no2faBody = await no2faRes.json();
    assert.match(no2faBody.error, /2FA/i);
  });

  it('completes Side B triage queue, safety lock, audit log, messaging, 30m SLA referral, and k-anonymized analytics', async () => {
    // Enable 2FA on responder profile
    const { error: enableErr } = await supabaseAdmin
      .from('responders')
      .update({ is_2fa_enabled: true })
      .eq('id', responderId);
    assert.equal(enableErr, null, enableErr?.message);

    // Create a monitored-phone 72h PEP report via Side A
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const reportRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_type: 'survivor',
        incident_type: 'sexual_violence',
        site_of_violence: 'private_space',
        urgency_level: 'medium',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        incident_timestamp: twoHoursAgo,
        is_phone_monitored: true,
        description_encrypted: 'aes256gcm:phase6-test-cipher',
        pin: '3141',
      }),
    });
    assert.equal(reportRes.status, 201);
    const createdReport = await reportRes.json();
    testCaseCode = createdReport.case_code;

    // 1. GET /api/responder/queue
    const queueRes = await fetch(`${baseUrl}/api/responder/queue`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(queueRes.status, 200);
    const queueBody = await queueRes.json();
    assert.ok(Array.isArray(queueBody.queue));
    assert.ok(queueBody.queue.length >= 1);
    assert.equal(queueBody.queue[0].requires_pep_72h, true);

    // 2. GET /api/responder/reports/:caseCode -> safety_lock + VIEW_CASE audit log
    const detailRes = await fetch(
      `${baseUrl}/api/responder/reports/${testCaseCode}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.safety_lock.phone_calls_blocked, true);
    assert.equal(detailBody.safety_lock.sms_blocked, true);
    assert.equal(detailBody.safety_lock.allowed_channel, 'in_app_silent_inbox');

    const { data: auditRows } = await supabaseAdmin
      .from('audit_logs')
      .select('action, target_id')
      .eq('responder_id', responderId)
      .eq('action', 'VIEW_CASE');
    assert.ok(auditRows.length >= 1, 'Expected VIEW_CASE audit log entry');

    // 3. POST /api/responder/reports/:caseCode/messages
    const msgRes = await fetch(
      `${baseUrl}/api/responder/reports/${testCaseCode}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message_body: 'Gandhi OSC clinician here. Please come for 72h PEP care.',
        }),
      }
    );
    assert.equal(msgRes.status, 201);

    // 4. POST /api/responder/reports/:caseCode/referrals (30-min SLA)
    const refRes = await fetch(
      `${baseUrl}/api/responder/reports/${testCaseCode}/referrals`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          to_organization_id: GANDHI_OSC_ORG_ID,
          service_needed: 'emergency_medical_pep',
          urgency_notes: '72-hour PEP window active',
        }),
      }
    );
    assert.equal(refRes.status, 201);
    const refBody = await refRes.json();
    assert.equal(refBody.referral.status, 'pending');
    assert.ok(refBody.referral.sla_deadline);

    // 5. GET /api/responder/analytics (k >= 10)
    const analyticsRes = await fetch(`${baseUrl}/api/responder/analytics`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(analyticsRes.status, 200);
    const analyticsBody = await analyticsRes.json();
    assert.equal(analyticsBody.k_anonymity_threshold, 10);
    for (const row of analyticsBody.aggregates) {
      assert.ok(row.total_cases >= 10);
    }
  });
});
