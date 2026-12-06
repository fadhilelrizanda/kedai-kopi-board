---
id: 4
title: 'Pesanan: POST /api/orders, GET /api/orders, PATCH status'
verify:
  - npm test
  - npm run typecheck
---

## Goal

Kasir bisa mengirim pesanan dan barista bisa membacanya serta memajukan statusnya lewat API. `POST /api/orders` memvalidasi nama, item, dan jumlah, menolak item habis dan item yang tidak ada dengan pesan Indonesia yang jelas, menghitung total di server dari harga menu, memberi nomor harian, dan menyimpan semuanya atomik. `GET /api/orders` mengembalikan pesanan hari ini (WIB). `PATCH /api/orders/:id/status` hanya menerima tepat satu langkah maju.

## Scope

- In: `src/orders.ts` (tipe, `createOrder`, `listTodayOrders`, `advanceStatus`, `OrderError`), `src/validation.ts` (validasi body pesanan), tiga rute di `src/app.ts`, `tests/orders-create.test.ts`, `tests/orders-read.test.ts`, `tests/orders-status.test.ts`, `tests/orders-validation.test.ts`.
- Out: ringkasan `/api/stats` (plan 05), frontend, pembatalan pesanan, ubah item setelah terkirim, pembayaran.

## Acceptance criteria

1. [ ] `POST /api/orders` dengan `{ customer, items: [{ menuId, qty }], note? }` yang sah menjawab `201` dan `{ order: { id, dailyNumber, customer, note, status: 'baru', total, createdAt, items: [{ menuId, name, price, qty }] } }`; total = jumlah `harga × qty` dari database, bukan dari klien.
2. [ ] Pesanan pertama hari itu mendapat `dailyNumber: 1`, berikutnya `2`, `3`; dua pesanan berbeda tidak pernah berbagi nomor pada tanggal yang sama.
3. [ ] Validasi menolak dengan `400` dan `{ error: { code, message } }` berbahasa Indonesia yang menyebut masalah dan perbaikannya untuk: `customer` kosong/lebih dari 60 karakter, `items` kosong, item bukan array, `menuId` bukan bilangan bulat, `qty` bukan bilangan bulat 1–20, `menuId` tidak ada (`MENU_NOT_FOUND`), item habis (`ITEM_UNAVAILABLE`, pesan memuat nama item dan "habis"), `note` lebih dari 200 karakter. Body bukan JSON mendapat `400` `INVALID_JSON`.
4. [ ] `GET /api/orders` menjawab `200` `{ orders: Order[] }` berisi pesanan hari ini (Asia/Jakarta) semua status, urut `daily_number` naik; pesanan kemarin tidak muncul; `cache-control: no-store`.
5. [ ] `PATCH /api/orders/:id/status` dengan `{ status }` maju satu langkah (`baru→diseduh→siap→diambil`) menjawab `200` dengan pesanan baru; melompati langkah, mundur, sama dengan status sekarang, atau `diambil→apa pun` menjawab `409` `INVALID_TRANSITION`; id tidak ada menjawab `404` `ORDER_NOT_FOUND`; `status` bukan salah satu nilai menjawab `400` `INVALID_STATUS`.
6. [ ] Semua error respons berbentuk `{ error: { code: string, message: string } }` dengan `message` berbahasa Indonesia, tanpa stack trace; `id` non-numerik pada PATCH menjawab `400` `INVALID_ID`.
7. [ ] Alokasi nomor, penyisipan pesanan, dan penyisipan item terjadi dalam satu transaksi; bila salah satu `menuId` tidak sah, tidak ada baris pesanan yang tersisa (dibuktikan tes dengan menghitung baris setelah kegagalan).
8. [ ] `npm test` lulus dengan tes yang mencakup setiap kode error di kriteria 3, 5, dan 6.

## Context

