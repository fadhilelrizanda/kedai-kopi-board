export const JAKARTA_TZ = 'Asia/Jakarta';

const JAKARTA_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: JAKARTA_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const JAKARTA_TIME = new Intl.DateTimeFormat('id-ID', {
  timeZone: JAKARTA_TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const RUPIAH = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const NUMBER = new Intl.NumberFormat('id-ID');

export function jakartaDate(d: Date): string {
  return JAKARTA_DATE.format(d);
}

export function jakartaTime(d: Date): string {
  const formatted = JAKARTA_TIME.format(d).replace(/\s/g, '').replace(':', '.');
  return formatted.startsWith('24.') ? `00${formatted.slice(2)}` : formatted;
}

export function formatRupiah(n: number): string {
  return RUPIAH.format(n).replace(/\u00A0/g, ' ').replace(/ {2,}/g, ' ');
}

export function formatNumber(n: number): string {
  return NUMBER.format(n);
}
