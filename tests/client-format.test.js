import assert from 'node:assert/strict';
import test from 'node:test';

import { formatNumber, formatRupiah } from '../public/format.js';

test('formatRupiah memberi awalan Rp dan titik ribuan', () => {
  assert.equal(formatRupiah(24000), 'Rp 24.000');
  assert.equal(formatRupiah(0), 'Rp 0');
});

test('formatNumber memberi pemisah ribuan titik', () => {
  assert.equal(formatNumber(1234567), '1.234.567');
});