- `src/db.ts`: tabel `orders(id, daily_number, order_date, customer, note, status, total, created_at, updated_at, UNIQUE(order_date, daily_number))` dan `order_items(id, order_id, menu_id, name, price, qty)`; `foreign_keys` aktif.
- `src/menu.ts:listMenu` (plan 02) untuk memuat item; jangan memakai `listMenu` untuk lookup per id — buat query sendiri.
- `src/clock.ts:jakartaDate`, `jakartaTime`, `formatRupiah` (plan 03); `src/orders.ts:nextDailyNumber` (plan 03) hanya membaca.
- `src/app.ts:createApp(deps)` dan `tests/helpers.ts:startTestServer` (plan 01–02) sudah menyemai menu; `deps.now` (default `() => new Date()`) adalah satu-satunya sumber waktu untuk `order_date` dan `created_at`.
- `docs/adr/0003-hari-jakarta.md`: nomor dihitung dalam transaksi yang sama dengan insert.
- `GLOSSARY.md`: `Pesanan`, `Nomor harian`, `Status pesanan`, `Keranjang`.
- Rute status khusus (satu langkah maju) adalah jawaban User "Maju satu langkah", bukan state machine bebas.

## Design

### Tipe publik `src/orders.ts`

```ts
export type OrderStatus = 'baru' | 'diseduh' | 'siap' | 'diambil';
export interface OrderItemView { menuId: number; name: string; price: number; qty: number; }
export interface OrderView {
  id: number; dailyNumber: number; customer: string; note: string;
  status: OrderStatus; total: number; createdAt: string; items: OrderItemView[];
}
export type OrderErrorCode =
  | 'INVALID_BODY' | 'INVALID_CUSTOMER' | 'INVALID_ITEMS' | 'INVALID_MENU_ID' | 'INVALID_QTY'
  | 'INVALID_NOTE' | 'INVALID_ID' | 'INVALID_STATUS' | 'INVALID_JSON'
  | 'MENU_NOT_FOUND' | 'ITEM_UNAVAILABLE' | 'ORDER_NOT_FOUND' | 'INVALID_TRANSITION';
export class OrderError extends Error { constructor(readonly code: OrderErrorCode, message: string) { super(message); } }

export interface NewOrderInput { customer: string; items: { menuId: number; qty: number }[]; note?: string; }
export function createOrder(db: Db, now: Date, input: NewOrderInput): OrderView;
export function listTodayOrders(db: Db, now: Date): OrderView[];
export function advanceStatus(db: Db, id: number, next: string, now: Date): OrderView;
```

`INVALID_MENU_ID`/`INVALID_QTY`/`INVALID_CUSTOMER`/`INVALID_NOTE`/`INVALID_ITEMS` dilempar oleh `validateNewOrder` di `src/validation.ts` (bukan `OrderError` domain), lihat bawah. Supaya rute sederhana, `src/validation.ts` juga melempar `OrderError` dengan kode validasi tersebut; validasi bentuk dan validasi domain berbagi satu kelas error.

### `src/validation.ts`

```ts
export function validateNewOrder(body: unknown): NewOrderInput; // throws OrderError with 400 codes
```

Aturan dan pesan (Indonesia, menyebut masalah + perbaikan):

| Kondisi | code | message |
|---|---|---|
| body bukan objek | `INVALID_BODY` | `'Body pesanan harus berupa objek JSON.'` |
| `customer` tidak ada/null | `INVALID_CUSTOMER` | `'Nama pelanggan wajib diisi.'` |
| `customer` bukan string / kosong setelah trim | `INVALID_CUSTOMER` | `'Nama pelanggan wajib diisi.'` |
| `customer` > 60 karakter | `INVALID_CUSTOMER` | `'Nama pelanggan maksimal 60 karakter.'` |
| `items` tidak ada / bukan array | `INVALID_ITEMS` | `'Pesanan harus berisi daftar item.'` |
| `items` kosong | `INVALID_ITEMS` | `'Pesanan harus berisi minimal satu item.'` |
| `items` > 20 baris | `INVALID_ITEMS` | `'Maksimal 20 jenis item per pesanan.'` |
| elemen bukan objek | `INVALID_ITEMS` | `'Setiap item harus berupa objek { menuId, qty }.'` |
| `menuId` bukan bilangan bulat > 0 | `INVALID_MENU_ID` | `'menuId harus bilangan bulat positif.'` |
| `qty` bukan bilangan bulat | `INVALID_QTY` | `'Jumlah item harus bilangan bulat.'` |
| `qty` < 1 atau > 20 | `INVALID_QTY` | `'Jumlah per item harus antara 1 dan 20.'` |
| `note` ada tapi bukan string | `INVALID_NOTE` | `'Catatan harus berupa teks.'` |
| `note` > 200 karakter | `INVALID_NOTE` | `'Catatan maksimal 200 karakter.'` |

