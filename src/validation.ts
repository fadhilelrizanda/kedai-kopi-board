import { OrderError, type NewOrderInput } from './orders.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Validasi bentuk body; aturan domain (menu ada, item tersedia) ada di createOrder.
export function validateNewOrder(body: unknown): NewOrderInput {
  if (!isRecord(body)) {
    throw new OrderError('INVALID_BODY', 'Body pesanan harus berupa objek JSON.');
  }

  const rawCustomer = body.customer;
  if (typeof rawCustomer !== 'string' || rawCustomer.trim() === '') {
    throw new OrderError('INVALID_CUSTOMER', 'Nama pelanggan wajib diisi.');
  }
  const customer = rawCustomer.trim();
  if (customer.length > 60) {
    throw new OrderError('INVALID_CUSTOMER', 'Nama pelanggan maksimal 60 karakter.');
  }

  const rawItems = body.items;
  if (!Array.isArray(rawItems)) {
    throw new OrderError('INVALID_ITEMS', 'Pesanan harus berisi daftar item.');
  }
  if (rawItems.length === 0) {
    throw new OrderError('INVALID_ITEMS', 'Pesanan harus berisi minimal satu item.');
  }
  if (rawItems.length > 20) {
    throw new OrderError('INVALID_ITEMS', 'Maksimal 20 jenis item per pesanan.');
  }

  const merged = new Map<number, number>();
  for (const rawItem of rawItems) {
    if (!isRecord(rawItem)) {
      throw new OrderError('INVALID_ITEMS', 'Setiap item harus berupa objek { menuId, qty }.');
    }

    const { menuId, qty } = rawItem;
    if (typeof menuId !== 'number' || !Number.isInteger(menuId) || menuId <= 0) {
      throw new OrderError('INVALID_MENU_ID', 'menuId harus bilangan bulat positif.');
    }
    if (typeof qty !== 'number' || !Number.isInteger(qty)) {
      throw new OrderError('INVALID_QTY', 'Jumlah item harus bilangan bulat.');
    }
    if (qty < 1 || qty > 20) {
      throw new OrderError('INVALID_QTY', 'Jumlah per item harus antara 1 dan 20.');
    }

    merged.set(menuId, (merged.get(menuId) ?? 0) + qty);
  }

  for (const qty of merged.values()) {
    if (qty > 20) {
      throw new OrderError('INVALID_QTY', 'Jumlah per item harus antara 1 dan 20.');
    }
  }

  let note = '';
  if (body.note !== undefined && body.note !== null) {
    if (typeof body.note !== 'string') {
      throw new OrderError('INVALID_NOTE', 'Catatan harus berupa teks.');
    }
    note = body.note.trim();
    if (note.length > 200) {
      throw new OrderError('INVALID_NOTE', 'Catatan maksimal 200 karakter.');
    }
  }

  return {
    customer,
    items: [...merged].map(([menuId, qty]) => ({ menuId, qty })),
    note,
  };
}
