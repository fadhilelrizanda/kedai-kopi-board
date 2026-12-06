---
id: 11
title: 'Strip ringkasan selebar konten dan jarak tepi papan di 390px'
kind: ui
status: todo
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

1. [ ] Di 390px pada `/` dan `/barista`, `.summary` selebar viewport dengan padding samping 16px sehingga isinya mulai di x=16; ketiga `.summary__stat` seluruhnya di dalam viewport (tepi kanan ≤ 390) dan `document.documentElement.scrollWidth === clientWidth` (tidak ada gulir mendatar).
2. [ ] Di layar lebar, blok `.summary` dibatasi `max-width: 1180px` dan di tengah (`margin: 0 auto`), sehingga tepi kiri/kanannya sama dengan `.topbar`, `.kasir`, dan `.board` (mis. di 1440: 130–1310, isi mulai di 146); strip tidak lagi memakai `overflow-x: auto`.
3. [ ] Di ≤700px `.summary` memakai satu kolom grid (`grid-template-columns: minmax(0, 1fr)`) sehingga ketiga angka tersusun ke bawah; nama item terlaris yang panjang membungkus (`overflow-wrap: anywhere`) dan tidak menambah lebar halaman.
4. [ ] Di 390px papan barista: `scrollLeft` awal `.board` adalah 0 dan kolom pertama bertepi kiri 16px (sama dengan tepi isi `.kasir`), dan setiap posisi snap menaruh kolom aktif di 16px; tidak ada overflow horizontal pada halaman.
5. [ ] `npm test` (termasuk tes layout baru) dan `npm run typecheck` keluar 0; hanya `public/styles.css` dan `tests/client-board.test.js` yang berubah.

## Log
