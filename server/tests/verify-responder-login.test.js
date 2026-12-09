import 'dotenv/config';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.js';

let server;
let baseUrl;

describe('Responder Login & Auth Verification', () => {
  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('rejects bad password with 401', async () => {
    const res = await fetch(`${baseUrl}/responder/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@gasha.et', password: 'WrongPassword!' }),
    });
    assert.equal(res.status, 401);
  });

  it('returns 200 + valid JWT for seeded super_admin and allows GET /responder/me', async () => {
    const loginRes = await fetch(`${baseUrl}/responder/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@gasha.et', password: 'GashaAdmin2026!' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.ok(loginBody.token);
    assert.equal(loginBody.responder.role, 'super_admin');

    const meRes = await fetch(`${baseUrl}/responder/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(meRes.status, 200);
  });
});
