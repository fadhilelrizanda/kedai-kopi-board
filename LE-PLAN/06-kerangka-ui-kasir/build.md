---
id: 6
title: 'Kerangka UI: belah dua, header, grid menu dari API, strip ringkasan'
verify:
  - npm test
  - npm run typecheck
  - /opt/le-skills/vendor/impeccable/scripts/impeccable detect public/index.html public/barista.html public/styles.css
---

## Goal

Aplikasi punya dua halaman nyata yang disajikan server pada `/` (kasir) dan `/barista` (papan), memakai satu stylesheet, satu header dengan dua tautan rute, grid menu yang datang dari `GET /api/menu` dengan ikon SVG per item dan cap HABIS, serta strip ringkasan hari ini dari `GET /api/stats` di atas kasir dan papan. Halaman papan untuk plan ini hanya kerangka empat kolom kosong; tiket dan pemindahan status menyusul di plan 08.

## Scope

- In: `public/index.html`, `public/barista.html`, `public/styles.css` (token LE-PLAN/DESIGN.md, header, strip ringkasan, grid kartu menu, kerangka kolom papan, media query 390px), `public/app.js` (segmen halaman, `fetch` menu/stats, render kartu, `escapeHtml`), `public/icons.js` (SVG per kategori + 12 item), `public/format.js` (`formatRupiah`, `formatNumber`), `src/app.ts` rute halaman, tes `tests/pages.test.ts` (HTML tersaji, header, dua tautan, `lang="id"`), `tests/client-format.test.js` (format angka), test `tests/client-render.test.js` (escapeHtml dan kartu habis), serta `public/client/*.js` yang dapat diuji tanpa DOM.
- Out: keranjang dan pengiriman pesanan (plan 07), papan tiket dan tombol status (plan 08), keadaaan kosong/error lanjutan dan pemolesan (plan 09 dan 10), mode gelap, halaman pemilih.

## Acceptance criteria

1. [ ] `GET /` menjawab `200` dengan `public/index.html`; `GET /barista` menjawab `200` dengan `public/barista.html`; keduanya `content-type: text/html; charset=utf-8` dan `lang="id"`.
2. [ ] Kedua halaman memuat header yang sama: nama "Kedai Kopi Board" dan dua tautan `Kasir` (`/`) dan `Papan barista` (`/barista`); halaman aktif memakai `aria-current="page"`; tautan tetap terlihat pada lebar 390px (tidak ada menu sembunyi).
3. [ ] Kasir menampilkan strip ringkasan (pesanan hari ini, omzet, item terlaris) dengan angka dari `GET /api/stats`, judul bagian per kategori (`Kopi`, `Non-kopi`, `Makanan`), dan 12 kartu menu dari `GET /api/menu`, masing-masing memuat ikon SVG inline, nama, harga `Rp` bertitik, dan tombol `Tambah` 44px.
4. [ ] Dua item yang habis menampilkan cap dengan teks `Habis` yang ditampilkan sebagai huruf kapital lewat CSS (`text-transform: uppercase`), dan tombol `Tambah` dengan atribut `disabled`; item tersedia tidak punya `disabled`.
5. [ ] Papan menampilkan empat kolom berjudul `Baru`, `Diseduh`, `Siap`, `Diambil` beserta jumlah `0` dari `GET /api/orders` (plan 04), strip ringkasan yang sama di atasnya, dan pada lebar 390px kolom dapat digeser mendatar tanpa halaman melebar (tidak ada scroll horizontal pada `body`).
6. [ ] Token visual persis `LE-PLAN/DESIGN.md`: latar `#E2D5BC`, kertas `#FCFAF5`, tinta `#231A12`, cap vermilion `#A83B1C`/brass `#7A5410`/hijau `#2C6446`, font Fraunces 600 dan DM Sans 400/500/700 dimuat dari `/fonts/` via `@font-face` (tanpa CDN), fokus terlihat `2px solid #A83B1C` dengan offset 2px, target minimal 44px.
7. [ ] `public/format.js` memberi `formatRupiah(24000) === 'Rp 24.000'` dan `formatNumber(1234567) === '1.234.567'`, diuji dengan `node:test`; `public/client/render.js` memberi `escapeHtml`, `menuCard`, `summary` murni string tanpa DOM, diuji untuk nama yang di-escape (`&`, `<`, `>`, `"`, `'`) dan atribut `disabled` item habis.
8. [ ] `impeccable detect public/index.html public/barista.html public/styles.css` keluar 0.

