import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { openDatabase } from '../src/db.js';
import { startTestServer } from './helpers.js';

const NOW = new Date('2026-12-06T03:00:00.000Z');

interface StatsBody {
  stats: {
    orderCount: number;
    revenue: number;
    topItem: { name: string; qty: number } | null;
  };
}

interface OrderBody {
  id: number;
  status: string;
  total: number;
}

async function postOrder(
  base: string,
  items: { menuId: number; qty: number }[],
): Promise<number> {
  const response = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ customer: 'Rani', items }),
  });
  assert.equal(response.status, 201);
  return ((await response.json()) as { order: OrderBody }).order.id;
}

async function patchStatus(base: string, id: number, status: string): Promise<void> {
  const response = await fetch(`${base}/api/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  assert.equal(response.status, 200);
}

async function getStats(base: string): Promise<StatsBody> {
  const response = await fetch(`${base}/api/stats`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') ?? '', /no-store/);
  return (await response.json()) as StatsBody;
}

test('tanpa pesanan hari ini menjawab nol dan topItem null', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const response = await fetch(`${server.base}/api/stats`);

    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);
    assert.deepEqual(await response.json(), {
      stats: { orderCount: 0, revenue: 0, topItem: null },
    });
  } finally {
    await server.close();
  }
});

test('satu pesanan menjumlahkan omzet dan item terlaris', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    await postOrder(server.base, [
      { menuId: 1, qty: 2 },
      { menuId: 2, qty: 1 },
    ]);

    const body = await getStats(server.base);

    assert.deepEqual(body.stats, {
      orderCount: 1,
      revenue: 68000,
      topItem: { name: 'Kopi Susu Gula Aren', qty: 2 },
    });
  } finally {
    await server.close();
  }
});

test('semua status dihitung termasuk pesanan diambil', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    const advanced = await postOrder(server.base, [
      { menuId: 1, qty: 2 },
      { menuId: 2, qty: 1 },
    ]);
    await postOrder(server.base, [{ menuId: 3, qty: 1 }]);

    for (const status of ['diseduh', 'siap', 'diambil']) {
      await patchStatus(server.base, advanced, status);
    }

    const ordersResponse = await fetch(`${server.base}/api/orders`);
    const orders = (await ordersResponse.json()) as { orders: OrderBody[] };
    assert.equal(orders.orders.find((order) => order.id === advanced)?.status, 'diambil');

    const body = await getStats(server.base);
    assert.deepEqual(body.stats, {
      orderCount: 2,
      revenue: 94000,
      topItem: { name: 'Kopi Susu Gula Aren', qty: 2 },
    });
  } finally {
    await server.close();
  }
});

test('seri qty dipecah menurut abjad nama', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    await postOrder(server.base, [{ menuId: 2, qty: 1 }]);
    await postOrder(server.base, [{ menuId: 1, qty: 1 }]);

    const body = await getStats(server.base);

    assert.deepEqual(body.stats.topItem, { name: 'Americano', qty: 1 });
  } finally {
    await server.close();
  }
});

test('pesanan kemarin tidak dihitung', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kedai-stats-'));
  const db = openDatabase(join(dir, 'test.db'));

  try {
    const dayA = await startTestServer({
      db,
      now: () => new Date('2026-12-05T10:00:00Z'),
    });
    try {
      await postOrder(dayA.base, [{ menuId: 1, qty: 2 }]);
    } finally {
      await dayA.close();
    }

    const dayB = await startTestServer({
      db,
      now: () => new Date('2026-12-06T10:00:00Z'),
    });
    try {
      await postOrder(dayB.base, [{ menuId: 2, qty: 1 }]);

      const body = await getStats(dayB.base);

      assert.deepEqual(body.stats, {
        orderCount: 1,
        revenue: 20000,
        topItem: { name: 'Americano', qty: 1 },
      });
    } finally {
      await dayB.close();
    }
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('omzet sama dengan total daftar meski harga menu berubah', async () => {
  const server = await startTestServer({ now: () => NOW });
  try {
    await postOrder(server.base, [
      { menuId: 1, qty: 2 },
      { menuId: 2, qty: 1 },
    ]);
    server.db.prepare('UPDATE menu_items SET price = price + 1000 WHERE id = 1').run();

    const ordersResponse = await fetch(`${server.base}/api/orders`);
    const orders = (await ordersResponse.json()) as { orders: OrderBody[] };
    const listTotal = orders.orders.reduce((sum, order) => sum + order.total, 0);

    const body = await getStats(server.base);

    assert.equal(body.stats.revenue, listTotal);
    assert.equal(body.stats.revenue, 68000);
  } finally {
    await server.close();
  }
});
