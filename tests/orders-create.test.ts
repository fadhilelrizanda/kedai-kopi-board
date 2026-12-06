import assert from 'node:assert/strict';
import test from 'node:test';

import { startTestServer } from './helpers.js';

const NOW = new Date('2026-12-06T03:00:00.000Z');

interface OrderItemBody {
  menuId: number;
  name: string;
  price: number;
  qty: number;
}

interface OrderBody {
  id: number;
  dailyNumber: number;
  customer: string;
  note: string;
  status: string;
  total: number;
  createdAt: string;
  items: OrderItemBody[];
}

function postOrder(base: string, body: unknown): Promise<Response> {
  return fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('POST pesanan sah menjawab 201 dengan total dari server', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const response = await postOrder(server.base, {
      customer: '  Rani  ',
      note: 'Tanpa gula',
      items: [
        { menuId: 1, qty: 2, price: 1 },
        { menuId: 2, qty: 1, price: 1 },
      ],
    });

    assert.equal(response.status, 201);
    const body = (await response.json()) as { order: OrderBody };
    assert.equal(typeof body.order.id, 'number');
    assert.equal(body.order.dailyNumber, 1);
    assert.equal(body.order.customer, 'Rani');
    assert.equal(body.order.note, 'Tanpa gula');
    assert.equal(body.order.status, 'baru');
    assert.equal(body.order.total, 2 * 24000 + 20000);
    assert.equal(body.order.createdAt, NOW.toISOString());
    assert.deepEqual(body.order.items, [
      { menuId: 1, name: 'Kopi Susu Gula Aren', price: 24000, qty: 2 },
      { menuId: 2, name: 'Americano', price: 20000, qty: 1 },
    ]);
  } finally {
    await server.close();
  }
});

test('nomor harian naik 1, 2, 3', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const numbers: number[] = [];
    for (let i = 0; i < 3; i += 1) {
      const response = await postOrder(server.base, {
        customer: `Pelanggan ${i + 1}`,
        items: [{ menuId: 1, qty: 1 }],
      });
      assert.equal(response.status, 201);
      numbers.push(((await response.json()) as { order: OrderBody }).order.dailyNumber);
    }

    assert.deepEqual(numbers, [1, 2, 3]);
  } finally {
    await server.close();
  }
});

test('item habis ditolak dengan nama item', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const response = await postOrder(server.base, {
      customer: 'Rani',
      items: [{ menuId: 4, qty: 1 }],
    });

    assert.equal(response.status, 400);
    const body = (await response.json()) as { error: { code: string; message: string } };
    assert.equal(body.error.code, 'ITEM_UNAVAILABLE');
    assert.match(body.error.message, /Es Kopi Pandan/);
    assert.match(body.error.message, /habis/);
  } finally {
    await server.close();
  }
});

test('menu tidak ada ditolak MENU_NOT_FOUND', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const response = await postOrder(server.base, {
      customer: 'Rani',
      items: [{ menuId: 999, qty: 1 }],
    });

    assert.equal(response.status, 400);
    const body = (await response.json()) as { error: { code: string; message: string } };
    assert.equal(body.error.code, 'MENU_NOT_FOUND');
    assert.match(body.error.message, /999/);
  } finally {
    await server.close();
  }
});

test('body bukan JSON ditolak INVALID_JSON', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const response = await fetch(`${server.base}/api/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });

    assert.equal(response.status, 400);
    const body = (await response.json()) as { error: { code: string; message: string } };
    assert.equal(body.error.code, 'INVALID_JSON');
    assert.equal(body.error.message, 'Body bukan JSON yang valid.');
    assert.equal('stack' in body.error, false);
  } finally {
    await server.close();
  }
});

test('pesanan gagal tidak menyisakan baris pesanan', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const ok = await postOrder(server.base, {
      customer: 'Rani',
      items: [{ menuId: 1, qty: 1 }],
    });
    assert.equal(ok.status, 201);

    const countOrders = () =>
      (server.db.prepare('SELECT count(*) AS c FROM orders').get() as { c: number }).c;
    const before = countOrders();
    assert.equal(before, 1);

    const failed = await postOrder(server.base, {
      customer: 'Rani',
      items: [
        { menuId: 1, qty: 1 },
        { menuId: 999, qty: 1 },
      ],
    });
    assert.equal(failed.status, 400);
    assert.equal(((await failed.json()) as { error: { code: string } }).error.code, 'MENU_NOT_FOUND');
    assert.equal(countOrders(), before);

    const itemCount = server.db.prepare('SELECT count(*) AS c FROM order_items').get() as { c: number };
    assert.equal(itemCount.c, 1);
  } finally {
    await server.close();
  }
});
