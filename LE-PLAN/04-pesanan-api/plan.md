---
id: 4
title: 'Pesanan: POST /api/orders, GET /api/orders, PATCH status'
kind: backend
status: done
depends: [2, 3]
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

1. [x] `POST /api/orders` dengan `{ customer, items: [{ menuId, qty }], note? }` yang sah menjawab `201` dan `{ order: { id, dailyNumber, customer, note, status: 'baru', total, createdAt, items: [{ menuId, name, price, qty }] } }`; total = jumlah `harga × qty` dari database, bukan dari klien.
2. [x] Pesanan pertama hari itu mendapat `dailyNumber: 1`, berikutnya `2`, `3`; dua pesanan berbeda tidak pernah berbagi nomor pada tanggal yang sama.
3. [x] Validasi menolak dengan `400` dan `{ error: { code, message } }` berbahasa Indonesia yang menyebut masalah dan perbaikannya untuk: `customer` kosong/lebih dari 60 karakter, `items` kosong, item bukan array, `menuId` bukan bilangan bulat, `qty` bukan bilangan bulat 1–20, `menuId` tidak ada (`MENU_NOT_FOUND`), item habis (`ITEM_UNAVAILABLE`, pesan memuat nama item dan "habis"), `note` lebih dari 200 karakter. Body bukan JSON mendapat `400` `INVALID_JSON`.
4. [x] `GET /api/orders` menjawab `200` `{ orders: Order[] }` berisi pesanan hari ini (Asia/Jakarta) semua status, urut `daily_number` naik; pesanan kemarin tidak muncul; `cache-control: no-store`.
5. [x] `PATCH /api/orders/:id/status` dengan `{ status }` maju satu langkah (`baru→diseduh→siap→diambil`) menjawab `200` dengan pesanan baru; melompati langkah, mundur, sama dengan status sekarang, atau `diambil→apa pun` menjawab `409` `INVALID_TRANSITION`; id tidak ada menjawab `404` `ORDER_NOT_FOUND`; `status` bukan salah satu nilai menjawab `400` `INVALID_STATUS`.
6. [x] Semua error respons berbentuk `{ error: { code: string, message: string } }` dengan `message` berbahasa Indonesia, tanpa stack trace; `id` non-numerik pada PATCH menjawab `400` `INVALID_ID`.
7. [x] Alokasi nomor, penyisipan pesanan, dan penyisipan item terjadi dalam satu transaksi; bila salah satu `menuId` tidak sah, tidak ada baris pesanan yang tersisa (dibuktikan tes dengan menghitung baris setelah kegagalan).
8. [x] `npm test` lulus dengan tes yang mencakup setiap kode error di kriteria 3, 5, dan 6.

## Log
- base: 7b55529f783e21e48f844639295e0556dc58e4b0
- build: failed -> LE-PLAN/04-pesanan-api/reports/02-builder-r0.md
- skills missing: [skills] blok "Skill dipakai:" tidak ada
- blocked: error (runner_exit)
- base: 7b55529f783e21e48f844639295e0556dc58e4b0
- build: failed -> LE-PLAN/04-pesanan-api/reports/02-builder-r0.md
- build: done -> LE-PLAN/04-pesanan-api/reports/03-builder-r0.md
- review 1: CHANGES_REQUESTED, 0 blocking -> 
- verify r1: ok -> reports/04-verify-r1.md
- verify r1: ok -> reports/04-verify-r1.md
- review 1: PASS, 0 blocking -> LE-PLAN/04-pesanan-api/reports/05-reviewer-r1.md
- skills missing: [skills] blok "Skill dipakai:" tidak ada
- done
