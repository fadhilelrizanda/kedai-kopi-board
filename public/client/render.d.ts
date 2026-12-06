export interface MenuItem {
  id: number;
  name: string;
  category: 'kopi' | 'non-kopi' | 'makanan';
  price: number;
  available: boolean;
}

export interface Stats {
  orderCount: number;
  revenue: number;
  topItem: { name: string; qty: number } | null;
}

export function escapeHtml(value: unknown): string;
export function menuCard(item: MenuItem): string;
export function summary(stats: Stats): string;
