import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { app } from '../src/index.js';
import { supabaseAdmin } from '../src/config/supabase.js';
import {
  encryptField,
  decryptField,
  encryptBuffer,
  decryptBuffer,
} from '../src/utils/fieldCrypto.js';
import {
  createEncryptedBackup,
  verifyEncryptedBackup,
} from '../scripts/backup-and-restore.js';

const GANDHI_OSC_ORG_ID = '10000000-0000-4000-8000-000000000005';

let server;
let baseUrl;
const createdCaseCodes = [];
const createdStoragePaths = [];
let authUserId = null;
let responderId = null;
let responderToken = null;
const tempBackupPath = path.resolve('backups/test-phase6-6-backup.enc');

function buildSyntheticJpegWithExif() {
  const soi = Buffer.from([0xff, 0xd8]);
  const exifPayload = Buffer.from('Exif\0\0GPS:9.0192,38.7525', 'ascii');
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(exifPayload.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, exifPayload]);
  const sos = Buffer.from([
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xff, 0xd9,
  ]);
  return Buffer.concat([soi, app1, sos]);
}

describe('Phase 6.6 — AES-256-GCM Encryption at Rest, Binary Stream, Deep Health & Encrypted Backup', () => {
  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    const email = `p66-resp-${Date.now()}@gasha.test`;
    const password = `Pass!${crypto.randomBytes(8).toString('hex')}`;
    const { data: userData, error: userErr } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    assert.equal(userErr, null, userErr?.message);
    authUserId = userData.user.id;

    const anon = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: signInData, error: signInErr } = await anon.auth.signInWithPassword({
      email,
      password,
    });
    assert.equal(signInErr, null, signInErr?.message);
    responderToken = signInData.session.access_token;

    const { data: respRow, error: respErr } = await supabaseAdmin
      .from('responders')
      .insert({
        auth_user_id: authUserId,
        full_name: 'Phase 6.6 Test Responder',
        role: 'case_worker',
        organization_id: GANDHI_OSC_ORG_ID,
        is_2fa_enabled: true,
        is_active: true,
      })
      .select('id')
      .single();
    assert.equal(respErr, null, respErr?.message);
    responderId = respRow.id;
  });

  after(async () => {
    await fs.rm(tempBackupPath, { force: true }).catch(() => {});
    if (createdStoragePaths.length > 0) {
      await supabaseAdmin.storage.from('case-evidence').remove(createdStoragePaths);
    }
    if (createdCaseCodes.length > 0) {
      await supabaseAdmin.from('reports').delete().in('case_code', createdCaseCodes);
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

  it('produces unique IVs per encryption and rejects tampering or wrong AAD', () => {
    const plaintext = 'Confidential survivor testimony';
    const enc1 = encryptField(plaintext, 'GSH-1111-2222');
    const enc2 = encryptField(plaintext, 'GSH-1111-2222');

    assert.ok(enc1.startsWith('v1:k1:'));
    assert.notEqual(enc1, enc2, 'Each encryption must use a fresh 12-byte IV');
    assert.equal(decryptField(enc1, 'GSH-1111-2222'), plaintext);
    assert.equal(decryptField(enc2, 'GSH-1111-2222'), plaintext);

    // Wrong AAD must throw
    assert.throws(() => decryptField(enc1, 'GSH-9999-8888'));

    // Tampered ciphertext must throw
    const parts = enc1.split(':');
    const flippedCt = Buffer.from(parts[4], 'base64');
    flippedCt[0] ^= 0xff;
    parts[4] = flippedCt.toString('base64');
    assert.throws(() => decryptField(parts.join(':'), 'GSH-1111-2222'));

    // Binary buffer encryption/decryption
    const raw = Buffer.from('binary-evidence-bytes');
    const encBuf = encryptBuffer(raw, 'GSH-1111-2222');
    assert.equal(encBuf.subarray(0, 4).toString('ascii'), 'GSH1');
    assert.deepEqual(decryptBuffer(encBuf, 'GSH-1111-2222'), raw);
    assert.throws(() => decryptBuffer(encBuf, 'GSH-WRONG-AAD1'));
  });

  it('encrypts report text at rest in Supabase and decrypts on lookup; encrypts evidence in Storage and streams decrypted', async () => {
    const secretNarrative = 'Survivor reported physical assault in Bole subcity.';
    const createRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reporter_type: 'survivor',
        incident_type: 'physical_violence',
        site_of_violence: 'private_space',
        urgency_level: 'high',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        safe_contact_window: 'Weekdays 10am-12pm',
        description_encrypted: secretNarrative,
        pin: '7391',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    createdCaseCodes.push(created.case_code);

    // Query Supabase directly to verify ciphertext at rest
    const { data: rawDbRow } = await supabaseAdmin
      .from('reports')
      .select('description_encrypted, safe_contact_window')
      .eq('case_code', created.case_code)
      .single();

    assert.ok(rawDbRow.description_encrypted.startsWith('v1:k1:'));
    assert.equal(rawDbRow.description_encrypted.includes(secretNarrative), false);
    assert.ok(rawDbRow.safe_contact_window.startsWith('v1:k1:'));

    // Lookup decrypts cleanly
    const lookupRes = await fetch(`${baseUrl}/api/reports/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_code: created.case_code, pin: '7391' }),
    });
    assert.equal(lookupRes.status, 200);
    const lookupBody = await lookupRes.json();
    assert.equal(lookupBody.report.description_encrypted, secretNarrative);
    assert.equal(lookupBody.report.safe_contact_window, 'Weekdays 10am-12pm');

    // Upload synthetic JPEG evidence -> stored with 'GSH1' header in Supabase Storage
    const form = new FormData();
    form.append('pin', '7391');
    form.append('file_category', 'photo');
    form.append(
      'file',
      new Blob([buildSyntheticJpegWithExif()], { type: 'image/jpeg' }),
      'evidence.jpg'
    );

    const evRes = await fetch(`${baseUrl}/api/reports/${created.case_code}/evidence`, {
      method: 'POST',
      body: form,
    });
    assert.equal(evRes.status, 201);
    const evBody = await evRes.json();

    const { data: evRow } = await supabaseAdmin
      .from('case_evidence')
      .select('id, storage_path')
      .eq('id', evBody.evidence_id)
      .single();
    createdStoragePaths.push(evRow.storage_path);

    const { data: rawBlob } = await supabaseAdmin.storage
      .from('case-evidence')
      .download(evRow.storage_path);
    const rawStoredBytes = Buffer.from(await rawBlob.arrayBuffer());
    assert.equal(rawStoredBytes.subarray(0, 4).toString('ascii'), 'GSH1');

    // Stream decrypted evidence to authorized responder
    const streamRes = await fetch(
      `${baseUrl}/api/responder/reports/${created.case_code}/evidence/${evBody.evidence_id}/stream`,
      { headers: { Authorization: `Bearer ${responderToken}` } }
    );
    assert.equal(streamRes.status, 200);
    assert.equal(streamRes.headers.get('content-type'), 'image/jpeg');
    assert.match(streamRes.headers.get('cache-control'), /no-store/);
    const streamedBytes = Buffer.from(await streamRes.arrayBuffer());
    assert.equal(streamedBytes[0], 0xff);
    assert.equal(streamedBytes[1], 0xd8);
    assert.equal(streamedBytes.includes(Buffer.from('Exif')), false);
  });

  it('GET /api/health returns 200 healthy with encryption_ready, database_ready, storage_ready', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'healthy');
    assert.equal(body.checks.encryption_ready, true);
    assert.equal(body.checks.database_ready, true);
    assert.equal(body.checks.storage_ready, true);
  });

  it('creates and verifies an encrypted .enc disaster-recovery backup', async () => {
    const backupResult = await createEncryptedBackup(tempBackupPath);
    assert.ok(backupResult.checksum_sha256);

    const rawFile = await fs.readFile(tempBackupPath, 'utf8');
    assert.equal(rawFile.includes('Gandhi Memorial'), false);

    const verified = await verifyEncryptedBackup(tempBackupPath);
    assert.ok(verified.exported_at);
    assert.ok(verified.row_counts.organizations >= 1);
  });
});
