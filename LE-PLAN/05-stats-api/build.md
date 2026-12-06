---
id: 5
title: 'Ringkasan hari ini: GET /api/stats'
verify:
  - npm test
  - npm run typecheck
---

## Goal

Satu endpoint memberi semua angka strip ringkasan: jumlah pesanan hari ini, omzet hari ini, dan item terlaris hari ini, dihitung dengan aturan yang disepakati (semua status, termasuk diambil) dan seri dipecah menurut abjad. Tanpa pesanan, endpoint menjawab angka nol dan `topItem: null`, bukan mengarang item.

## Scope

- In: `src/stats.ts` (`getTodayStats(db, now): TodayStats`), rute `GET /api/stats` di `src/app.ts`, tes `tests/stats.test.ts`, README bagian stats.
- Out: grafik, riwayat per jam, filter tanggal, UI strip (plan 06).

## Acceptance criteria

1. [ ] `GET /api/stats` berstatus `200` dan mengembalikan `{ stats: { orderCount: number, revenue: number, topItem: { name: string, qty: number } | null } }`, `cache-control: no-store`.
2. [ ] `orderCount` dan `revenue` hanya menghitung pesanan dengan `order_date` = hari ini di `Asia/Jakarta`, semua status termasuk `diambil`; pesanan hari lain tidak terhitung.
3. [ ] `revenue` adalah jumlah `orders.total` (rupiah bulat) yang sama dengan yang dikembalikan `GET /api/orders`, bukan dihitung ulang dari harga menu saat ini.
4. [ ] `topItem` adalah item dengan total `qty` terbesar di seluruh `order_items` milik pesanan hari ini; bila dua item seri, nama yang lebih kecil menurut perbandingan abjad `localeCompare('id')` menang; `qty` adalah total gabungan.
5. [ ] Tanpa pesanan hari ini: `orderCount: 0`, `revenue: 0`, `topItem: null`; endpoint tetap `200`.
6. [ ] Waktu ditentukan oleh `deps.now`, bukan jam sistem; server dengan jam berbeda membaca ringkasan yang berbeda.
7. [ ] `npm test` lulus dengan tes untuk kosong, satu pesanan, beberapa pesanan lintas status, seri nama, dan pesanan kemarin.

## Context

- `src/orders.ts:listTodayOrders`, `createOrder`, `advanceStatus` (plan 04) — stats harus sepakat dengan `listTodayOrders` tentang apa itu "hari ini".
- `src/clock.ts:jakartaDate` (plan 03) — satu-satunya cara menurunkan `order_date`.
- `src/app.ts:createApp(deps)` dan `deps.now` (plan 01) — rute stats memakai `now()` yang sama.
- `src/db.ts` — tabel `orders(total, order_date, status)` dan `order_items(name, qty, order_id)`.
- `GLOSSARY.md`: `Ringkasan hari ini`, `Omzet hari ini` (semua pesanan hari ini), `Item terlaris` (seri → abjad).
- User Q8: "Semua pesanan hari ini" — termasuk status `diambil`, bukan hanya pesanan selesai.

## Design

### `src/stats.ts`

```ts
export interface TodayStats {
  orderCount: number;
  revenue: number;
  topItem: { name: string; qty: number } | null;
}
export function getTodayStats(db: Db, now: Date): TodayStats;
```

Implementasi (semua parameter, satu transaksi baca opsional; dua query cukup):

```sql
SELECT COUNT(*) AS orderCount, COALESCE(SUM(total), 0) AS revenue
FROM orders WHERE order_date = ?;

SELECT oi.name AS name, SUM(oi.qty) AS qty
FROM order_items oi JOIN orders o ON o.id = oi.order_id
WHERE o.order_date = ?
GROUP BY oi.name
ORDER BY qty DESC, oi.name ASC;
```

- `topItem` = baris pertama hasil kedua, atau `null` bila tidak ada baris.
- Seri dipecah di SQL dengan `ORDER BY qty DESC, oi.name ASC`. SQLite membandingkan `TEXT` dengan BINARY collation, yang untuk huruf ASCII setara abjad; karena nama seed berhuruf Latin tanpa aksen, `ORDER BY name ASC` sama dengan `localeCompare('id')`. **Aturan resmi yang diuji: SQL `ORDER BY name ASC` (BINARY).** Glosarium menyebut `localeCompare('id')`; untuk nama menu saat ini keduanya identik, dan test hanya memakai nama seed, jadi tidak ada konflik praktis. Tambahkan komentar satu baris dengan alasan ini.
- `date = jakartaDate(now)`.
- `orders.total` disimpan saat create (plan 04); stats menjumlahkannya, tidak menghitung ulang dari `menu_items.price` — itu yang membuat kriteria 3 benar setelah harga menu berubah.

### Route

`app.get('/api/stats', ...)`: `res.set('cache-control','no-store').json({ stats: getTodayStats(db, now()) })`.

### Test boundary

