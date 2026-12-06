---
id: 3
title: 'Waktu Jakarta dan nomor harian pesanan'
kind: backend
status: done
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

1. [x] `jakartaDate(new Date('2026-12-06T16:59:59Z'))` → `'2026-12-06'`; `jakartaDate(new Date('2026-12-06T17:00:00Z'))` → `'2026-12-07'` (tengah malam WIB = 17:00 UTC sebelumnya).
2. [x] `jakartaDate` bekerja untuk tanggal yang menggunakan waktu musim panas (mis. `new Date('2026-07-01T00:00:00Z')` → `'2026-07-01'`), tidak bergantung pada `process.env.TZ` atau zona waktu mesin.
3. [x] `formatRupiah(24000)` → `'Rp 24.000'` (spasi biasa, bukan non-breaking), `formatRupiah(0)` → `'Rp 0'`; `formatNumber(1234567)` → `'1.234.567'`.
4. [x] `jakartaTime(new Date('2026-12-06T07:05:00Z'))` → `'14.05'` (format `HH.mm` 24 jam, dua digit).
5. [x] `nextDailyNumber(db, '2026-12-06')` mengembalikan `1` pada hari tanpa pesanan, lalu `2`, `3` setelah tiga pesanan tersisip pada tanggal yang sama; pada `'2026-12-07'` kembali `1`.
6. [x] Nomor harian dialokasikan dalam transaksi yang sama dengan `INSERT` (plan 04 membungkus alokasi dan penyisipan dalam satu `db.transaction(...).immediate()`); memanggil `nextDailyNumber` saja tidak mengubah baris apa pun.

## Log
- base: 319b52fd99d22833842bee06b3630fb477823206
- build: done -> LE-PLAN/03-waktu-nomor-harian/reports/01-builder-r0.md
- review 1: PASS, 0 blocking -> LE-PLAN/03-waktu-nomor-harian/reports/02-reviewer-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- done
