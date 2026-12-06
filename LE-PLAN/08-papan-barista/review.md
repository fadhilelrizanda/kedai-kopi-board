---
id: 8
title: 'Papan barista: tiket, cap status, tombol maju, polling 5 detik'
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

## How to check

1. Baca `public/client/board.js`: `STATUSES` empat, `groupOrders` memisahkan dan mengurutkan `dailyNumber`; `columnHtml` menghitung `.count`; `public/app.js:startBoard` memakai `boardHtml`/`columnHtml`. Jalankan `npm test` dan lihat tes `groupOrders memisahkan status`.
2. Baca `ticketHtml` dan tesnya: `#` + nomor, `<ul>` item dengan `×`, catatan dengan `“…”`, `statusStamp`, satu tombol dengan `data-next`; untuk `diambil` tidak ada `<button`. Periksa escape dengan tes `meng-escape nama`.
3. Baca `startBoard` delegasi `[data-advance]`: `fetch` PATCH dengan `status: next`, `pending` menonaktifkan tombol dan mengubah label; pada `200` memanggil `refresh` tanpa `location.reload`. Cari `location.reload` (harus tidak ada).
4. Baca jalur `409` dan `catch`: pesan tepat seperti kriteria; `refresh` dipanggil pada `409`.
5. Baca `setInterval(..., 5000)` dan syarat `document.visibilityState === 'visible'`; cari penjaga `inflight` dan penanganan `force`; `refresh({ force: true })` setelah sukses PATCH.
6. Baca `boardSignature` dan pemakaiannya: jika `sig === lastSig`, tidak ada penulisan `innerHTML`; tes `boardSignature` membuktikan perilaku.
7. Baca CSS `@media (max-width:700px)`: `.board` flex, `overflow-x:auto`, `scroll-snap-type`, `.board__col{min-width:calc(100vw - 32px)}`, `.board__head{position:sticky}`; tidak ada `body{overflow-x:hidden}` sebagai penutup.
8. `npm test`, `npm run typecheck`, `impeccable detect public/barista.html public/styles.css` → tiga-tiganya exit 0.

## Standards

- `LE-PLAN/DESIGN.md` — Ticket (signature), Stamps per status, Figure/Title, Layout barista; token tidak boleh menyimpang.
- `GLOSSARY.md`: `Tiket`, `Papan barista`, `Status pesanan` (hanya maju satu langkah), `Nomor harian`.
- `docs/adr/0001-frontend-tanpa-build.md` — modul ES tanpa bundler.
- Keamanan: semua nilai server di-escape; PATCH memakai id numerik dari `data-*` yang dihasilkan sendiri; tidak ada `innerHTML` nilai mentah; tidak ada endpoint baru.
- Aksesibilitas: `role="alert"` pada pesan, tombol 44px, label aksi bermakna (bukan "OK"), fokus terlihat.

## Spec

Harus ada: `board.js` + `.d.ts`, `startBoard` di `app.js`, gaya tiket/kolom, `tests/client-board.test.js`.

Tidak boleh ada: ubah `index.html`/`cart.js`/`render.js`, ubah `src/**`, WebSocket/SSE, drag-and-drop, notifikasi suara, filter/pencarian, reload halaman, `body{overflow-x:hidden}`.

Permukaan regresi: empat kolom dan strip ringkasan plan 06; `/api/orders`; `detect` yang sudah hijau; keranjang plan 07 tidak tersentuh.

## Probes

- `node --import tsx --test tests/client-board.test.js` → lulus.
- `node -e "import('./public/client/board.js').then(m=>{const o={id:1,dailyNumber:3,customer:'Rani',note:'',status:'baru',total:48000,items:[{name:'Kopi',qty:2,price:24000}]};console.log(m.ticketHtml(o).includes('Mulai seduh'), m.ticketHtml({...o,status:'diambil'}).includes('<button'))})"` → `true false`.
- Server: dua POST, satu PATCH `diseduh`; `curl /api/orders` → status benar; `curl -X PATCH .../{id}/status -d '{"status":"siap"}'` dari `baru` → `409` (kontrak plan 04, dipakai jalur UI).
- Polling: baca kode; tidak ada `setInterval` lain di `app.js`; penjaga `started`.
- `document.visibilityState` diuji dengan pembacaan kode (tidak ada DOM).

## Read first

1. `public/client/board.js` — pemisahan status, label aksi, escape; kesalahan di sini membuat barista memajukan pesanan salah.
2. `public/app.js` bagian `startBoard` — polling, signature, jalur `409`; risiko render ulang tanpa henti dan polling ganda.
3. `public/styles.css` bagian `.ticket`, `.board` — kontrak visual dan perilaku 390.
4. `tests/client-board.test.js` — apakah tes independen dan mencakup `diambil` tanpa tombol.
5. `public/barista.html` — wadah kolom dan `data-status`.

## Severity

- **P0:** `verify` gagal; tiket di kolom salah; tombol pada tiket `diambil`; lompatan status dikirim klien; XSS; papan reload penuh saat memajukan; `body` melebar di 390px.
- **P1:** polling tanpa penjaga visibilitas; dua polling bersamaan; data sama tetapi DOM diganti (kedip); pesan `409`/jaringan tidak tampil; `.count` salah.
- **P2:** ukuran font di luar ramp; transisi > 180ms; teks kolom kosong berbeda.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.
- `impeccable detect public/barista.html public/styles.css` — keluar 0.

## Design check

Gerbang orchestrator: `impeccable detect public/barista.html public/styles.css` (exit 0). `techgate.mjs`/`shoot.mjs` tidak dijalankan: memerlukan Chrome/Chromium yang tidak tersedia di sandbox; dicatat.

Reviewer membaca `public/client/board.js`, `public/styles.css` bagian `.ticket`, `public/barista.html` terhadap `LE-PLAN/DESIGN.md` (Ticket signature, Stamps, Layout 1440/390) dan `impeccable/reference/critique.md` (visibilitas status, umpan balik aksi, pencegahan kesalahan status) serta `impeccable/reference/craft-floor.md` (kontras cap dan error, target 44px, fokus). Checklist khusus: tiket terbaca dari jarak lengan (nomor dan status di atas), cap tidak berkedip saat polling, kolom 390 dapat digeser tanpa halaman melebar.

Karena sandbox tidak punya browser, kriteria yang menyebut perilaku DOM (pemindahan fokus, pengumuman `aria-live`, posisi geser, computed height) dinilai dengan membaca fungsi murni yang diuji (`tests/client-*.test.js`) dan baris `public/app.js`/CSS yang disebut di `## How to check`; keterbatasan ini dicatat, bukan disembunyikan. Kriteria yang membutuhkan render visual nyata tidak diberi skor palsu.
