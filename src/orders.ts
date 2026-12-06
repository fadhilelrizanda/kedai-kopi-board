import type { Db } from './db.js';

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
