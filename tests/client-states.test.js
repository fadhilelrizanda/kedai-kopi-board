import assert from 'node:assert/strict';
import test from 'node:test';

import {
  emptyState,
  errorState,
  loadingState,
  summary,
} from '../public/client/render.js';

test('loadingState memberi pesan Indonesia di wadah status', () => {
  const html = loadingState('Memuat menu…');

  assert.match(html, /Memuat menu…/);
  assert.match(html, /role="status"/);
  assert.match(html, /\bstate--loading\b/);
});

test('emptyState menampilkan pesan, kelas bawaan, dan ikon opsional', () => {
  const plain = emptyState('Belum ada menu hari ini.');

  assert.match(plain, /Belum ada menu hari ini\./);
  assert.match(plain, /\bstate\b/);
  assert.match(plain, /\bstate--empty\b/);

  const inline = emptyState('Tidak ada tiket', { className: 'state--empty state--inline' });
  assert.match(inline, /\bstate--inline\b/);
  assert.match(inline, /Tidak ada tiket/);

  const withIcon = emptyState('Kosong.', { icon: '<svg aria-hidden="true"></svg>' });
  assert.match(withIcon, /<svg aria-hidden="true"><\/svg>/);
});

test('emptyState meng-escape pesan', () => {
  const html = emptyState('<script>alert(1)</script>');

  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('errorState memakai alert dan tombol Coba lagi dengan data-action', () => {
  const html = errorState('Menu gagal dimuat. Periksa koneksi lalu muat ulang.', {
    actionLabel: 'Coba lagi',
    actionName: 'retry-menu',
  });

  assert.match(html, /role="alert"/);
  assert.match(html, /\bstate--error\b/);
  assert.match(html, /Menu gagal dimuat\. Periksa koneksi lalu muat ulang\./);
  assert.match(
    html,
    /<button[^>]*type="button"[^>]*data-action="retry-menu"[^>]*>\s*Coba lagi\s*<\/button>/,
  );
});

test('errorState tanpa aksi tidak menulis tombol', () => {
  const html = errorState('Papan gagal diperbarui. Mencoba lagi…');

  assert.doesNotMatch(html, /<button/);
});

test('teks keadaan berbahasa Indonesia tanpa istilah teknis', () => {
  const html = [
    loadingState('Memuat menu…'),
    emptyState('Belum ada menu hari ini.'),
    emptyState('Tidak ada tiket'),
    errorState('Menu gagal dimuat. Periksa koneksi lalu muat ulang.', {
      actionLabel: 'Coba lagi',
      actionName: 'retry-menu',
    }),
    errorState('Papan gagal diperbarui. Mencoba lagi…'),
  ].join('\n');

  assert.doesNotMatch(html, /\bfetch\b|\b500\b|\bundefined\b|\bnull\b/i);
});

test('summary tanpa item terlaris menampilkan tanda kosong dan Belum ada pesanan', () => {
  const html = summary({ orderCount: 0, revenue: 0, topItem: null });

  assert.match(html, /<span class="summary__value">—<\/span>/);
  assert.match(html, /<span class="summary__note">Belum ada pesanan<\/span>/);
  assert.doesNotMatch(html, /undefined/);
});

test('summary dengan item terlaris menampilkan nama dan kuantitas terjual', () => {
  const html = summary({
    orderCount: 3,
    revenue: 96000,
    topItem: { name: 'Kopi Susu Gula Aren', qty: 4 },
  });

  assert.match(html, /<span class="summary__value">Kopi Susu Gula Aren<\/span>/);
  assert.match(html, /<span class="summary__note">4 terjual<\/span>/);
});

test('summary menerima stats yang tidak ada sebagai nol', () => {
  for (const value of [undefined, null]) {
    const html = summary(value);

    assert.match(html, /Belum ada pesanan/);
    assert.match(html, /—/);
    assert.doesNotMatch(html, /undefined/);
  }
});
