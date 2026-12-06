---
id: 3
title: 'Waktu Jakarta dan nomor harian pesanan'
kind: backend
status: todo
depends: [1]
verify:
  - npm test
  - npm run typecheck
---

## Goal

Aturan waktu yang dipakai seluruh aplikasi punya satu rumah: `src/clock.ts` menentukan tanggal `Asia/Jakarta` dari sebuah `Date` dan format jam/tanggal Indonesia, serta `src/orders.ts` mengalokasikan nomor harian berurutan di dalam transaksi sehingga dua pesanan pada hari yang sama mendapat nomor berbeda tanpa pernah mundur saat hari berganti.

## Scope

- In: `src/clock.ts` (`jakartaDate(d: Date): string`, `jakartaTime(d: Date): string`, `formatRupiah(n: number): string`, `formatNumber(n: number): string`), `src/orders.ts` dengan `nextDailyNumber(db, date): number` dan `createOrder` ditunda ke plan 04, tes `tests/clock.test.ts` dan `tests/daily-number.test.ts`.
- Out: endpoint pesanan, transisi status, ringkasan, UI.

## Acceptance criteria

1. [ ] `jakartaDate(new Date('2026-12-06T16:59:59Z'))` → `'2026-12-06'`; `jakartaDate(new Date('2026-12-06T17:00:00Z'))` → `'2026-12-07'` (tengah malam WIB = 17:00 UTC sebelumnya).
2. [ ] `jakartaDate` bekerja untuk tanggal yang menggunakan waktu musim panas (mis. `new Date('2026-07-01T00:00:00Z')` → `'2026-07-01'`), tidak bergantung pada `process.env.TZ` atau zona waktu mesin.
3. [ ] `formatRupiah(24000)` → `'Rp 24.000'` (spasi biasa, bukan non-breaking), `formatRupiah(0)` → `'Rp 0'`; `formatNumber(1234567)` → `'1.234.567'`.
4. [ ] `jakartaTime(new Date('2026-12-06T07:05:00Z'))` → `'14.05'` (format `HH.mm` 24 jam, dua digit).
5. [ ] `nextDailyNumber(db, '2026-12-06')` mengembalikan `1` pada hari tanpa pesanan, lalu `2`, `3` setelah tiga pesanan tersisip pada tanggal yang sama; pada `'2026-12-07'` kembali `1`.
6. [ ] Nomor harian dialokasikan dalam transaksi yang sama dengan `INSERT` (plan 04 membungkus alokasi dan penyisipan dalam satu `db.transaction(...).immediate()`); memanggil `nextDailyNumber` saja tidak mengubah baris apa pun.

## Log
