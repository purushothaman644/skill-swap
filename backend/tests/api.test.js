import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('GET /api/health responds 200', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  } finally {
    server.close();
  }
});

test('protected routes reject unauthenticated requests with 401', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    for (const path of ['/api/auth/me', '/api/users/dashboard', '/api/users/matches', '/api/admin/overview']) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 401, `Expected 401 for ${path}, got ${res.status}`);
    }
  } finally {
    server.close();
  }
});

test('POST /api/auth/register rejects invalid payloads with 400', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad-email', password: '123' }),
    });
    assert.equal(res.status, 400);
  } finally {
    server.close();
  }
});
