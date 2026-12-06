import assert from 'node:assert/strict';
import test from 'node:test';

import { formatNumber, formatRupiah, jakartaDate, jakartaTime } from '../src/clock.js';

test('jakartaDate memakai batas tengah malam WIB', () => {
  assert.equal(jakartaDate(new Date('2026-12-06T16:59:59Z')), '2026-12-06');
  assert.equal(jakartaDate(new Date('2026-12-06T17:00:00Z')), '2026-12-07');
});

test('jakartaDate tahan DST', () => {
  assert.equal(jakartaDate(new Date('2026-07-01T00:00:00Z')), '2026-07-01');
});

test('jakartaDate tidak mengikuti process.env.TZ', () => {
  const original = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    assert.equal(jakartaDate(new Date('2026-12-06T16:59:59Z')), '2026-12-06');
    assert.equal(jakartaDate(new Date('2026-12-06T17:00:00Z')), '2026-12-07');
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test('formatRupiah memakai titik dan spasi biasa', () => {
  assert.equal(formatRupiah(24000), 'Rp 24.000');
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(24000).includes('\u00A0'), false);
});

test('formatNumber memakai titik ribuan', () => {
  assert.equal(formatNumber(1234567), '1.234.567');
});

test('jakartaTime dua digit', () => {
  assert.equal(jakartaTime(new Date('2026-12-06T07:05:00Z')), '14.05');
  assert.equal(jakartaTime(new Date('2026-12-06T17:00:00Z')), '00.00');
});