## Context

- `LE-PLAN/DESIGN.md` (dibaca utuh (`LE-PLAN/DESIGN.md`) sebelum edit pertama) — token, komponen ticket/stamp, Do's/Don'ts; plan ini adalah plan UI pertama dan menetapkan CSS yang dipakai semua plan UI berikutnya.
- `LE-PLAN/PRODUCT.md` — pengguna, dua permukaan, tanpa login, bahasa Indonesia.
- `public/fonts/fraunces-latin-600-normal.woff2` dan `public/fonts/dm-sans-latin-{400,500,700}-normal.woff2` (plan 01) — `@font-face` menunjuk path ini; font `font-display: swap`.
- `src/app.ts:createApp` — rute `/api/menu`, `/api/orders`, `/api/stats` sudah ada (plan 02–05); `express.static('public')` terpasang. Rute halaman ditambahkan sebelum handler 404.
- `GET /api/menu` → `{ items: [{ id, name, category, price, available }] }` urut kopi, non-kopi, makanan. `GET /api/stats` → `{ stats: { orderCount, revenue, topItem: { name, qty } | null } }`. `GET /api/orders` → `{ orders: [...] }` (plan 04).
- `docs/adr/0001-frontend-tanpa-build.md`: HTML/CSS/ES module biasa; tidak ada bundler; modul `.js` yang diimpor di browser harus memakai path relatif dengan ekstensi.
- Probe sandbox: `impeccable detect` menerima path berkas HTML dan CSS; halaman dengan latar `#E2D5BC`, kertas `#FCFAF5`, dan cap vermilion lolos `detect --json` (0 temuan). Chrome tidak ada, jadi `techgate.mjs` (butuh Chrome lewat `consistency.mjs`) tidak dijalankan di `verify`; `detect` adalah gerbang UI yang tersedia dan dipakai.
- `GLOSSARY.md`: `Kasir`, `Papan barista`, `Keranjang`, `Tiket`, `Status pesanan`.

## Design

### Modul klien (tanpa framework, diuji di Node)

| Berkas | Ekspor | Tanggung jawab |
|---|---|---|
| `public/format.js` | `formatRupiah(n)`, `formatNumber(n)` | `Intl` id-ID, `maximumFractionDigits: 0`, NBSP → spasi biasa |
| `public/client/render.js` | `escapeHtml(v)`, `menuCard(item)`, `summary(stats)` | string HTML murni; tidak menyentuh `document` |
| `public/icons.js` | `itemIcon(category, name)`, `categoryIcon(category)` | string `<svg>` inline, `aria-hidden="true"`, `stroke-width="1.6"`, `currentColor`; bentuk dasar per kategori, aksen dari kata kunci nama (`es`, `pandan`, `teh`, `lemon`, `pisang`, `roti`, `croissant`, `kentang`, `cokelat`, `matcha`) |
| `public/app.js` | efek samping saat dimuat | membaca `document.documentElement.dataset.page`; `startKasir()` mengisi grid dan strip; `startBoardStub()` menghitung `.count` dari `GET /api/orders` dan mengisi strip; plan 08 mengganti stub ini dengan `startBoard()` |

- `public/client/render.d.ts` mendeklarasikan `MenuItem`, `Stats`, `escapeHtml`, `menuCard`, `summary`; `public/format.d.ts` mendeklarasikan `formatRupiah`, `formatNumber`; `public/icons.d.ts` mendeklarasikan `itemIcon`, `categoryIcon`. Tipe: `interface MenuItem { id: number; name: string; category: 'kopi' | 'non-kopi' | 'makanan'; price: number; available: boolean }`, `interface Stats { orderCount: number; revenue: number; topItem: { name: string; qty: number } | null }`.
- `menuCard(item: MenuItem)` menghasilkan (cap hanya bila `!item.available`):

```html
<article class="menu-card" data-menu-id="1">
  <div class="menu-card__icon">…svg…</div>
  <p class="menu-card__name">Kopi Susu Gula Aren</p>
  <p class="menu-card__price">Rp 24.000</p>
  <span class="stamp stamp--habis">Habis</span>      <!-- text-transform:uppercase; hanya bila !available -->
  <button class="btn btn--add" type="button" data-add="1" …disabled> <!-- disabled bila !available -->
    Tambah
  </button>
</article>
```

