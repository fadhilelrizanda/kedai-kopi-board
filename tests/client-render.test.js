import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { add, createCart } from '../public/client/cart.js';
import { cartPanel, escapeHtml, menuCard, sentPanel, summary } from '../public/client/render.js';

const stylesCss = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

function cssRules(css) {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, declarations]) => ({
    selector: selector.trim(),
    declarations,
  }));
}

function mediaBlock(css, header) {
  const start = css.indexOf(header);
  assert.notEqual(start, -1, `ada ${header}`);

  let depth = 0;
  const open = css.indexOf('{', start);
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1;
    if (css[index] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, index);
    }
  }

  throw new Error(`blok ${header} tidak tertutup`);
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

test('summary menerima stats yang tidak ada tanpa menulis undefined', () => {
  const html = summary(undefined);

  assert.match(html, /Belum ada pesanan/);
  assert.match(html, /—/);
  assert.doesNotMatch(html, /undefined|NaN/);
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

test('cartPanel dan sentPanel memakai kelas keranjang yang bergaya', () => {
  const cart = add(createCart(), kopiSusu);
  const panel = cartPanel(cart, {
    customer: 'Sari',
    note: '',
    error: { code: 'INVALID_ITEMS', target: 'submit', message: 'Gagal.' },
  });
  const sent = sentPanel({
    id: 1,
    dailyNumber: 3,
    customer: 'Sari',
    note: '',
    status: 'baru',
    total: 24000,
    createdAt: '2026-01-01T00:00:00.000Z',
    items: [{ menuId: 1, name: kopiSusu.name, price: 24000, qty: 1 }],
  });
  const markup = panel + sent;

  for (const className of [
    'cart__row',
    'cart__total',
    'cart__error',
    'cart__submit',
    'cart__close',
    'stamp--baru',
  ]) {
    assert.match(markup, new RegExp(`\\b${className}\\b`), `markup ${className}`);
    assert.match(stylesCss, new RegExp(`\\.${className}\\b`), `CSS ${className}`);
  }
});

test('total keranjang memakai figure 2rem tabular', () => {
  const totalRules = cssRules(stylesCss).filter((rule) => rule.selector === '.cart__total');
  const declarations = totalRules.map((rule) => rule.declarations).join(' ');

  assert.ok(totalRules.length > 0, 'ada aturan .cart__total');
  assert.match(declarations, /font-size:\s*2rem/);
  assert.match(declarations, /font-variant-numeric:\s*tabular-nums/);
});

test('halaman kasir punya wadah panel aria-live dan bilah bawah tersembunyi', () => {
  assert.match(indexHtml, /<aside[^>]*id="cart-panel"[^>]*aria-live="polite"/);
  assert.match(
    indexHtml,
    /<button[^>]*id="cart-bar"[^>]*data-action="toggle-cart"[^>]*hidden/,
  );
});

test('di bawah 960px keranjang menjadi panel bawah dan bilah 72px + safe-area', () => {
  assert.match(stylesCss, /@media \(max-width: 959px\)[\s\S]*?\.cart\s*\{[^}]*position:\s*fixed/);
  assert.match(stylesCss, /\.cart\.is-open\s*\{[^}]*transform:\s*none/);
  assert.match(
    stylesCss,
    /\.cart-bar\s*\{[^}]*min-height:\s*calc\(72px \+ env\(safe-area-inset-bottom, 0px\)\)/,
  );
  assert.match(
    stylesCss,
    /@media \(max-width: 959px\)[\s\S]*?\.cart-bar\s*\{[^}]*display:\s*flex/,
  );
});

test('panel keranjang tertutup di mobile tidak dapat difokus, desktop tetap terlihat', () => {
  const mobile = cssRules(mediaBlock(stylesCss, '@media (max-width: 959px)'));
  const mobileCart = mobile.find((rule) => rule.selector === '.cart');
  const mobileOpen = mobile.find((rule) => rule.selector === '.cart.is-open');

  assert.ok(mobileCart, 'ada aturan .cart mobile');
  assert.match(mobileCart.declarations, /visibility:\s*hidden/);
  assert.match(mobileCart.declarations, /transition:[^;]*visibility/);

  assert.ok(mobileOpen, 'ada aturan .cart.is-open');
  assert.match(mobileOpen.declarations, /visibility:\s*visible/);

  const baseCart = cssRules(stylesCss.slice(0, stylesCss.indexOf('@media'))).find(
    (rule) => rule.selector === '.cart',
  );
  assert.ok(baseCart, 'ada aturan .cart dasar');
  assert.doesNotMatch(baseCart.declarations, /visibility:\s*hidden/);

  const desktop = cssRules(mediaBlock(stylesCss, '@media (min-width: 960px)'));
  for (const rule of desktop.filter((candidate) => candidate.selector === '.cart')) {
    assert.doesNotMatch(rule.declarations, /visibility:\s*hidden/);
  }
});