- `customer` dan `note` di-trim; duplikat `menuId` dalam `items` digabung jumlahnya (validasi batas 20 = 20 baris masukan, bukan hasil gabungan), lalu qty gabungan tidak boleh > 20 (pesan `'Jumlah per item harus antara 1 dan 20.'`).
- Semua field tambahan diabaikan; body tidak pernah dipakai mentah untuk SQL.

### `createOrder`

1. `const date = jakartaDate(now); const created = now.toISOString()`.
2. Di dalam `db.transaction(() => {...})()`:
   - Untuk setiap `menuId` (unik): `SELECT id, name, price, available FROM menu_items WHERE id = ?`. Tidak ada → `throw new OrderError('MENU_NOT_FOUND', 'Item menu dengan id ${menuId} tidak ditemukan.')`. `available = 0` → `throw new OrderError('ITEM_UNAVAILABLE', '${name} sedang habis, hapus dari pesanan atau pilih item lain.')`.
   - Snapshot harga dari DB; hitung `total`.
   - `n = nextDailyNumber(db, date)`; `INSERT INTO orders (...) VALUES (...)`; `lastInsertRowid` sebagai `id`.
   - `INSERT INTO order_items (order_id, menu_id, name, price, qty)` per item.
3. Kembalikan `OrderView` yang dibaca ulang lewat `getOrder(db, id)` (fungsi privat `getOrder(db, id): OrderView | null` di modul yang sama, dipakai `listTodayOrders` dan `advanceStatus`; `null` bila id tidak ada, bukan error).

Pesan transaksi: `db.transaction(fn)` milik `better-sqlite3` memakai `BEGIN` biasa; untuk menyerialisasi penulis pertama, gunakan `db.transaction(fn).immediate()`.

### `listTodayOrders`

`SELECT id FROM orders WHERE order_date = ? ORDER BY daily_number` lalu `getOrder` per id (12 pesanan/hari, N+1 dapat diterima; jangan membuat join yang mengubah bentuk item). `getOrder` mengembalikan `items` urut `id` naik.

### `advanceStatus`

- `const order = getOrder(db, id)`; `null` → `OrderError('ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.')`.
- Urutan kanonik `['baru','diseduh','siap','diambil']`; `next` bukan salah satunya → `INVALID_STATUS` `'Status harus salah satu dari: baru, diseduh, siap, diambil.'`.
- `next` harus `NEXT[order.status]`; `diambil` tidak punya penerus → `INVALID_TRANSITION` `'Pesanan berstatus ${order.status} hanya bisa maju ke ${NEXT}.` Untuk `diambil`: `'Pesanan yang sudah diambil tidak bisa diubah lagi.'`.
- `UPDATE orders SET status=?, updated_at=?` lalu kembalikan `getOrder`.

### Rute `src/app.ts`

- `POST /api/orders`: `try { const input = validateNewOrder(req.body); const order = createOrder(db, now(), input); res.status(201).json({ order }); } catch (err) { next(err) }` — error handler pusat memetakan `OrderError` ke `err.code` + status: `INVALID_*`/`MENU_NOT_FOUND`/`ITEM_UNAVAILABLE` → `400`, `ORDER_NOT_FOUND` → `404`, `INVALID_TRANSITION` → `409`, dan `INVALID_JSON`/`PAYLOAD_TOO_LARGE` dipetakan di error handler dari `err.type`; hanya error tak dikenal → `500`.
- `GET /api/orders`: `res.set('cache-control','no-store').json({ orders: listTodayOrders(db, now()) })`.
- `PATCH /api/orders/:id/status`: `Number(req.params.id)` harus bilangan bulat positif → `400 INVALID_ID` `'id pesanan harus bilangan bulat positif.'`; body `{ status }` diteruskan ke `advanceStatus`.
- `express.json()` yang sudah terpasang melempar `SyntaxError` dengan `err.type === 'entity.parse.failed'` untuk JSON rusak; error handler pusat memetakannya ke `400 INVALID_JSON` `'Body bukan JSON yang valid.'`. `err.type === 'entity.too.large'` memetakan ke `413 PAYLOAD_TOO_LARGE` `'Body terlalu besar.'`. Keduanya bukan `OrderError`.
- `now()` adalah `deps.now ?? (() => new Date())`; rute memakai satu pemanggilan `now()` per request.

