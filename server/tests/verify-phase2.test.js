import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { app } from '../src/index.js';
import { privacyGuard } from '../src/middleware/privacyGuard.js';

let server;
let baseUrl;

describe('Phase 2 — Express Server Core, Privacy Guard, Rate Limiting & Health Check', () => {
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
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('GET /api/health returns 200 ok with db connected and RateLimit-Limit header', async () => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: {
        'X-Forwarded-For': '196.188.1.1',
        'User-Agent': 'TestBrowser/1.0',
      },
    });

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'gasha-api');
    assert.equal(body.db, 'connected');
    assert.ok(!Number.isNaN(Date.parse(body.timestamp)), 'timestamp must be valid ISO-8601');

    const rateLimitHeader = response.headers.get('ratelimit-limit');
    assert.ok(rateLimitHeader, 'Expected RateLimit-Limit header to be present');
    assert.equal(Number(rateLimitHeader), 120);
  });

  it('returns 404 JSON error for unknown endpoints', async () => {
    const response = await fetch(`${baseUrl}/api/non-existent`);
    assert.equal(response.status, 404);
    const body = await response.json();
    assert.deepEqual(body, { error: 'Endpoint not found' });
  });

  it('privacyGuard strips x-forwarded-for, user-agent, and proxy headers from req.headers', () => {
    const mockReq = {
      method: 'GET',
      originalUrl: '/api/health?token=secret',
      headers: {
        'x-forwarded-for': '196.188.1.1',
        'x-real-ip': '196.188.1.1',
        'cf-connecting-ip': '196.188.1.1',
        'true-client-ip': '196.188.1.1',
        'x-client-ip': '196.188.1.1',
        forwarded: 'for=196.188.1.1',
        'user-agent': 'TestBrowser/1.0',
        accept: 'application/json',
      },
    };
    const mockRes = new EventEmitter();
    mockRes.statusCode = 200;

    let nextCalled = false;
    privacyGuard(mockReq, mockRes, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(mockReq.headers['x-forwarded-for'], undefined);
    assert.equal(mockReq.headers['x-real-ip'], undefined);
    assert.equal(mockReq.headers['cf-connecting-ip'], undefined);
    assert.equal(mockReq.headers['true-client-ip'], undefined);
    assert.equal(mockReq.headers['x-client-ip'], undefined);
    assert.equal(mockReq.headers.forwarded, undefined);
    assert.equal(mockReq.headers['user-agent'], undefined);
    assert.equal(mockReq.headers.accept, 'application/json');

    mockRes.emit('finish');
  });
});
