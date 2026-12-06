---
id: 4
title: 'Pesanan: POST /api/orders, GET /api/orders, PATCH status'
verify:
  - npm test
  - npm run typecheck
---

## Goal

Kasir bisa mengirim pesanan dan barista bisa membacanya serta memajukan statusnya lewat API. `POST /api/orders` memvalidasi nama, item, dan jumlah, menolak item habis dan item yang tidak ada dengan pesan Indonesia yang jelas, menghitung total di server dari harga menu, memberi nomor harian, dan menyimpan semuanya atomik. `GET /api/orders` mengembalikan pesanan hari ini (WIB). `PATCH /api/orders/:id/status` hanya menerima tepat satu langkah maju.

## Scope

- In: `src/orders.ts` (tipe, `createOrder`, `listTodayOrders`, `advanceStatus`, `OrderError`), `src/validation.ts` (validasi body pesanan), tiga rute di `src/app.ts`, `tests/orders-create.test.ts`, `tests/orders-read.test.ts`, `tests/orders-status.test.ts`, `tests/orders-validation.test.ts`.
- Out: ringkasan `/api/stats` (plan 05), frontend, pembatalan pesanan, ubah item setelah terkirim, pembayaran.

## Acceptance criteria

1. [ ] `POST /api/orders` dengan `{ customer, items: [{ menuId, qty }], note? }` yang sah menjawab `201` dan `{ order: { id, dailyNumber, customer, note, status: 'baru', total, createdAt, items: [{ menuId, name, price, qty }] } }`; total = jumlah `harga × qty` dari database, bukan dari klien.
2. [ ] Pesanan pertama hari itu mendapat `dailyNumber: 1`, berikutnya `2`, `3`; dua pesanan berbeda tidak pernah berbagi nomor pada tanggal yang sama.
3. [ ] Validasi menolak dengan `400` dan `{ error: { code, message } }` berbahasa Indonesia yang menyebut masalah dan perbaikannya untuk: `customer` kosong/lebih dari 60 karakter, `items` kosong, item bukan array, `menuId` bukan bilangan bulat, `qty` bukan bilangan bulat 1–20, `menuId` tidak ada (`MENU_NOT_FOUND`), item habis (`ITEM_UNAVAILABLE`, pesan memuat nama item dan "habis"), `note` lebih dari 200 karakter. Body bukan JSON mendapat `400` `INVALID_JSON`.
4. [ ] `GET /api/orders` menjawab `200` `{ orders: Order[] }` berisi pesanan hari ini (Asia/Jakarta) semua status, urut `daily_number` naik; pesanan kemarin tidak muncul; `cache-control: no-store`.
5. [ ] `PATCH /api/orders/:id/status` dengan `{ status }` maju satu langkah (`baru→diseduh→siap→diambil`) menjawab `200` dengan pesanan baru; melompati langkah, mundur, sama dengan status sekarang, atau `diambil→apa pun` menjawab `409` `INVALID_TRANSITION`; id tidak ada menjawab `404` `ORDER_NOT_FOUND`; `status` bukan salah satu nilai menjawab `400` `INVALID_STATUS`.
6. [ ] Semua error respons berbentuk `{ error: { code: string, message: string } }` dengan `message` berbahasa Indonesia, tanpa stack trace; `id` non-numerik pada PATCH menjawab `400` `INVALID_ID`.
7. [ ] Alokasi nomor, penyisipan pesanan, dan penyisipan item terjadi dalam satu transaksi; bila salah satu `menuId` tidak sah, tidak ada baris pesanan yang tersisa (dibuktikan tes dengan menghitung baris setelah kegagalan).
8. [ ] `npm test` lulus dengan tes yang mencakup setiap kode error di kriteria 3, 5, dan 6.

## How to check