Nama, kategori, dan harga di-escape. `menuCard` tidak memuat handler; `app.js` memasang satu listener delegasi pada grid untuk `[data-add]` (plan 07 mengisinya).

- `summary(stats)` menghasilkan tiga blok `.summary__stat`; saat `topItem === null` menampilkan `<span class="summary__value">—</span><span class="summary__note">Belum ada pesanan</span>`; saat ada, `<span class="summary__value">Nama</span><span class="summary__note">N terjual</span>`; omzet memakai `formatRupiah`. Struktur ini final untuk plan 09 (jangan menambah `summary__label` ganda).

### Ikon

Satu berkas `public/icons.js` berisi peta nama → path SVG 24×24. Kategori: `kopi` cangkir, `non-kopi` gelas tinggi, `makanan` piring. Item: 12 entri yang memakai ikon kategori sebagai dasar dengan varian kecil (daun, es, susu, gula, daun teh, lemon, pisang, roti, croissant, kentang); minimal tiga bentuk dasar yang berbeda (cangkir, gelas, piring) plus penanda. `stroke-width: 1.6`, `fill="none"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, ukuran 36px di kartu, 20px di judul kategori.

### Halaman

- `public/index.html`:

```html
<!doctype html><html lang="id" data-page="kasir">
<head> meta charset, viewport, title "Kasir · Kedai Kopi Board",
  <link rel="stylesheet" href="/styles.css"></head>
<body>
  <header class="topbar"> brand + <nav> dua tautan </nav> </header>
  <section class="summary" aria-label="Ringkasan hari ini"> …diisi app.js… </section>
  <main class="kasir">
    <div class="kasir__menu" id="menu-grid" aria-live="polite"> <p class="loading">Memuat menu…</p> </div>
    <aside class="cart" aria-label="Keranjang">…kerangka; plan 07…</aside>
  </main>
  <script type="module" src="/app.js"></script>
</body></html>
```

- `public/barista.html`: `data-page="barista"`, title "Papan barista · Kedai Kopi Board", header sama dengan `aria-current` pada `Papan barista`, strip ringkasan, lalu:

```html
<main class="board" id="board">
  <section class="board__col" data-status="baru"><h2 class="board__head">Baru <span class="count">0</span></h2><div class="board__list"></div></section>
  … diseduh, siap, diambil …
