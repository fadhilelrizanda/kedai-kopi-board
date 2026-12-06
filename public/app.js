import { menuCard, summary } from './client/render.js';
import { categoryIcon } from './icons.js';

const CATEGORIES = [
  { key: 'kopi', label: 'Kopi', id: 'kategori-kopi' },
  { key: 'non-kopi', label: 'Non-kopi', id: 'kategori-non-kopi' },
  { key: 'makanan', label: 'Makanan', id: 'kategori-makanan' },
];

const STATUSES = ['baru', 'diseduh', 'siap', 'diambil'];

const FALLBACK_SUMMARY = [
  '<div class="summary__stat">',
  '  <span class="summary__label">Pesanan hari ini</span>',
  '  <span class="summary__value">—</span>',
  '  <span class="summary__note">tiket</span>',
  '</div>',
  '<div class="summary__stat">',
  '  <span class="summary__label">Omzet hari ini</span>',
  '  <span class="summary__value">—</span>',
  '  <span class="summary__note">rupiah</span>',
  '</div>',
  '<div class="summary__stat">',
  '  <span class="summary__label">Item terlaris</span>',
  '  <span class="summary__value">—</span>',
  '  <span class="summary__note">Belum ada pesanan</span>',
  '</div>',
].join('\n');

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

function installAddListener(grid) {
  grid.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('[data-add]');
    if (button === null || button.disabled) return;
    // Plan 07 mengganti cabang ini dengan penambahan item ke keranjang.
  });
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
  if (grid === null || summaryElement === null) return;

  installAddListener(grid);
  const [menuResult, statsResult] = await Promise.allSettled([
    getJson('/api/menu'),
    getJson('/api/stats'),
  ]);

  if (menuResult.status === 'fulfilled') {
    renderMenu(grid, menuResult.value.items);
  } else {
    grid.innerHTML =
      '<p class="load-error" role="alert">Memuat menu gagal. Coba muat ulang halaman.</p>';
  }

  if (statsResult.status === 'fulfilled') {
    summaryElement.innerHTML = summary(statsResult.value.stats);
  } else {
    summaryElement.innerHTML = FALLBACK_SUMMARY;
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
