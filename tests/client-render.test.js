import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { escapeHtml, menuCard, summary } from '../public/client/render.js';

const stylesCss = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

function cssRules(css) {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, declarations]) => ({
    selector: selector.trim(),
    declarations,
  }));
}

const kopiSusu = {
  id: 1,
  name: 'Kopi Susu Gula Aren',
  category: 'kopi',
  price: 24000,
  available: true,
};

const esKopiPandan = {
  id: 4,
  name: 'Es Kopi Pandan',
  category: 'kopi',
  price: 27000,
  available: false,
};

test('escapeHtml meng-escape lima karakter HTML', () => {
  assert.equal(escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
  assert.equal(escapeHtml("&'"), '&amp;&#39;');
});

test('menuCard item tersedia memuat ikon, harga, dan tombol tanpa disabled', () => {
  const html = menuCard(kopiSusu);

  assert.match(html, /<svg[^>]*aria-hidden="true"/);
  assert.match(html, /Rp 24\.000/);
  assert.match(html, />\s*Tambah\s*</);
  assert.doesNotMatch(html, /disabled/);
  assert.doesNotMatch(html, /stamp--habis/);
});

test('menuCard item habis memuat cap Habis dan tombol disabled', () => {
  const html = menuCard(esKopiPandan);

  assert.match(html, /<span class="stamp stamp--habis">Habis<\/span>/);
  assert.match(html, /<button[^>]*\sdisabled[^>]*>/);
});

test('menuCard meng-escape nama item', () => {
  const html = menuCard({ ...kopiSusu, name: '<script>&"x"' });

  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;&amp;&quot;x&quot;/);
});

test('teks kartu habis tidak diredam opacity dan memakai ink-mute penuh', () => {
  const rules = cssRules(stylesCss);
  const outText = /\.menu-card--out[^{]*\.(menu-card__name|menu-card__price|btn--add)/;
  const outTextRules = rules.filter((rule) => outText.test(rule.selector));

  assert.ok(outTextRules.length > 0, 'ada aturan untuk teks kartu habis');
  for (const rule of outTextRules) {
    assert.doesNotMatch(rule.declarations, /opacity\s*:/, rule.selector);
  }

  const nameAndPrice = outTextRules
    .filter((rule) => /\.menu-card__(name|price)/.test(rule.selector))
    .map((rule) => rule.declarations)
    .join(' ');
  assert.match(nameAndPrice, /color:\s*var\(--ink-mute\)/);
});

test('summary tanpa pesanan menampilkan tanda kosong, bukan item karangan', () => {
  const html = summary({ orderCount: 0, revenue: 0, topItem: null });

  assert.match(html, /Rp 0/);
  assert.match(html, /Belum ada pesanan/);
  assert.match(html, /—/);
});

test('summary dengan pesanan menampilkan omzet dan kuantitas terjual', () => {
  const html = summary({
    orderCount: 2,
    revenue: 94000,
    topItem: { name: 'Kopi Susu Gula Aren', qty: 2 },
  });

  assert.match(html, /Rp 94\.000/);
  assert.match(html, /2 terjual/);
});
