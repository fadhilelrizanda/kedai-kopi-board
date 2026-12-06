# Kedai Kopi Board

Papan pesanan dan kasir satu kedai kopi, disajikan oleh satu server Node.js tanpa langkah build.

## Menjalankan

```sh
npm install
npm start
```

Server berjalan di `http://localhost:3000`. Kasir dan papan barista disajikan dari alamat yang sama; pada plan ini baru `GET /api/health` yang tersedia, rute halaman menyusul.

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
