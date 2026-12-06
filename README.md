# Kedai Kopi Board

Kasir dan papan barista untuk kedai kopi kecil: satu repo, satu server, tanpa login.

## Menjalankan

```bash
npm install
npm start
```

Buka http://localhost:3000 untuk Kasir dan http://localhost:3000/barista untuk Papan barista. Kedua halaman disajikan server yang sama, jadi tidak ada langkah build.

Rutenya: `/` untuk Kasir, `/barista` untuk Papan barista.

| Variabel | Default | Arti |
| --- | --- | --- |
| `PORT` | `3000` | Port HTTP server. |
| `DATABASE_FILE` | `data/kedai.db` | Berkas SQLite; folder dan berkas dibuat otomatis saat start. |

Ganti port dengan cara yang sama seperti server lain, misalnya `PORT=3456 npm start`. `npm run dev` menjalankan ulang server saat berkas di `src/` berubah.

## Dua layar

```
                    ┌──────────────────────────────────────────────────────┐
                    │ Ringkasan hari ini: pesanan · omzet · item terlaris   │
                    └──────────────────────────────────────────────────────┘

Kasir /                                         Papan barista /barista
┌───────────────────────────┐                   ┌──────┬─────────┬──────┬─────────┐
│ Grid item menu            │  Keranjang        │ Baru │ Diseduh │ Siap │ Diambil │
│ 12 item, cap HABIS        │  + tombol kirim   │ tiket│ tiket   │ tiket│ tiket   │
└───────────────────────────┘                   └──────┴─────────┴──────┴─────────┘
```

Kasir menyusun Pesanan dari item menu dan mengirimnya. Papan barista menampilkan tiket hari ini di empat kolom dan memajukan Status pesanan satu langkah per aksi. Keduanya berbagi strip Ringkasan hari ini dan memakai jam yang sama.

## API

| Metode | Path | Isi |
| --- | --- | --- |
| GET | `/api/menu` | 12 item menu; dua di antaranya habis. |
| POST | `/api/orders` | Membuat Pesanan baru; total dihitung server dari harga menu. |
| GET | `/api/orders` | Pesanan hari ini, semua status, urut Nomor harian. |
| PATCH | `/api/orders/:id/status` | Memajukan Status pesanan tepat satu langkah. |
| GET | `/api/stats` | Ringkasan hari ini: jumlah Pesanan, omzet, item terlaris. |
| GET | `/api/health` | Pemeriksaan server dan database. |

Contoh, dari server yang berjalan di port default:

```bash
curl -s http://localhost:3000/api/menu
curl -s -X POST http://localhost:3000/api/orders \
  -H 'content-type: application/json' \
  -d '{"customer":"Rani","items":[{"menuId":1,"qty":2}],"note":"Tanpa gula"}'
curl -s http://localhost:3000/api/orders
curl -s -X PATCH http://localhost:3000/api/orders/1/status \
  -H 'content-type: application/json' \
  -d '{"status":"diseduh"}'
curl -s http://localhost:3000/api/stats
curl -s http://localhost:3000/api/health
```

Urutannya: `GET /api/menu` (item id 1 dan 4 berasal dari seed), `POST /api/orders` (menuId 1 = Kopi Susu Gula Aren), `GET /api/orders` (Pesanan hari ini), `PATCH /api/orders/:id/status` (majukan satu langkah), `GET /api/stats` (Ringkasan hari ini), lalu `GET /api/health` (pemeriksaan server).

Potongan `GET /api/menu` (respons berisi 12 item):

```json
{
  "items": [
    {
      "id": 1,
      "name": "Kopi Susu Gula Aren",
      "category": "kopi",
      "price": 24000,
      "available": true
    },
    {
      "id": 4,
      "name": "Es Kopi Pandan",
      "category": "kopi",
      "price": 27000,
      "available": false
    }
  ]
}
```

`POST /api/orders` menjawab `201` dengan Pesanan yang tersimpan, Nomor harian, `total`, dan item yang disalin dari menu saat itu. Item yang tidak ada atau sedang habis ditolak. `GET /api/orders` mengembalikan `{ "orders": [ ... ] }`; hari tanpa Pesanan mengembalikan `{ "orders": [] }`.

`PATCH /api/orders/:id/status` menerima `{ "status": "diseduh" }` dan hanya boleh maju: `baru → diseduh → siap → diambil`. Melompati langkah, mundur, atau mengubah Pesanan yang sudah `diambil` menjawab `409 INVALID_TRANSITION`; id yang tidak ada menjawab `404 ORDER_NOT_FOUND`.

`GET /api/stats` mengembalikan `orderCount`, `revenue`, dan `topItem` (atau `null` bila belum ada Pesanan). `GET /api/health` mengembalikan `{ "ok": true }`.

Semua error memakai bentuk yang sama, `{ "error": { "code": "...", "message": "..." } }`:

```json
{
  "error": {
    "code": "ITEM_UNAVAILABLE",
    "message": "Es Kopi Pandan sedang habis, hapus dari pesanan atau pilih item lain."
  }
}
```

## Hari ini

`Hari ini` adalah tanggal kalender `Asia/Jakarta`, bukan zona waktu mesin server. Nomor harian mulai dari 1 setiap hari dan tidak dipakai ulang pada hari itu. Omzet hari ini menjumlahkan `total` semua Pesanan hari ini, apa pun statusnya, termasuk yang sudah `diambil`. Ringkasan di kedua layar memakai batas hari yang sama; hari tanpa Pesanan menampilkan tanda kosong, bukan angka nol yang mengarang item.

## Tes

```bash
npm test
npm run typecheck
```

`npm test` menjalankan tes `node:test` lewat `tsx` pada database `:memory:`. `npm run typecheck` menjalankan `tsc` mode `strict`.

## Struktur

```
.
├── src/            server Express, database SQLite, validasi, menu, pesanan, stats
├── public/         HTML, CSS, modul ES klien, dan font hasil salin postinstall
├── tests/          tes node:test untuk API dan modul klien
├── docs/adr/       keputusan arsitektur 0001–0003
├── scripts/        penyalin font saat postinstall
├── LE-PLAN/        PRODUCT.md, DESIGN.md, dan brief tiap plan
├── GLOSSARY.md     kosakata domain yang dipakai kode dan tes
├── package.json
└── README.md
```

## Keputusan

- [0001 — Frontend tanpa build step](docs/adr/0001-frontend-tanpa-build.md)
- [0002 — better-sqlite3, bukan node:sqlite](docs/adr/0002-better-sqlite3.md)
- [0003 — Batas hari dan Nomor harian memakai Asia/Jakarta](docs/adr/0003-hari-jakarta.md)

## Lisensi

MIT
