import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { app } from '../src/index.js';
import { supabaseAdmin } from '../src/config/supabase.js';
import { stripImageMetadata } from '../src/utils/exifSanitizer.js';
import { calculateHaversineKm } from '../src/utils/geoDistance.js';
import { runRetentionCleanup } from '../src/jobs/retentionCleanup.js';

const GANDHI_OSC_ORG_ID = '10000000-0000-4000-8000-000000000005';
const ZEWDITU_OSC_ORG_ID = '10000000-0000-4000-8000-000000000008';

let server;
let baseUrl;
const createdCaseCodes = [];
const createdAuthUserIds = [];
const createdResponderIds = [];
const createdBeaconTokens = [];

function buildSyntheticJpegWithExif() {
  const soi = Buffer.from([0xff, 0xd8]);
  const exifPayload = Buffer.from('Exif\0\0GPS:9.0192,38.7525', 'ascii');
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(exifPayload.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, exifPayload]);
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xff, 0xd9]);
  return Buffer.concat([soi, app1, sos]);
}

async function createTestResponder(role) {
  const email = `p65-${role}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}@gasha.test`;
  const password = `Pass!${crypto.randomBytes(8).toString('hex')}`;

  const { data: userData, error: userErr } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  assert.equal(userErr, null, userErr?.message);
  createdAuthUserIds.push(userData.user.id);

  const anon = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: signInData, error: signInErr } = await anon.auth.signInWithPassword({
    email,
    password,
  });
  assert.equal(signInErr, null, signInErr?.message);

  const { data: respRow, error: respErr } = await supabaseAdmin
    .from('responders')
    .insert({
      auth_user_id: userData.user.id,
      full_name: `Test ${role}`,
      role,
      organization_id: GANDHI_OSC_ORG_ID,
      is_2fa_enabled: true,
      is_active: true,
    })
    .select('id')
    .single();
  assert.equal(respErr, null, respErr?.message);
  createdResponderIds.push(respRow.id);

  return {
    responderId: respRow.id,
    token: signInData.session.access_token,
  };
}

