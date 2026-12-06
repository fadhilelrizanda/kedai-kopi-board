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

export function summary(stats) {
  const top = stats.topItem;
  const topValue = top === null ? '—' : escapeHtml(top.name);
  const topNote = top === null ? 'Belum ada pesanan' : `${formatNumber(top.qty)} terjual`;

  return [
    '<div class="summary__stat">',
    '  <span class="summary__label">Pesanan hari ini</span>',
    `  <span class="summary__value">${formatNumber(stats.orderCount)}</span>`,
    '  <span class="summary__note">tiket</span>',
    '</div>',
    '<div class="summary__stat">',
    '  <span class="summary__label">Omzet hari ini</span>',
    `  <span class="summary__value">${formatRupiah(stats.revenue)}</span>`,
    '  <span class="summary__note">rupiah</span>',
    '</div>',
    '<div class="summary__stat">',
    '  <span class="summary__label">Item terlaris</span>',
    `  <span class="summary__value">${topValue}</span>`,
    `  <span class="summary__note">${topNote}</span>`,
    '</div>',
  ].join('\n');
}
