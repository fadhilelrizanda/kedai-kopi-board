# Kedai Kopi Board

Kosakata yang dipakai di seluruh aplikasi, tes, dan plan. Satu konteks, satu glosarium.

## Language

**Pesanan**:
Satu permintaan dari satu pelanggan, berisi satu atau lebih item menu dengan jumlah masing-masing, opsional catatan, dan satu status.
_Avoid_: Order, transaksi, nota

**Nomor harian**:
Nomor urut pesanan yang mulai dari 1 pada setiap hari Jakarta dan tidak pernah dipakai ulang pada hari itu; ditampilkan sebagai `#12`.
_Avoid_: ID pesanan, nomor antrean

**Status pesanan**:
Salah satu dari `baru`, `diseduh`, `siap`, `diambil`, bergerak maju tepat satu langkah dan tidak pernah mundur.
_Avoid_: state, tahap

**Tiket**:
Kartu satu pesanan di papan barista: nomor harian, nama pelanggan, item, catatan, cap status, dan tombol ke status berikutnya.
_Avoid_: kartu, card

**Papan barista**:
Layar kanban empat kolom (baru, diseduh, siap, diambil) tempat tiket hari ini ditampilkan dan dimajukan.
_Avoid_: board, dashboard

**Kasir**:
Layar tempat pesanan disusun dari menu dan dikirim.
_Avoid_: halaman order

**Keranjang**:
Kumpulan item menu dan jumlahnya yang sedang disusun kasir sebelum pesanan dikirim; kosong lagi setelah terkirim.
_Avoid_: cart

**Item menu**:
Satu barang jual dengan nama, kategori (`kopi`, `non-kopi`, `makanan`), harga rupiah bulat, dan ketersediaan.
_Avoid_: produk

**Ketersediaan**:
Status satu item menu: `tersedia` atau `habis`. Item habis tetap tampil di kasir dengan cap HABIS dan tidak bisa dipesan; server menolaknya.
_Avoid_: stok

**Hari ini**:
Tanggal kalender di zona waktu `Asia/Jakarta`, dihitung dari jam server tanpa bergantung pada zona waktu mesin.
_Avoid_: today (tanpa definisi)

**Ringkasan hari ini**:
Strip tiga angka di atas kasir dan papan barista: jumlah pesanan hari ini, omzet hari ini, item terlaris.
_Avoid_: statistik, stats

**Omzet hari ini**:
Jumlah total semua pesanan hari ini, apa pun statusnya, termasuk yang sudah diambil.
_Avoid_: pendapatan selesai

**Item terlaris**:
Item menu dengan total kuantitas terbesar di seluruh pesanan hari ini; bila seri, nama yang lebih awal menurut urutan abjad menang. Bila belum ada pesanan, ringkasan menampilkan tanda kosong, bukan angka nol yang mengarang item.
_Avoid_: best seller, favorit
