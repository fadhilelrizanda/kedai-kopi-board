import assert from 'node:assert/strict';
import test from 'node:test';

import { add, createCart } from '../public/client/cart.js';
import { cartBar, cartPanel, sentPanel } from '../public/client/render.js';

const kopiSusu = {
  id: 1,
  name: 'Kopi Susu Gula Aren',
  category: 'kopi',
  price: 24000,
  available: true,
};

const tehMelati = {
  id: 2,
  name: 'Teh Melati',
  category: 'non-kopi',
  price: 20000,
  available: true,
};

const order = {
  id: 7,
  dailyNumber: 3,
  customer: 'Sari',
  note: '',
  status: 'baru',
  total: 68000,
  createdAt: '2026-01-01T00:00:00.000Z',
  items: [
    { menuId: 1, name: 'Kopi Susu Gula Aren', price: 24000, qty: 2 },
    { menuId: 2, name: 'Teh Melati', price: 20000, qty: 1 },
  ],
};

function cartWithTwoKopiAndOneTeh() {
  let cart = createCart();
  cart = add(cart, kopiSusu);
  cart = add(cart, kopiSusu);
  return add(cart, tehMelati);
}

function errorMessage(target, message) {
  return { code: 'INVALID', target, message };
}

test('cartPanel kosong memberi tombol kirim disabled dan field nama', () => {
  const html = cartPanel(createCart(), { customer: '', note: '', error: null });
  const noteTag = html.match(/<textarea[^>]*>/)?.[0] ?? '';

  assert.match(html, /<form id="order-form"/);
  assert.match(html, /id="customer"/);
  assert.match(html, /name="customer"/);
  assert.match(html, /autocomplete="name"/);
  assert.match(html, /maxlength="60"/);
  assert.match(noteTag, /id="note"/);
  assert.match(noteTag, /maxlength="200"/);
  assert.match(html, /<button[^>]*type="submit"[^>]*disabled[^>]*>/);
  assert.match(html, />\s*Kirim pesanan\s*</);
  assert.match(html, /data-action="close-cart"/);
  assert.match(html, />Tutup keranjang</);
});

test('cartPanel berisi menampilkan baris, harga satuan, stepper, dan total', () => {
  const html = cartPanel(cartWithTwoKopiAndOneTeh(), {
    customer: 'Sari',
    note: '',
    error: null,
  });

  assert.match(html, /Kopi Susu Gula Aren/);
  assert.match(html, /Rp 24\.000/);
  assert.match(html, /data-qty-down="1"/);
  assert.match(html, /data-qty-up="1"/);
  assert.match(html, /data-remove="1"/);
  assert.match(html, /aria-label="Kurangi Kopi Susu Gula Aren"/);
  assert.match(html, /aria-label="Tambah Kopi Susu Gula Aren"/);
  assert.match(html, /aria-label="Hapus Kopi Susu Gula Aren"/);
  assert.match(html, />−</);
  assert.match(html, />\+</);
  assert.match(html, /class="cart__qty"[^>]*>2</);
  assert.match(html, /class="cart__total">Rp 68\.000</);
  assert.doesNotMatch(html, /<button[^>]*type="submit"[^>]*disabled[^>]*>/);
});

test('tombol tambah disabled pada qty 20, tombol kurang tetap aktif', () => {
  let cart = createCart();
  for (let i = 0; i < 20; i += 1) {
    cart = add(cart, kopiSusu);
  }

  const html = cartPanel(cart, { customer: 'Sari', note: '', error: null });
  const upButton = html.match(/<button[^>]*data-qty-up="1"[^>]*>/)?.[0] ?? '';
  const downButton = html.match(/<button[^>]*data-qty-down="1"[^>]*>/)?.[0] ?? '';

  assert.match(upButton, /disabled/);
  assert.doesNotMatch(downButton, /disabled/);
  assert.match(html, /class="cart__total">Rp 480\.000</);
});

