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

## Context

- `src/db.ts` (plan 01) sudah membuat tabel `orders` dengan `UNIQUE (order_date, daily_number)` dan `order_items`; plan ini tidak mengubah skema.
- `docs/adr/0003-hari-jakarta.md`: alasan `Asia/Jakarta`, dan aturan nomor dihitung dalam transaksi yang sama dengan penyisipan.
- `GLOSSARY.md`: `Hari ini`, `Nomor harian`.
- Probe sandbox: `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', ... })` menghasilkan `'2026-12-06'` untuk `2026-12-06T16:59:59Z` dan `'2026-12-07'` untuk `17:00:00Z`; `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` menghasilkan `"Rp 24.000"` dengan U+00A0 (spasi non-breaking) di antara `Rp` dan angka; `id-ID` time format `hour:'2-digit', minute:'2-digit', hour12:false` menghasilkan `'14.05'`.
- Tidak ada pengaturan `TZ` di repo; semua fungsi waktu menerima `Date` dan tidak membaca jam sistem.

## Design

### `src/clock.ts`

```ts
export const JAKARTA_TZ = 'Asia/Jakarta';
export function jakartaDate(d: Date): string;   // YYYY-MM-DD
export function jakartaTime(d: Date): string;   // HH.mm
export function formatRupiah(n: number): string; // 'Rp 24.000' (spasi biasa)
export function formatNumber(n: number): string; // '1.234.567'
```

- `jakartaDate`: `new Intl.DateTimeFormat('en-CA', { timeZone: JAKARTA_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)`. Hasil `en-CA` sudah `YYYY-MM-DD`; jangan memakai `id-ID` yang menghasilkan `06/12/2026`.
- `jakartaTime`: `Intl.DateTimeFormat('id-ID', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })` lalu ganti `:` menjadi `.` dan buang spasi; hasil `'14.05'`. Tetap normalkan `'24'` menjadi `'00'` sebagai jaring pengaman (uji `new Date('2026-12-06T17:00:00Z')` → `'00.00'`).
- `formatRupiah`: `new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(n).replace(/\u00A0/g, ' ')` (U+00A0 = NBSP dari `Intl`) lalu `replace(/ {2,}/g, ' ')`; tanpa trim; hasil memakai spasi ASCII U+0020. Ini dipakai hanya untuk kebutuhan bila server perlu memformat; frontend memakai fungsi yang sama lewat `public/format.js` (plan 06, cermin perilaku ini dan diuji).
- `formatNumber`: `Intl.NumberFormat('id-ID')`.
- Instans `Intl` dibuat di tingkat modul (sekali), bukan per panggilan.

### `src/orders.ts` (bagian plan ini)

```ts
export function nextDailyNumber(db: Db, date: string): number; // MAX(daily_number)+1 untuk date, atau 1
```

- Implementasi: `SELECT COALESCE(MAX(daily_number), 0) + 1 AS n FROM orders WHERE order_date = ?`; mengembalikan `n`. Fungsi ini **hanya membaca**; pemanggil (plan 04) memanggilnya di dalam `db.transaction` yang juga melakukan `INSERT`. Jangan membuat fungsi ini menaikkan state.
- Komentar satu baris di atas fungsi menyebut alasan transaksi (ADR 0003), agar plan 04 tidak "memperbaiki" dengan menyimpan counter terpisah.

### Test boundary

`tests/clock.test.ts` memanggil empat fungsi murni dengan `Date` literal; `tests/daily-number.test.ts` memakai `openDatabase(':memory:')` dari plan 01, menyisipkan baris `orders` lewat helper tes lokal `insertOrderRow(db, date, n)` yang menjalankan `INSERT INTO orders (daily_number, order_date, customer, note, status, total, created_at, updated_at) VALUES (?, ?, 'Tes', '', 'baru', 0, '2026-12-06T00:00:00.000Z', '2026-12-06T00:00:00.000Z')`, dan memanggil `nextDailyNumber`. Tidak ada endpoint HTTP di plan ini.

## Steps

### Step 1: `src/clock.ts` dan tesnya

