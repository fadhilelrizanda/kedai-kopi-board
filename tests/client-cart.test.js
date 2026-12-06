import assert from 'node:assert/strict';
import test from 'node:test';

import {
  add,
  clear,
  count,
  createCart,
  remove,
  setQty,
  toPayload,
  total,
} from '../public/client/cart.js';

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

const esKopiPandan = {
  id: 4,
  name: 'Es Kopi Pandan',
  category: 'kopi',
  price: 27000,
  available: false,
};

function entry(cart, menuId) {
  return cart.get(menuId);
}

test('createCart mengembalikan Map kosong', () => {
  const cart = createCart();

  assert.ok(cart instanceof Map);
  assert.equal(cart.size, 0);
  assert.equal(count(cart), 0);
  assert.equal(total(cart), 0);
});

test('menambah item menaikkan jumlah dan total dari harga item', () => {
  let cart = createCart();
  cart = add(cart, kopiSusu);
  cart = add(cart, kopiSusu);
  cart = add(cart, tehMelati);

  assert.equal(entry(cart, 1).qty, 2);
  assert.equal(entry(cart, 2).qty, 1);
  assert.equal(entry(cart, 1).item.price, 24000);
  assert.equal(count(cart), 3);
  assert.equal(total(cart), 2 * 24000 + 1 * 20000);
});

test('add tidak memutasi keranjang sebelumnya', () => {
  const before = createCart();
  const after = add(before, kopiSusu);

  assert.equal(before.size, 0);
  assert.equal(count(before), 0);
  assert.equal(count(after), 1);
  assert.notEqual(after, before);
});

test('add berhenti di batas 20 per item', () => {
  let cart = createCart();
  for (let i = 0; i < 20; i += 1) {
    cart = add(cart, kopiSusu);
  }
  const atLimit = cart;
  cart = add(cart, kopiSusu);

  assert.equal(entry(cart, 1).qty, 20);
  assert.equal(count(cart), 20);
  assert.equal(total(cart), 20 * 24000);
  assert.equal(count(atLimit), 20);
});

test('add item habis diabaikan dan tidak memutasi keranjang', () => {
  const before = createCart();
  const after = add(before, esKopiPandan);

  assert.equal(after.size, 0);
  assert.equal(count(after), 0);
  assert.equal(before.size, 0);
});

test('setQty 0 atau negatif menghapus baris', () => {
  let cart = add(createCart(), kopiSusu);

  const zero = setQty(cart, 1, 0);
  const negative = setQty(cart, 1, -2);

  assert.equal(zero.size, 0);
  assert.equal(negative.size, 0);
  assert.equal(cart.size, 1);
});

test('setQty di atas 20 dijepit ke 20', () => {
  const cart = add(createCart(), kopiSusu);
  const clamped = setQty(cart, 1, 25);

  assert.equal(entry(clamped, 1).qty, 20);
  assert.equal(count(clamped), 20);
  assert.equal(total(clamped), 20 * 24000);
});

test('setQty mengubah jumlah tanpa memutasi keranjang lama', () => {
  const before = add(createCart(), kopiSusu);
  const after = setQty(before, 1, 3);

  assert.equal(entry(before, 1).qty, 1);
  assert.equal(entry(after, 1).qty, 3);
  assert.equal(count(after), 3);
});

test('remove menghapus satu baris dan menyisakan baris lain', () => {
  let cart = add(add(createCart(), kopiSusu), tehMelati);
  cart = remove(cart, 1);

  assert.equal(cart.has(1), false);
  assert.equal(entry(cart, 2).qty, 1);
  assert.equal(count(cart), 1);
  assert.equal(total(cart), 20000);
});

test('clear mengembalikan keranjang kosong baru', () => {
  const cart = add(createCart(), kopiSusu);
  const emptied = clear(cart);

  assert.equal(emptied.size, 0);
  assert.equal(count(emptied), 0);
  assert.equal(cart.size, 1);
  assert.notEqual(emptied, cart);
});

test('toPayload hanya mengirim menuId dan qty tanpa harga', () => {
  let cart = createCart();
  cart = add(cart, kopiSusu);
  cart = add(cart, kopiSusu);
  cart = add(cart, tehMelati);

  const payload = toPayload(cart);

  assert.deepEqual(payload, {
    items: [
      { menuId: 1, qty: 2 },
      { menuId: 2, qty: 1 },
    ],
  });
  for (const item of payload.items) {
    assert.deepEqual(Object.keys(item).sort(), ['menuId', 'qty']);
  }
});
