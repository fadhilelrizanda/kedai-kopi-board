import {
  add,
  clear,
  count,
  createCart,
  remove,
  setQty,
  toPayload,
  total,
} from './client/cart.js';
import { cartBar, cartPanel, menuCard, sentPanel, summary } from './client/render.js';
import { formatRupiah } from './format.js';
import { categoryIcon } from './icons.js';

const CATEGORIES = [
  { key: 'kopi', label: 'Kopi', id: 'kategori-kopi' },
  { key: 'non-kopi', label: 'Non-kopi', id: 'kategori-non-kopi' },
  { key: 'makanan', label: 'Makanan', id: 'kategori-makanan' },
];

const STATUSES = ['baru', 'diseduh', 'siap', 'diambil'];

const NETWORK_MESSAGE = 'Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.';

const ERROR_TARGETS = {
  INVALID_CUSTOMER: 'customer',
  INVALID_ITEMS: 'items',
  INVALID_MENU_ID: 'items',
  INVALID_QTY: 'items',
  MENU_NOT_FOUND: 'items',
  ITEM_UNAVAILABLE: 'items',
  INVALID_NOTE: 'note',
};

let cart = createCart();
let customer = '';
let note = '';
let sending = false;
let lastOrder = null;
let error = null;
let menuById = new Map();
let panel = null;
let bar = null;

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} gagal (${response.status}).`);
  }
  return response.json();
}

function renderMenu(grid, items) {
  grid.innerHTML = CATEGORIES.map(({ key, label, id }) => {
    const cards = items
      .filter((item) => item.category === key)
      .map((item) => menuCard(item))
      .join('\n');

    return [
      '<section class="menu-group">',
      `  <h2 class="category-head" id="${id}">${categoryIcon(key)}<span>${label}</span></h2>`,
      `  <div class="menu-grid" aria-labelledby="${id}">`,
      cards,
      '  </div>',
      '</section>',
    ].join('\n');
  }).join('\n');
}

function updateSubmitState() {
  if (panel === null || lastOrder !== null) return;

  const submit = panel.querySelector('#order-form button[type="submit"]');
  if (submit === null) return;

  submit.disabled = sending || cart.size === 0 || customer.trim() === '';
  submit.textContent = sending ? 'Mengirim…' : 'Kirim pesanan';
}

function renderCart() {
  if (panel === null) return;

  panel.innerHTML =
    lastOrder === null
      ? cartPanel(cart, { customer, note, error })
      : sentPanel(lastOrder);

  if (bar !== null) {
    const occupied = panel.classList.contains('is-open');
    const visible = cart.size > 0 && lastOrder === null && !occupied;
    bar.hidden = !visible;
    bar.innerHTML = visible ? cartBar(cart) : '';
    if (visible) {
      bar.setAttribute(
        'aria-label',
        `Buka keranjang, ${count(cart)} item, ${formatRupiah(total(cart))}`,
      );
    } else {
      bar.removeAttribute('aria-label');
    }
  }

  updateSubmitState();
}

function clearFieldError(field) {
  if (error === null || error.target !== field) return;
  error = null;
  const selector = field === 'customer' ? '#customer' : '#note';
  panel?.querySelector(selector)?.removeAttribute('aria-invalid');
  panel?.querySelector('.cart__error')?.remove();
}

function focusErrorTarget(target) {
  if (target === 'customer') panel?.querySelector('#customer')?.focus();
  if (target === 'note') panel?.querySelector('#note')?.focus();
}

function mapError(serverError) {
  const code = typeof serverError.code === 'string' ? serverError.code : 'UNKNOWN';
  return {
    code,
    target: ERROR_TARGETS[code] ?? 'submit',
    message:
      typeof serverError.message === 'string' && serverError.message !== ''
        ? serverError.message
        : 'Pesanan tidak dapat dikirim.',
  };
}

function failOrder() {
  sending = false;
  error = { code: 'NETWORK', target: 'submit', message: NETWORK_MESSAGE };
  panel?.classList.add('is-open');
  renderCart();
}

async function submitOrder() {
  if (sending || cart.size === 0 || customer.trim() === '') return;

  sending = true;
  error = null;
  renderCart();

  let response;
  try {
    response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        customer: customer.trim(),
        items: toPayload(cart).items,
        note: note.trim(),
      }),
    });
  } catch {
    failOrder();
    return;
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.status === 201 && body !== null && body.order !== undefined) {
    lastOrder = body.order;
    cart = clear(cart);
    customer = '';
    note = '';
    error = null;
    sending = false;
    panel?.classList.add('is-open');
    renderCart();
    panel?.querySelector('[data-action="new-order"]')?.focus();
    return;
  }

  if (response.status === 400 && body !== null && body.error !== undefined) {
    error = mapError(body.error);
    sending = false;
    panel?.classList.add('is-open');
    renderCart();
    focusErrorTarget(error.target);
    return;
  }

  failOrder();
}

function handleClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const addButton = target.closest('[data-add]');
  if (addButton !== null) {
    if (addButton.disabled || lastOrder !== null) return;
    const menuId = Number(addButton.dataset.add);
    const item = menuById.get(menuId);
    if (item === undefined || item.available === false) return;
    cart = add(cart, item);
    error = null;
    renderCart();
    return;
  }

  const upButton = target.closest('[data-qty-up]');
  if (upButton !== null) {
    const menuId = Number(upButton.dataset.qtyUp);
    const entry = cart.get(menuId);
    if (entry !== undefined) {
      cart = setQty(cart, menuId, entry.qty + 1);
      error = null;
      renderCart();
    }
    return;
  }

  const downButton = target.closest('[data-qty-down]');
  if (downButton !== null) {
    const menuId = Number(downButton.dataset.qtyDown);
    const entry = cart.get(menuId);
    if (entry !== undefined) {
      cart = setQty(cart, menuId, entry.qty - 1);
      error = null;
      renderCart();
    }
    return;
  }

  const removeButton = target.closest('[data-remove]');
  if (removeButton !== null) {
    cart = remove(cart, Number(removeButton.dataset.remove));
    error = null;
    renderCart();
    return;
  }

  const action = target.closest('[data-action]');
  if (action === null) return;

  if (action.dataset.action === 'new-order') {
    cart = clear(cart);
    customer = '';
    note = '';
    lastOrder = null;
    error = null;
    sending = false;
    renderCart();
    panel?.querySelector('#customer')?.focus();
  } else if (action.dataset.action === 'toggle-cart') {
    if (panel === null) return;
    panel.classList.add('is-open');
    renderCart();
    panel.querySelector('[data-action="close-cart"]')?.focus();
  } else if (action.dataset.action === 'close-cart') {
    if (lastOrder !== null) {
      lastOrder = null;
      error = null;
    }
    panel?.classList.remove('is-open');
    renderCart();
    if (bar !== null && !bar.hidden) bar.focus();
  }
}

function handleInput(event) {
  const target = event.target;

  if (target instanceof HTMLInputElement && target.id === 'customer') {
    customer = target.value;
    clearFieldError('customer');
    updateSubmitState();
    return;
  }

  if (target instanceof HTMLTextAreaElement && target.id === 'note') {
    note = target.value;
    clearFieldError('note');
  }
}

function handleSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== 'order-form') return;
  event.preventDefault();
  void submitOrder();
}

function renderBoardCounts(orders) {
  const counts = new Map(STATUSES.map((status) => [status, 0]));

  for (const order of Array.isArray(orders) ? orders : []) {
    if (counts.has(order.status)) {
      counts.set(order.status, counts.get(order.status) + 1);
    }
  }

  for (const column of document.querySelectorAll('.board__col')) {
    const status = column.dataset.status;
    const count = column.querySelector('.count');
    if (status !== undefined && count !== null) {
      count.textContent = String(counts.get(status) ?? 0);
    }
  }
}

export async function startKasir() {
  if (typeof document === 'undefined') return;

  const grid = document.querySelector('#menu-grid');
  const summaryElement = document.querySelector('#summary');
  panel = document.querySelector('#cart-panel');
  bar = document.querySelector('#cart-bar');
  if (grid === null || summaryElement === null || panel === null || bar === null) return;

  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('submit', handleSubmit);
  renderCart();

  const [menuResult, statsResult] = await Promise.allSettled([
    getJson('/api/menu'),
    getJson('/api/stats'),
  ]);

  if (menuResult.status === 'fulfilled') {
    const items = Array.isArray(menuResult.value.items) ? menuResult.value.items : [];
    menuById = new Map(items.map((item) => [item.id, item]));
    renderMenu(grid, items);
  } else {
    grid.innerHTML =
      '<p class="load-error" role="alert">Memuat menu gagal. Coba muat ulang halaman.</p>';
  }

  if (statsResult.status === 'fulfilled') {
    summaryElement.innerHTML = summary(statsResult.value.stats);
  }
}

export async function startBoardStub() {
  if (typeof document === 'undefined') return;

  const summaryElement = document.querySelector('#summary');
  const [statsResult, ordersResult] = await Promise.allSettled([
    getJson('/api/stats'),
    getJson('/api/orders'),
  ]);

  if (statsResult.status === 'fulfilled' && summaryElement !== null) {
    summaryElement.innerHTML = summary(statsResult.value.stats);
  }

  if (ordersResult.status === 'fulfilled') {
    renderBoardCounts(ordersResult.value.orders);
  }
}

function init() {
  if (typeof document === 'undefined') return;

  const page = document.documentElement.dataset.page;
  if (page === 'kasir') void startKasir();
  if (page === 'barista') void startBoardStub();
}

init();
