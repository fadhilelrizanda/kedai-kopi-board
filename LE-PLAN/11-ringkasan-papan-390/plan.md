---
id: 11
title: 'Strip ringkasan selebar konten dan jarak tepi papan di 390px'
kind: ui
status: done
depends: [10]
verify:
  - npm test
  - npm run typecheck
---

## Goal

Strip Ringkasan hari ini di kedua layar berhenti melebar selebar layar: di layar lebar ia dibatasi selebar konten 1180px dan sejajar dengan header serta isi halaman, dan di 390px ketiga angkanya tersusun ke bawah di dalam tepi layar tanpa terpotong. Di 390px kolom pertama papan barista tidak lagi menempel ke tepi kiri layar, melainkan berjarak 16px, sama dengan tepi kiri isi halaman kasir.

## Scope

- In: `public/styles.css` (aturan `.summary`, `.summary__stat`, `.summary__value`, blok `@media (max-width: 700px)` untuk `.summary` dan `.board`), tes CSS dan tes browser di `tests/client-board.test.js`.
- Out: perubahan HTML, `public/app.js`, `public/client/**`, `src/**`, API, data menu, warna/tipografi, mode gelap, fitur baru, penyuntingan `LE-PLAN/DESIGN.md`, dan perbaikan temuan techgate lama yang tidak berkaitan (flush di halaman error/kosong dan label kolom keranjang).

## Acceptance criteria

1. [x] Di 390px pada `/` dan `/barista`, `.summary` selebar viewport dengan padding samping 16px sehingga isinya mulai di x=16; ketiga `.summary__stat` seluruhnya di dalam viewport (tepi kanan ≤ 390) dan `document.documentElement.scrollWidth === clientWidth` (tidak ada gulir mendatar).
2. [x] Di layar lebar, blok `.summary` dibatasi `max-width: 1180px` dan di tengah (`margin: 0 auto`), sehingga tepi kiri/kanannya sama dengan `.topbar`, `.kasir`, dan `.board` (mis. di 1440: 130–1310, isi mulai di 146); strip tidak lagi memakai `overflow-x: auto`.
3. [x] Di ≤700px `.summary` memakai satu kolom grid (`grid-template-columns: minmax(0, 1fr)`) sehingga ketiga angka tersusun ke bawah; nama item terlaris yang panjang membungkus (`overflow-wrap: anywhere`) dan tidak menambah lebar halaman.
4. [x] Di 390px papan barista: `scrollLeft` awal `.board` adalah 0 dan kolom pertama bertepi kiri 16px (sama dengan tepi isi `.kasir`), dan setiap posisi snap menaruh kolom aktif di 16px; tidak ada overflow horizontal pada halaman.
5. [x] `npm test` (termasuk tes layout baru) dan `npm run typecheck` keluar 0; hanya `public/styles.css` dan `tests/client-board.test.js` yang berubah.

## Log
- base: 2b89af878ad388496ef62bbfe00843383652539c
- build: done -> LE-PLAN/11-ringkasan-papan-390/reports/01-builder-r0.md
- review 1: CHANGES_REQUESTED, 1 blocking -> LE-PLAN/11-ringkasan-papan-390/reports/02-reviewer-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- fix 1: done -> LE-PLAN/11-ringkasan-papan-390/reports/03-fixer-r1.md
- review 2: PASS, 0 blocking -> LE-PLAN/11-ringkasan-papan-390/reports/04-reviewer-r2.md
- verify r2: ok -> reports/04-verify-r2.md
- done
