---
id: 9
title: 'Keadaan kosong, error, fokus, dan ringkasan yang ikut hidup'
verify:
  - npm test
  - npm run typecheck
  - /opt/le-skills/vendor/impeccable/scripts/impeccable detect public/index.html public/barista.html public/styles.css
---

## Goal

Kedua layar tetap jujur dan dapat dipakai saat data kosong, server gagal, atau aksi ditolak: keadaan memuat, kosong, dan gagal punya teks Indonesia yang menuntun tindakan, strip ringkasan ikut menyegarkan setelah pesanan terkirim dan saat papan melakukan polling, fokus keyboard terlihat di setiap kontrol, dan permukaan bawaan browser (seleksi, caret, scrollbar, angka) memakai palet kedai.

## Scope

- In: `public/client/render.js` (`emptyState`, `errorState`, `loadingState`, `summary` dengan teks "Belum ada pesanan"), `public/client/board.js` (hanya `boardColumnEmpty` memakai `emptyState`), `public/app.js` (status memuat/gagal di kasir, penyegaran ringkasan setelah kirim dan tiap polling papan, pengumuman `aria-live`), `public/barista.html` (wadah `aria-live`), `public/styles.css` (`::selection`, `caret-color`, scrollbar, `:focus-visible` di semua kontrol, `prefers-reduced-motion`, `.state` blok, strip 390px), tes `tests/client-states.test.js` dan tambahan `tests/client-render.test.js`.
- Out: fitur baru, mode gelap, perubahan kontrak API, virtualisasi, halaman pemilih.

## Acceptance criteria

1. [ ] Kasir menampilkan keadaan memuat (`Memuat menu…`) sebelum `/api/menu` selesai, keadaan gagal (`Menu gagal dimuat. Periksa koneksi lalu muat ulang.`) dengan tombol `Coba lagi` (`data-action="retry-menu"`) bila fetch gagal, dan keadaan kosong (`Belum ada menu hari ini.`) bila `items` kosong.
2. [ ] Papan menampilkan `Tidak ada tiket` di setiap kolom kosong, dan keadaan gagal (`Papan gagal diperbarui. Mencoba lagi…`) di atas papan bila polling gagal berturut-turut, tanpa menghapus tiket yang sudah tampil; keadaan gagal hilang saat satu polling berhasil.
3. [ ] `summary(stats)` saat `topItem === null` menampilkan `—` dengan teks `Belum ada pesanan` (bukan `undefined`), dan strip ringkasan disegarkan: di kasir segera setelah `POST /api/orders` sukses, di papan pada setiap polling yang berhasil (`GET /api/stats` dipanggil bersamaan dengan `GET /api/orders`).
4. [ ] Papan mengumumkan perubahan pertama setelah polling ke pembaca layar lewat satu wadah `aria-live="polite"` (`N pesanan baru` bila jumlah pesanan bertambah, kosong bila tidak), tanpa mengumumkan setiap render.
5. [ ] `:focus-visible` 2px `--stamp-vermilion` offset 2px berlaku pada tautan, tombol, input, dan textarea; fokus tidak pernah `outline:none` tanpa pengganti; `prefers-reduced-motion: reduce` menghapus transisi panel dan rotasi cap.
6. [ ] `::selection` berlatar `--stamp-vermilion` dengan teks `--paper` (kontras ≥ 4.5:1), `caret-color: var(--stamp-vermilion)`, dan scrollbar tipis berwarna `--border`/`--paper` (webkit + `scrollbar-color`) pada jalur yang menggulir (panel, papan, strip 390).
7. [ ] Semua teks keadaan memakai Bahasa Indonesia, menyebut penyebab dan tindakan, tanpa istilah teknis (tidak ada `fetch`, `500`, `undefined`); tes memeriksa ketiga fungsi keadaan.
8. [ ] `npm test` (termasuk `tests/client-states.test.js`), `npm run typecheck`, dan `impeccable detect` pada tiga berkas keluar 0.

## Context