describe('Phase 6.5 — Core Mission-Critical Backend Capabilities', () => {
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
    if (createdBeaconTokens.length > 0) {
      await supabaseAdmin.from('sos_beacons').delete().in('beacon_token', createdBeaconTokens);
    }
    if (createdCaseCodes.length > 0) {
      await supabaseAdmin.from('reports').delete().in('case_code', createdCaseCodes);
    }
    if (createdResponderIds.length > 0) {
      await supabaseAdmin.from('responders').delete().in('id', createdResponderIds);
    }
    for (const uid of createdAuthUserIds) {
      await supabaseAdmin.auth.admin.deleteUser(uid);
    }
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('strips EXIF GPS metadata from JPEG buffers in memory', () => {
    const dirtyJpeg = buildSyntheticJpegWithExif();
    assert.ok(dirtyJpeg.includes(Buffer.from('Exif')));
    const cleanJpeg = stripImageMetadata(dirtyJpeg, 'image/jpeg');
    assert.equal(cleanJpeg.includes(Buffer.from('Exif')), false);
    assert.equal(cleanJpeg[0], 0xff);
    assert.equal(cleanJpeg[1], 0xd8);
  });

  it('calculates accurate Haversine distance between Addis Ababa and Adama', () => {
    const km = calculateHaversineKm(9.0086, 38.7575, 8.5414, 39.2689);
    assert.ok(km > 70 && km < 85, `Expected ~76km, got ${km}`);
  });

  it('GET /api/resources/nearest ranks Adama OSC #1 for Adama coordinates and SOS beacon includes nearest_one_stop_center', async () => {
    const res = await fetch(`${baseUrl}/api/resources/nearest?lat=8.5400&lng=39.2700&limit=3`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.origin, { lat: 8.54, lng: 39.27 });
    assert.ok(Array.isArray(body.nearest_centers));
    assert.ok(body.nearest_centers.length >= 1);
    assert.ok(body.nearest_centers[0].name.includes('Adama'));
    assert.ok(body.nearest_centers[0].distance_km < 15);

    const sosRes = await fetch(`${baseUrl}/api/sos/beacon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: 8.54,
        longitude: 39.27,
        expires_in_minutes: 30,
      }),
    });
    assert.equal(sosRes.status, 201);
    const sosBody = await sosRes.json();
    createdBeaconTokens.push(sosBody.beacon_token);
    assert.ok(sosBody.nearest_one_stop_center);
    assert.ok(sosBody.nearest_one_stop_center.name.includes('Adama'));
  });

  it('supports offline idempotent deduplication, batch sync, evidence vault, case claiming, staff provisioning, SLA alerts, and retention cleanup', async () => {
    const superAdmin = await createTestResponder('super_admin');
    const caseWorker = await createTestResponder('case_worker');

    // 1. Offline idempotency on POST /api/reports
    const clientSubId = `offline-${crypto.randomUUID()}`;
    const reportPayload = {
      reporter_type: 'survivor',
      incident_type: 'sexual_violence',
      site_of_violence: 'private_space',
      urgency_level: 'medium',
      region: 'Addis Ababa',
      city: 'Addis Ababa',
      incident_timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      description_encrypted: 'aes256gcm:offline-sync-test',
      pin: '5511',
      client_submission_id: clientSubId,
    };

    const firstRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportPayload),
    });
    assert.equal(firstRes.status, 201);
    const firstBody = await firstRes.json();
    createdCaseCodes.push(firstBody.case_code);

    const dupRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportPayload),
    });
    assert.equal(dupRes.status, 200);
    const dupBody = await dupRes.json();
    assert.equal(dupBody.deduplicated, true);
    assert.equal(dupBody.case_code, firstBody.case_code);

    // 2. POST /api/sync/offline-batch
    const batchRes = await fetch(`${baseUrl}/api/sync/offline-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            type: 'report',
            client_submission_id: clientSubId,
            payload: reportPayload,
          },
          {
            type: 'safety_plan',
            client_submission_id: `plan-${crypto.randomUUID()}`,
            payload: {
              case_code: firstBody.case_code,
              pin: '5511',
              encrypted_payload: 'enc-plan-batch',
              encryption_iv: 'iv-batch-1',
            },
          },
        ],
      }),
    });
    assert.equal(batchRes.status, 200);
    const batchBody = await batchRes.json();
    assert.equal(batchBody.results[0].status, 'deduplicated');
    assert.equal(batchBody.results[1].status, 'created');

    // 3. Evidence upload & signed URL retrieval
    const form = new FormData();
    form.append('pin', '5511');
    form.append('file_category', 'photo');
    form.append(
      'file',
      new Blob([buildSyntheticJpegWithExif()], { type: 'image/jpeg' }),
      'injury.jpg'
    );

    const evUploadRes = await fetch(
      `${baseUrl}/api/reports/${firstBody.case_code}/evidence`,
      { method: 'POST', body: form }
    );
    assert.equal(evUploadRes.status, 201);
    const evUploadBody = await evUploadRes.json();
    assert.equal(evUploadBody.exif_stripped, true);
    assert.ok(evUploadBody.sha256_hash);

    const evGetRes = await fetch(
      `${baseUrl}/api/responder/reports/${firstBody.case_code}/evidence`,
      { headers: { Authorization: `Bearer ${caseWorker.token}` } }
    );
    assert.equal(evGetRes.status, 200);
    const evGetBody = await evGetRes.json();
    assert.equal(evGetBody.evidence.length, 1);
    assert.ok(evGetBody.evidence[0].signed_url);

    // 4. Case claiming (200 first, 409 second)
    const claim1 = await fetch(
      `${baseUrl}/api/responder/reports/${firstBody.case_code}/claim`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${caseWorker.token}` },
      }
    );
    assert.equal(claim1.status, 200);

    const claim2 = await fetch(
      `${baseUrl}/api/responder/reports/${firstBody.case_code}/claim`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${superAdmin.token}` },
      }
    );
    assert.equal(claim2.status, 409);

    // 5. Staff provisioning (super_admin)
    const staffEmail = `staff-${Date.now()}@gasha.test`;
    const staffRes = await fetch(`${baseUrl}/api/responder/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superAdmin.token}`,
      },
      body: JSON.stringify({
        email: staffEmail,
        password: `StaffPass!${crypto.randomBytes(6).toString('hex')}`,
        full_name: 'Provisioned Legal Officer',
        role: 'legal_officer',
        organization_id: GANDHI_OSC_ORG_ID,
      }),
    });
    assert.equal(staffRes.status, 201);
    const staffBody = await staffRes.json();
    createdResponderIds.push(staffBody.responder.id);
    createdAuthUserIds.push(staffBody.responder.auth_user_id);

    // 6. SLA alerts & escalation
    const { data: reportRow } = await supabaseAdmin
      .from('reports')
      .select('id')
      .eq('case_code', firstBody.case_code)
      .single();

    const { data: breachedRef } = await supabaseAdmin
      .from('referrals')
      .insert({
        report_id: reportRow.id,
        from_responder_id: caseWorker.responderId,
        to_organization_id: GANDHI_OSC_ORG_ID,
        service_needed: 'emergency_medical_pep',
        status: 'pending',
        sla_deadline: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      })
      .select('id')
      .single();

    const slaRes = await fetch(`${baseUrl}/api/responder/sla-alerts`, {
      headers: { Authorization: `Bearer ${superAdmin.token}` },
    });
    assert.equal(slaRes.status, 200);
    const slaBody = await slaRes.json();
    assert.ok(slaBody.sla_alerts.some((a) => a.id === breachedRef.id));

    const escRes = await fetch(
      `${baseUrl}/api/responder/referrals/${breachedRef.id}/escalate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdmin.token}`,
        },
        body: JSON.stringify({ escalated_to_organization_id: ZEWDITU_OSC_ORG_ID }),
      }
    );
    assert.equal(escRes.status, 200);

    // 7. Retention cleanup deletes expired sos_beacon
    const expiredToken = `expired-${crypto.randomBytes(8).toString('hex')}`;
    await supabaseAdmin.from('sos_beacons').insert({
      beacon_token: expiredToken,
      latitude: 9.0,
      longitude: 38.75,
      is_active: true,
      expires_at: new Date(Date.now() - 60 * 1000).toISOString(),
    });

    const cleanup = await runRetentionCleanup();
    assert.ok(cleanup.purgedBeacons >= 1);

    const { data: checkBeacon } = await supabaseAdmin
      .from('sos_beacons')
      .select('id')
      .eq('beacon_token', expiredToken)
      .maybeSingle();
    assert.equal(checkBeacon, null);
  });
});
