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

## How to check

1. Jalankan server tes (`PORT=3456 npm start` di latar belakang) lalu `curl -s localhost:3456/api/menu | python3 -m json.tool`: 12 elemen di `items`, setiap elemen punya tepat kunci `id,name,category,price,available`, tipe benar.
2. Bandingkan dua respons berturut-turut dengan `diff <(curl -s .../api/menu) <(curl -s .../api/menu)` → kosong; periksa urutan kategori `kopi` ×4 lalu `non-kopi` ×4 lalu `makanan` ×4.
3. Baca `src/menu-seed.ts`: 12 entri persis; `grep -n "false" src/menu-seed.ts` hanya dua baris untuk `Es Kopi Pandan` dan `Croissant Butter`. Jalankan `curl` dan periksa nama+harga setiap item cocok tabel plan.
4. Salinan di `mktemp -d`, `DATABASE_FILE=$tmp/kedai.db PORT=3457 npm start`, hentikan, jalankan lagi, `curl .../api/menu | grep -o '"id"' | wc -l` → `12`; jalankan `node --import tsx -e "import {openDatabase} from './src/db.ts'; import {seedMenu} from './src/menu.ts'; const db=openDatabase('$tmp/kedai.db'); seedMenu(db); console.log(db.prepare('select count(*) c from menu_items').get())"` → `{ c: 12 }`.
5. `curl -si localhost:3456/api/menu | grep -i cache-control` → `no-store`.
6. `npm test` dari salinan bersih → keluar 0 dan keluaran menyebut tes menu.

## Standards

- `docs/adr/0002-better-sqlite3.md`, `docs/adr/0003-hari-jakarta.md` (tidak relevan langsung, tapi skema adalah milik 01).
- `GLOSSARY.md`: `Item menu` (nama, kategori, harga rupiah bulat, ketersediaan), `Ketersediaan` (tersedia/habis).
- Keamanan: tidak ada SQL dengan string interpolation (semua `?`), tidak ada endpoint tulis, `cache-control` no-store tidak membuka data sensitif.
- Mutu tes: asersi memakai nama/harga literal dari plan, bukan membaca `MENU_SEED` untuk membandingkan dengan dirinya sendiri pada asersi bentuk; idempotensi diuji lewat hitungan baris independen.

## Spec

Harus ada: `src/menu-seed.ts`, `src/menu.ts`, rute `GET /api/menu` di `src/app.ts`, seed dipanggil dari `src/server.ts` dan `tests/helpers.ts`, `tests/menu.test.ts`, README bagian API.

Tidak boleh ada: endpoint ubah menu/ketersediaan, filter query (`?kategori=`), perubahan skema `src/db.ts`, halaman HTML, dependensi baru.

Permukaan regresi: `GET /api/health`, `npm start` satu perintah, tes plan 01 tetap lulus.

## Probes

- `curl -s localhost:3456/api/menu | python3 -c "import json,sys; d=json.load(sys.stdin); print(len(d['items']), [i['name'] for i in d['items'] if not i['available']])"` → `12 ['Es Kopi Pandan', 'Croissant Butter']`.
- Ubah ketersediaan manual: pada DB berkas, `UPDATE menu_items SET available=1 WHERE name='Es Kopi Pandan'`, restart server, `curl` → item itu `available: true` (seed tidak menimpa).
- `curl -s -o /dev/null -w '%{http_code}' localhost:3456/api/menu` → `200`; `curl -s localhost:3456/api/menu -X POST` → `404` JSON.
- Dua proses start bersamaan (`npm start & npm start &`) pada DB berkas yang sama → tidak ada crash duplikat; satu proses boleh gagal bind port, itu di luar cakupan.

## Read first

1. `src/menu.ts` — idempotensi dan urutan adalah inti plan; kesalahan `INSERT OR REPLACE` atau `ORDER BY` salah paling mahal.
2. `src/menu-seed.ts` — nama, harga, dan dua item habis harus persis.
3. `src/app.ts` — posisi rute dan header `cache-control`.
4. `tests/helpers.ts` — apakah seed dijalankan untuk setiap server tes dan opsi `seedMenu: false` benar.
5. `src/server.ts` — urutan `openDatabase` → `seedMenu` → `listen`.

## Severity

- **P0:** `verify` gagal; jumlah item bukan 12; seed menduplikasi saat restart; data seed berbeda dari tabel; rute butuh server build.
- **P1:** `cache-control` hilang; urutan kategori salah; tes idempotensi hanya membandingkan dengan `listMenu` sendiri; README tidak menyebut endpoint.
- **P2:** nama kolom SQL berbeda tanpa alasan; komentar panjang; format angka dipaksakan di backend.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.

## Design check

Tidak ada (kind `backend`); plan ini tidak menyentuh UI. Tidak menjalankan `techgate.mjs` atau `impeccable detect`.
