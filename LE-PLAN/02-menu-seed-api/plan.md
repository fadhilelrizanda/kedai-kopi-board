---
id: 2
title: 'Menu: seed 12 item dan GET /api/menu'
kind: backend
status: todo
depends: [1]
verify:
  - npm test
  - npm run typecheck
---

## Goal

Aplikasi punya menu nyata: 12 item kedai kopi ter-seed sekali ke SQLite (tidak menduplikasi saat start ulang), dan `GET /api/menu` mengembalikan daftar item dengan nama, kategori, harga rupiah bulat, dan ketersediaan. Dua item seed berstatus habis sehingga tingkah laku "habis" bisa dilihat dan diuji sejak awal.

## Scope

- In: `src/menu.ts` (tipe `MenuItem`, query daftar menu, `seedMenu(db)` idempoten), data seed 12 item di `src/menu-seed.ts`, rute `GET /api/menu`, tes `tests/menu.test.ts`, pemanggilan seed dari `src/server.ts` dan helper tes.
- Out: mengubah ketersediaan (tidak ada endpoint admin), filter/pencarian menu, gambar foto, UI kasir (plan 06–07).

## Acceptance criteria

1. [ ] `GET /api/menu` berstatus 200 dan mengembalikan `{ items: MenuItem[] }` berisi 12 item, masing-masing `{ id, name, category, price, available }` dengan `category` salah satu `kopi`, `non-kopi`, `makanan`, `price` bilangan bulat positif, `available` boolean.
2. [ ] Urutan respons: dikelompokkan menurut kategori (kopi, non-kopi, makanan) lalu menurut `sort_order` naik; dua panggilan berturut-turut memberi urutan yang sama.
3. [ ] Seed berisi tepat 12 nama yang ditetapkan plan ini, dan tepat dua di antaranya `available: false`, yaitu `Es Kopi Pandan` dan `Croissant Butter`.
4. [ ] `seedMenu(db)` idempoten: memanggilnya dua kali atau menjalankan server dua kali pada berkas DB yang sama tetap menyisakan 12 baris (tidak ada duplikasi, tidak ada perubahan id).
5. [ ] `GET /api/menu` menyertakan header `cache-control: no-store` agar papan dan kasir selalu membaca ketersediaan terbaru.
6. [ ] `npm test` lulus dengan tes menu yang memeriksa bentuk, jumlah, urutan, dan idempotensi seed.

## Log