### Test boundary

Semua tes lewat HTTP: `startTestServer({ now })` dengan jam tetap, `POST`/`GET`/`PATCH` dengan `fetch`. Untuk tes "hari kemarin", dua server berbagi satu `db` berkas di `mktemp -d` (helper tidak menutup `db` yang diberikan) dengan `now` berbeda; jangan mengubah baris langsung kecuali menghitung jumlah baris setelah kegagalan (kriteria 7), yang memakai `db.prepare('SELECT count(*) c FROM orders')` sebagai sumber independen.

## Steps

### Step 1: validasi

- **Files:** create `src/validation.ts`, `tests/orders-validation.test.ts`;
- **Change:** `validateNewOrder` dengan tabel pesan di atas.
- **Test first:** `tests/orders-validation.test.ts` — tes per baris tabel (minimal 10 `it`): memanggil `validateNewOrder` langsung dengan body salah dan memeriksa `err.code` dan potongan pesan; satu tes `customer di-trim` memastikan `' Rani '` menjadi `'Rani'`; satu tes `duplikat menuId digabung`.
- **Done when:** `npm test` lulus.

### Step 2: `createOrder` dan `POST /api/orders`

- **Files:** create/modify `src/orders.ts`; create `tests/orders-create.test.ts`; modify `src/app.ts`.
- **Change:** tipe publik, `createOrder`, `getOrder` privat, rute POST, error handler pusat memetakan `OrderError`.
- **Test first:** `tests/orders-create.test.ts` — `POST sah menjawab 201 dengan total server` (dua item, qty 2 dan 1, total = 2×harga1 + harga2), `status baru`, `dailyNumber 1`; `nomor harian naik` (tiga POST → 1,2,3); `item habis ditolak` (`menuId` Es Kopi Pandan → 400 `ITEM_UNAVAILABLE`, pesan memuat `'Es Kopi Pandan'` dan `'habis'`); `menu tidak ada ditolak` (999 → 400 `MENU_NOT_FOUND`); `JSON rusak` (`body: '{'`, header json → 400 `INVALID_JSON`); `gagal tidak menyisakan pesanan` (POST dengan satu item sah dan satu id 999 → 400 lalu `count(*) FROM orders` = jumlah sebelum).
- **Done when:** `npm test` lulus.

### Step 3: `GET /api/orders`

- **Files:** modify `src/orders.ts`, `src/app.ts`; create `tests/orders-read.test.ts`.
- **Change:** `listTodayOrders`, rute GET.
- **Test first:** `tests/orders-read.test.ts` — `daftar hari ini urut nomor` (dua POST, urut 1,2, semua status `baru`, `cache-control` `no-store`); `pesanan kemarin tidak muncul` (satu berkas DB di `mktemp -d`; server A `startTestServer({ db, now: () => new Date('2026-12-05T10:00:00Z') })` POST satu lalu ditutup tanpa menutup `db`; server B `startTestServer({ db, now: () => new Date('2026-12-06T10:00:00Z') })` POST satu; GET server B hanya `dailyNumber 1`, pesanan hari ini); `hari kosong` → `{ orders: [] }`.
- **Done when:** `npm test` lulus.

### Step 4: `PATCH /api/orders/:id/status`

- **Files:** modify `src/orders.ts`, `src/app.ts`; create `tests/orders-status.test.ts`.
- **Change:** `advanceStatus`, rute PATCH.
- **Test first:** `tests/orders-status.test.ts` — `maju satu langkah` (baru→diseduh→siap→diambil, empat PATCH berurutan, status akhir `diambil`); `melompati langkah ditolak` (baru→siap → 409 `INVALID_TRANSITION`); `mundur ditolak` (setelah diseduh, PATCH baru → 409); `status sama ditolak`; `diambil tidak bisa diubah`; `status asing ditolak` (`{ status: 'selesai' }` → 400 `INVALID_STATUS`); `id tidak ada` (`/api/orders/999/status` → 404 `ORDER_NOT_FOUND`); `id bukan angka` (`/api/orders/abc/status` → 400 `INVALID_ID`).
- **Done when:** `npm test` lulus dan `npm run typecheck` keluar 0.

