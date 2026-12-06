# Kedai Kopi Board

Papan pesanan dan kasir satu kedai kopi, disajikan oleh satu server Node.js tanpa langkah build.

## Menjalankan

```sh
npm install
npm start
```

Server berjalan di `http://localhost:3000`. Kasir dan papan barista disajikan dari alamat yang sama; rute halaman menyusul.

## API

`GET /api/menu` mengembalikan daftar item menu berurutan menurut kategori (`kopi`, `non-kopi`, `makanan`) lalu `sort_order`. Database kosong diisi 12 item seed sekali saat server start; `Es Kopi Pandan` dan `Croissant Butter` sengaja berstatus habis. Respons memakai `cache-control: no-store`.

```json
{
  "items": [
    {
      "id": 1,
      "name": "Kopi Susu Gula Aren",
      "category": "kopi",
      "price": 24000,
      "available": true
    }
  ]
}
```

`POST /api/orders` membuat pesanan. Server memvalidasi body, menolak item yang tidak ada atau sedang habis, menghitung `total` dari harga menu di database (bukan dari klien), memberi `dailyNumber` harian menurut tanggal `Asia/Jakarta`, dan menyimpan pesanan beserta itemnya dalam satu transaksi. `note` opsional.

```json
{
  "customer": "Rani",
  "items": [
    { "menuId": 1, "qty": 2 },
    { "menuId": 2, "qty": 1 }
  ],
  "note": "Tanpa gula"
}
```

Respons `201`:

```json
{
  "order": {
    "id": 1,
    "dailyNumber": 1,
    "customer": "Rani",
    "note": "Tanpa gula",
    "status": "baru",
    "total": 68000,
    "createdAt": "2026-12-06T03:00:00.000Z",
    "items": [
      { "menuId": 1, "name": "Kopi Susu Gula Aren", "price": 24000, "qty": 2 },
      { "menuId": 2, "name": "Americano", "price": 20000, "qty": 1 }
    ]
  }
}
```

`GET /api/orders` mengembalikan `{ "orders": [ ... ] }` berisi pesanan hari ini (`Asia/Jakarta`) dengan semua status, urut `dailyNumber` naik. Respons memakai `cache-control: no-store`; hari tanpa pesanan mengembalikan `{ "orders": [] }`.

`GET /api/stats` mengembalikan ringkasan hari ini: jumlah pesanan, omzet, dan item terlaris. Semua pesanan hari ini (`Asia/Jakarta`) dihitung, termasuk yang sudah diambil; omzet adalah jumlah `total` pesanan saat dibuat, bukan hitungan ulang dari harga menu sekarang. Item terlaris memakai total `qty` terbesar dan seri dipecah menurut abjad nama. Respons memakai `cache-control: no-store`; hari tanpa pesanan mengembalikan angka nol dan `topItem: null`.

```json
{
  "stats": {
    "orderCount": 2,
    "revenue": 94000,
    "topItem": { "name": "Kopi Susu Gula Aren", "qty": 2 }
  }
}
```

`PATCH /api/orders/:id/status` memajukan status tepat satu langkah: `baru → diseduh → siap → diambil`. Body berisi status tujuan:

```json
{ "status": "diseduh" }
```

Respons `200` berisi `{ "order": { ... } }` dengan status baru. Melompati langkah, mundur, status yang sama, atau mengubah pesanan yang sudah `diambil` menjawab `409 INVALID_TRANSITION`; id yang tidak ada menjawab `404 ORDER_NOT_FOUND`.

Semua error memakai bentuk yang sama, dengan pesan berbahasa Indonesia:

```json
{
  "error": {
    "code": "ITEM_UNAVAILABLE",
    "message": "Es Kopi Pandan sedang habis, hapus dari pesanan atau pilih item lain."
  }
}
```

`GET /api/health` mengembalikan `{ "ok": true }`.

| Variabel        | Default         | Keterangan                             |
| --------------- | --------------- | -------------------------------------- |
| `PORT`          | `3000`          | Port HTTP server.                      |
| `DATABASE_FILE` | `data/kedai.db` | Berkas SQLite; folder dibuat otomatis. |

Contoh: `PORT=3456 DATABASE_FILE=data/kedai.db npm start`.

## Tes

```sh
npm test
npm run typecheck
```

`npm test` menjalankan tes `node:test` lewat `tsx` pada database `:memory:`; `npm run typecheck` menjalankan `tsc` mode `strict`.
