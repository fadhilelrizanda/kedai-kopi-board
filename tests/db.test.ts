import assert from 'node:assert/strict';
import test from 'node:test';

import { migrate, openDatabase } from '../src/db.js';

test('migrasi membuat ketiga tabel', () => {
  const db = openDatabase(':memory:');
  try {
    const rows = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as Array<{ name: string }>;
    const names = rows.map((row) => row.name);

    assert.ok(names.includes('menu_items'));
    assert.ok(names.includes('orders'));
    assert.ok(names.includes('order_items'));
  } finally {
    db.close();
  }
});

test('migrasi idempoten', () => {
  const db = openDatabase(':memory:');
  try {
    assert.doesNotThrow(() => migrate(db));
    assert.doesNotThrow(() => migrate(db));
  } finally {
    db.close();
  }
});