### Step 5: README bagian pesanan

- **Files:** modify `README.md`.
- **Change:** tambah contoh `POST /api/orders`, `GET /api/orders`, `PATCH /api/orders/:id/status`, dengan contoh body dan satu contoh error.
- **Test first:** none.
- **Done when:** README memuat ketiga endpoint dan `npm test` tetap lulus.

## Files

May touch:
- `src/orders.ts`, `src/validation.ts`, `src/app.ts`
- `tests/orders-create.test.ts`, `tests/orders-read.test.ts`, `tests/orders-status.test.ts`, `tests/orders-validation.test.ts`, `tests/helpers.ts`
- `README.md`

Must not touch:
- `src/db.ts`, `src/menu.ts`, `src/menu-seed.ts`, `src/clock.ts` (bila butuh perubahan, plan ini `blocked`)
- `public/**`, `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **Qty besar / di luar batas:** 21 ditolak `INVALID_QTY`; 20 diterima.
- **Duplikat menuId:** digabung; total dihitung dari qty gabungan; batas qty diterapkan pada hasil gabungan.
- **Nama 60 karakter dengan spasi di tepi:** trim dulu, lalu hitung panjang.
- **`note: null`:** dianggap tidak ada (bukan error); `note: 5` → `INVALID_NOTE`.
- **Body array/string:** `INVALID_BODY`; jangan lempar TypeError.
- **Dua POST bersamaan:** keduanya lewat `immediate()` sehingga nomor tidak bertabrakan; `UNIQUE` adalah jaring kedua.
- **Item menu berubah harga setelah pesanan dibuat:** `order_items.price` adalah snapshot; `GET` tetap menampilkan harga saat dipesan.
- **`PATCH` dengan body kosong:** `status` undefined → `INVALID_STATUS`.
- **`GET /api/orders` saat tidak ada pesanan:** `{ orders: [] }`, bukan `404`.
- **Konten `message`:** selalu Indonesia, tanpa menyebut nama tabel atau SQL.

## Decisions

- **Satu langkah maju, ditolak selain itu** (User Q7) — `INVALID_TRANSITION` `409`.
- **Total dihitung server dari harga DB** — klien tidak boleh mengirim harga; mencegah kasir memanipulasi total.
- **Snapshot nama/harga di `order_items`** — riwayat tetap benar walau menu berubah; dipakai `GET`.
- **Validasi bentuk di `src/validation.ts`, aturan domain di `src/orders.ts`** — keduanya melempar `OrderError`, rute dan error handler tidak perlu tahu asalnya.
- **`GET` hari ini semua status** (User Q2) — papan menampilkan `diambil` sampai hari berganti.
- **Error `409` untuk transisi salah, `400` untuk bentuk salah** — memisahkan kesalahan pengguna yang dapat diperbaiki dari konflik state.
- **`item habis` ditolak server dengan nama item** (User Q4) — pesan menyebut nama dan tindakan.

## Risks

- **Error handler pusat tidak menangkap error async:** rute memakai fungsi sinkron (`better-sqlite3`), jadi `try/catch` + `next(err)` cukup; jangan mengubah ke async tanpa `express-async-errors`.
- **`express.json()` bawaan memetakan JSON rusak sebagai `SyntaxError`:** pastikan handling berdasarkan `err.type === 'entity.parse.failed'`, bukan `instanceof` (bisa beda modul).
- **N+1 query di `listTodayOrders`:** 12 pesanan/hari; aman. Jangan optimasi prematur yang mengubah bentuk `items`.
- **`UNIQUE` gagal di tengah transaksi:** transaksi membatalkan semua; tes kriteria 7 mengunci.
- **Pesan error lewat ke UI nanti:** JSON `error.message` dipakai langsung; karena itu pesan harus pendek dan berbahasa pengguna.

## Verify

- `npm test` — keluar 0, `fail 0`, seluruh tes `orders-*` (validasi, create, read, status) lulus.
- `npm run typecheck` — keluar 0.

## Done

Kedelapan kriteria terpenuhi, kedua `verify` keluar 0, dan `src/db.ts`, `src/menu.ts`, `src/clock.ts` tidak berubah.
