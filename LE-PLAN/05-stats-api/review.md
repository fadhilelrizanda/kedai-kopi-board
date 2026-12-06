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

## How to check

1. Server baru tanpa pesanan: `curl -s localhost:3456/api/stats -D -` → `200`, `cache-control: no-store`, body `{"stats":{"orderCount":0,"revenue":0,"topItem":null}}`.
2. POST dua pesanan, majukan satu sampai `diambil`; `GET /api/stats` → `orderCount 2`, `revenue` = jumlah `total` kedua pesanan; bandingkan dengan `GET /api/orders` (`sum(total)`). Untuk hari lain: satu berkas DB di `mktemp -d`, jalankan `node --import tsx -e` yang memanggil `startTestServer({ db, now: () => new Date('2026-12-05T10:00:00Z') })`, POST, tutup server tanpa menutup `db`, lalu `startTestServer({ db, now: () => new Date('2026-12-06T10:00:00Z') })` dan `GET /api/stats` → pesanan kemarin tidak terhitung.
3. Pada server berjalan dengan DB berkas, ubah harga lewat `node -e "const D=require('better-sqlite3'); new D(process.argv[1]).prepare('UPDATE menu_items SET price=99999 WHERE id=1').run()" "$DATABASE_FILE"`, lalu `GET /api/stats` → `revenue` tidak berubah (masih jumlah `orders.total`).
4. Dua pesanan dengan item berbeda qty 1 masing-masing → `topItem` adalah nama abjad terkecil; periksa SQL `ORDER BY qty DESC, name ASC` di `src/stats.ts`.
5. Lihat 1 (kosong) dan bandingkan dengan server yang punya pesanan.
6. Baca `src/app.ts`: rute memanggil `now()` dari `deps`; tidak ada `new Date()` di `src/stats.ts`.
7. `npm test` → keluaran menyebut `stats`; lima skenario hadir.

## Standards

- `GLOSSARY.md`: `Ringkasan hari ini`, `Omzet hari ini`, `Item terlaris` (seri abjad, kosong = tanpa item).
- `docs/adr/0003-hari-jakarta.md` — hari dari `jakartaDate`.
- Keamanan: endpoint read-only tanpa input; tidak ada SQL dinamis; tidak ada data sensitif.
- Mutu tes: data dibuat lewat API publik, bukan `INSERT` mentah; asersi memakai angka literal dari harga seed.

## Spec

Harus ada: `src/stats.ts`, rute `GET /api/stats`, `tests/stats.test.ts`, README.

Tidak boleh ada: parameter tanggal di query, filter status, cache, perubahan `src/orders.ts`/`src/db.ts`, UI.

Permukaan regresi: `GET /api/orders`, `POST /api/orders`, `PATCH` status, `GET /api/menu`; definisi hari yang sama dengan `listTodayOrders`.

## Probes

- `GET /api/stats` kosong → tiga nilai nol/null.
- POST satu item qty 2 → `topItem.qty 2`.
- Dua hari berbeda (dua server dengan `now` berbeda) → angka sesuai hari masing-masing.
- Item dari pesanan yang sudah `diambil` tetap dihitung di `topItem`.
- `curl -s localhost:3456/api/stats -X POST` → `404` JSON, bukan 500.

## Read first

1. `src/stats.ts` — dua query dan `ORDER BY`; kesalahan definisi hari atau seri ada di sini.
2. `src/app.ts` — rute dan `now()`; pastikan tidak ada `new Date()` liar.
3. `tests/stats.test.ts` — apakah data dibuat lewat API dan apakah seri benar-benar diuji.
4. `README.md` — kontrak endpoint.

## Severity

- **P0:** `verify` gagal; `revenue` dihitung ulang dari harga menu; pesanan hari lain ikut; `topItem` mengarang item saat kosong; `500` saat kosong.
- **P1:** `cache-control` hilang; seri tidak deterministik; `orderCount` hanya menghitung status tertentu; angka diformat di server.
- **P2:** nama field berbeda; query tambahan tanpa alasan; komentar berlebihan.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.

## Design check

Tidak ada (kind `backend`); plan ini tidak menyentuh UI.
