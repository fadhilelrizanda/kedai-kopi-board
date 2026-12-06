export interface MenuItem {
  id: number;
  name: string;
  category: 'kopi' | 'non-kopi' | 'makanan';
  price: number;
  available: boolean;
}

export interface CartEntry {
  item: MenuItem;
  qty: number;
}

export type Cart = Map<number, CartEntry>;

export interface CartPayloadItem {
  menuId: number;
  qty: number;
}

export interface CartPayload {
  items: CartPayloadItem[];
}

export function createCart(): Cart;
export function add(cart: Cart, item: MenuItem): Cart;
export function setQty(cart: Cart, menuId: number, qty: number): Cart;
export function remove(cart: Cart, menuId: number): Cart;
export function clear(cart: Cart): Cart;
export function count(cart: Cart): number;
export function total(cart: Cart): number;
export function toPayload(cart: Cart): CartPayload;
