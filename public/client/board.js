import { escapeHtml } from './render.js';

export const STATUSES = ['baru', 'diseduh', 'siap', 'diambil'];

export const NEXT_STATUS = {
  baru: 'diseduh',
  diseduh: 'siap',
  siap: 'diambil',
  diambil: null,
};

export const ACTION_LABEL = {
  baru: 'Mulai seduh',
  diseduh: 'Tandai siap',
  siap: 'Sudah diambil',
  diambil: null,
};

export const STATUS_LABEL = {
  baru: 'Baru',
  diseduh: 'Diseduh',
  siap: 'Siap',
  diambil: 'Diambil',
};

const EMPTY_COLUMN = 'Tidak ada tiket';

export function groupOrders(orders) {
  const groups = { baru: [], diseduh: [], siap: [], diambil: [] };

  for (const order of Array.isArray(orders) ? orders : []) {
    if (order === null || typeof order !== 'object') continue;
    if (!STATUSES.includes(order.status)) continue;
    groups[order.status].push(order);
  }

  for (const status of STATUSES) {
    groups[status].sort((left, right) => left.dailyNumber - right.dailyNumber);
  }

  return groups;
}

export function statusStamp(status) {
  const label = STATUS_LABEL[status] ?? status;
  return `<span class="stamp stamp--${escapeHtml(status)}">${escapeHtml(label)}</span>`;
}

export function ticketHtml(order, { error = '', pending = false } = {}) {
  const items = Array.isArray(order.items) ? order.items : [];
  const itemRows = items
    .map(
      (item) =>
        `    <li><span class="qty">${escapeHtml(item.qty)} ×</span> ${escapeHtml(item.name)}</li>`,
    )
    .join('\n');
  const note =
    typeof order.note === 'string' && order.note.trim() !== ''
      ? `  <p class="ticket__note">“${escapeHtml(order.note)}”</p>`
      : null;
  const errorLine =
    typeof error === 'string' && error !== ''
      ? `  <p class="ticket__error" role="alert">${escapeHtml(error)}</p>`
      : null;
  const next = NEXT_STATUS[order.status] ?? null;
  const action = ACTION_LABEL[order.status] ?? null;
  const button =
    action === null
      ? null
      : `  <button class="btn btn--advance" type="button" data-advance="${escapeHtml(order.id)}" data-next="${next}"${pending ? ' disabled' : ''}>${pending ? 'Memajukan…' : action}</button>`;

  return [
    `<article class="ticket" data-order-id="${escapeHtml(order.id)}" data-status="${escapeHtml(order.status)}">`,
    `  <div class="ticket__top"><span class="ticket__num">#${escapeHtml(order.dailyNumber)}</span>${statusStamp(order.status)}</div>`,
    `  <p class="ticket__who">${escapeHtml(order.customer)}</p>`,
    '  <ul class="ticket__items">',
    itemRows,
    '  </ul>',
    note,
    errorLine,
    button,
    '</article>',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function boardColumnEmpty(status) {
  // `status` is kept in the signature so later per-column empty copy can land here.
  void status;
  return EMPTY_COLUMN;
}

export function columnHtml(status, orders, meta = {}) {
  const tickets = groupOrders(orders)[status];

  if (tickets.length === 0) {
    return `<p class="board__empty">${boardColumnEmpty(status)}</p>`;
  }

  return tickets
    .map((order) => ticketHtml(order, meta?.[order.id] ?? {}))
    .join('\n');
}

export function boardHtml(orders, meta = {}) {
  const groups = groupOrders(orders);

  return STATUSES.map((status) =>
    [
      `<section class="board__col" data-status="${status}" aria-labelledby="status-${status}">`,
      `  <h2 class="board__head" id="status-${status}">${STATUS_LABEL[status]} <span class="count">${groups[status].length}</span></h2>`,
      '  <div class="board__list">',
      columnHtml(status, orders, meta),
      '  </div>',
      '</section>',
    ].join('\n'),
  ).join('\n');
}

export function boardSignature(orders, meta = {}) {
  const orderPart = (Array.isArray(orders) ? orders : [])
    .map((order) => `${order.id}:${order.status}`)
    .join('|');
  const metaPart = Object.keys(meta)
    .sort()
    .map((id) => `${id}:${meta[id].pending ? 1 : 0}${meta[id].error ? 'e' : ''}`)
    .join(',');

  return `${orderPart}|${metaPart}`;
}
