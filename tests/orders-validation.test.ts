import assert from 'node:assert/strict';
import test from 'node:test';

import { OrderError } from '../src/orders.js';
import { validateNewOrder } from '../src/validation.js';

function validBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    customer: 'Rani',
    items: [{ menuId: 1, qty: 1 }],
    ...overrides,
  };
}

function expectRejected(body: unknown, code: string, message: string): void {
  assert.throws(
    () => validateNewOrder(body),
    (err: unknown) => {
      assert.ok(err instanceof OrderError);
      assert.equal(err.code, code);
      assert.equal(err.message, message);
      return true;
    },
  );
}

test('body bukan objek ditolak INVALID_BODY', () => {
  for (const body of [null, 'pesanan', 42, [validBody()]]) {
    expectRejected(body, 'INVALID_BODY', 'Body pesanan harus berupa objek JSON.');
  }
});

test('customer tidak ada ditolak INVALID_CUSTOMER', () => {
  expectRejected(validBody({ customer: undefined }), 'INVALID_CUSTOMER', 'Nama pelanggan wajib diisi.');
});

test('customer kosong atau hanya spasi ditolak INVALID_CUSTOMER', () => {
  for (const customer of ['', '   ']) {
    expectRejected(validBody({ customer }), 'INVALID_CUSTOMER', 'Nama pelanggan wajib diisi.');
  }
});

test('customer bukan string ditolak INVALID_CUSTOMER', () => {
  expectRejected(validBody({ customer: 7 }), 'INVALID_CUSTOMER', 'Nama pelanggan wajib diisi.');
});

test('customer lebih dari 60 karakter ditolak INVALID_CUSTOMER', () => {
  expectRejected(
    validBody({ customer: 'a'.repeat(61) }),
    'INVALID_CUSTOMER',
    'Nama pelanggan maksimal 60 karakter.',
  );
});

test('customer di-trim sebelum dihitung dan dikembalikan', () => {
  const input = validateNewOrder(validBody({ customer: '  Rani  ' }));

  assert.equal(input.customer, 'Rani');
});

test('items tidak ada ditolak INVALID_ITEMS', () => {
  expectRejected(validBody({ items: undefined }), 'INVALID_ITEMS', 'Pesanan harus berisi daftar item.');
});

test('items bukan array ditolak INVALID_ITEMS', () => {
  expectRejected(validBody({ items: 'x' }), 'INVALID_ITEMS', 'Pesanan harus berisi daftar item.');
});

test('items kosong ditolak INVALID_ITEMS', () => {
  expectRejected(validBody({ items: [] }), 'INVALID_ITEMS', 'Pesanan harus berisi minimal satu item.');
});

test('lebih dari 20 baris item ditolak INVALID_ITEMS', () => {
  const items = Array.from({ length: 21 }, () => ({ menuId: 1, qty: 1 }));
  expectRejected(validBody({ items }), 'INVALID_ITEMS', 'Maksimal 20 jenis item per pesanan.');
});

test('elemen item bukan objek ditolak INVALID_ITEMS', () => {
  expectRejected(
    validBody({ items: [null] }),
    'INVALID_ITEMS',
    'Setiap item harus berupa objek { menuId, qty }.',
  );
});

test('menuId bukan bilangan bulat positif ditolak INVALID_MENU_ID', () => {
  for (const menuId of [0, -1, 1.5, '1', null]) {
    expectRejected(
      validBody({ items: [{ menuId, qty: 1 }] }),
      'INVALID_MENU_ID',
      'menuId harus bilangan bulat positif.',
    );
  }
});

test('qty bukan bilangan bulat ditolak INVALID_QTY', () => {
  expectRejected(
    validBody({ items: [{ menuId: 1, qty: 1.5 }] }),
    'INVALID_QTY',
    'Jumlah item harus bilangan bulat.',
  );
});

test('qty di luar 1 sampai 20 ditolak INVALID_QTY', () => {
  for (const qty of [0, 21]) {
    expectRejected(
      validBody({ items: [{ menuId: 1, qty }] }),
      'INVALID_QTY',
      'Jumlah per item harus antara 1 dan 20.',
    );
  }
});

test('qty 20 diterima', () => {
  const input = validateNewOrder(validBody({ items: [{ menuId: 1, qty: 20 }] }));

  assert.deepEqual(input.items, [{ menuId: 1, qty: 20 }]);
});

test('note bukan string ditolak INVALID_NOTE', () => {
  expectRejected(validBody({ note: 5 }), 'INVALID_NOTE', 'Catatan harus berupa teks.');
});

test('note lebih dari 200 karakter ditolak INVALID_NOTE', () => {
  expectRejected(
    validBody({ note: 'a'.repeat(201) }),
    'INVALID_NOTE',
    'Catatan maksimal 200 karakter.',
  );
});

test('note null dianggap tidak ada', () => {
  const input = validateNewOrder(validBody({ note: null }));

  assert.equal(input.note, '');
});

test('duplikat menuId digabung jumlahnya', () => {
  const input = validateNewOrder(
    validBody({ items: [{ menuId: 1, qty: 2 }, { menuId: 2, qty: 1 }, { menuId: 1, qty: 3 }] }),
  );

  assert.deepEqual(input.items, [
    { menuId: 1, qty: 5 },
    { menuId: 2, qty: 1 },
  ]);
});

test('qty gabungan duplikat tidak boleh lebih dari 20', () => {
  expectRejected(
    validBody({ items: [{ menuId: 1, qty: 15 }, { menuId: 1, qty: 6 }] }),
    'INVALID_QTY',
    'Jumlah per item harus antara 1 dan 20.',
  );
});
