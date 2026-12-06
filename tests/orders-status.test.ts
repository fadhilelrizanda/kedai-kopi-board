import assert from 'node:assert/strict';
import test from 'node:test';

import { startTestServer } from './helpers.js';

const NOW = new Date('2026-12-06T03:00:00.000Z');

interface OrderBody {
  id: number;
  dailyNumber: number;
  status: string;
  items: { menuId: number; qty: number }[];
}

async function createOrder(base: string): Promise<OrderBody> {
  const response = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ customer: 'Rani', items: [{ menuId: 1, qty: 1 }] }),
  });
  assert.equal(response.status, 201);
  return ((await response.json()) as { order: OrderBody }).order;
}

function patchStatus(base: string, id: string | number, body: unknown): Promise<Response> {
  return fetch(`${base}/api/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function expectError(
  response: Response,
  status: number,
  code: string,
): Promise<{ code?: string; message?: string }> {
  assert.equal(response.status, status);
  const body = (await response.json()) as { error?: { code?: string; message?: string } };
  assert.equal(body.error?.code, code);
  assert.equal(typeof body.error?.message, 'string');
  assert.ok((body.error?.message ?? '').length > 0);
  assert.equal('stack' in (body.error ?? {}), false);
  return body.error ?? {};
}

test('status maju satu langkah sampai diambil', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);

    for (const status of ['diseduh', 'siap', 'diambil']) {
      const response = await patchStatus(server.base, order.id, { status });
      assert.equal(response.status, 200);
      const body = (await response.json()) as { order: OrderBody };
      assert.equal(body.order.status, status);
      assert.equal(body.order.dailyNumber, order.dailyNumber);
    }
  } finally {
    await server.close();
  }
});

test('melompati langkah ditolak INVALID_TRANSITION', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);

    await expectError(await patchStatus(server.base, order.id, { status: 'siap' }), 409, 'INVALID_TRANSITION');
  } finally {
    await server.close();
  }
});

test('mundur ke status sebelumnya ditolak INVALID_TRANSITION', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);
    assert.equal((await patchStatus(server.base, order.id, { status: 'diseduh' })).status, 200);

    await expectError(await patchStatus(server.base, order.id, { status: 'baru' }), 409, 'INVALID_TRANSITION');
  } finally {
    await server.close();
  }
});

test('status sama dengan sekarang ditolak INVALID_TRANSITION', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);

    await expectError(await patchStatus(server.base, order.id, { status: 'baru' }), 409, 'INVALID_TRANSITION');
  } finally {
    await server.close();
  }
});

test('pesanan diambil tidak bisa diubah lagi', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);
    for (const status of ['diseduh', 'siap', 'diambil']) {
      assert.equal((await patchStatus(server.base, order.id, { status })).status, 200);
    }

    const error = await expectError(
      await patchStatus(server.base, order.id, { status: 'siap' }),
      409,
      'INVALID_TRANSITION',
    );
    assert.match(error.message ?? '', /diambil/);
  } finally {
    await server.close();
  }
});

test('status asing ditolak INVALID_STATUS', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);

    await expectError(await patchStatus(server.base, order.id, { status: 'selesai' }), 400, 'INVALID_STATUS');
  } finally {
    await server.close();
  }
});

test('body tanpa status ditolak INVALID_STATUS', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const order = await createOrder(server.base);

    await expectError(await patchStatus(server.base, order.id, {}), 400, 'INVALID_STATUS');
  } finally {
    await server.close();
  }
});

test('id pesanan tidak ada ditolak ORDER_NOT_FOUND', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    await expectError(await patchStatus(server.base, 999, { status: 'diseduh' }), 404, 'ORDER_NOT_FOUND');
  } finally {
    await server.close();
  }
});

test('id bukan angka ditolak INVALID_ID', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    for (const id of ['abc', '1.5', '0', '-2']) {
      await expectError(await patchStatus(server.base, id, { status: 'diseduh' }), 400, 'INVALID_ID');
    }
  } finally {
    await server.close();
  }
});
