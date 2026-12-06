---
id: 6
title: 'Kerangka UI: belah dua, header, grid menu dari API, strip ringkasan'
kind: ui
status: done
depends: [2, 5]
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

1. [x] `GET /` menjawab `200` dengan `public/index.html`; `GET /barista` menjawab `200` dengan `public/barista.html`; keduanya `content-type: text/html; charset=utf-8` dan `lang="id"`.
2. [x] Kedua halaman memuat header yang sama: nama "Kedai Kopi Board" dan dua tautan `Kasir` (`/`) dan `Papan barista` (`/barista`); halaman aktif memakai `aria-current="page"`; tautan tetap terlihat pada lebar 390px (tidak ada menu sembunyi).
3. [x] Kasir menampilkan strip ringkasan (pesanan hari ini, omzet, item terlaris) dengan angka dari `GET /api/stats`, judul bagian per kategori (`Kopi`, `Non-kopi`, `Makanan`), dan 12 kartu menu dari `GET /api/menu`, masing-masing memuat ikon SVG inline, nama, harga `Rp` bertitik, dan tombol `Tambah` 44px.
4. [x] Dua item yang habis menampilkan cap dengan teks `Habis` yang ditampilkan sebagai huruf kapital lewat CSS (`text-transform: uppercase`), dan tombol `Tambah` dengan atribut `disabled`; item tersedia tidak punya `disabled`.
5. [x] Papan menampilkan empat kolom berjudul `Baru`, `Diseduh`, `Siap`, `Diambil` beserta jumlah `0` dari `GET /api/orders` (plan 04), strip ringkasan yang sama di atasnya, dan pada lebar 390px kolom dapat digeser mendatar tanpa halaman melebar (tidak ada scroll horizontal pada `body`).
6. [x] Token visual persis `LE-PLAN/DESIGN.md`: latar `#E2D5BC`, kertas `#FCFAF5`, tinta `#231A12`, cap vermilion `#A83B1C`/brass `#7A5410`/hijau `#2C6446`, font Fraunces 600 dan DM Sans 400/500/700 dimuat dari `/fonts/` via `@font-face` (tanpa CDN), fokus terlihat `2px solid #A83B1C` dengan offset 2px, target minimal 44px.
7. [x] `public/format.js` memberi `formatRupiah(24000) === 'Rp 24.000'` dan `formatNumber(1234567) === '1.234.567'`, diuji dengan `node:test`; `public/client/render.js` memberi `escapeHtml`, `menuCard`, `summary` murni string tanpa DOM, diuji untuk nama yang di-escape (`&`, `<`, `>`, `"`, `'`) dan atribut `disabled` item habis.
8. [x] `impeccable detect public/index.html public/barista.html public/styles.css` keluar 0.

## Log
- base: 426a63d283403a78cd77e339d9181e6e5c27827f
- build: done -> LE-PLAN/06-kerangka-ui-kasir/reports/01-builder-r0.md
- review 1: CHANGES_REQUESTED, 0 blocking -> 
- verify r1: ok -> reports/02-verify-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- review 1: CHANGES_REQUESTED, 0 blocking -> 
- review 1: CHANGES_REQUESTED, 0 blocking -> 
- review 1: CHANGES_REQUESTED, 0 blocking -> 
- review 1: CHANGES_REQUESTED, 1 blocking -> LE-PLAN/06-kerangka-ui-kasir/reports/06-reviewer-r1.md
- fix 1: done -> LE-PLAN/06-kerangka-ui-kasir/reports/07-fixer-r1.md
- review 2: PASS, 0 blocking -> LE-PLAN/06-kerangka-ui-kasir/reports/08-reviewer-r2.md
- verify r2: ok -> reports/08-verify-r2.md
- done
