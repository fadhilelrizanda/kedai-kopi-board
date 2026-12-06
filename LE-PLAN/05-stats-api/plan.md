---
id: 5
title: 'Ringkasan hari ini: GET /api/stats'
kind: backend
status: todo
depends: [4]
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

## Log
