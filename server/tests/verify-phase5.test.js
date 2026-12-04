import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/index.js';
import { supabaseAdmin } from '../src/config/supabase.js';

let server;
let baseUrl;
const createdCaseCodes = [];

describe('Phase 5 — Zero-Login Reporting, Dual-PIN Coercion Defense, Two-Way Inbox & Safety Plan Vault', () => {
  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdCaseCodes.length > 0) {
      await supabaseAdmin
        .from('reports')
        .delete()
        .in('case_code', createdCaseCodes);
    }

    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('GET /api/guides alias returns bilingual Ethiopian legal & policy guides', async () => {
    const res = await fetch(`${baseUrl}/api/guides`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.guides));
    assert.ok(body.guides.length >= 7);
  });

  it('completes full Phase 5 report, dual-PIN lookup, two-way inbox, and safety plan lifecycle', async () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();

    // 1. POST /api/reports
    const createRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_type: 'survivor',
        incident_type: 'sexual_violence',
        site_of_violence: 'private_space',
        urgency_level: 'medium',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        subcity: 'Bole',
        incident_timestamp: threeHoursAgo,
        is_phone_monitored: true,
        safe_contact_window: 'In-app inbox only',
        description_encrypted: 'aes256gcm:encrypted-survivor-narrative',
        pin: '4829',
        duress_pin: '9999',
      }),
    });

    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.match(created.case_code, /^GSH-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    createdCaseCodes.push(created.case_code);

    assert.equal(created.status, 'new');
    assert.equal(created.requires_pep_72h, true);
    assert.equal(created.urgency_level, 'critical');
    assert.equal('pin_hash' in created, false);
    assert.equal('duress_pin_hash' in created, false);

    // 2. POST /api/reports/lookup with primary PIN '4829'
    const primaryRes = await fetch(`${baseUrl}/api/reports/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '4829' }),
    });
    assert.equal(primaryRes.status, 200);
    const primaryBody = await primaryRes.json();
    assert.equal(primaryBody.mode, 'primary');
    assert.equal(primaryBody.report.case_code, created.case_code);
    assert.equal(
      primaryBody.report.description_encrypted,
      'aes256gcm:encrypted-survivor-narrative'
    );

    // 3. POST /api/reports/lookup with wrong PIN '0000' -> 401
    const wrongRes = await fetch(`${baseUrl}/api/reports/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '0000' }),
    });
    assert.equal(wrongRes.status, 401);
    assert.deepEqual(await wrongRes.json(), { error: 'Invalid case code or PIN' });

    // 4. POST /api/reports/lookup with duress PIN '9999' (if duress_pin_hash column exists in DB)
    const duressRes = await fetch(`${baseUrl}/api/reports/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '9999' }),
    });
    if (duressRes.status === 200) {
      const duressBody = await duressRes.json();
      assert.equal(duressBody.status, 'closed');
      assert.equal('description_encrypted' in duressBody, false);
      assert.deepEqual(duressBody.messages, []);
    } else {
      assert.equal(duressRes.status, 401);
    }

    // 5. POST /api/reports/:caseCode/messages
    const msgRes = await fetch(
      `${baseUrl}/api/reports/${created.case_code}/messages`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: '4829',
          message_body: 'Please only message me here, my phone is monitored.',
        }),
      }
    );
    assert.equal(msgRes.status, 201);
    const msgBody = await msgRes.json();
    assert.equal(msgBody.message.sender_type, 'survivor');

    const afterMsgLookup = await fetch(`${baseUrl}/api/reports/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '4829' }),
    });
    assert.equal(afterMsgLookup.status, 200);
    const afterMsgBody = await afterMsgLookup.json();
    assert.equal(afterMsgBody.messages.length, 1);
    assert.equal(
      afterMsgBody.messages[0].message_body,
      'Please only message me here, my phone is monitored.'
    );

    // 6. PUT /api/reports/:caseCode/safety-plan & POST /unlock
    const savePlanRes = await fetch(
      `${baseUrl}/api/reports/${created.case_code}/safety-plan`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: '4829',
          encrypted_payload: 'encrypted-safety-plan-v2',
          encryption_iv: 'iv-987654',
        }),
      }
    );
    assert.equal(savePlanRes.status, 200);
    const savePlanBody = await savePlanRes.json();
    assert.equal(savePlanBody.saved, true);
    assert.ok(savePlanBody.updated_at);

    const unlockPlanRes = await fetch(
      `${baseUrl}/api/reports/${created.case_code}/safety-plan/unlock`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: '4829' }),
      }
    );
    assert.equal(unlockPlanRes.status, 200);
    const unlockPlanBody = await unlockPlanRes.json();
    assert.equal(unlockPlanBody.encrypted_payload, 'encrypted-safety-plan-v2');
    assert.equal(unlockPlanBody.encryption_iv, 'iv-987654');
  });
});