test('error nama tampil tepat di bawah field nama dengan role alert', () => {
  const html = cartPanel(cartWithTwoKopiAndOneTeh(), {
    customer: 'Sari',
    note: '',
    error: errorMessage('customer', 'Nama pelanggan wajib diisi.'),
  });
  const customerIndex = html.indexOf('id="customer"');
  const errorIndex = html.indexOf('Nama pelanggan wajib diisi.');

  assert.match(html, /class="cart__error" role="alert"/);
  assert.ok(customerIndex < errorIndex, 'error setelah field nama');
  assert.ok(errorIndex < html.indexOf('id="note"'), 'error sebelum field catatan');
});

test('error item tampil di atas daftar baris', () => {
  const html = cartPanel(cartWithTwoKopiAndOneTeh(), {
    customer: 'Sari',
    note: '',
    error: errorMessage('items', 'Kopi Susu Gula Aren sedang habis.'),
  });
  const errorIndex = html.indexOf('Kopi Susu Gula Aren sedang habis.');
  const rowsIndex = html.indexOf('cart__rows');

  assert.match(html, /role="alert"/);
  assert.ok(errorIndex !== -1, 'pesan tampil');
  assert.ok(errorIndex < rowsIndex, 'error di atas daftar baris');
});

test('error catatan tampil di bawah textarea', () => {
  const html = cartPanel(cartWithTwoKopiAndOneTeh(), {
    customer: 'Sari',
    note: 'tanpa gula',
    error: errorMessage('note', 'Catatan maksimal 200 karakter.'),
  });
  const textareaEnd = html.indexOf('</textarea>');
  const errorIndex = html.indexOf('Catatan maksimal 200 karakter.');

  assert.match(html, /role="alert"/);
  assert.ok(textareaEnd < errorIndex, 'error setelah textarea');
  assert.ok(errorIndex < html.indexOf('type="submit"'), 'error sebelum tombol kirim');
});

test('error yang tidak dapat dipetakan tampil di atas tombol kirim', () => {
  const html = cartPanel(cartWithTwoKopiAndOneTeh(), {
    customer: 'Sari',
    note: '',
    error: errorMessage('submit', 'Pesanan tidak dapat dikirim.'),
  });
  const errorIndex = html.indexOf('Pesanan tidak dapat dikirim.');
  const submitIndex = html.indexOf('type="submit"');

  assert.match(html, /role="alert"/);
  assert.ok(errorIndex !== -1, 'pesan tampil');
  assert.ok(errorIndex < submitIndex, 'error di atas tombol kirim');
});

test('cartPanel meng-escape nama pelanggan dan catatan', () => {
  const html = cartPanel(createCart(), {
    customer: '"><script>alert(1)</script>',
    note: '<b>pedas</b>',
    error: null,
  });

  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;b&gt;pedas&lt;\/b&gt;/);
});

test('sentPanel memuat nomor harian, nama, ringkas item, total, cap Baru, dan Pesanan baru', () => {
  const html = sentPanel(order);

  assert.match(html, /Pesanan #3 terkirim/);
  assert.match(html, /Sari/);
  assert.match(html, /2 × Kopi Susu Gula Aren/);
  assert.match(html, /1 × Teh Melati/);
  assert.match(html, /class="cart__total">Rp 68\.000</);
  assert.match(html, /class="stamp stamp--baru">Baru</);
  assert.match(html, /data-action="new-order"/);
  assert.match(html, />Pesanan baru</);
  assert.match(html, /data-action="close-cart"/);
  assert.match(html, />Tutup keranjang</);
});

test('sentPanel meng-escape nilai dari server', () => {
  const html = sentPanel({
    ...order,
    customer: '<script>alert(1)</script>',
    items: [{ ...order.items[0], name: '<b>Kopi</b>' }],
  });

  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;b&gt;Kopi&lt;\/b&gt;/);
});

test('cartBar menampilkan jumlah item dan total', () => {
  const bar = cartBar(cartWithTwoKopiAndOneTeh());

  assert.match(bar, /3 item/);
  assert.match(bar, /Rp 68\.000/);
});
