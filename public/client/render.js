import { count, total } from './cart.js';
import { formatNumber, formatRupiah } from '../format.js';
import { itemIcon } from '../icons.js';

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

export function menuCard(item) {
  const out = item.available === false;
  const cardClass = out ? 'menu-card menu-card--out' : 'menu-card';
  const stamp = out ? '<span class="stamp stamp--habis">Habis</span>' : '';
  const disabled = out ? ' disabled' : '';

  return [
    `<article class="${cardClass}" data-menu-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}">`,
    `  <div class="menu-card__icon">${itemIcon(item.category, item.name)}</div>`,
    `  <p class="menu-card__name">${escapeHtml(item.name)}</p>`,
    `  <p class="menu-card__price">${formatRupiah(item.price)}</p>`,
    stamp === '' ? null : `  ${stamp}`,
    `  <button class="btn btn--add" type="button" data-add="${escapeHtml(item.id)}"${disabled}>`,
    '    Tambah',
    '  </button>',
    '</article>',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function loadingState(message) {
  return `<p class="state state--loading" role="status">${escapeHtml(message)}</p>`;
}

export function emptyState(message, { icon = null, className = 'state--empty' } = {}) {
  const iconMarkup =
    icon === null ? null : `  <span class="state__icon" aria-hidden="true">${icon}</span>`;

  return [
    `<div class="state ${escapeHtml(className)}">`,
    iconMarkup,
    `  <p class="state__text">${escapeHtml(message)}</p>`,
    '</div>',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function errorState(message, { actionLabel = null, actionName = null } = {}) {
  const action =
    actionLabel === null || actionName === null
      ? null
      : `  <button class="btn state__action" type="button" data-action="${escapeHtml(actionName)}">${escapeHtml(actionLabel)}</button>`;

  return [
    '<div class="state state--error" role="alert">',
    `  <p class="state__text">${escapeHtml(message)}</p>`,
    action,
    '</div>',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function summary(stats) {
  const value = stats ?? {};
  const top = value.topItem ?? null;
  const topValue = top === null ? '—' : escapeHtml(top.name);
  const topNote = top === null ? 'Belum ada pesanan' : `${formatNumber(top.qty)} terjual`;

  return [
    '<div class="summary__stat">',
    '  <span class="summary__label">Pesanan hari ini</span>',
    `  <span class="summary__value">${formatNumber(value.orderCount ?? 0)}</span>`,
    '  <span class="summary__note">tiket</span>',
    '</div>',
    '<div class="summary__stat">',
    '  <span class="summary__label">Omzet hari ini</span>',
    `  <span class="summary__value">${formatRupiah(value.revenue ?? 0)}</span>`,
    '  <span class="summary__note">rupiah</span>',
    '</div>',
    '<div class="summary__stat">',
    '  <span class="summary__label">Item terlaris</span>',
    `  <span class="summary__value">${topValue}</span>`,
    `  <span class="summary__note">${topNote}</span>`,
    '</div>',
  ].join('\n');
}

function errorMarkup(message) {
  return `<p class="cart__error" role="alert">${escapeHtml(message)}</p>`;
}

function cartRow(item, qty) {
  const name = escapeHtml(item.name);
  const atMax = qty >= 20 ? ' disabled' : '';
  const id = escapeHtml(item.id);

  return [
    `<div class="cart__row" data-menu-id="${id}">`,
    '  <div class="cart__info">',
    `    <p class="cart__name">${name}</p>`,
    `    <p class="cart__unit">${formatRupiah(item.price)}</p>`,
    '  </div>',
    '  <div class="cart__controls">',
    `    <button class="cart__step" type="button" data-qty-down="${id}" aria-label="Kurangi ${name}">−</button>`,
    `    <span class="cart__qty" aria-label="Jumlah ${name}">${qty}</span>`,
    `    <button class="cart__step" type="button" data-qty-up="${id}" aria-label="Tambah ${name}"${atMax}>+</button>`,
    '  </div>',
    `  <button class="cart__remove" type="button" data-remove="${id}" aria-label="Hapus ${name}">Hapus</button>`,
    '</div>',
  ].join('\n');
}

function cartHead(title = 'Keranjang') {
  return [
    '<div class="cart__head">',
    `  <h2 class="cart__title">${escapeHtml(title)}</h2>`,
    '  <button class="cart__close" type="button" data-action="close-cart">Tutup keranjang</button>',
    '</div>',
  ].join('\n');
}

export function cartPanel(cart, state = {}) {
  const { customer = '', note = '', error = null } = state;
  const entries = [...cart.values()];
  const customerError = error !== null && error.target === 'customer' ? errorMarkup(error.message) : '';
  const itemsError = error !== null && error.target === 'items' ? errorMarkup(error.message) : '';
  const noteError = error !== null && error.target === 'note' ? errorMarkup(error.message) : '';
  const submitError = error !== null && error.target === 'submit' ? errorMarkup(error.message) : '';
  const customerInvalid = customerError === '' ? '' : ' aria-invalid="true"';
  const noteInvalid = noteError === '' ? '' : ' aria-invalid="true"';
  const rows =
    entries.length === 0
      ? '  <p class="cart__empty">Belum ada item. Pilih menu untuk mulai.</p>'
      : entries.map(({ item, qty }) => cartRow(item, qty)).join('\n');
  const disabled = cart.size === 0 || customer.trim() === '' ? ' disabled' : '';

  return [
    '<form id="order-form" class="cart__form">',
    cartHead(),
    itemsError,
    '<div class="cart__rows">',
    rows,
    '</div>',
    '<div class="cart__total-row">',
    '  <span class="cart__total-label">Total</span>',
    `  <span class="cart__total">${formatRupiah(total(cart))}</span>`,
    '</div>',
    '<div class="cart__field">',
    '  <label class="cart__label" for="customer">Nama pelanggan</label>',
    `  <input class="cart__input" id="customer" name="customer" type="text" autocomplete="name" maxlength="60" value="${escapeHtml(customer)}"${customerInvalid}>`,
    `  ${customerError}`,
    '</div>',
    '<div class="cart__field">',
    '  <label class="cart__label" for="note">Catatan</label>',
    `  <textarea class="cart__note" id="note" name="note" rows="2" maxlength="200"${noteInvalid}>${escapeHtml(note)}</textarea>`,
    `  ${noteError}`,
    '</div>',
    submitError,
    `<button class="btn cart__submit" type="submit"${disabled}>Kirim pesanan</button>`,
    '</form>',
  ].join('\n');
}

export function cartBar(cart) {
  return [
    `<span class="cart-bar__count">${count(cart)} item</span>`,
    `<span class="cart-bar__total">${formatRupiah(total(cart))}</span>`,
  ].join('');
}

export function sentPanel(order) {
  const items = order.items
    .map(
      (item) =>
        `    <li class="cart__sent-item"><span>${escapeHtml(item.qty)} × ${escapeHtml(item.name)}</span><span>${formatRupiah(item.price * item.qty)}</span></li>`,
    )
    .join('\n');

  return [
    cartHead('Pesanan terkirim'),
    '<div class="cart__sent">',
    '  <span class="stamp stamp--baru">Baru</span>',
    `  <p class="cart__sent-title">Pesanan #${escapeHtml(order.dailyNumber)} terkirim</p>`,
    `  <p class="cart__customer">${escapeHtml(order.customer)}</p>`,
    '  <ul class="cart__sent-items">',
    items,
    '  </ul>',
    '  <div class="cart__total-row">',
    '    <span class="cart__total-label">Total</span>',
    `    <span class="cart__total">${formatRupiah(order.total)}</span>`,
    '  </div>',
    '  <button class="btn cart__new" type="button" data-action="new-order">Pesanan baru</button>',
    '</div>',
  ].join('\n');
}
