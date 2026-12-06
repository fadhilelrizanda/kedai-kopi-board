import { jakartaDate } from './clock.js';
import type { Db } from './db.js';

export type OrderStatus = 'baru' | 'diseduh' | 'siap' | 'diambil';

export interface OrderItemView {
  menuId: number;
  name: string;
  price: number;
  qty: number;
}

export interface OrderView {
  id: number;
  dailyNumber: number;
  customer: string;
  note: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: OrderItemView[];
}

export type OrderErrorCode =
  | 'INVALID_BODY'
  | 'INVALID_CUSTOMER'
  | 'INVALID_ITEMS'
  | 'INVALID_MENU_ID'
  | 'INVALID_QTY'
  | 'INVALID_NOTE'
  | 'INVALID_ID'
  | 'INVALID_STATUS'
  | 'INVALID_JSON'
  | 'MENU_NOT_FOUND'
  | 'ITEM_UNAVAILABLE'
  | 'ORDER_NOT_FOUND'
  | 'INVALID_TRANSITION';

export class OrderError extends Error {
  constructor(
    readonly code: OrderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'OrderError';
  }
}

export interface NewOrderInput {
  customer: string;
  items: { menuId: number; qty: number }[];
  note?: string;
}

interface OrderRow {
  id: number;
  daily_number: number;
  customer: string;
  note: string;
  status: OrderStatus;
  total: number;
  created_at: string;
}

interface OrderItemRow {
  menu_id: number;
  name: string;
  price: number;
  qty: number;
}

interface MenuLookupRow {
  id: number;
  name: string;
  price: number;
  available: number;
}

const NEXT_DAILY_NUMBER_SQL = `
  SELECT COALESCE(MAX(daily_number), 0) + 1 AS n
  FROM orders
  WHERE order_date = ?
`;

const GET_ORDER_SQL = `
  SELECT id, daily_number, customer, note, status, total, created_at
  FROM orders
  WHERE id = ?
`;

const GET_ORDER_ITEMS_SQL = `
  SELECT menu_id, name, price, qty
  FROM order_items
  WHERE order_id = ?
  ORDER BY id
`;

const LIST_TODAY_IDS_SQL = `
  SELECT id
  FROM orders
  WHERE order_date = ?
  ORDER BY daily_number
`;

const LOOKUP_MENU_SQL = `
  SELECT id, name, price, available
  FROM menu_items
  WHERE id = ?
`;

const INSERT_ORDER_SQL = `
  INSERT INTO orders
    (daily_number, order_date, customer, note, status, total, created_at, updated_at)
  VALUES (?, ?, ?, ?, 'baru', ?, ?, ?)
`;

const INSERT_ORDER_ITEM_SQL = `
  INSERT INTO order_items (order_id, menu_id, name, price, qty)
  VALUES (?, ?, ?, ?, ?)
`;

const UPDATE_STATUS_SQL = `
  UPDATE orders
  SET status = ?, updated_at = ?
  WHERE id = ?
`;

const STATUSES: readonly OrderStatus[] = ['baru', 'diseduh', 'siap', 'diambil'];

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  baru: 'diseduh',
  diseduh: 'siap',
  siap: 'diambil',
  diambil: null,
};

// Dibaca di dalam transaksi yang sama dengan INSERT (ADR 0003), bukan counter terpisah.
export function nextDailyNumber(db: Db, date: string): number {
  const row = db.prepare(NEXT_DAILY_NUMBER_SQL).get(date) as { n: number };
  return row.n;
}

function getOrder(db: Db, id: number): OrderView | null {
  const row = db.prepare(GET_ORDER_SQL).get(id) as OrderRow | undefined;
  if (row === undefined) return null;

  const itemRows = db.prepare(GET_ORDER_ITEMS_SQL).all(id) as OrderItemRow[];

  return {
    id: row.id,
    dailyNumber: row.daily_number,
    customer: row.customer,
    note: row.note,
    status: row.status,
    total: row.total,
    createdAt: row.created_at,
    items: itemRows.map((item) => ({
      menuId: item.menu_id,
      name: item.name,
      price: item.price,
      qty: item.qty,
    })),
  };
}

export function createOrder(db: Db, now: Date, input: NewOrderInput): OrderView {
  const date = jakartaDate(now);
  const created = now.toISOString();

  const insert = db.transaction((): number => {
    const merged = new Map<number, number>();
    for (const item of input.items) {
      merged.set(item.menuId, (merged.get(item.menuId) ?? 0) + item.qty);
    }

    const items: { menuId: number; name: string; price: number; qty: number }[] = [];
    let total = 0;

    for (const [menuId, qty] of merged) {
      const menu = db.prepare(LOOKUP_MENU_SQL).get(menuId) as MenuLookupRow | undefined;
      if (menu === undefined) {
        throw new OrderError('MENU_NOT_FOUND', `Item menu dengan id ${menuId} tidak ditemukan.`);
      }
      if (menu.available === 0) {
        throw new OrderError(
          'ITEM_UNAVAILABLE',
          `${menu.name} sedang habis, hapus dari pesanan atau pilih item lain.`,
        );
      }

      items.push({ menuId, name: menu.name, price: menu.price, qty });
      total += menu.price * qty;
    }

    const dailyNumber = nextDailyNumber(db, date);
    const inserted = db
      .prepare(INSERT_ORDER_SQL)
      .run(dailyNumber, date, input.customer, input.note ?? '', total, created, created);
    const orderId = Number(inserted.lastInsertRowid);

    for (const item of items) {
      db.prepare(INSERT_ORDER_ITEM_SQL).run(orderId, item.menuId, item.name, item.price, item.qty);
    }

    return orderId;
  });

  const orderId = insert.immediate();
  const order = getOrder(db, orderId);
  if (order === null) {
    throw new Error(`Pesanan ${orderId} gagal dibaca setelah disisipkan.`);
  }
  return order;
}

export function listTodayOrders(db: Db, now: Date): OrderView[] {
  const date = jakartaDate(now);
  const rows = db.prepare(LIST_TODAY_IDS_SQL).all(date) as { id: number }[];

  return rows
    .map((row) => getOrder(db, row.id))
    .filter((order): order is OrderView => order !== null);
}

export function advanceStatus(db: Db, id: number, next: string, now: Date): OrderView {
  const order = getOrder(db, id);
  if (order === null) {
    throw new OrderError('ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }

  if (!STATUSES.includes(next as OrderStatus)) {
    throw new OrderError(
      'INVALID_STATUS',
      'Status harus salah satu dari: baru, diseduh, siap, diambil.',
    );
  }

  if (order.status === 'diambil') {
    throw new OrderError(
      'INVALID_TRANSITION',
      'Pesanan yang sudah diambil tidak bisa diubah lagi.',
    );
  }

  const expected = NEXT_STATUS[order.status];
  if (expected !== next) {
    throw new OrderError(
      'INVALID_TRANSITION',
      `Pesanan berstatus ${order.status} hanya bisa maju ke ${expected}.`,
    );
  }

  db.prepare(UPDATE_STATUS_SQL).run(next, now.toISOString(), id);

  const updated = getOrder(db, id);
  if (updated === null) {
    throw new Error(`Pesanan ${id} gagal dibaca setelah diperbarui.`);
  }
  return updated;
}
