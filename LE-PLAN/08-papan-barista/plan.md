---
id: 8
title: 'Papan barista: tiket, cap status, tombol maju, polling 5 detik'
kind: ui
status: todo
depends: [6]
verify:
  - npm test
  - npm run typecheck
  - /opt/le-skills/vendor/impeccable/scripts/impeccable detect public/barista.html public/styles.css
---

## Goal

Papan barista menjadi alat kerja: setiap pesanan hari ini tampil sebagai tiket di kolom statusnya dengan nomor harian besar, nama, item dan catatan, satu tombol yang memajukan tiket tepat satu langkah, papan menyegarkan diri setiap 5 detik, dan pesanan di kolom `Diambil` tidak punya tombol.

## Scope

- In: `public/client/board.js` (murni: `groupOrders`, `ticketHtml`, `columnHtml`, `boardHtml`, `statusStamp`), rute papan memakai `GET /api/orders` dan `PATCH /api/orders/:id/status`, polling 5 detik dengan `document.visibilityState`, gaya papan tiket/kolom di `public/styles.css`, tes `tests/client-board.test.js`, `public/barista.html` (kolom diisi `board.js`).
- Out: suara/notifikasi, filter, pencarian, cetak dapur, ringkasan (sudah plan 06), mode gelap.

## Acceptance criteria

1. [ ] Papan menampilkan setiap pesanan hari ini dari `GET /api/orders` di kolom sesuai status (`baru`, `diseduh`, `siap`, `diambil`), urut nomor harian menaik, dengan header kolom memuat jumlah tiket saat ini (`Baru 2`).
2. [ ] Setiap tiket memuat nomor `#<dailyNumber>` dalam Figure tabular, nama pelanggan, daftar `<li>` `2 × Kopi Susu Gula Aren`, catatan bila ada (dalam tanda kutip, teks `--ink-soft`), cap status, dan satu tombol aksi berlabel `Mulai seduh` / `Tandai siap` / `Sudah diambil` sesuai status; tiket `diambil` tidak punya tombol.
3. [ ] Menekan tombol mengirim `PATCH /api/orders/:id/status` dengan `{ status: <berikutnya> }`; tombol nonaktif selama menunggu (`Memajukan…`), dan pada `200` tiket pindah kolom tanpa memuat ulang seluruh halaman.
4. [ ] Respons `409` menampilkan pesan di tiket (`Pesanan sudah berubah. Papan akan disegarkan.`) dan memicu penyegaran papan; respons jaringan gagal menampilkan `Gagal memajukan pesanan. Coba lagi.` di tiket.
5. [ ] Papan memanggil `GET /api/orders` lagi setiap 5000 ms dan hanya saat `document.visibilityState === 'visible'`; tidak ada dua polling bersamaan (permintaan sebelumnya belum selesai); memajukan status memicu penyegaran segera; posisi geser kolom di 390px tidak di-reset oleh pembaruan.
6. [ ] Penyegaran hanya mengganti isi papan ketika `boardSignature` berubah: bila signature hasil render sama dengan yang tersimpan, `innerHTML` tidak ditulis, sehingga tiket tidak berkedip dan posisi baca tidak berubah.
7. [ ] Di 390px kolom digeser mendatar dengan snap, setiap kolom selebar viewport minus 32px, header kolom tetap terlihat saat kolom digulir, dan tidak ada overflow horizontal pada `body`.
8. [ ] `npm test` menguji `groupOrders` (kosong, semua status, urutan), `ticketHtml` (cap, tombol per status, tanpa tombol untuk `diambil`, escape), dan `boardSignature`; `npm run typecheck` dan `impeccable detect public/barista.html public/styles.css` keluar 0.

## Log
