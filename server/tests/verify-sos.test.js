import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/index.js';
import { supabaseAdmin } from '../src/config/supabase.js';

let server;
let baseUrl;
const createdTokens = [];

describe('Quick SOS Emergency Location Share & Direct Hotline Dispatch', () => {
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
    if (createdTokens.length > 0) {
      await supabaseAdmin
        .from('sos_beacons')
        .delete()
        .in('beacon_token', createdTokens);
    }

    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('GET /api/sos/quick-dial?city=Gondar returns national tel: hotlines and Gondar OSC numbers', async () => {
    const res = await fetch(`${baseUrl}/api/sos/quick-dial?city=Gondar`);
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.ok(Array.isArray(body.emergency_hotlines));
    const phones = body.emergency_hotlines.map((h) => h.phone);
    for (const expected of ['991', '907', '7711', '952']) {
      assert.ok(phones.includes(expected), `Missing hotline ${expected}`);
    }
    for (const h of body.emergency_hotlines) {
      assert.equal(h.tel_uri, `tel:${h.phone}`);
    }

    assert.ok(Array.isArray(body.one_stop_centers));
    for (const osc of body.one_stop_centers) {
      assert.equal(osc.category, 'one_stop_center');
      assert.ok(osc.tel_uri.startsWith('tel:'));
    }
  });

  it('POST /api/sos/beacon, GET /api/sos/beacon/:token, and DELETE /api/sos/beacon/:token complete lifecycle', async () => {
    // 1. Create beacon
    const createRes = await fetch(`${baseUrl}/api/sos/beacon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: 9.0192,
        longitude: 38.7525,
        accuracy_meters: 15,
        note: 'Near Bole Medhanialem, need urgent help',
        expires_in_minutes: 30,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.beacon_token);
    createdTokens.push(created.beacon_token);
    assert.equal(created.share_path, `/sos/${created.beacon_token}`);
    assert.deepEqual(created.emergency_hotlines, ['991', '907', '7711', '952']);

    // 2. Retrieve active beacon
    const getRes = await fetch(`${baseUrl}/api/sos/beacon/${created.beacon_token}`);
    assert.equal(getRes.status, 200);
    const beacon = await getRes.json();
    assert.equal(beacon.latitude, 9.0192);
    assert.equal(beacon.longitude, 38.7525);
    assert.equal(beacon.accuracy_meters, 15);
    assert.equal(beacon.note, 'Near Bole Medhanialem, need urgent help');
    assert.deepEqual(beacon.emergency_hotlines, ['991', '907', '7711', '952']);

    // 3. Revoke / Wipe beacon
    const delRes = await fetch(`${baseUrl}/api/sos/beacon/${created.beacon_token}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    assert.deepEqual(await delRes.json(), { revoked: true });

    // 4. Subsequent GET returns 410
    const afterDelRes = await fetch(`${baseUrl}/api/sos/beacon/${created.beacon_token}`);
    assert.equal(afterDelRes.status, 410);
  });
});
