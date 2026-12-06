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

## How to check

1. `curl -si localhost:3000/ | head -5` → `200`, `text/html; charset=utf-8`; `curl -s localhost:3000/ | grep -o '<html lang="id"'` ada; ulangi untuk `/barista`.
2. Baca kedua HTML: header identik (nama + dua tautan), satu `aria-current="page"` pada tautan rute yang benar; CSS memuat `nav` tanpa `display:none` atau media query yang menyembunyikannya di ≤390px.
3. Muat `/` (browser reviewer) atau baca `app.js` + respons `/api/menu` + `/api/stats`: tiga judul kategori, 12 kartu, setiap kartu punya `<svg`, harga `Rp` dengan titik; strip memuat tiga label.
4. Pada dua kartu item habis: `grep -c 'disabled' public/client/render.js` dan cek logika `!item.available`; baca keluaran HTML yang dihasilkan tes untuk item habis.
5. Baca `barista.html`: empat `data-status` dengan judul benar. `startBoardStub()` di `public/app.js` memanggil `GET /api/orders` dan menulis jumlah per status ke `.count`; bandingkan dengan `curl -s localhost:3000/api/orders`. CSS `.board` berubah menjadi flex+overflow-x di ≤700px dan tidak ada `body{overflow-x:hidden}` sebagai penutup.
6. Bandingkan `:root` di `styles.css` dengan token LE-PLAN/DESIGN.md satu per satu; `grep -n "fonts.googleapis\|cdn" public/*.css public/*.html` kosong; `grep -n "@font-face" public/styles.css` menunjuk `/fonts/`.
7. `npm test` menyebut `client-format` dan `client-render`; baca asersinya.
8. Jalankan `impeccable detect public/index.html public/barista.html public/styles.css` → exit 0.

## Standards

- `LE-PLAN/DESIGN.md` — token, komponen ticket/stamp, Do's/Don'ts adalah kontrak; `LE-PLAN/PRODUCT.md` — dua pengguna, bahasa Indonesia, tanpa login.
- `docs/adr/0001-frontend-tanpa-build.md` — HTML/CSS/ES module tanpa bundler.
- `GLOSSARY.md`: `Kasir`, `Papan barista`, `Tiket`, `Keranjang`.
- Keamanan: `escapeHtml` dipakai untuk semua nilai dari API yang masuk HTML; tidak ada `innerHTML` dengan string yang tidak di-escape; tidak ada CDN (font lokal).
- Aksesibilitas: `lang="id"`, `aria-current`, `aria-label` pada nav/summary/cart, target 44px, fokus terlihat, ikon `aria-hidden` dengan nama teks di sampingnya.

## Spec

Harus ada: dua halaman, satu stylesheet dengan token, `format.js`, `client/render.js`, `icons.js`, `app.js`, dua rute halaman, tiga berkas tes.

Tidak boleh ada: fitur keranjang yang berfungsi, tiket papan, tombol status, mode gelap, framework/bundler, CDN font, emoji sebagai ikon, `techgate` di `verify`.

Permukaan regresi: `GET /api/menu`, `/api/orders`, `/api/stats`, `/api/health`; penyajian font statis dari plan 01; `npm start` satu perintah.

## Probes

- `curl -s -o /dev/null -w '%{http_code} %{content_type}\n' localhost:3000/ localhost:3000/barista localhost:3000/styles.css localhost:3000/fonts/fraunces-latin-600-normal.woff2` → empat kali `200` dengan tipe benar.
- Matikan API (atau arahkan `fetch` ke path salah di konsol) → pesan gagal tampil di `#menu-grid`, tidak ada layar kosong.
- `node --import tsx --test tests/client-format.test.js` → lulus; `node -e` dengan impor `public/client/render.js` memanggil `menuCard({name:'<b>x</b>',...})` → keluaran memuat `&lt;b&gt;`.
- Ubah lebar viewport ke 390 (devtools) → brand dan dua tautan tetap satu baris; `document.body.scrollWidth === window.innerWidth` pada halaman papan.
- Hapus `public/fonts/` → halaman masih terbaca dengan fallback; tidak ada teks tak terlihat.

## Read first

1. `public/styles.css` — kontrak visual untuk semua plan UI berikut; token salah menyebar luas.
2. `public/client/render.js` — satu-satunya tempat data API masuk HTML; risiko injeksi dan `disabled` keliru.
3. `public/app.js` — `fetch`, pengelompokan kategori, dan jalur error.
4. `src/app.ts` — urutan rute statis/API/halaman dan `sendFile`.
5. `public/index.html`, `public/barista.html` — header, `aria-current`, `lang`.

## Severity

- **P0:** `verify` gagal; `/` atau `/barista` tidak tersaji; XSS lewat nama item (innerHTML tanpa escape); font dari CDN; `detect` gagal; `body` melebar di 390px.
- **P1:** header berbeda antarhalaman; `aria-current` salah/hilang; item habis tanpa `disabled`; token menyimpang dari LE-PLAN/DESIGN.md; tautan tersembunyi di 390px.
- **P2:** nama kelas menyimpang; ikon tidak konsisten stroke; padding tidak pada skala.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.
- `impeccable detect public/index.html public/barista.html public/styles.css` — keluar 0, tanpa temuan.

## Design check

Gerbang yang dijalankan orchestrator: `impeccable detect` pada tiga berkas (hasil exit 0 wajib). `techgate.mjs` tidak dijalankan karena sandbox tidak punya Chrome/Chromium (perintah butuh `consistency.mjs`, yang meluncurkan Chrome); ini keterbatasan lingkungan, dicatat di plan.

Tidak ada screenshot di plan ini: `shoot.mjs` juga memerlukan Chrome, dan halaman baru dapat dirender saat runtime. Reviewer membaca `public/index.html`, `public/barista.html`, `public/styles.css` terhadap `LE-PLAN/DESIGN.md` dan `impeccable/reference/critique.md` (heuristik dan daftar anti-pattern) serta `impeccable/reference/craft-floor.md`: kontras, hierarki tipe, jarak, state fokus/hover/disabled, dan permukaan browser (seleksi, caret, scrollbar) yang belum tentu bisa dilihat tanpa browser.

Karena sandbox tidak punya browser, kriteria yang menyebut perilaku DOM (pemindahan fokus, pengumuman `aria-live`, posisi geser, computed height) dinilai dengan membaca fungsi murni yang diuji (`tests/client-*.test.js`) dan baris `public/app.js`/CSS yang disebut di `## How to check`; keterbatasan ini dicatat, bukan disembunyikan. Kriteria yang membutuhkan render visual nyata tidak diberi skor palsu.
