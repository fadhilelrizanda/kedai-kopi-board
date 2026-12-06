import assert from 'node:assert/strict';
import test from 'node:test';

import { openDatabase, type Db } from '../src/db.js';
import { nextDailyNumber } from '../src/orders.js';

function insertOrderRow(db: Db, date: string, n: number): void {
  db.prepare(
    `INSERT INTO orders
       (daily_number, order_date, customer, note, status, total, created_at, updated_at)
     VALUES (?, ?, 'Tes', '', 'baru', 0, '2026-12-06T00:00:00.000Z', '2026-12-06T00:00:00.000Z')`,
  ).run(n, date);
}

test('nomor pertama hari kosong adalah 1', () => {
  const db = openDatabase(':memory:');
  try {
    assert.equal(nextDailyNumber(db, '2026-12-06'), 1);
  } finally {
    db.close();
  }
});

test('nomor naik berurutan', () => {
  const db = openDatabase(':memory:');
  try {
    for (const n of [1, 2, 3]) {
      assert.equal(nextDailyNumber(db, '2026-12-06'), n);
      insertOrderRow(db, '2026-12-06', n);
    }

    assert.equal(nextDailyNumber(db, '2026-12-06'), 4);
  } finally {
    db.close();
  }
});

test('hari lain mulai dari 1', () => {
  const db = openDatabase(':memory:');
  try {
    insertOrderRow(db, '2026-12-06', 1);
    insertOrderRow(db, '2026-12-06', 2);
    insertOrderRow(db, '2026-12-06', 3);

    assert.equal(nextDailyNumber(db, '2026-12-07'), 1);
  } finally {
    db.close();
  }
});

test('membaca tanpa mengubah', () => {
  const db = openDatabase(':memory:');
  try {
    insertOrderRow(db, '2026-12-06', 1);
    insertOrderRow(db, '2026-12-06', 2);
    const countRows = () =>
      (db.prepare('SELECT count(*) AS n FROM orders').get() as { n: number }).n;
    const before = countRows();

    assert.equal(nextDailyNumber(db, '2026-12-06'), 3);
    assert.equal(nextDailyNumber(db, '2026-12-06'), 3);
    assert.equal(countRows(), before);
  } finally {
    db.close();
  }
});
