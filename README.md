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
