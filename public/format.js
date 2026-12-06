const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatNumber(value) {
  return numberFormatter.format(value).replace(/\u00a0/g, ' ');
}

export function formatRupiah(value) {
  return `Rp ${formatNumber(value)}`;
}
