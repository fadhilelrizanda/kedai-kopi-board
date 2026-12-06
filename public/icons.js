const BASE = {
  kopi: `
    <path d="M5 8h11v6.5A3.5 3.5 0 0 1 12.5 18h-2A3.5 3.5 0 0 1 7 14.5V8Z"/>
    <path d="M16 9.5h1.5a2.5 2.5 0 0 1 0 5H16"/>
    <path d="M4 21h14"/>
  `,
  'non-kopi': `
    <path d="M7 3h10l-1.1 15.2A2.8 2.8 0 0 1 13.1 21h-2.2a2.8 2.8 0 0 1-2.8-2.8L7 3Z"/>
    <path d="M7.4 8h9.2"/>
  `,
  makanan: `
    <path d="M3 13h18"/>
    <path d="M5 13c0-3.9 3.1-7 7-7s7 3.1 7 7"/>
    <path d="M3 13c0 2.2 4 4 9 4s9-1.8 9-4"/>
  `,
};

const ACCENTS = {
  es: `
    <path d="M9 10h2.2v2.2H9z"/>
    <path d="M12.2 11.4h2v2h-2z"/>
  `,
  pandan: `
    <path d="M14 6.8c2.6.2 4 1.8 3.6 4.2-2.6-.2-4-1.8-3.6-4.2Z"/>
    <path d="M13.4 11 12 13"/>
  `,
  teh: `
    <path d="M14.5 6.5 12 9.5M16.8 8.2 14 11.5"/>
    <path d="M15 9.8c1.8-.5 3.2.1 4 1.7-1.8.6-3.3 0-4-1.7Z"/>
  `,
  lemon: `
    <circle cx="15.2" cy="7" r="2.8"/>
    <path d="M15.2 4.2v5.6M12.4 7h5.6"/>
  `,
  pisang: `
    <path d="M12.4 7.4c.2 2.3 1.8 3.9 4.1 4.3.9.2 1.7 0 2.3-.6-.6 2-2.6 3.2-4.8 2.7-2.3-.5-3.8-2.5-3.4-4.8.1-.6.4-1.1.7-1.5Z"/>
  `,
  roti: `
    <path d="M12.4 6.6h6.2v5.6h-8.8V8.8a2.2 2.2 0 0 1 2.2-2.2Z"/>
    <path d="M12.4 9.4v2.8"/>
  `,
  croissant: `
    <path d="M12 5.2c2.7 0 4.9 2.2 4.9 4.9 0 .9-.3 1.8-.8 2.5H8a4.9 4.9 0 0 1-.9-2.5c0-2.7 2.2-4.9 4.9-4.9Z"/>
    <path d="M9.2 8.4c1.9-.4 3.7-.4 5.6 0"/>
  `,
  kentang: `
    <path d="M12.2 5.4v5M14.8 4.8v5M17.2 5.6v4.6"/>
    <path d="M11.4 9.8h7l-.7 3.2h-5.6z"/>
  `,
  cokelat: `
    <path d="M13 5.2h6.2v6.2H13z"/>
    <path d="M16.1 5.2v6.2M13 8.3h6.2"/>
  `,
  susu: `
    <path d="M15 4.6c1.5 2 2.3 3.4 2.3 4.6a2.3 2.3 0 1 1-4.6 0c0-1.2.8-2.6 2.3-4.6Z"/>
  `,
  gula: `
    <path d="M12.6 6.2h2.8v2.8h-2.8z"/>
    <path d="M15.4 8.4h2.8v2.8h-2.8z"/>
  `,
  matcha: `
    <path d="M14.2 6.6c2.5.2 3.9 1.8 3.5 4.1-2.5-.2-3.9-1.8-3.5-4.1Z"/>
    <path d="M13.2 10.7 12 13"/>
  `,
};

const KEYWORDS = [
  ['pisang', ACCENTS.pisang],
  ['croissant', ACCENTS.croissant],
  ['kentang', ACCENTS.kentang],
  ['cokelat', ACCENTS.cokelat],
  ['matcha', ACCENTS.matcha],
  ['pandan', ACCENTS.pandan],
  ['lemon', ACCENTS.lemon],
  ['roti', ACCENTS.roti],
  ['teh', ACCENTS.teh],
  ['susu', ACCENTS.susu],
  ['gula', ACCENTS.gula],
  ['es', ACCENTS.es],
];

function svg(parts, size) {
  return [
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none"`,
    ' stroke="currentColor" stroke-width="1.6" stroke-linecap="round"',
    ' stroke-linejoin="round" aria-hidden="true" focusable="false">',
    parts,
    '</svg>',
  ].join('');
}

export function itemIcon(category, name) {
  const normalized = String(name).toLowerCase();
  const accent = KEYWORDS.filter(([keyword]) => normalized.includes(keyword))
    .map(([, parts]) => parts)
    .join('');

  return svg((BASE[category] ?? BASE.makanan) + accent, 36);
}

export function categoryIcon(category) {
  return svg(BASE[category] ?? BASE.makanan, 20);
}
