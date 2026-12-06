---
id: 2
title: 'Menu: seed 12 item dan GET /api/menu'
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

## Context

- `src/db.ts:openDatabase` dan skema `menu_items` dari plan 01; kolom: `id, name, category, price, available, sort_order`. `name` UNIQUE, `available` disimpan 0/1.
- `src/app.ts:createApp(deps)` — rute baru dipasang di sini; `deps.db` tersedia. `deps.now` tidak dipakai plan ini.
- `tests/helpers.ts:startTestServer` — dipakai tes menu; helper harus menyemai menu setelah `openDatabase(':memory:')`.
- `docs/adr/0001-frontend-tanpa-build.md` — tidak ada build; data seed adalah modul TS biasa.
- `GLOSSARY.md`: `Item menu`, `Ketersediaan`.
- Jaminan sandbox: `node --import tsx --test` menjalankan TS; `better-sqlite3` sinkron, jadi seed dijalankan langsung tanpa async.

## Design

### Module `src/menu-seed.ts`

```ts
export type Category = 'kopi' | 'non-kopi' | 'makanan';
export interface SeedItem { name: string; category: Category; price: number; available: boolean; }
export const MENU_SEED: readonly SeedItem[];
```

Isi tepat, urut tampil:

| # | name | category | price | available |
|---|---|---|---|---|
| 1 | Kopi Susu Gula Aren | kopi | 24000 | true |
| 2 | Americano | kopi | 20000 | true |
| 3 | Cappuccino | kopi | 26000 | true |
| 4 | Es Kopi Pandan | kopi | 27000 | false |
| 5 | Matcha Latte | non-kopi | 28000 | true |
| 6 | Cokelat Panas | non-kopi | 25000 | true |
| 7 | Teh Melati | non-kopi | 15000 | true |
| 8 | Lemon Tea | non-kopi | 18000 | true |
| 9 | Pisang Goreng | makanan | 15000 | true |
| 10 | Roti Bakar Srikaya | makanan | 18000 | true |
| 11 | Croissant Butter | makanan | 22000 | false |
| 12 | Kentang Goreng | makanan | 20000 | true |

`sort_order` = posisi 1..12 pada tabel ini, diturunkan dari indeks array saat `seedMenu` berjalan (bukan field di `SeedItem`).

### Module `src/menu.ts`

```ts
export interface MenuItem { id: number; name: string; category: Category; price: number; available: boolean; }
export function listMenu(db: Db): MenuItem[];      // urut kategori (kopi, non-kopi, makanan) lalu sort_order
export function seedMenu(db: Db): void;            // idempoten
```

- `listMenu` memakai `ORDER BY CASE category WHEN 'kopi' THEN 0 WHEN 'non-kopi' THEN 1 ELSE 2 END, sort_order, id`.
- `seedMenu` berjalan dalam satu transaksi `db.transaction`: untuk setiap item, `INSERT INTO menu_items (name, category, price, available, sort_order) VALUES (?,?,?,?,?) ON CONFLICT(name) DO NOTHING`. Tidak memperbarui harga/ketersediaan item yang sudah ada — seed hanya mengisi database kosong; itu yang membuat ketersediaan bisa diubah manual tanpa ditimpa saat start.
- `available` dipetakan `1 → true`.

### Route

`app.get('/api/menu', ...)`: `res.set('cache-control', 'no-store')`, `res.json({ items: listMenu(db) })`.

### Wiring

- `src/server.ts`: setelah `openDatabase`, panggil `seedMenu(db)` sebelum `listen`.
- `tests/helpers.ts:startTestServer`: db = `opts.db ?? openDatabase(':memory:')` (db yang diberikan dipakai apa adanya dan tidak ditutup helper), lalu `seedMenu(db)` kecuali opsi `{ seedMenu: false }` diberikan; tambahkan `db?` dan `seedMenu?: boolean` ke tipe `opts`.

### Test boundary

Tes menu memanggil HTTP `GET /api/menu` dan `seedMenu` langsung pada `db` dari `startTestServer`. Tidak ada akses ke `sqlite_master` selain menghitung baris lewat `db.prepare('SELECT count(*) c FROM menu_items').get()` (dipakai untuk asersi idempotensi, sumber kebenaran independen dari `listMenu`).

## Steps

### Step 1: `src/menu-seed.ts`

- **Files:** create `src/menu-seed.ts`.
- **Change:** tabel seed persis di atas sebagai `MENU_SEED`, `Category`, `SeedItem`.
- **Test first:** none (data murni); dikonsumsi Step 2.
- **Done when:** `npm run typecheck` keluar 0.