- **Files:** create `src/clock.ts`, `tests/clock.test.ts`.
- **Change:** empat fungsi sesuai `## Design`, instans `Intl` di tingkat modul.
- **Test first:** `tests/clock.test.ts`:
  - `jakartaDate memakai batas tengah malam WIB` — dua asersi kriteria 1.
  - `jakartaDate tahan DST` — kriteria 2.
  - `formatRupiah memakai titik dan spasi biasa` — `'Rp 24.000'`, `'Rp 0'`, dan `formatRupiah(24000).includes('\u00A0') === false` (tidak ada NBSP).
  - `formatNumber memakai titik ribuan` — `'1.234.567'`.
  - `jakartaTime dua digit` — `'14.05'` dan `'00.00'` untuk `2026-12-06T17:00:00Z`.
- **Done when:** `npm test` lulus dan `npm run typecheck` keluar 0.

### Step 2: `src/orders.ts` dan tes nomor harian

- **Files:** create `src/orders.ts`, `tests/daily-number.test.ts`.
- **Change:** `nextDailyNumber` sesuai `## Design`.
- **Test first:** `tests/daily-number.test.ts`:
  - `nomor pertama hari kosong adalah 1` — `nextDailyNumber(db, '2026-12-06') === 1`.
  - `nomor naik berurutan` — sisipkan tiga baris (nomor 1, 2, 3) lalu `nextDailyNumber` → `4`; sebelum setiap sisipan, fungsi mengembalikan nomor yang akan dipakai.
  - `hari lain mulai dari 1` — `nextDailyNumber(db, '2026-12-07') === 1` walau `2026-12-06` punya 3.
  - `membaca tanpa mengubah` — panggil `nextDailyNumber` dua kali, `SELECT count(*) FROM orders` tetap sama.
- **Done when:** `npm test` lulus, `npm run typecheck` keluar 0.

## Files

May touch:
- `src/clock.ts`, `src/orders.ts`
- `tests/clock.test.ts`, `tests/daily-number.test.ts`

Must not touch:
- `src/db.ts`, `src/app.ts`, `src/server.ts`, `src/menu.ts`, `src/menu-seed.ts`
- `public/**`, `README.md`, `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **Tengah malam WIB tepat:** `17:00:00Z` sudah tanggal WIB berikutnya; tes kriteria 1 mengunci.
- **`Date` tidak valid:** `jakartaDate(new Date('x'))` melempar `RangeError` dari `Intl`; jangan tangkap — pemanggil hanya memberi `Date` sah.
- **Jam `24`:** sebagian mesin memberi `'24.05'` untuk `00:05`; normalisasi `'24'` → `'00'` dan uji `'00.00'`.
- **Spasi non-breaking di `formatRupiah`:** `Intl` mengeluarkan U+00A0; ganti dengan spasi biasa agar tes string dan CSS `white-space` tidak terkejut.
- **DB dengan pesanan dihapus:** `MAX` turun, nomor bisa terpakai ulang. Tidak ada hapus pesanan di aplikasi; `UNIQUE` tetap menjaga integrity bila terjadi.
- **Pesanan bersamaan:** tidak dapat diuji tuntas tanpa proses paralel; transaksi memakai `BEGIN IMMEDIATE` (dibuat plan 04) yang menyerialisasi penulis SQLite.

## Decisions

- **`Asia/Jakarta` tetap** (User, `docs/adr/0003-hari-jakarta.md`).
- **`en-CA` untuk tanggal, bukan `id-ID`** — hasil `YYYY-MM-DD` langsung, cocok untuk kolom `order_date` dan perbandingan string.
- **`formatRupiah` di server mengembalikan string dengan spasi biasa** — frontend menampilkan uang; server hanya memformat bila perlu (log, README contoh). Format satu sumber: `Intl` `id-ID`.
- **`nextDailyNumber` hanya membaca** — alokasi yang benar adalah di dalam transaksi `INSERT` (plan 04); fungsi yang menaikkan state sendiri akan membuat retry membakar nomor.

## Risks

- **Plan 04 menyimpan counter terpisah** alih-alih memakai `nextDailyNumber` di dalam transaksi: risiko kebenaran; build plan 04 wajib membaca ADR 0003.
- **Zona waktu mesin berubah di CI:** fungsi tidak membaca `TZ`; tes mengunci hasil pada `Date` literal.
- **Perbedaan ICU di Node versi lain:** format `id-ID` stabil untuk `IDR` dan `id-ID`; bila berbeda, tes kriteria 3 gagal dan format harus disesuaikan, bukan dihapus.

## Verify

- `npm test` — keluar 0, `fail 0`, tes clock dan daily-number lulus.
- `npm run typecheck` — keluar 0.

## Done

Keenam kriteria terpenuhi, kedua `verify` keluar 0, dan tidak ada berkas di `Must not touch` berubah.
