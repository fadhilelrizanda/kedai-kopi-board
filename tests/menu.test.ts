import assert from 'node:assert/strict';
import test from 'node:test';

import { seedMenu } from '../src/menu.js';
import { type Category } from '../src/menu-seed.js';
import { startTestServer } from './helpers.js';

interface MenuItemResponse {
  id: number;
  name: string;
  category: Category;
  price: number;
  available: boolean;
}

const CATEGORIES: readonly Category[] = ['kopi', 'non-kopi', 'makanan'];

const EXPECTED_NAMES = [
  'Kopi Susu Gula Aren',
  'Americano',
  'Cappuccino',
  'Es Kopi Pandan',
  'Matcha Latte',
  'Cokelat Panas',
  'Teh Melati',
  'Lemon Tea',
  'Pisang Goreng',
  'Roti Bakar Srikaya',
  'Croissant Butter',
  'Kentang Goreng',
];

const EXPECTED_PRICES = [24000, 20000, 26000, 27000, 28000, 25000, 15000, 18000, 15000, 18000, 22000, 20000];

async function getMenu(base: string): Promise<{ items: MenuItemResponse[] }> {
  const response = await fetch(`${base}/api/menu`);
  assert.equal(response.status, 200);
  return (await response.json()) as { items: MenuItemResponse[] };
}

test('GET /api/menu mengembalikan 12 item berkategori sah', async () => {
  const server = await startTestServer();
  try {
    const response = await fetch(`${server.base}/api/menu`);

    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);

    const body = (await response.json()) as { items?: unknown };
    assert.ok(Array.isArray(body.items));
    const items = body.items as MenuItemResponse[];
    assert.equal(items.length, 12);

    for (const item of items) {
      assert.deepEqual(Object.keys(item).sort(), ['available', 'category', 'id', 'name', 'price']);
      assert.equal(typeof item.id, 'number');
      assert.equal(typeof item.name, 'string');
      assert.ok(CATEGORIES.includes(item.category));
      assert.ok(Number.isInteger(item.price));
      assert.ok(item.price > 0);
      assert.equal(typeof item.available, 'boolean');
    }
  } finally {
    await server.close();
  }
});

test('urutan menu mengelompokkan kategori dan memakai data seed persis', async () => {
  const server = await startTestServer();
  try {
    const first = await getMenu(server.base);
    const second = await getMenu(server.base);

    assert.deepEqual(
      first.items.map((item) => item.category),
      ['kopi', 'kopi', 'kopi', 'kopi', 'non-kopi', 'non-kopi', 'non-kopi', 'non-kopi', 'makanan', 'makanan', 'makanan', 'makanan'],
    );
    assert.deepEqual(first.items.map((item) => item.name), EXPECTED_NAMES);
    assert.deepEqual(first.items.map((item) => item.price), EXPECTED_PRICES);
    assert.equal(first.items[0]?.name, 'Kopi Susu Gula Aren');
    assert.equal(first.items[11]?.name, 'Kentang Goreng');
    assert.deepEqual(first.items, second.items);
  } finally {
    await server.close();
  }
});

test('dua item habis: Es Kopi Pandan dan Croissant Butter', async () => {
  const server = await startTestServer();
  try {
    const { items } = await getMenu(server.base);

    assert.deepEqual(
      items.filter((item) => !item.available).map((item) => item.name),
      ['Es Kopi Pandan', 'Croissant Butter'],
    );
    assert.equal(items.filter((item) => item.available).length, 10);
  } finally {
    await server.close();
  }
});

test('seedMenu idempoten tanpa mengubah id dan jumlah baris', async () => {
  const server = await startTestServer();
  try {
    const before = await getMenu(server.base);

    seedMenu(server.db);
    seedMenu(server.db);

    const after = await getMenu(server.base);
    assert.deepEqual(after.items, before.items);
    assert.equal(after.items.length, 12);

    const row = server.db.prepare('SELECT count(*) AS c FROM menu_items').get() as { c: number };
    assert.equal(row.c, 12);
  } finally {
    await server.close();
  }
});
