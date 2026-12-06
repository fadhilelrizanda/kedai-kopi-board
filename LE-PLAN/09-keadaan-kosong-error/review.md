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

## How to check

1. Baca `render.js` (`loadingState`/`errorState`/`emptyState`) dan `app.js` `startKasir`: string persis, tombol `data-action="retry-menu"`, jalur `items.length === 0`. Matikan server (`kill`) dan muat `/` → pesan gagal + `Coba lagi`; nyalakan lagi dan tekan `Coba lagi` (bila browser tersedia) atau baca handler.
2. Baca `app.js` `startBoard`: `consecutiveFailures`, ambang `>= 2`, `#board-status`; `columnHtml`/`emptyState` menghasilkan `Tidak ada tiket`; tiket yang ada tidak dihapus saat gagal.
3. `node -e "import('./public/client/render.js').then(m=>console.log(m.summary({orderCount:0,revenue:0,topItem:null})))"` → memuat `—` dan `Belum ada pesanan`, tidak `undefined`; baca `app.js` untuk `refreshStats()` setelah sukses POST dan di `refresh` papan.
4. Baca `app.js`: `lastCount`, perbandingan `orders.length`, `#board-status.textContent`, pembersihan 5 detik, dan penjaga render pertama.
5. `grep -n "outline" public/styles.css` → tidak ada `none` tanpa pengganti; baca blok `prefers-reduced-motion` (transisi dan `.stamp` rotation).
6. `grep -n "::selection\|caret-color\|scrollbar" public/styles.css` → aturan ada; hitung kontras `#FCFAF5` pada `#A83B1C` = 6.09 (lolos).
7. Baca ketiga fungsi keadaan: pesan Indonesia, tanpa istilah teknis; tes `client-states` memuat asersi.
8. `npm test`, `npm run typecheck`, `impeccable detect` pada tiga berkas → exit 0.

## Standards

- `impeccable/reference/craft-floor.md` — error names problem and recovery; permukaan browser (seleksi, caret, scrollbar, fokus) memakai palet; reduced motion.
- `LE-PLAN/DESIGN.md` — token, Small untuk pesan kecil, Stamps.
- `GLOSSARY.md`: `Ringkasan hari ini`, `Tiket`.
- Keamanan: pesan tidak membocorkan detail teknis; escape tetap dipakai.
- Aksesibilitas: `role="alert"` untuk error, `role="status"` untuk memuat, `aria-live` tunggal, fokus terlihat, reduced motion.

## Spec

Harus ada: tiga fungsi keadaan, retry, `refreshStats`, `Promise.all`/`allSettled` papan, `#board-status`, aturan CSS permukaan browser dan reduced motion, `tests/client-states.test.js`.

Tidak boleh ada: fitur baru, mode gelap, perubahan `src/**`, `outline:none`, pengumuman pada setiap render, `location.reload`.

Permukaan regresi: keranjang plan 07, papan plan 08, grid menu plan 06, `detect` yang sudah hijau.

## Probes

- `node -e "import('./public/client/render.js').then(m=>{const s=m.summary({orderCount:0,revenue:0,topItem:null});console.log(s.includes('—'), s.includes('Belum ada pesanan'), s.includes('undefined'))})"` → `true true false`.
- `node -e "... m.loadingState('Memuat menu…') ..."` → memuat `role="status"`; `errorState('x',{actionLabel:'Coba lagi',actionName:'retry-menu'})` → `role="alert"` dan `data-action="retry-menu"`.
- Server mati: `curl` gagal; baca jalur `catch` di `startKasir` — tidak ada `alert()` atau layar putih.
- `grep -n "reload" public/app.js` → kosong.
- `grep -n "prefers-reduced-motion" public/styles.css` → ada.
- CSS: `::selection{background:var(--stamp-vermilion);color:var(--paper)}` dan `caret-color`.

## Read first

1. `public/app.js` — jalur gagal/retry dan pengumuman; kesalahan di sini membuat layar putih atau pengumuman berulang.
2. `public/client/render.js` — teks keadaan dan `summary`; salah teks = kriteria 1/3/7 gagal.
3. `public/styles.css` — fokus, seleksi, caret, scrollbar, reduced motion; sering tertinggal.
4. `tests/client-states.test.js` — cakupan tiga fungsi.
5. `public/barista.html` — `#board-status` dan posisinya.

## Severity

- **P0:** `verify` gagal; layar putih saat fetch gagal; `undefined` tampil; `outline:none` tanpa pengganti; pengumuman setiap render; data hilang saat polling gagal.
- **P1:** retry tidak memuat ulang keduanya; strip tidak diperbarui setelah kirim; seleksi/caret tidak sesuai palet; reduced motion tidak mematikan rotasi.
- **P2:** teks keadaan berbeda dari kontrak; scrollbar hanya satu varian; jarak antarblok tidak pada skala.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.
- `impeccable detect public/index.html public/barista.html public/styles.css` — keluar 0.

## Design check

Gerbang orchestrator: `impeccable detect` pada tiga berkas (exit 0). `techgate.mjs`/`shoot.mjs` tidak dijalankan: memerlukan Chrome/Chromium yang tidak tersedia di sandbox; dicatat.

Reviewer membaca `public/client/render.js`, `public/app.js`, `public/styles.css` terhadap `LE-PLAN/DESIGN.md` dan `impeccable/reference/critique.md` (Nielsen: visibilitas status, pemulihan error, bantuan) serta `impeccable/reference/craft-floor.md` (states, browser surfaces, copy). Checklist khusus: keadaan kosong tidak menghapus tata letak; strip 390 dapat digeser; fokus terlihat pada semua kontrol; seleksi dan caret memakai palet.

Karena sandbox tidak punya browser, kriteria yang menyebut perilaku DOM (pemindahan fokus, pengumuman `aria-live`, posisi geser, computed height) dinilai dengan membaca fungsi murni yang diuji (`tests/client-*.test.js`) dan baris `public/app.js`/CSS yang disebut di `## How to check`; keterbatasan ini dicatat, bukan disembunyikan. Kriteria yang membutuhkan render visual nyata tidak diberi skor palsu.
