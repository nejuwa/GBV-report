import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { app } from '../src/index.js';
import { supabaseAdmin } from '../src/config/supabase.js';

let server;
let baseUrl;
const createdCaseCodes = [];

describe('Phase 4 — Side A Public Support, Clinical Triage & Zero-Login Survivor APIs', () => {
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

  it('GET /api/resources filters Ethiopian One-Stop Centers and returns national hotlines + unlisted city fallback', async () => {
    const res = await fetch(
      `${baseUrl}/api/resources?category=one_stop_center&pep_kits_in_stock=true&region=Addis%20Ababa`
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.count, body.resources.length);
    assert.ok(Array.isArray(body.resources));
    assert.ok(
      body.resources.length >= 4,
      `Expected >= 4 Addis Ababa OSCs with PEP kits, got ${body.resources.length}`
    );
    for (const item of body.resources) {
      assert.equal(item.category, 'one_stop_center');
      assert.equal(item.organizations?.pep_kits_in_stock, true);
    }

    assert.ok(Array.isArray(body.national_hotlines));
    const hotlinePhones = body.national_hotlines.map((h) => h.phone_primary);
    for (const expectedPhone of ['7711', '991', '907', '952']) {
      assert.ok(
        hotlinePhones.includes(expectedPhone),
        `Expected national_hotlines to include ${expectedPhone}`
      );
    }
    assert.deepEqual(body.fallback_facilities, []);

    const unlistedRes = await fetch(`${baseUrl}/api/resources?city=Shashamane`);
    assert.equal(unlistedRes.status, 200);
    const unlistedBody = await unlistedRes.json();
    assert.equal(unlistedBody.count, 0);
    assert.ok(Array.isArray(unlistedBody.national_hotlines));
    assert.ok(unlistedBody.national_hotlines.length >= 4);
    assert.ok(Array.isArray(unlistedBody.fallback_facilities));
    assert.ok(
      unlistedBody.fallback_facilities.length >= 1 &&
        unlistedBody.fallback_facilities.length <= 5,
      `Expected 1-5 fallback facilities, got ${unlistedBody.fallback_facilities.length}`
    );
    for (const fallback of unlistedBody.fallback_facilities) {
      assert.equal(fallback.is_verified_partner, true);
      assert.equal(fallback.source, 'gasha_verified_directory_fallback');
      assert.ok(['one_stop_center', 'justice_policing'].includes(fallback.category));
      assert.equal('organization_id' in fallback, false);
    }
  });

  it('GET /api/legal-rights returns all 7 bilingual Ethiopian legal & policy guides', async () => {
    const res = await fetch(`${baseUrl}/api/legal-rights`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.guides));
    assert.ok(body.guides.length >= 7, `Expected >= 7 guides, got ${body.guides.length}`);

    const amRes = await fetch(`${baseUrl}/api/legal-rights?framework_level=constitutional&lang=am`);
    assert.equal(amRes.status, 200);
    const amBody = await amRes.json();
    assert.ok(amBody.guides.length >= 1);
    assert.ok(amBody.guides[0].title_am);
    assert.equal(amBody.guides[0].title_en, undefined);
  });

  it('POST /api/triage/evaluate flags 72h sexual violence and returns matched OSCs', async () => {
    const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
    const res = await fetch(`${baseUrl}/api/triage/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incident_type: 'sexual_violence',
        incident_timestamp: fourHoursAgo,
        urgency_level: 'medium',
        is_phone_monitored: true,
        region: 'Addis Ababa',
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.triage.requires_pep_72h, true);
    assert.equal(body.triage.effective_urgency, 'critical');
    assert.equal(body.triage.clinical_alert, 'URGENT_PEP_WINDOW_ACTIVE');
    assert.ok(body.recommended_resources.length >= 4);
  });

  it('POST /api/reports rejects invalid PINs and creates a zero-login 72h PEP report', async () => {
    const badRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_type: 'survivor',
        incident_type: 'sexual_violence',
        site_of_violence: 'private_space',
        urgency_level: 'medium',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        description_encrypted: 'aes256gcm:ciphertext',
        pin: '12',
      }),
    });
    assert.equal(badRes.status, 400);

    const fiveHoursAgo = new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString();
    const res = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_type: 'survivor',
        incident_type: 'sexual_violence',
        site_of_violence: 'private_space',
        urgency_level: 'medium',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        subcity: 'Kirkos',
        incident_timestamp: fiveHoursAgo,
        is_phone_monitored: true,
        safe_contact_window: 'In-app inbox only',
        description_encrypted: 'cipher-payload-v1',
        description_iv: 'iv-base64-demo',
        pin: '2580',
      }),
    });

    assert.equal(res.status, 201);
    const created = await res.json();
    assert.match(created.case_code, /^GSH-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    createdCaseCodes.push(created.case_code);

    assert.equal(created.status, 'new');
    assert.equal(created.requires_pep_72h, true);
    assert.equal(
      created.urgency_level ?? created.effective_urgency ?? created.report?.urgency_level,
      'critical'
    );
    assert.equal(created.is_phone_monitored, true);
    assert.equal(created.clinical_alert, 'URGENT_PEP_WINDOW_ACTIVE');
    assert.equal('pin_hash' in created, false);
    assert.equal('pin' in created, false);

    // Wrong PIN returns uniform 401
    const wrongUnlock = await fetch(`${baseUrl}/api/reports/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '0000' }),
    });
    assert.equal(wrongUnlock.status, 401);

    // Coercion decoy mode returns benign closed stub
    const decoyRes = await fetch(`${baseUrl}/api/reports/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        case_code: created.case_code,
        pin: '9999',
        decoy_mode: true,
      }),
    });
    assert.equal(decoyRes.status, 200);
    const decoyBody = await decoyRes.json();
    assert.equal(decoyBody.case.status, 'closed');
    assert.deepEqual(decoyBody.case.messages, []);

    // Post survivor message
    const msgRes = await fetch(
      `${baseUrl}/api/reports/${created.case_code}/messages`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: '2580',
          message_body: 'I am safe right now; please reply only in this inbox.',
        }),
      }
    );
    assert.equal(msgRes.status, 201);
    const msgBody = await msgRes.json();
    assert.equal(msgBody.message.sender_type, 'survivor');

    // Register zero-knowledge encrypted evidence metadata
    const sha256 = crypto.createHash('sha256').update('encrypted-blob-bytes').digest('hex');
    const evRes = await fetch(
      `${baseUrl}/api/reports/${created.case_code}/evidence`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: '2580',
          storage_bucket_path: `vault/${created.case_code}/${Date.now()}-evidence.enc`,
          sha256_hash: sha256,
          encryption_iv: 'iv-evidence-123',
          original_mime_type: 'image/png',
          file_size_bytes: 24576,
        }),
      }
    );
    assert.equal(evRes.status, 201);
    const evBody = await evRes.json();
    assert.equal(evBody.evidence.sha256_hash, sha256);

    // Upsert encrypted safety plan backup
    const planRes = await fetch(
      `${baseUrl}/api/reports/${created.case_code}/safety-plan`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: '2580',
          encrypted_payload: 'encrypted-safety-plan-json',
          encryption_iv: 'iv-plan-456',
        }),
      }
    );
    assert.equal(planRes.status, 200);

    // Full PIN unlock returns case + message + evidence + safety plan without pin_hash
    const unlockRes = await fetch(`${baseUrl}/api/reports/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '2580' }),
    });
    assert.equal(unlockRes.status, 200);
    const unlocked = await unlockRes.json();
    assert.equal(unlocked.case.case_code, created.case_code);
    assert.equal('pin_hash' in unlocked.case, false);
    assert.equal(unlocked.case.messages.length, 1);
    assert.equal(unlocked.case.evidence_files.length, 1);
    assert.equal(unlocked.case.safety_plan.encrypted_payload, 'encrypted-safety-plan-json');
  });
});