</main>
```

  Kolom diisi oleh `startBoardStub()` yang memanggil `GET /api/orders`, menghitung jumlah per status ke `.count`, dan membiarkan `.board__list` kosong; plan 08 menggantinya dengan `startBoard()` yang merender tiket.

- Navigasi: `<nav aria-label="Halaman">` berisi `<a href="/" aria-current="page">Kasir</a><a href="/barista">Papan barista</a>`. `aria-current` hanya pada satu.

### Token CSS

`public/styles.css` mulai dengan `:root` berisi persis token `LE-PLAN/DESIGN.md`:

```css
:root{
  --paper:#FCFAF5; --ground:#E2D5BC; --ink:#231A12; --ink-soft:#574430; --ink-mute:#6E5A45;
  --rail:#4A3623; --line:#D8C9B2; --border:#7A6249;
  --stamp-vermilion:#A83B1C; --stamp-green:#2C6446; --stamp-brass:#7A5410;
  --radius-sm:3px; --radius-md:4px; --radius-lg:6px;
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:24px; --space-6:32px;
  --font-display:"Fraunces",Georgia,"Times New Roman",serif;
  --font-body:"DM Sans",system-ui,sans-serif;
}
```

- `@font-face` untuk Fraunces 600 dan DM Sans 400/500/700 dari `/fonts/…woff2`, `font-display: swap`.
- Layout kasir: `.kasir{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:var(--space-5);max-width:1180px;margin:0 auto;padding:var(--space-5)}` di ≥960px; di bawah 960px satu kolom dan `.cart` menjadi `position:fixed;bottom:0;left:0;right:0` dengan tinggi 72px (kerangka; plan 07 mengisi isinya).
- Grid menu: `display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:var(--space-3)`. Kartu: paper, 1px border, 4px radius, padding 14px, tanpa bayangan. Kartu habis: `.menu-card--out{opacity:.6}` hanya untuk isi, cap tetap 100% (cap diletakkan di luar wrapper opacity bila perlu agar kontras tetap 6:1; gunakan warna teks `--ink-mute` bukan opacity pada cap).
- Chip kategori: label kecil (`--ink-soft`, 12px, 0.12em) bukan pill.
- Fokus: `:focus-visible{outline:2px solid var(--stamp-vermilion);outline-offset:2px}` global; `button` minimal 44px.
- Papan: `.board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-4);max-width:1180px;margin:0 auto;padding:var(--space-5)}`; `@media (max-width:700px){.board{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}.board__col{min-width:calc(100vw - 32px);scroll-snap-align:start}}` dan `body{overflow-x:hidden}` tidak dipakai sebagai penutup — `min-width:0` pada grid item.
- Strip ringkasan: latar `--rail`, teks `--paper`, padding 14px 24px, tiga blok sejajar; di 390px `overflow-x:auto` dengan `flex-wrap:nowrap`; angka tabular 22px.

### Rute halaman di `src/app.ts`

Dua rute didaftarkan setelah `express.static` dan sebelum handler 404:

```ts
app.get('/', (_req, res) => res.sendFile(path.join(publicDir, 'index.html')));
app.get('/barista', (_req, res) => res.sendFile(path.join(publicDir, 'barista.html')));
```

`publicDir` = `path.resolve(process.cwd(), 'public')` dihitung sekali di `createApp`. `sendFile` mengeset `content-type: text/html; charset=utf-8` dari ekstensi.

### Test boundary

- `tests/pages.test.ts` lewat HTTP: `GET /` dan `GET /barista` — status, content-type, mengandung `lang="id"`, `Kedai Kopi Board`, `href="/barista"`, `href="/"`, `aria-current="page"` pada tautan yang tepat.
- `tests/client-format.test.js` mengimpor `public/format.js`; `tests/client-render.test.js` mengimpor `public/client/render.js`; keduanya `.js` polos, dijalankan `node --import tsx --test tests/*.test.ts tests/*.test.js` (ubah skrip `test` di `package.json` untuk mencakup keduanya; `tsx` tidak diperlukan bagi `.js`, node menjalankannya langsung).
- Diubah di `package.json`: `"test": "node --import tsx --test tests/*.test.ts tests/*.test.js"`.

## Steps

### Step 1: `public/format.js` dan `public/client/render.js` dengan deklarasi

- **Files:** create `public/format.js`, `public/format.d.ts`, `public/client/render.js`, `public/client/render.d.ts`; create `tests/client-format.test.js`, `tests/client-render.test.js`; modify `package.json` (skrip test).
- **Change:** implementasi sesuai tabel `## Design`.
- **Test first:** `tests/client-format.test.js` — `formatRupiah(24000)`, `formatRupiah(0)`, `formatNumber(1234567)` (tiga asersi); `tests/client-render.test.js` — `escapeHtml('<b>"x"</b>')` → `'&lt;b&gt;&quot;x&quot;&lt;/b&gt;'` (dan `escapeHtml("&'")` → `'&amp;&#39;'`); `menuCard` item habis memuat `disabled` dan `Habis`; item tersedia tidak memuat `disabled`; `summary({orderCount:0,revenue:0,topItem:null})` memuat `Belum ada pesanan` dan `Rp 0`.
- **Done when:** `npm test` lulus (termasuk `.js`).

### Step 2: `public/icons.js` dan kartu menu di `app.js`

- **Files:** create `public/icons.js`, `public/app.js`.
- **Change:** peta ikon, `startBoardStub()` (kolom kosong + `.count`), `startKasir()` yang `fetch('/api/menu')` dan `fetch('/api/stats')`, mengelompokkan item per kategori, memasang `menuCard` dan `summary`, dan pesan error `Memuat menu gagal. Coba muat ulang halaman.` di `#menu-grid` bila fetch gagal. Nama `startKasir` adalah nama final yang dipakai plan 07 dan 09.
- **Test first:** none (DOM); ditutup oleh `detect` dan pemeriksaan manual di Step 5.
- **Done when:** halaman dimuat tanpa error konsol di `node --check public/app.js` (sintaks) dan `npm run typecheck` keluar 0.

### Step 3: `public/styles.css` dan dua halaman

- **Files:** create `public/styles.css`, `public/index.html`, `public/barista.html`.
- **Change:** token, font, header, strip, grid, kerangka cart, kerangka board sesuai `## Design`.
- **Test first:** none (markup); Step 4 menguji HTTP.
- **Done when:** `node --check` tidak berlaku untuk CSS; `impeccable detect` pada tiga berkas keluar 0.

### Step 4: rute halaman dan tes halaman

- **Files:** modify `src/app.ts`; create `tests/pages.test.ts`.
- **Change:** dua rute `GET /` dan `GET /barista` memakai `sendFile`.
- **Test first:** `tests/pages.test.ts` — empat tes: `GET /` 200 + tipe HTML; `GET /barista` 200 + tipe HTML; kedua HTML memuat `lang="id"`, `Kedai Kopi Board`, `href="/"`, `href="/barista"`; tautan aktif memakai `aria-current="page"` tepat satu kali (regex pada HTML yang disajikan). Satu tes tambahan memastikan `GET /styles.css` dan `GET /fonts/fraunces-latin-600-normal.woff2` berstatus 200 (statis bekerja).
- **Done when:** `npm test` lulus dan `npm run typecheck` keluar 0.

### Step 5: Gerbang UI

- **Files:** none.
- **Change:** jalankan `impeccable detect public/index.html public/barista.html public/styles.css`; perbaiki temuan (tiap temuan menyebut berkas dan baris).
- **Test first:** none.
- **Done when:** perintah keluar 0 dengan keluaran `0 anti-pattern found` atau `[]`, dan `npm start` menyajikan `/` dengan header+grid; `curl -s localhost:3000/ | grep -c 'Kedai Kopi Board'` ≥ 1.

## Files

May touch:
- `public/index.html`, `public/barista.html`, `public/styles.css`, `public/app.js`, `public/icons.js`, `public/format.js`, `public/format.d.ts`, `public/client/render.js`, `public/client/render.d.ts`
- `src/app.ts`
- `tests/pages.test.ts`, `tests/client-format.test.js`, `tests/client-render.test.js`, `tests/helpers.ts`
- `package.json`

Must not touch:
- `src/db.ts`, `src/menu.ts`, `src/orders.ts`, `src/stats.ts`, `src/validation.ts`, `src/clock.ts`, `src/server.ts`
- `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`
- `public/fonts/**` (hasil postinstall)

## Edge cases

- **`fetch` gagal / server mati:** `#menu-grid` menampilkan pesan error, strip ringkasan tetap tampil dengan `—`; tidak ada layar putih.
- **`stats.topItem === null`:** tampil "Belum ada pesanan" (bukan "undefined").
- **Nama item dengan `&` atau `<`:** `escapeHtml` mencegah injeksi; diuji.
- **Item habis:** `disabled` pada tombol; klik tidak memicu apa pun; cap tetap kontras (warna `--ink-mute`, bukan `opacity` pada cap).
- **390px:** dua tautan tetap di baris yang sama dengan brand; `nav` boleh menyusut (brand `white-space:nowrap`, nav `flex-shrink:0`); grid papan digeser, bukan `body` yang melebar.
- **Font gagal dimuat:** fallback Georgia/system-ui; layout tidak bergeser karena ukuran metrik boleh berubah (tidak ada layout terkunci pada font).
- **`/barista` dibuka sebelum ada pesanan:** empat kolom dengan `0`; tidak error.
- **`app.js` dijalankan di Node:** file ini tidak diuji Node; pastikan tidak mengimpor `document` di tingkat modul (akses hanya di dalam `init` yang dicek `typeof document !== 'undefined'`).

## Decisions

- **Dua rute terpisah** (User Q2) — `/` kasir, `/barista` papan; header menautkan keduanya.
- **Tanpa login** (User Q5) — tidak ada gate, kunci, atau sesi.
- **Strip ringkasan di kedua halaman** (User, sesi ini) — `summary()` dipakai di dua halaman.
- **HTML/CSS/JS tanpa framework** (`docs/adr/0001-frontend-tanpa-build.md`).
- **Ikon SVG ditulis tangan per kategori** — tidak ada font ikon atau emoji (`LE-PLAN/DESIGN.md` Don'ts); 12 item berbagi tiga bentuk dasar.
- **`detect` sebagai gerbang UI, bukan `techgate.mjs`** — sandbox tidak punya Chrome; `detect` bekerja pada berkas dan tetap menangkap anti-pattern yang relevan (diverifikasi probe). Catat di `## Verify` bahwa `techgate` tidak dijalankan, bukan dilewati diam-diam.
- **Nama fungsi render murni string** — bisa diuji tanpa DOM, sesuai batas tes yang tersedia.

## Risks

- **`express.static` mendahului rute `/`** — dengan `public/index.html` ada, `express.static` sendiri akan menyajikan `/`; rute eksplisit tetap dipasang agar perilakunya tidak bergantung pada `index.html` milik Express. Urutan: `express.json` → `express.static(publicDir, { index: false, extensions: false })` → rute API → rute halaman → 404; ubah konfigurasi `express.static` di langkah yang sama (hanya `src/app.ts`).
- **`detect` menandai `cream-palette`** pada `#FCFAF5` bila dipakai sebagai latar `body`; `body` memakai `--ground` `#E2D5BC`, kertas hanya di kartu — probe membuktikan lolos.
- **Kontras teks di atas kraft:** `--ink-soft` di atas `--ground` 6.36:1, `--ink-mute` 4.51:1; jangan memakai `--ink-mute` di bawah 16px pada kraft.
- **`aria-live` berlebihan:** `#menu-grid` `aria-live="polite"` hanya untuk memuat; papan (plan 08) yang butuh pengumuman; jangan menambah `aria-live` pada kartu.
- **`tsx` tidak menangani `.js`:** skrip tes menggabungkan `--import tsx` dengan file `.js`; node menjalankan `.js` langsung di bawah hook `tsx`, terbukti dari probe plan 01 (`tests/b.test.js` berjalan).

## Verify

- `npm test` — keluar 0, `fail 0`, tes halaman dan klien lulus.
- `npm run typecheck` — keluar 0 (deklarasi `.d.ts` menutup modul `.js`).
- `/opt/le-skills/vendor/impeccable/scripts/impeccable detect public/index.html public/barista.html public/styles.css` — keluar 0, tanpa temuan. `techgate.mjs` tidak dijalankan: skrip itu memerlukan Chrome/Chromium lewat `consistency.mjs`, dan sandbox tidak menyediakannya; ini dicatat, bukan dilewati diam-diam.

## Done

Kedelapan kriteria terpenuhi, ketiga `verify` keluar 0, `LE-PLAN/DESIGN.md` dibaca sebelum edit pertama, dan tidak ada berkas di `Must not touch` berubah.

## Design contract

Mode: **Operate** (a working tool; the world lends type, palette, density and one signature move). Read `LE-PLAN/DESIGN.md` in full and `/opt/le-skills/vendor/impeccable/reference/craft-floor.md` before any UI edit.

Tokens this plan uses, copied from `LE-PLAN/DESIGN.md`:
- Colour: `--paper #FCFAF5`, `--ground #E2D5BC`, `--ink #231A12`, `--ink-soft #574430`, `--ink-mute #6E5A45`, `--rail #4A3623`, `--line #D8C9B2`, `--border #7A6249`, `--stamp-vermilion #A83B1C`, `--stamp-green #2C6446`, `--stamp-brass #7A5410`.
- Type: Fraunces 600 display (1.6–2.15rem), DM Sans body 1rem/1.55, label 0.75rem/700/0.12em, figure 2rem/500 tabular, small 0.875rem.
- Space: 4/8/12/16/24/32; radius 3/4/6px.
- Components: topbar + route links (44px targets, vermilion underline), summary rail (dark, paper figures), menu card (paper, 1px border, 4px radius, no shadow), HABIS stamp (1.5px border, 3px radius, -3deg), primary button (ink/paper), inputs (paper, 44px, 16px text).

Targeted gates (this plan's `verify`): `impeccable detect public/index.html public/barista.html public/styles.css` — exit 0. Full-form gates across every page are reserved for a regression plan. `techgate.mjs` cannot run here: it launches Chrome through `consistency.mjs`, and the sandbox has no Chrome/Chromium; this is stated in `## Verify`, not silently skipped.
