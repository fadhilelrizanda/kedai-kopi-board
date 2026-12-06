---
id: 7
title: 'Keranjang, total, kirim pesanan, dan panel terkirim'
kind: ui
status: todo
depends: [4, 6]
verify:
  - npm test
  - npm run typecheck
  - /opt/le-skills/vendor/impeccable/scripts/impeccable detect public/index.html public/styles.css
---

## Goal

Kasir bisa menyusun pesanan dari kartu menu: menambah item, mengatur jumlah, menulis nama pelanggan dan catatan, melihat total rupiah yang besar dan jelas, lalu mengirim. Server menerima atau menolak dengan pesan; saat diterima, panel berganti menjadi konfirmasi nomor harian dan tombol "Pesanan baru" yang mengosongkan keranjang.

## Scope

- In: modul keranjang murni `public/client/cart.js` (`createCart`, `add`, `setQty`, `remove`, `clear`, `count`, `total`, `toPayload`), panel keranjang di `public/index.html`, gaya keranjang/panel/bilah bawah 390px di `public/styles.css`, alur submit dan error di `public/app.js`, tes `tests/client-cart.test.js` dan `tests/client-cart-render.test.js`, perluasan `tests/client-render.test.js` untuk `cartPanel`/`sentPanel`.
- Out: pemilihan meja, diskon, pembayaran, cetak struk, ringkasan diperbarui setelah kirim (plan 09), papan tiket (plan 08).

## Acceptance criteria

1. [ ] Menekan `Tambah` pada item tersedia menambah 1 ke keranjang; menekan berulang menambah jumlah; item habis tidak dapat ditambahkan (tombol `disabled` dan handler mengabaikan `menuId` yang tidak tersedia).
2. [ ] Panel keranjang menampilkan setiap baris: nama, harga satuan `Rp`, stepper `−`/`+` (44px, `aria-label` berisi nama item) dan jumlah; `−` pada qty 1 menghapus baris; `Hapus` menghapus baris; jumlah dibatasi 1–20; total tampil sebagai `Rp` besar dengan `tabular-nums`; panel ber-`aria-live="polite"`.
3. [ ] Tombol `Kirim pesanan` nonaktif saat keranjang kosong atau nama pelanggan kosong; saat aktif, mengirim `POST /api/orders` dengan `{ customer, items: [{ menuId, qty }], note }` tanpa field harga; selama menunggu tombol menampilkan `Mengirim…` dan tidak dapat ditekan ulang; panel 390px dapat ditutup lewat tombol `Tutup keranjang`.
4. [ ] Respons `201` mengganti panel dengan konfirmasi: `Pesanan #<dailyNumber> terkirim`, nama pelanggan, ringkas item, total, status `Baru` sebagai cap, dan tombol `Pesanan baru` yang mengosongkan keranjang dan mengembalikan panel; pengumuman `#cart-panel` ber-`aria-live="polite"`.
5. [ ] Respons `400` menampilkan `error.message` dari server tepat di bawah field yang bersangkutan (nama → field nama, item/qty → panel item, catatan → textarea) atau di atas tombol kirim bila tidak dapat dipetakan; keranjang tidak hilang; pesan berwarna `--stamp-vermilion` dan ber-`role="alert"`.
6. [ ] Kegagalan jaringan menampilkan `Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.` dan tombol kembali aktif.
7. [ ] Di 390px panel keranjang menjadi bilah bawah tetap (tinggi ≥ 72px + safe-area) yang menampilkan jumlah item dan total, dan menekannya membuka panel penuh yang dapat ditutup; halaman tidak kehilangan tombol kirim.
8. [ ] `tests/client-cart.test.js` menguji `createCart`/`add`/`setQty`/`remove`/`toPayload` dengan harga dari item, termasuk batas 20, qty 0 menghapus, dan total; `npm test`, `npm run typecheck`, serta `impeccable detect public/index.html public/styles.css` keluar 0.

## Log
