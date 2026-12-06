---
id: 3
title: 'Waktu Jakarta dan nomor harian pesanan'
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

## How to check

1. Baca `tests/clock.test.ts` dan `src/clock.ts`; jalankan `node --import tsx -e "import {jakartaDate} from './src/clock.ts'; console.log(jakartaDate(new Date('2026-12-06T16:59:59Z')), jakartaDate(new Date('2026-12-06T17:00:00Z')))"` → `2026-12-06 2026-12-07`.
2. `TZ=America/New_York node --import tsx -e "..."` dengan masukan yang sama → hasil identik; `grep -n "process.env.TZ\|new Date().getTimezoneOffset" src/clock.ts` kosong.
3. `node --import tsx -e "import {formatRupiah,formatNumber} from './src/clock.ts'; console.log(JSON.stringify(formatRupiah(24000)), JSON.stringify(formatRupiah(0)), formatNumber(1234567))"` → `"Rp 24.000" "Rp 0" 1.234.567`; periksa kode tidak memuat ` ` di hasil.
4. Sama seperti 3 dengan `jakartaTime` dan dua `Date`; hasil `14.05` dan `00.00`.
5. Jalankan `node --import tsx -e` yang memanggil `nextDailyNumber` langsung pada DB `:memory:`: kosong → `1`; setelah `insertOrderRow(db,'2026-12-06',1)` → `2`; setelah dua baris lagi → `4`; `nextDailyNumber(db,'2026-12-07')` → `1`. Keluaran harus `1 2 4 1`.
6. `grep -n "INSERT\|UPDATE\|DELETE" src/orders.ts` di bagian `nextDailyNumber` kosong. Bukti tidak membakar nomor: panggil `nextDailyNumber` dua kali dan `SELECT count(*) FROM orders` tetap sama (tes `membaca tanpa mengubah`); untuk pemakaian transaksi, jalankan `POST /api/orders` dengan satu item sah dan satu `menuId` 999 → `400`, lalu hitung baris `orders` tetap (lihat plan 04).

## Standards

- `docs/adr/0003-hari-jakarta.md` — keputusan zona waktu dan transaksi nomor; tes harus mengunci perilaku itu.
- `GLOSSARY.md`: `Hari ini`, `Nomor harian`.
- Keamanan: fungsi murni; tidak ada input pengguna di plan ini; tidak ada ketergantungan pada jam sistem yang bisa dimanipulasi lewat env.
- Mutu tes: nilai harapan adalah literal yang dihitung dari ADR, bukan hasil `Intl` yang dijalankan ulang di dalam tes dengan argumen sama (itu tautologis). Bila memakai `Intl` di tes, pakai nilai literal.

## Spec

Harus ada: `src/clock.ts` dengan empat ekspor, `src/orders.ts` dengan `nextDailyNumber`, dua berkas tes.

Tidak boleh ada: endpoint baru, perubahan `src/db.ts` atau `src/app.ts`, counter nomor terpisah di tabel, penggunaan `process.env.TZ`, dependensi tanggal pihak ketiga (`date-fns`, `luxon`, `moment`).

Permukaan regresi: `GET /api/menu`, `GET /api/health`, `npm test` dan `npm run typecheck` plan 01–02.

## Probes

- `TZ=Asia/Jakarta`, `TZ=UTC`, `TZ=America/Los_Angeles` dengan skrip yang sama → tiga keluaran `jakartaDate` identik.
- `nextDailyNumber` tanpa baris pesanan pada DB `:memory:` baru → `1`; setelah `INSERT INTO orders (daily_number, order_date, customer, total, created_at, updated_at) VALUES (1,'2026-12-06','A',1000,'2026-12-06T00:00:00Z','2026-12-06T00:00:00Z')` → `2`.
- `formatRupiah(-500)` → `'-Rp 500'` atau `'Rp -500'`; catat hasilnya, tidak ada kriteria yang mengunci tanda negatif (harga selalu positif).
- `jakartaTime(new Date('2026-12-06T16:59:00Z'))` → `'23.59'`, `jakartaTime(new Date('2026-12-06T17:00:00Z'))` → `'00.00'`.

## Read first

1. `src/clock.ts` — sumber kebenaran waktu; kesalahan `en-CA`/`id-ID` atau normalisasi U+00A0 muncul di semua layar dan ringkasan.
2. `tests/clock.test.ts` — apakah asersi memakai literal, bukan menghitung ulang dengan `Intl` yang sama.
3. `src/orders.ts` — pastikan hanya membaca; risiko terbesar adalah counter tersembunyi.
4. `tests/daily-number.test.ts` — cakupan hari berbeda dan idempotensi baca.

## Severity

- **P0:** `verify` gagal; `jakartaDate` salah pada batas tengah malam; fungsi membaca `TZ`; nomor mengubah state saat hanya membaca.
- **P1:** `formatRupiah` mengembalikan NBSP; jam `24.xx` tidak dinormalkan; kriteria 6 tidak punya bukti di plan 04.
- **P2:** instans `Intl` dibuat per panggilan; komentar berlebihan; nama ekspor berbeda.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.

## Design check

Tidak ada (kind `backend`); plan ini tidak menyentuh UI.
