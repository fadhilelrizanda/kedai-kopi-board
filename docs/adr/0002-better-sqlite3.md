# better-sqlite3, bukan node:sqlite

Penyimpanan memakai SQLite lewat `better-sqlite3`. `node:sqlite` di Node 22 masih memerlukan flag eksperimental dan API-nya belum stabil untuk jadi dasar tes, sedangkan `better-sqlite3` memberi prepared statement sinkron, transaksi eksplisit untuk penomoran harian, dan prebuilt binary yang terpasang tanpa langkah tambahan (diverifikasi dengan `npm install` bersih di sandbox). Konsekuensinya ada dependensi native; tes berjalan pada database `:memory:` sehingga tidak menyentuh berkas pengguna.
