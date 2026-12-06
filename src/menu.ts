import type { Db } from './db.js';
import { MENU_SEED, type Category } from './menu-seed.js';

export interface MenuItem {
  id: number;
  name: string;
  category: Category;
  price: number;
  available: boolean;
}

interface MenuRow {
  id: number;
  name: string;
  category: Category;
  price: number;
  available: number;
}

const LIST_MENU_SQL = `
  SELECT id, name, category, price, available
  FROM menu_items
  ORDER BY
    CASE category
      WHEN 'kopi' THEN 0
      WHEN 'non-kopi' THEN 1
      ELSE 2
    END,
    sort_order,
    id
`;

const SEED_MENU_SQL = `
  INSERT INTO menu_items (name, category, price, available, sort_order)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(name) DO NOTHING
`;

export function listMenu(db: Db): MenuItem[] {
  const rows = db.prepare(LIST_MENU_SQL).all() as MenuRow[];

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    available: row.available === 1,
  }));
}

export function seedMenu(db: Db): void {
  const insert = db.prepare(SEED_MENU_SQL);
  const seed = db.transaction(() => {
    MENU_SEED.forEach((item, index) => {
      insert.run(item.name, item.category, item.price, item.available ? 1 : 0, index + 1);
    });
  });

  seed();
}
