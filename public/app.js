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
import {
  STATUSES,
  boardSignature,
  columnHtml,
  groupOrders,
  ticketHtml,
} from './client/board.js';
import {
  cartBar,
  cartPanel,
  emptyState,
  errorState,
  loadingState,
  menuCard,
  sentPanel,
  summary,
} from './client/render.js';
import { formatRupiah } from './format.js';
import { categoryIcon } from './icons.js';

const CATEGORIES = [
  { key: 'kopi', label: 'Kopi', id: 'kategori-kopi' },
  { key: 'non-kopi', label: 'Non-kopi', id: 'kategori-non-kopi' },
  { key: 'makanan', label: 'Makanan', id: 'kategori-makanan' },
];

const NETWORK_MESSAGE = 'Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.';
const MENU_LOAD_ERROR = 'Menu gagal dimuat. Periksa koneksi lalu muat ulang.';
const BOARD_LOAD_ERROR = 'Papan gagal diperbarui. Mencoba lagi…';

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
let boardStarted = false;

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} gagal (${response.status}).`);
  }
  return response.json();
}

async function refreshStats() {
  const summaryElement = document.querySelector('#summary');
  if (summaryElement === null) return;

  try {
    const body = await getJson('/api/stats');
    summaryElement.innerHTML = summary(body.stats);
  } catch {
    // Ringkasan tetap seperti sebelumnya; aksi utama tidak ikut gagal.
  }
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
    await refreshStats();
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

  async function loadKasirData() {
    grid.innerHTML = loadingState('Memuat menu…');

    const [menuResult, statsResult] = await Promise.allSettled([
      getJson('/api/menu'),
      getJson('/api/stats'),
    ]);

    if (menuResult.status === 'fulfilled') {
      const items = Array.isArray(menuResult.value.items) ? menuResult.value.items : [];
      menuById = new Map(items.map((item) => [item.id, item]));
      if (items.length === 0) {
        grid.innerHTML = emptyState('Belum ada menu hari ini.');
      } else {
        renderMenu(grid, items);
      }
    } else {
      grid.innerHTML = errorState(MENU_LOAD_ERROR, {
        actionLabel: 'Coba lagi',
        actionName: 'retry-menu',
      });
    }

    if (statsResult.status === 'fulfilled') {
      summaryElement.innerHTML = summary(statsResult.value.stats);
    }
  }

  grid.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-action="retry-menu"]') === null) return;
    void loadKasirData();
  });

  await loadKasirData();
}

export async function startBoard() {
  if (typeof document === 'undefined' || boardStarted) return;

  const board = document.querySelector('#board');
  if (board === null) return;
  boardStarted = true;

  const summaryElement = document.querySelector('#summary');
  const statusElement = document.querySelector('#board-status');
  let orders = [];
  const meta = new Map();
  let lastSig = '';
  let inflight = null;
  let consecutiveFailures = 0;
  let lastCount = null;
  let announceTimer = null;

  function metaObject() {
    return Object.fromEntries(meta);
  }

  function renderBoard() {
    const groups = groupOrders(orders);

    for (const status of STATUSES) {
      const column = board.querySelector(`[data-status="${status}"]`);
      if (column === null) continue;

      const list = column.querySelector('.board__list');
      if (list !== null) list.innerHTML = columnHtml(status, orders, metaObject());

      const count = column.querySelector('.count');
      if (count !== null) count.textContent = String(groups[status].length);
    }
  }

  function renderTicket(id) {
    const order = orders.find((entry) => entry.id === id);
    if (order === undefined) return;

    const current = board.querySelector(`article[data-order-id="${id}"]`);
    if (current === null) return;

    const info = meta.get(id);
    const holder = document.createElement('div');
    holder.innerHTML = ticketHtml(order, {
      error: typeof info?.error === 'string' ? info.error : '',
      pending: info?.pending === true,
    });
    const next = holder.firstElementChild;
    if (next !== null) current.replaceWith(next);
  }

  function showBoardFailure() {
    if (statusElement === null) return;
    statusElement.textContent = BOARD_LOAD_ERROR;
  }

  function clearBoardFailure() {
    if (statusElement !== null && statusElement.textContent === BOARD_LOAD_ERROR) {
      statusElement.textContent = '';
    }
  }

  function announceNewOrders(count) {
    if (statusElement === null) return;

    const message = `${count} pesanan baru`;
    statusElement.textContent = message;
    if (announceTimer !== null) clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      if (statusElement.textContent === message) statusElement.textContent = '';
      announceTimer = null;
    }, 5000);
  }

  async function load() {
    const [ordersResult, statsResult] = await Promise.allSettled([
      fetch('/api/orders', { cache: 'no-store' }),
      fetch('/api/stats', { cache: 'no-store' }),
    ]);

    if (ordersResult.status === 'rejected') throw ordersResult.reason;

    const response = ordersResult.value;
    if (!response.ok) {
      throw new Error(`GET /api/orders gagal (${response.status}).`);
    }

    const body = await response.json();
    if (!Array.isArray(body.orders)) {
      throw new Error('Respons /api/orders tidak berisi daftar pesanan.');
    }

    const previousCount = lastCount;
    orders = body.orders;
    const sig = boardSignature(orders, metaObject());
    const changed = sig !== lastSig;
    if (changed) {
      renderBoard();
      lastSig = sig;
    }

    consecutiveFailures = 0;
    clearBoardFailure();

    const count = orders.length;
    if (changed && previousCount !== null && count > previousCount) {
      announceNewOrders(count - previousCount);
    }
    lastCount = count;

    if (statsResult.status === 'fulfilled' && statsResult.value.ok) {
      try {
        const statsBody = await statsResult.value.json();
        if (summaryElement !== null) summaryElement.innerHTML = summary(statsBody.stats);
      } catch {
        // Ringkasan tetap seperti sebelumnya; tiket tidak ikut gagal.
      }
    }
  }

  function refresh({ force = false } = {}) {
    if (inflight !== null) {
      if (!force) return inflight;
      return inflight.catch(() => {}).then(() => refresh());
    }

    const request = load()
      .catch(() => {
        consecutiveFailures += 1;
        if (consecutiveFailures >= 2) showBoardFailure();
      })
      .finally(() => {
        if (inflight === request) inflight = null;
      });
    inflight = request;
    return request;
  }

  async function advance(button) {
    const id = Number(button.dataset.advance);
    const next = button.dataset.next;
    if (!Number.isInteger(id) || typeof next !== 'string' || next === '') return;
    if (meta.get(id)?.pending === true) return;

    meta.set(id, { pending: true });
    renderTicket(id);

    let response;
    try {
      response = await fetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
    } catch {
      meta.set(id, { error: 'Gagal memajukan pesanan. Coba lagi.' });
      renderTicket(id);
      return;
    }

    if (response.status === 200) {
      meta.delete(id);
      await refresh({ force: true });
      return;
    }

    if (response.status === 404) {
      meta.set(id, { error: 'Pesanan tidak ditemukan lagi.' });
      renderTicket(id);
      await refresh({ force: true });
      return;
    }

    if (response.status === 409) {
      meta.set(id, { error: 'Pesanan sudah berubah. Papan akan disegarkan.' });
      renderTicket(id);
      setTimeout(() => {
        void refresh({ force: true });
      }, 400);
      return;
    }

    meta.set(id, { error: 'Gagal memajukan pesanan. Coba lagi.' });
    renderTicket(id);
  }

  function handleBoardClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest('[data-advance]');
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    void advance(button);
  }

  board.addEventListener('click', handleBoardClick);
  void refresh();

  setInterval(() => {
    if (document.visibilityState === 'visible') void refresh();
  }, 5000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refresh();
  });
}

function init() {
  if (typeof document === 'undefined') return;

  const page = document.documentElement.dataset.page;
  if (page === 'kasir') void startKasir();
  if (page === 'barista') void startBoard();
}

init();
