import type { Db } from './db.js';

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

const NEXT_DAILY_NUMBER_SQL = `
  SELECT COALESCE(MAX(daily_number), 0) + 1 AS n
  FROM orders
  WHERE order_date = ?
`;

// Dibaca di dalam transaksi yang sama dengan INSERT (ADR 0003), bukan counter terpisah.
export function nextDailyNumber(db: Db, date: string): number {
  const row = db.prepare(NEXT_DAILY_NUMBER_SQL).get(date) as { n: number };
  return row.n;
}
