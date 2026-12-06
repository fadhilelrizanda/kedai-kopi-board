import assert from 'node:assert/strict';
import test from 'node:test';

import { startTestServer } from './helpers.js';

test('GET /api/health mengembalikan ok', async () => {
  const server = await startTestServer();
  try {
    const response = await fetch(`${server.base}/api/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  } finally {
    await server.close();
  }
});

test('rute api tak dikenal menjawab 404 JSON', async () => {
  const server = await startTestServer();
  try {
    const response = await fetch(`${server.base}/api/tidak-ada`);

    assert.equal(response.status, 404);
    const body = (await response.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'NOT_FOUND');
  } finally {
    await server.close();
  }
});

test('body JSON rusak menjawab 400 INVALID_JSON', async () => {
  const server = await startTestServer();
  try {
    const response = await fetch(`${server.base}/api/health`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });

    assert.equal(response.status, 400);
    const body = (await response.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_JSON');
  } finally {
    await server.close();
  }
});

test('body melebihi batas menjawab 413 PAYLOAD_TOO_LARGE', async () => {
  const server = await startTestServer();
  try {
    const response = await fetch(`${server.base}/api/health`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: 'x'.repeat(70 * 1024) }),
    });

    assert.equal(response.status, 413);
    const body = (await response.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'PAYLOAD_TOO_LARGE');
  } finally {
    await server.close();
  }
});
