---
id: 7
title: 'Keranjang, total, kirim pesanan, dan panel terkirim'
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

## How to check

1. Jalankan `node --import tsx --test tests/client-cart.test.js`; semua lulus, termasuk `add item habis diabaikan` dan `toPayload hanya menuId dan qty`. Lalu `node -e "import('./public/client/cart.js').then(m=>{const c=m.add(m.createCart(),{id:4,name:'Es Kopi Pandan',price:27000,available:false});console.log(c.size, m.count(c))})"` → `0 0`.
2. Baca `cartPanel` di `public/client/render.js` dan tesnya: setiap baris punya nama, harga `Rp`, dua tombol stepper 44px ber-`aria-label`, tombol `Hapus`; `setQty` qty 0 menghapus (tes `client-cart`); CSS `.cart__total` memakai `tabular-nums` dan `font-size:2rem`.
3. POST langsung ke server dengan body berisi `price`/`total` palsu (`{"customer":"Rani","items":[{"menuId":1,"qty":2,"price":1}],"note":""}`) → `201` dan `total` dihitung server (`48000`), bukan `1`. Baca `app.js` untuk `sending`/label `Mengirim…` dan tombol `Tutup keranjang`.
4. Baca `sentPanel` dan tesnya: `Pesanan #` + `dailyNumber`, nama, item, total, cap `Baru`, tombol `data-action="new-order"`.
5. Baca `app.js`: peta `code` → target; pastikan `INVALID_CUSTOMER`→`#customer`, `INVALID_ITEMS|INVALID_MENU_ID|INVALID_QTY|MENU_NOT_FOUND|ITEM_UNAVAILABLE`→daftar item, `INVALID_NOTE`→`#note`; keranjang tidak di-reset pada error; elemen error `role="alert"` dan warna `--stamp-vermilion`.
6. Baca jalur `catch`: `TypeError`/`res.json()` gagal menghasilkan pesan jaringan persis; `sending=false`.
7. Baca CSS `@media (max-width:959px)`: `.cart` fixed panel dengan `max-height:85vh` dan `transform` tertutup, `.cart.is-open{transform:none}`, `.cart-bar` fixed dengan `env(safe-area-inset-bottom)`, tombol kirim di dalam panel; tidak ada `display:none` pada tombol kirim di mobile; `grep -n "Tutup keranjang" public/client/render.js` ada.
8. `npm test`, `npm run typecheck`, `impeccable detect public/index.html public/styles.css` → tiga-tiganya exit 0.

## Standards

- `LE-PLAN/DESIGN.md` — Figure 2rem tabular, Small 0.875rem untuk error, Stamps, Buttons, Inputs; token tidak boleh menyimpang.
- `GLOSSARY.md`: `Keranjang`, `Pesanan`, `Nomor harian`, `Status pesanan`.
- `docs/adr/0001-frontend-tanpa-build.md` — modul ES tanpa bundler.
- Keamanan: payload hanya `menuId`/`qty`; semua nilai server di-escape; tidak ada `innerHTML` nilai mentah; tidak ada harga dari klien.
- Aksesibilitas: label eksplisit, `aria-label` stepper, `role="alert"`, fokus dipindah ke field error/`Pesanan baru`, target 44px.

## Spec

Harus ada: `cart.js` + `.d.ts`, `cartPanel`/`cartBar`/`sentPanel` di `render.js`, panel dan bilah di `index.html`, CSS panel, alur di `app.js`, dua berkas tes.

Tidak boleh ada: ubah `public/barista.html`, ubah `src/**`, harga di payload, diskon/pajak, cetak, toast sebagai pengganti panel, framework.

Permukaan regresi: grid menu dan cap HABIS plan 06, strip ringkasan, `/api/*`, `detect` yang sudah hijau.

## Probes

- `node --import tsx --test tests/client-cart.test.js` → lulus.
- `node -e "import('./public/client/render.js').then(m=>console.log(m.sentPanel({dailyNumber:3,customer:'Rani',items:[{name:'Kopi Susu Gula Aren',qty:2,price:24000}],total:48000}).includes('Pesanan #3')))"` → `true`.
- `menuCard` item habis → `disabled` ada (tes plan 06, diulang di sini untuk regresi).
- POST langsung `{customer:'',items:[{menuId:1,qty:1}]}` → `400 INVALID_CUSTOMER` dengan pesan `'Nama pelanggan wajib diisi.'`; bandingkan dengan peta di `app.js`.
- POST `{customer:'Rani',items:[{menuId:4,qty:1}]}` (item habis) → `400 ITEM_UNAVAILABLE` memuat `'Es Kopi Pandan'`; peta menempatkannya di daftar item.
- `grep -n "total\|price" public/app.js` → payload tidak memuat harga.

## Read first

1. `public/client/cart.js` — sumber kebenaran total dan batas qty.
2. `public/app.js` — alur submit/error dan pemetaan kode; kesalahan di sini membuat kasir mengulang pesanan.
3. `public/client/render.js` — escape dan struktur form; satu-satunya jalur data masuk HTML.
4. `public/styles.css` bagian `.cart`/`.cart-bar` — mobile 390 dan panel.
5. `tests/client-cart.test.js` — apakah tes independen dari implementasi.

## Severity

- **P0:** `verify` gagal; total dari klien; keranjang hilang saat error; double submit; XSS; tombol kirim tak terjangkau di 390px.
- **P1:** pesan error tidak di field yang benar; tombol aktif dengan keranjang kosong; konfirmasi tanpa nomor harian; qty tidak dibatasi; `role="alert"` hilang.
- **P2:** teks tombol berbeda dari kontrak; spacing tidak pada skala; transisi > 180ms.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.
- `impeccable detect public/index.html public/styles.css` — keluar 0.

## Design check

Gerbang orchestrator: `impeccable detect` pada `public/index.html` dan `public/styles.css` (exit 0). `techgate.mjs`/`shoot.mjs` tidak dijalankan: memerlukan Chrome/Chromium yang tidak tersedia di sandbox.

Reviewer membaca `public/index.html`, `public/styles.css`, `public/client/render.js` terhadap `LE-PLAN/DESIGN.md` (Figure, Small, Stamps, Inputs, Layout mobile) dan `impeccable/reference/critique.md` (Nielsen: visibilitas status saat mengirim, pencegahan error, pemulihan error) serta `impeccable/reference/craft-floor.md` (kontras error, state disabled/fokus, target 44px). Checklist khusus: total adalah elemen terbesar di panel; pesan error tidak menggeser tombol kirim keluar layar; panel 390px dapat digulir.

Karena sandbox tidak punya browser, kriteria yang menyebut perilaku DOM (pemindahan fokus, pengumuman `aria-live`, posisi geser, computed height) dinilai dengan membaca fungsi murni yang diuji (`tests/client-*.test.js`) dan baris `public/app.js`/CSS yang disebut di `## How to check`; keterbatasan ini dicatat, bukan disembunyikan. Kriteria yang membutuhkan render visual nyata tidak diberi skor palsu.
