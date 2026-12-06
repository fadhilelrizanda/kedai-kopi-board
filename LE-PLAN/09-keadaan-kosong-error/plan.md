---
id: 9
title: 'Keadaan kosong, error, fokus, dan ringkasan yang ikut hidup'
kind: ui
status: done
depends: [7, 8]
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

1. [x] Kasir menampilkan keadaan memuat (`Memuat menu…`) sebelum `/api/menu` selesai, keadaan gagal (`Menu gagal dimuat. Periksa koneksi lalu muat ulang.`) dengan tombol `Coba lagi` (`data-action="retry-menu"`) bila fetch gagal, dan keadaan kosong (`Belum ada menu hari ini.`) bila `items` kosong.
2. [x] Papan menampilkan `Tidak ada tiket` di setiap kolom kosong, dan keadaan gagal (`Papan gagal diperbarui. Mencoba lagi…`) di atas papan bila polling gagal berturut-turut, tanpa menghapus tiket yang sudah tampil; keadaan gagal hilang saat satu polling berhasil.
3. [x] `summary(stats)` saat `topItem === null` menampilkan `—` dengan teks `Belum ada pesanan` (bukan `undefined`), dan strip ringkasan disegarkan: di kasir segera setelah `POST /api/orders` sukses, di papan pada setiap polling yang berhasil (`GET /api/stats` dipanggil bersamaan dengan `GET /api/orders`).
4. [x] Papan mengumumkan perubahan pertama setelah polling ke pembaca layar lewat satu wadah `aria-live="polite"` (`N pesanan baru` bila jumlah pesanan bertambah, kosong bila tidak), tanpa mengumumkan setiap render.
5. [x] `:focus-visible` 2px `--stamp-vermilion` offset 2px berlaku pada tautan, tombol, input, dan textarea; fokus tidak pernah `outline:none` tanpa pengganti; `prefers-reduced-motion: reduce` menghapus transisi panel dan rotasi cap.
6. [x] `::selection` berlatar `--stamp-vermilion` dengan teks `--paper` (kontras ≥ 4.5:1), `caret-color: var(--stamp-vermilion)`, dan scrollbar tipis berwarna `--border`/`--paper` (webkit + `scrollbar-color`) pada jalur yang menggulir (panel, papan, strip 390).
7. [x] Semua teks keadaan memakai Bahasa Indonesia, menyebut penyebab dan tindakan, tanpa istilah teknis (tidak ada `fetch`, `500`, `undefined`); tes memeriksa ketiga fungsi keadaan.
8. [x] `npm test` (termasuk `tests/client-states.test.js`), `npm run typecheck`, dan `impeccable detect` pada tiga berkas keluar 0.

## Log
- base: d6e92367bffcef2f2875ac1857accfc72b244516
- build: done -> LE-PLAN/09-keadaan-kosong-error/reports/01-builder-r0.md
- review 1: CHANGES_REQUESTED, 2 blocking -> LE-PLAN/09-keadaan-kosong-error/reports/02-reviewer-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- fix 1: done -> LE-PLAN/09-keadaan-kosong-error/reports/03-fixer-r1.md
- review 2: PASS, 0 blocking -> LE-PLAN/09-keadaan-kosong-error/reports/04-reviewer-r2.md
- verify r2: ok -> reports/04-verify-r2.md
- done
