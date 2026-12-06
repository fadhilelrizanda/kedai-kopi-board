import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { openDatabase } from '../src/db.js';
import { startTestServer } from './helpers.js';

const NOW = new Date('2026-12-06T03:00:00.000Z');

interface OrderBody {
  dailyNumber: number;
  customer: string;
  status: string;
  total: number;
}

async function postOrder(base: string, customer: string): Promise<number> {
  const response = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ customer, items: [{ menuId: 1, qty: 1 }] }),
  });
  assert.equal(response.status, 201);
  return ((await response.json()) as { order: { id: number } }).order.id;
}

test('GET /api/orders mengembalikan pesanan hari ini urut nomor', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    await postOrder(server.base, 'Rani');
    await postOrder(server.base, 'Budi');

    const response = await fetch(`${server.base}/api/orders`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);

    const body = (await response.json()) as { orders: OrderBody[] };
    assert.deepEqual(
      body.orders.map((order) => [order.dailyNumber, order.customer, order.status]),
      [
        [1, 'Rani', 'baru'],
        [2, 'Budi', 'baru'],
      ],
    );
  } finally {
    await server.close();
  }
});

test('GET memuat pesanan dengan status yang sudah maju', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const id = await postOrder(server.base, 'Rani');
    const patched = await fetch(`${server.base}/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'diseduh' }),
    });
    assert.equal(patched.status, 200);

    const response = await fetch(`${server.base}/api/orders`);
    const body = (await response.json()) as { orders: OrderBody[] };
    assert.deepEqual(
      body.orders.map((order) => order.status),
      ['diseduh'],
    );
  } finally {
    await server.close();
  }
});

test('pesanan kemarin tidak muncul di daftar hari ini', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kedai-orders-'));
  const db = openDatabase(join(dir, 'test.db'));

  try {
    const dayA = await startTestServer({
      db,
      now: () => new Date('2026-12-05T10:00:00Z'),
    });
    try {
      await postOrder(dayA.base, 'Kemarin');
    } finally {
      await dayA.close();
    }

    const dayB = await startTestServer({
      db,
      now: () => new Date('2026-12-06T10:00:00Z'),
    });
    try {
      await postOrder(dayB.base, 'Hari ini');

      const response = await fetch(`${dayB.base}/api/orders`);
      assert.equal(response.status, 200);

      const body = (await response.json()) as { orders: OrderBody[] };
      assert.deepEqual(
        body.orders.map((order) => [order.dailyNumber, order.customer]),
        [[1, 'Hari ini']],
      );
    } finally {
      await dayB.close();
    }
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('hari tanpa pesanan mengembalikan daftar kosong', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const response = await fetch(`${server.base}/api/orders`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { orders: [] });
  } finally {
    await server.close();
  }
});
