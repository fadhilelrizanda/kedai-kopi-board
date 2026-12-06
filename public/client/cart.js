const MAX_QTY = 20;

export function createCart() {
  return new Map();
}

export function add(cart, item) {
  if (item.available === false) return cart;

  const existing = cart.get(item.id);
  const qty = existing === undefined ? 1 : Math.min(MAX_QTY, existing.qty + 1);
  if (existing !== undefined && qty === existing.qty) return cart;

  const next = new Map(cart);
  next.set(item.id, { item: existing === undefined ? item : existing.item, qty });
  return next;
}

export function setQty(cart, menuId, qty) {
  const existing = cart.get(menuId);
  if (existing === undefined) return cart;

  const next = new Map(cart);
  if (qty <= 0) {
    next.delete(menuId);
    return next;
  }

  const clamped = Math.min(MAX_QTY, qty);
  if (clamped === existing.qty) return cart;

  next.set(menuId, { item: existing.item, qty: clamped });
  return next;
}

export function remove(cart, menuId) {
  if (!cart.has(menuId)) return cart;

  const next = new Map(cart);
  next.delete(menuId);
  return next;
}

export function clear(cart) {
  return new Map();
}

export function count(cart) {
  let total = 0;
  for (const { qty } of cart.values()) {
    total += qty;
  }
  return total;
}

export function total(cart) {
  let sum = 0;
  for (const { item, qty } of cart.values()) {
    sum += item.price * qty;
  }
  return sum;
}

export function toPayload(cart) {
  return {
    items: [...cart].map(([menuId, { qty }]) => ({ menuId, qty })),
  };
}
