import type { Cart } from './cart.js';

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

export interface EmptyStateOptions {
  icon?: string | null;
  className?: string;
}

export interface ErrorStateOptions {
  actionLabel?: string | null;
  actionName?: string | null;
}

export function escapeHtml(value: unknown): string;
export function menuCard(item: MenuItem): string;
export function loadingState(message: string): string;
export function emptyState(message: string, options?: EmptyStateOptions): string;
export function errorState(message: string, options?: ErrorStateOptions): string;
export function summary(stats?: Stats | null): string;

export type CartErrorTarget = 'customer' | 'items' | 'note' | 'submit';

export interface CartError {
  code: string;
  target: CartErrorTarget;
  message: string;
}

export interface CartPanelState {
  customer: string;
  note: string;
  error: CartError | null;
}

export interface OrderItem {
  menuId: number;
  name: string;
  price: number;
  qty: number;
}

export interface SentOrder {
  id: number;
  dailyNumber: number;
  customer: string;
  note: string;
  status: 'baru' | 'diseduh' | 'siap' | 'diambil';
  total: number;
  createdAt: string;
  items: OrderItem[];
}

export function cartPanel(cart: Cart, state: CartPanelState): string;
export function cartBar(cart: Cart): string;
export function sentPanel(order: SentOrder): string;
