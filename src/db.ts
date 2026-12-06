import Database from 'better-sqlite3';

export type Db = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS menu_items (
  id          INTEGER PRIMARY KEY,
  name        TEXT    NOT NULL UNIQUE,
  category    TEXT    NOT NULL CHECK (category IN ('kopi','non-kopi','makanan')),
  price       INTEGER NOT NULL CHECK (price > 0),
  available   INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0,1)),
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  daily_number INTEGER NOT NULL CHECK (daily_number > 0),
  order_date   TEXT    NOT NULL,
  customer     TEXT    NOT NULL,
  note         TEXT    NOT NULL DEFAULT '',
  status       TEXT    NOT NULL DEFAULT 'baru'
                 CHECK (status IN ('baru','diseduh','siap','diambil')),
  total        INTEGER NOT NULL CHECK (total >= 0),
  created_at   TEXT    NOT NULL,
  updated_at   TEXT    NOT NULL,
  UNIQUE (order_date, daily_number)
);

CREATE TABLE IF NOT EXISTS order_items (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_id  INTEGER NOT NULL REFERENCES menu_items(id),
  name     TEXT    NOT NULL,
  price    INTEGER NOT NULL,
  qty      INTEGER NOT NULL CHECK (qty > 0)
);

CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);
`;

export function openDatabase(file: string): Db {
  const db = new Database(file);
  if (file !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}

export function migrate(db: Db): void {
  db.exec(SCHEMA);
}