1. Mulai server di `mktemp -d` (`DATABASE_FILE=$tmp/db PORT=3456 npm start`), `curl -s -X POST localhost:3456/api/orders -H 'content-type: application/json' -d '{"customer":"Rani","items":[{"menuId":1,"qty":2},{"menuId":2,"qty":1}],"note":"tanpa gula"}'`: status `201`, `total` = `2*24000 + 20000` = `68000`, `dailyNumber` `1`, `status` `baru`, item memuat nama dan harga dari DB. Ulangi dengan body yang menyertakan `"total": 1`; `total` tetap `68000` (harga dari klien diabaikan).
2. Tiga POST sah berturut-turut → `dailyNumber` `1`, `2`, `3`.
3. Jalankan setiap kasus error satu per satu dengan `curl -w '\n%{http_code}'` (id item seed: 1 Kopi Susu Gula Aren, 4 Es Kopi Pandan yang habis): customer `""`, customer 61 karakter, items `[]`, items `"x"`, menuId `1.5`, qty `0`, qty `21`, menuId `999`, menuId `4` (habis), note 201 karakter, body `{` dengan header JSON. Tiap respons `400` dengan `error.code` seperti kontrak: `INVALID_CUSTOMER` (dua kasus customer), `INVALID_ITEMS` (dua kasus items), `INVALID_MENU_ID`, `INVALID_QTY` (dua kasus qty), `MENU_NOT_FOUND`, `ITEM_UNAVAILABLE`, `INVALID_NOTE`, `INVALID_JSON`; pesan Indonesia dan pesan habis memuat `Es Kopi Pandan` dan `habis`.
4. Dua POST di jam yang sama lalu `curl -s localhost:3456/api/orders` → dua pesanan urut 1,2 semua status; header `cache-control: no-store`. Untuk pesanan kemarin: satu berkas DB di `mktemp -d`, jalankan `node --import tsx -e` yang memakai `startTestServer({ db, now: () => new Date('2026-12-05T10:00:00Z') })` untuk POST, menutup server tanpa menutup `db`, lalu `startTestServer({ db, now: () => new Date('2026-12-06T10:00:00Z') })` dan `GET /api/orders` → hanya pesanan hari ini.
5. PATCH berurutan `diseduh`, `siap`, `diambil` → `200` tiap kali; PATCH `siap` dari `baru` → `409`; PATCH `baru` dari `diseduh` → `409`; PATCH `diambil` pada pesanan diambil → `409`; id `999` → `404`; status `selesai` → `400`; `/api/orders/abc/status` → `400`.
6. `curl -si` semua kasus error: body tepat `{"error":{"code":...,"message":...}}`, tidak ada `stack` atau path SQLite.
7. POST dengan item sah lalu `menuId: 999` → `400`; `SELECT count(*) FROM orders` (lewat `node -e` dengan `better-sqlite3` pada berkas DB yang sama, setelah server berhenti) tetap jumlah sebelum POST. Karena `menuId` 999 tidak ada, kegagalan terjadi saat lookup di dalam transaksi sebelum insert; baca kode untuk memastikan lookup dan insert berada dalam satu `db.transaction(...).immediate()`.
8. `npm test` → keluaran menyebut tes `orders-*`; setiap kode di kriteria 3/5/6 punya minimal satu tes.

## Standards

- `docs/adr/0003-hari-jakarta.md` — `order_date` dari `jakartaDate(now)` dan nomor dalam transaksi.
- `GLOSSARY.md`: `Pesanan`, `Nomor harian`, `Status pesanan` (hanya satu langkah maju), `Ketersediaan`.
- Keamanan: semua SQL berparameter; total tidak diambil dari klien; validasi panjang string; tidak ada pesan yang membocorkan SQL atau stack; tidak ada autentikasi (disetujui User, tanpa login).
- Mutu tes: tes lewat HTTP dengan jam tetap; asersi total memakai literal `68000`; jangan menyalin isi `src/validation.ts` ke tes sebagai tabel yang sama persis tanpa memeriksa pesan (itu tautologis bila hanya membandingkan objek error produksi dengan dirinya sendiri).

## Spec

Harus ada: `src/validation.ts`, `createOrder`/`listTodayOrders`/`advanceStatus` di `src/orders.ts`, tiga rute, empat berkas tes, README.

Tidak boleh ada: `GET /api/stats`, endpoint hapus/ubah item pesanan, perubahan skema, frontend, autentikasi, dependensi validasi (`zod`, `joi`), harga dari body klien.

Permukaan regresi: `GET /api/menu` masih 12 item; `GET /api/health`; nomor harian dari plan 03 tetap hanya-baca; `npm start` satu perintah.

## Probes

- POST sah → `201`; ulangi dengan `note: null` → `201` dan `note: ''`.
- POST `customer` `'   '` → `400 INVALID_CUSTOMER`; `'Rani '` → `201` dan `customer: 'Rani'`.
- POST `items: [{menuId:1,qty:2},{menuId:1,qty:3}]` → `201`, satu baris item qty `5`, total `5*24000`.
- POST `qty: 21` → `400`; `qty: 20` → `201`.
- Dua server pada DB yang sama (satu berhenti, satu mulai) → nomor lanjut `4`, bukan `1`.
- `PATCH` pada `diambil` → `409` dengan pesan `'Pesanan yang sudah diambil tidak bisa diubah lagi.'`.
- Body `'null'` dengan header JSON → `400 INVALID_BODY` (bukan crash).
- Body 70kb → `413 PAYLOAD_TOO_LARGE` (atau `400`), tanpa stack.

## Read first

1. `src/orders.ts` — transaksi, snapshot harga, alokasi nomor; kesalahan paling mahal ada di sini.
2. `src/validation.ts` — tabel pesan dan kode; kesalahan pada trim/duplikat/qty muncul di UI.
3. `src/app.ts` — pemetaan `OrderError` ke status HTTP dan `INVALID_JSON`; salah peta membuat kasir melihat pesan yang membingungkan.
4. `tests/orders-create.test.ts` — apakah tes membuktikan total dari DB, bukan dari body.
5. `tests/orders-status.test.ts` — cakupan setiap transisi ilegal.

## Severity

- **P0:** `verify` gagal; total dari body klien; item habis diterima; lompatan status diterima; pesanan tersisa setelah POST gagal; SQL tidak berparameter.
- **P1:** kode error berbeda dari kontrak; pesan bukan bahasa Indonesia atau tanpa tindakan; `GET` tidak memfilter hari; `cache-control` hilang; pesan error membocorkan detail internal.
- **P2:** urutan kunci JSON berbeda; `getOrder` privat diekspor; tes yang menyalin implementasi validasi.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.

## Design check

Tidak ada (kind `backend`); plan ini tidak menyentuh UI.