- `public/client/render.js` (plan 06/07): `escapeHtml`, `menuCard`, `summary`, `cartPanel`, `sentPanel`; pola string murni.
- `public/client/board.js` (plan 08): `boardHtml`, `columnHtml`, `boardSignature`, `boardColumnEmpty`; kolom kosong memakai `boardColumnEmpty(status)` yang mengembalikan teks `Tidak ada tiket`. Plan ini boleh mengubah **hanya** fungsi `boardColumnEmpty` agar memanggil `emptyState('Tidak ada tiket', { className: 'state--inline' })`; tidak menyentuh fungsi lain.
- `public/app.js`: `startKasir` (plan 06/07), `startBoard` (plan 08); `refresh` saat ini hanya `GET /api/orders`.
- `public/barista.html` (plan 06): `<main class="board" id="board">`; plan ini menambah `<p class="board__status" id="board-status" aria-live="polite"></p>` di atas `#board`.
- `LE-PLAN/DESIGN.md` — craft floor dan permukaan browser; `impeccable/reference/craft-floor.md` dibaca sebelum edit.
- `GET /api/stats` → `{ stats: { orderCount, revenue, topItem } }`; `summary(stats)` di plan 06 sudah menangani `topItem === null` — plan ini memastikan teksnya persis `Belum ada pesanan` dan menguji.
- Probe: `paper` (#FCFAF5) di atas `vermilion` (#A83B1C) = 6.09:1, lolos 4.5:1 untuk seleksi.
- `GLOSSARY.md`: `Ringkasan hari ini`, `Keranjang`, `Tiket`.

## Design

### Fungsi keadaan di `render.js`

```js
export function loadingState(message) -> string   // <p class="state state--loading" role="status">…</p>
export function emptyState(message, { icon = null, className = 'state--empty' } = {}) -> string // <div class="state {className}">…</div>
export function errorState(message, { actionLabel = null, actionName = null } = {}) -> string // <div class="state state--error" role="alert">…</div>
```

- `emptyState`/`loadingState`/`errorState` meng-escape `message`.
- Tombol `Coba lagi` memakai `data-action="retry-menu"`; `startKasir` memasang listener delegasi pada `#menu-grid` yang memanggil ulang langkah muat menu **dan** stats (`loadKasirData()`, fungsi lokal yang dipanggil sekali saat inisialisasi).
- `summary(stats)` diperbarui agar blok terlaris berisi `<span class="summary__value">—</span><span class="summary__note">Belum ada pesanan</span>` saat `null`; bila ada, `<span class="summary__value">Kopi Susu Gula Aren</span><span class="summary__note">12 terjual</span>`.
- `boardColumnEmpty(status)` di `board.js` menjadi `return emptyState('Tidak ada tiket', { className: 'state state--empty state--inline' })`; teks dan kelas tetap, hanya sumber string yang pindah.

### `startKasir` — siklus memuat

- Sebelum fetch: `#menu-grid.innerHTML = loadingState('Memuat menu…')`.
- `try { const [menuRes, statsRes] = await Promise.all([fetch('/api/menu'), fetch('/api/stats')]); ... }` — gagal salah satu: menu gagal → keadaan error; stats gagal tetapi menu berhasil → kartu tampil, strip tetap `—` (tidak menampilkan error menu): `#menu-grid.innerHTML = errorState('Menu gagal dimuat. Periksa koneksi lalu muat ulang.', { actionLabel: 'Coba lagi', actionName: 'retry-menu' })`; strip ringkasan dibiarkan dengan `—`.
- `items.length === 0` → `emptyState('Belum ada menu hari ini.')`.
- Setelah `POST` sukses (plan 07), panggil `refreshStats()` (fetch `/api/stats` dan render `summary`) sebelum menampilkan `sentPanel`; kegagalan `refreshStats` tidak menggagalkan konfirmasi.
- `refreshStats` juga dipakai saat `retry-menu`.

### `startBoard` — status dan pengumuman

- `refresh()` melakukan `Promise.allSettled([fetch('/api/orders'), fetch('/api/stats')])`; hasil `orders` yang gagal memicu status gagal; hasil `stats` yang gagal hanya melewatkan pembaruan strip, tanpa memblokir tiket.
- Lacak `consecutiveFailures`; pada ≥2 tampilkan status gagal di `#board-status` (`''` di `#board-status` hanya dari jalur ini). Pada sukses: kosongkan status gagal dan `consecutiveFailures = 0`.
- Pengumuman: simpan `lastCount = orders.length`; bila polling menghasilkan `orders.length > lastCount` dan bukan render pertama, set `#board-status.textContent = `${selisih} pesanan baru`` hanya bila status gagal sedang kosong; setelah 5 detik bersihkan hanya bila teksnya masih pengumuman itu. Jangan mengumumkan saat `lastSig` sama (tidak ada perubahan).
- Saat `document.visibilityState !== 'visible'`, tetap tidak fetch (plan 08).

### CSS permukaan browser dan keadaan

```css
::selection{background:var(--stamp-vermilion);color:var(--paper)}
:root{caret-color:var(--stamp-vermilion)}
:focus-visible{outline:2px solid var(--stamp-vermilion);outline-offset:2px}
.state{background:var(--paper);border:1px dashed var(--line);border-radius:var(--radius-md);padding:var(--space-4);color:var(--ink-soft);font-size:1rem}
.state--error{border-color:var(--stamp-vermilion);color:var(--stamp-vermilion)}
.state--inline{border:0;background:transparent;padding:var(--space-2) 0;color:var(--ink-mute);font-size:.875rem}
.cart,.board,.summary{scrollbar-color:var(--border) var(--paper);scrollbar-width:thin}
.cart::-webkit-scrollbar,.board::-webkit-scrollbar,.summary::-webkit-scrollbar{height:10px;width:10px}
…::-webkit-scrollbar-thumb{background:var(--border);border-radius:var(--radius-sm)}
…::-webkit-scrollbar-track{background:var(--paper)}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{transition:none!important;animation:none!important}.stamp{transform:none!important}}
```

- Strip ringkasan di ≤700px: `display:flex;overflow-x:auto;gap:var(--space-5)` dengan setiap `.summary__stat{flex:0 0 auto;min-width:8rem}`; angka tetap tabular.
- Jangan memakai `outline:none` di mana pun; bila ada deklarasi lama, ganti dengan `:focus-visible`.

### Test boundary

`tests/client-states.test.js` mengimpor `render.js` dan memeriksa string: `loadingState`, `emptyState`, `errorState` (pesan dan `role`), `summary` (null dan terisi). `tests/client-render.test.js` diperluas bila `summary` berubah. Tidak ada DOM.

## Steps

### Step 1: fungsi keadaan dan `summary`

- **Files:** modify `public/client/render.js`, `public/client/render.d.ts`; create `tests/client-states.test.js`; modify `tests/client-render.test.js`.
- **Change:** tiga fungsi keadaan dan `summary` baru sesuai `## Design`.
- **Test first:** `tests/client-states.test.js` — `loadingState` memuat pesan dan `role="status"`; `emptyState` memuat pesan dan kelas; `errorState` memuat `role="alert"` dan tombol `Coba lagi` dengan `data-action`; `summary(null topItem)` memuat `—` dan `Belum ada pesanan`, tidak memuat `undefined`; `summary` terisi memuat nama dan `terjual`.
- **Done when:** `npm test` lulus.

### Step 2: `startKasir` dan `startBoard`

- **Files:** modify `public/app.js`, `public/barista.html`.
- **Change:** keadaan memuat/gagal/kosong, retry, `refreshStats`, `Promise.allSettled` di papan, hitungan gagal, pengumuman `#board-status`.
- **Test first:** none (DOM); ditutup oleh tes fungsi murni dan `detect`.
- **Done when:** `npm run typecheck` keluar 0; `impeccable detect public/index.html public/barista.html public/styles.css` keluar 0.

### Step 3: CSS permukaan browser, fokus, reduced motion, strip 390

- **Files:** modify `public/styles.css`.
- **Change:** semua aturan di `## Design`; hapus `outline:none` lama bila ada (grep dulu).
- **Test first:** none (CSS).
- **Done when:** `grep -n "outline:none\|outline: none" public/styles.css` kosong; `detect` keluar 0.

## Files

May touch:
- `public/client/render.js`, `public/client/render.d.ts`, `public/app.js`, `public/styles.css`, `public/barista.html`
- `tests/client-states.test.js`, `tests/client-render.test.js`

Must not touch:
- `public/index.html`, `public/client/cart.js`, `public/client/board.js` selain fungsi `boardColumnEmpty` (teks kolom kosong), `public/icons.js`, `public/format.js`
- `src/**`
- `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **Menu gagal tetapi stats berhasil:** grid menampilkan error + `Coba lagi`; strip terisi; tombol retry memuat ulang keduanya.
- **Stats gagal di papan:** tiket tetap tampil; strip tidak diperbarui; tidak ada status gagal papan (hanya error polling `orders` yang memicu).
- **Papan gagal 1 kali lalu sukses:** status gagal tidak pernah tampil (ambang 2) dan dihapus.
- **Pesanan bertambah 3 sekaligus:** pengumuman `3 pesanan baru`, lalu dibersihkan setelah 5 detik; tidak ada pengumuman ganda karena `lastSig` berubah sekali per polling.
- **Tab kembali terlihat setelah lama:** polling berikutnya bisa menambah banyak pesanan; pengumuman menyebut selisih.
- **`prefers-reduced-motion`:** cap tidak miring, panel tidak bertransisi; `aria-live` tidak berubah.
- **Seleksi teks di atas kraft:** teks paper di atas vermilion 6.09:1; seleksi di dalam kartu paper juga.
- **`summary` menerima `stats` undefined:** `summary(undefined)` tidak boleh crash — perlakukan sebagai nol; uji satu kasus.

## Decisions

- **Teks keadaan Indonesia menyebut tindakan** (craft-floor: error names the problem and the recovery).
- **`Promise.allSettled` untuk stats + orders di papan** — satu siklus polling, dua angka sinkron; stats gagal tidak memblokir tiket.
- **`aria-live` hanya untuk jumlah pesanan baru** — mengumumkan setiap render akan mengganggu; ambang perubahan `orders.length`.
- **`prefers-reduced-motion` mematikan rotasi cap** — rotasi adalah dekorasi; status tetap terbaca tanpa miring.
- **Seleksi/caret memakai vermilion** — permukaan browser ikut palet (craft-floor).
- **Strip 390 dapat digeser mendatar** — tiga angka tidak muat; jangan mengecilkan teks di bawah 16px.

## Risks

- **`detect` menandai kontras pada seleksi/caret?** Probe menunjukkan 6.09:1; `detect` pada CSS statis tidak mengevaluasi pseudo-element dengan pasti. Bila muncul temuan, ganti latar seleksi ke `--ink` (16.39:1) dan catat.
- **`aria-live` mengumumkan teks kosong berulang:** set `textContent` hanya bila berubah; bersihkan hanya sekali. Pesan gagal dan pengumuman berbagi `#board-status`: pesan gagal menang, pengumuman tidak ditulis selama status gagal tampil.
- **`Promise.all` membuat stats gagal menahan orders:** pakai `Promise.allSettled` (atau `.catch(() => null)` per fetch) sehingga tiket tetap tampil ketika stats gagal.
- **Pengumuman pada render pertama** (memuat 10 pesanan saat papan dibuka) tidak perlu; set `lastCount` tanpa mengumumkan saat render pertama.

## Verify

- `npm test` — keluar 0, `fail 0`, tes `client-states` dan `client-render` lulus.
- `npm run typecheck` — keluar 0.
- `/opt/le-skills/vendor/impeccable/scripts/impeccable detect public/index.html public/barista.html public/styles.css` — keluar 0. `techgate.mjs`/`shoot.mjs` tidak dijalankan: butuh Chrome/Chromium yang tidak tersedia; dicatat.

## Done

Kedelapan kriteria terpenuhi, ketiga `verify` keluar 0, `src/**` tidak berubah, dan tidak ada `outline:none` tersisa.

## Design contract

Mode: **Operate**. Read `LE-PLAN/DESIGN.md` and `/opt/le-skills/vendor/impeccable/reference/craft-floor.md` before any UI edit.

Tokens from `LE-PLAN/DESIGN.md`: ground `#E2D5BC`, paper `#FCFAF5`, ink `#231A12`, ink-soft `#574430`, ink-mute `#6E5A45` (never below 16px), line `#D8C9B2` (dashed state border), stamp-vermilion `#A83B1C` (error text, selection background, caret, focus ring), Small 0.875rem for state text, space 4/8/12/16/24, radius 4px. Browser surfaces (selection, caret, scrollbar) themed from this palette per craft-floor.

Targeted gates: `impeccable detect public/index.html public/barista.html public/styles.css` — exit 0. `techgate.mjs`/`shoot.mjs` are not run (no Chrome in the sandbox); recorded in `## Verify`.
