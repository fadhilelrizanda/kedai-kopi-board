export type Category = 'kopi' | 'non-kopi' | 'makanan';

export interface SeedItem {
  name: string;
  category: Category;
  price: number;
  available: boolean;
}

export const MENU_SEED: readonly SeedItem[] = [
  { name: 'Kopi Susu Gula Aren', category: 'kopi', price: 24000, available: true },
  { name: 'Americano', category: 'kopi', price: 20000, available: true },
  { name: 'Cappuccino', category: 'kopi', price: 26000, available: true },
  { name: 'Es Kopi Pandan', category: 'kopi', price: 27000, available: false },
  { name: 'Matcha Latte', category: 'non-kopi', price: 28000, available: true },
  { name: 'Cokelat Panas', category: 'non-kopi', price: 25000, available: true },
  { name: 'Teh Melati', category: 'non-kopi', price: 15000, available: true },
  { name: 'Lemon Tea', category: 'non-kopi', price: 18000, available: true },
  { name: 'Pisang Goreng', category: 'makanan', price: 15000, available: true },
  { name: 'Roti Bakar Srikaya', category: 'makanan', price: 18000, available: true },
  { name: 'Croissant Butter', category: 'makanan', price: 22000, available: false },
  { name: 'Kentang Goreng', category: 'makanan', price: 20000, available: true },
];