Tes lewat HTTP (`startTestServer({ now })`), membuat data melalui `POST /api/orders` dan `PATCH` (bukan `INSERT` langsung), lalu `GET /api/stats`. Satu tes boleh memakai `db` untuk memastikan `orders.total` sama dengan jumlah respons `GET /api/orders`.

## Steps

### Step 1: `src/stats.ts` dan tes stats

- **Files:** create `src/stats.ts`, `tests/stats.test.ts`; modify `src/app.ts`.
- **Change:** `getTodayStats`, rute `GET /api/stats`.
- **Test first:** `tests/stats.test.ts`:
  - `tanpa pesanan` — server baru, `GET /api/stats` → `{ orderCount: 0, revenue: 0, topItem: null }`, status 200, `cache-control: no-store`.
  - `satu pesanan` — POST 2× item 1 dan 1× item 2 → `orderCount 1`, `revenue 68000`, `topItem { name: 'Kopi Susu Gula Aren', qty: 2 }`.
  - `semua status dihitung` — dua POST, satu dimajukan sampai `diambil`; `orderCount 2`, `revenue` = jumlah keduanya.
  - `seri dipecah abjad` — dua pesanan, satu berisi `Kopi Susu Gula Aren` qty 1 dan satu berisi `Americano` qty 1 → `topItem.name === 'Americano'` dan `qty 1`.
  - `pesanan kemarin tidak dihitung` — satu berkas DB `mktemp -d`, server A `startTestServer({ db, now: () => new Date('2026-12-05T10:00:00Z') })` POST satu lalu ditutup tanpa menutup `db`; server B `startTestServer({ db, now: () => new Date('2026-12-06T10:00:00Z') })` POST satu lalu `GET /api/stats` → `orderCount 1`, `revenue` hanya pesanan hari ini.
  - `revenue sama dengan total daftar` — `GET /api/orders` dan `GET /api/stats`; `stats.revenue === sum(orders.map(o => o.total))`.
- **Done when:** `npm test` lulus dan `npm run typecheck` keluar 0.

### Step 2: README bagian ringkasan

- **Files:** modify `README.md`.
- **Change:** tambah `GET /api/stats` dengan contoh respons dan catatan "semua pesanan hari ini, termasuk yang sudah diambil".
- **Test first:** none.
- **Done when:** README memuat endpoint dan `npm test` tetap lulus.

## Files

May touch:
- `src/stats.ts`, `src/app.ts`
- `tests/stats.test.ts`, `tests/helpers.ts`
- `README.md`

Must not touch:
- `src/db.ts`, `src/menu.ts`, `src/validation.ts`, `src/clock.ts`, `src/orders.ts` (stats membaca, tidak mengubah)
- `public/**`, `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **Tidak ada baris `order_items` untuk pesanan hari ini** (mustahil lewat API, `createOrder` menjamin minimal satu item): query kedua kosong → `topItem: null`, bukan error.
- **Item dengan nama sama dari menu berbeda:** `GROUP BY oi.name` menggabungkan; nama menu UNIQUE di seed, jadi hanya bisa terjadi bila seed diubah. Tetap benar secara bisnis (nama yang sama = item yang sama).
- **`total` negatif:** `CHECK (total >= 0)` di skema menolak.
- **Hari berganti saat request berjalan:** `now()` dipanggil sekali di awal handler; konsisten per request.
- **Banyak pesanan:** `COUNT`/`SUM`/`GROUP BY` memakai indeks `idx_orders_date`; skala kecil.
- **Pesanan dihapus manual dari DB:** stats otomatis menyesuaikan; tidak ada cache.

## Decisions

- **Semua status dihitung** (User Q8) — termasuk `diambil`; omzet adalah penjualan, bukan pembayaran.
- **`topItem: null` saat kosong, bukan item palsu** — strip UI menampilkan tanda pisah dengan teks "Belum ada pesanan"; frontend (plan 06) mengikuti kontrak ini.
- **Seri dipecah abjad** (glosarium `Item terlaris`) — deterministik untuk tes dan untuk barista.
- **`revenue` dari `orders.total`** — harga saat pesanan dibuat; konsisten dengan `GET /api/orders` dan tahan perubahan harga menu.
- **Rute read-only tanpa transaksi** — dua SELECT berurutan; hari dan data tidak berubah di tengah pada skala ini.

## Risks

- **Definisi "hari" berbeda dengan `listTodayOrders`** bila salah satu memakai UTC: kedua fungsi wajib memanggil `jakartaDate(now)`.
- **Seri dengan banyak nama:** `ORDER BY ... name ASC` memilih satu secara deterministik; tes mengunci perilaku.
- **Format angka di server:** stats mengirim `number` mentah; format `Rp` adalah tugas frontend (`public/format.js`). Jangan mengirim string berformat.

## Verify

- `npm test` — keluar 0, `fail 0`, tes stats lulus.
- `npm run typecheck` — keluar 0.

## Done

Ketujuh kriteria terpenuhi, kedua `verify` keluar 0, dan `src/orders.ts`, `src/db.ts`, `src/clock.ts` tidak berubah.
