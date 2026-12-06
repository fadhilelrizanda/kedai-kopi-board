import { jakartaDate } from './clock.js';
import type { Db } from './db.js';

export interface TodayStats {
  orderCount: number;
  revenue: number;
  topItem: { name: string; qty: number } | null;
}

interface SummaryRow {
  orderCount: number;
  revenue: number;
}

interface TopItemRow {
  name: string;
  qty: number;
}

const SUMMARY_SQL = `
  SELECT COUNT(*) AS orderCount, COALESCE(SUM(total), 0) AS revenue
  FROM orders
  WHERE order_date = ?
`;

// ORDER BY name ASC memakai collation BINARY SQLite, yang untuk nama Latin seed sama
// dengan localeCompare('id'); aturan resmi yang diuji adalah SQL ini.
const TOP_ITEM_SQL = `
  SELECT oi.name AS name, SUM(oi.qty) AS qty
  FROM order_items oi
  JOIN orders o ON o.id = oi.order_id
  WHERE o.order_date = ?
  GROUP BY oi.name
  ORDER BY qty DESC, oi.name ASC
`;

export function getTodayStats(db: Db, now: Date): TodayStats {
  const date = jakartaDate(now);

  const summary = db.prepare(SUMMARY_SQL).get(date) as SummaryRow;
  const top = db.prepare(TOP_ITEM_SQL).get(date) as TopItemRow | undefined;

  return {
    orderCount: summary.orderCount,
    revenue: summary.revenue,
    topItem: top === undefined ? null : { name: top.name, qty: top.qty },
  };
}