### Step 2: `src/menu.ts`, seed di helper, rute, tes menu

- **Files:** create `src/menu.ts`, `tests/menu.test.ts`; modify `src/app.ts`, `src/server.ts`, `tests/helpers.ts`.
- **Change:** `listMenu`, `seedMenu`, rute `/api/menu`, wiring seed sesuai `## Design`.
- **Test first:** `tests/menu.test.ts`:
  - `GET /api/menu mengembalikan 12 item berkategori sah` — status 200, `items.length === 12`, setiap item lolos pemeriksaan bentuk, `content-type` JSON dan `cache-control` memuat `no-store`.
  - `urutan menu mengelompokkan kategori` — `items.map(i => i.category)` sama dengan `['kopi','kopi','kopi','kopi','non-kopi','non-kopi','non-kopi','non-kopi','makanan','makanan','makanan','makanan']`, dan `items[0].name === 'Kopi Susu Gula Aren'`, `items[11].name === 'Kentang Goreng'`.
  - `dua item habis` — nama yang `available === false` tepat `['Es Kopi Pandan', 'Croissant Butter']`.
  - `seedMenu idempoten` — `startTestServer()`, `seedMenu(ts.db)` sekali lagi, `GET /api/menu` tetap 12 item dan `SELECT count(*)` = 12.
- **Done when:** `npm test` lulus dan `npm run typecheck` keluar 0.

### Step 3: README menyebut menu

- **Files:** modify `README.md`.
- **Change:** tambah bagian "API" berisi `GET /api/menu` dengan contoh respons ringkas (satu item) dan catatan 12 item seed, dua habis.
- **Test first:** none (dokumentasi).
- **Done when:** README memuat contoh `GET /api/menu` dan `npm test` tetap lulus.

## Files

May touch:
- `src/menu-seed.ts`, `src/menu.ts`, `src/app.ts`, `src/server.ts`
- `tests/helpers.ts`, `tests/menu.test.ts`
- `README.md`

Must not touch:
- `src/db.ts` (skema sudah final di plan 01; bila butuh kolom baru, plan ini `blocked`)
- `public/**`, `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **DB sudah berisi menu dengan nama sama tetapi harga berbeda:** seed tidak menimpa; respons memakai baris lama. Itu disengaja (ketersediaan manual tidak hilang saat restart).
- **DB kosong dan seed gagal di tengah:** transaksi membatalkan semuanya; start ulang mengisi lagi.
- **Nama dengan huruf besar/kecil berbeda:** `UNIQUE` SQLite case-sensitive; seed memakai nama persis dari tabel, jadi tidak ada varian.
- **Dua proses start bersamaan pada berkas DB sama:** SQLite menyerialisasi `ON CONFLICT DO NOTHING`; satu proses menang, yang lain tidak error.
- **`price` nol atau negatif:** tidak mungkin dari seed; `CHECK (price > 0)` di skema menolak.
- **`:memory:` di helper:** setiap tes punya database baru; seed dijalankan per server tes.

## Decisions

- **Ketersediaan hanya lewat seed/DB, tanpa endpoint admin** — jawaban User Q8 sesi ini: "2 item seed habis"; endpoint admin sengaja di luar cakupan.
- **Seed idempoten `ON CONFLICT(name) DO NOTHING`, bukan `INSERT OR REPLACE`** — agar perubahan ketersediaan manual tidak ditimpa setiap start (lihat Edge cases).
- **Urutan dikelompokkan di query, bukan di klien** — papan dan kasir memakai urutan yang sama tanpa logika ganda.
- **Dua item habis: Es Kopi Pandan dan Croissant Butter** — satu dari kopi dan satu dari makanan, supaya keadaan habis terlihat di dua bagian grid.

## Risks

- **Seed ikut berjalan di tes lain** sehingga tes stats/orders melihat 12 menu. Itu diharapkan; helper menyediakan `seedMenu: false` untuk tes yang ingin menu kosong.
- **`ORDER BY CASE` lambat** pada tabel besar; tabel menu 12 baris, tidak relevan.
- **Lupa `cache-control`** membuat browser cache daftar menu lama; tes kriteria 5 menangkapnya.

## Verify

- `npm test` — keluar 0, `fail 0`, tes `GET /api/menu` dan `seedMenu idempoten` lulus.
- `npm run typecheck` — keluar 0.

## Done

Keenam kriteria terpenuhi, kedua `verify` keluar 0, `src/db.ts` tidak berubah, dan daftar 12 nama/harga cocok persis dengan tabel di `## Design`.
