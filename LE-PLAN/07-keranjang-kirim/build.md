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

## Context

- `public/client/render.js` (plan 06): `escapeHtml`, `menuCard`, `summary`; pola string murni yang harus diikuti `cartPanel`/`sentPanel`; `menuCard` sudah memberi `data-add` pada tombol.
- `public/app.js` (plan 06): `startKasir()` membaca `data-page`, fetch menu/stats, memasang HTML; listener delegasi `[data-add]` sudah dipasang (kosong) — plan ini mengisinya.
- `public/styles.css` (plan 06): token `:root`, `.cart` kerangka, media query 960px yang memfiksasi `.cart` ke bawah; plan ini melanjutkan gaya tersebut, tidak menimpa token.
- `public/format.js`: `formatRupiah` dipakai untuk semua uang.
- `src/orders.ts:createOrder` (plan 04) — kontrak: `{ customer, items: [{ menuId, qty }], note? }` → `201 { order: { dailyNumber, customer, items, total, status, ... } }`; error `{ error: { code, message } }` dengan kode `INVALID_CUSTOMER`, `INVALID_ITEMS`, `INVALID_MENU_ID`, `INVALID_QTY`, `MENU_NOT_FOUND`, `ITEM_UNAVAILABLE`, `INVALID_NOTE`, `INVALID_JSON`.
- `GLOSSARY.md`: `Keranjang`, `Pesanan`, `Nomor harian`, `Status pesanan`.
- `LE-PLAN/DESIGN.md` — komponen Buttons, Inputs/Fields, Stamps; total sebagai Figure.

## Design

### `public/client/cart.js` (murni, tanpa DOM)

```js
export function createCart() -> Cart            // Map<number, { item, qty }>
export function add(cart, item) -> Cart          // qty +1, batas 20; item unavailable diabaikan
export function setQty(cart, menuId, qty) -> Cart // qty <= 0 menghapus; > 20 dijepit ke 20
export function remove(cart, menuId) -> Cart
export function clear(cart) -> Cart            // Cart kosong baru; argumen diterima agar pola panggilan seragam
export function count(cart) -> number            // total qty
export function total(cart) -> number            // Σ item.price * qty
export function toPayload(cart) -> { items: [{ menuId, qty }] }
```

- Semua fungsi mengembalikan `Cart` baru (immutable), tidak memutasi argumen; `createCart()` mengembalikan `Map` kosong.
- `item` yang disimpan adalah objek dari `/api/menu` (`{ id, name, price, available }`); `toPayload` hanya mengirim `menuId` dan `qty` (server menghitung harga).
- `add` untuk `item.available === false` mengembalikan cart yang sama.

### `public/client/render.js` tambahan

```js
export function cartPanel(cart, { customer, note, error }) -> string
// error = { code, target: 'customer'|'items'|'note'|'submit', message } | null
export function cartBar(cart) -> string          // bilah bawah 390px: '{n} item · Rp xx'
export function sentPanel(order) -> string
```

- `cartPanel` mengembalikan `<form id="order-form">` dengan: daftar baris (`.cart__row`), total (`.cart__total`), field `#customer` (`name="customer"`, `autocomplete="name"`, `maxlength="60"`), textarea `#note` (`maxlength="200"`, `rows="2"`), pesan error bila ada, dan tombol submit `Kirim pesanan` (`type="submit"`, `disabled` bila `cart.size === 0 || customer.trim() === ''`). Setiap baris memuat `data-qty-down="<id>"`, `data-qty-up="<id>"`, `data-remove="<id>"` dan `aria-label` per tombol.
- Pesan error ditempatkan sesuai `error.target`: `customer` di bawah `#customer`, `items` di atas daftar baris, `note` di bawah `#note`, `submit` di atas tombol; selalu `role="alert"` dan kelas `.cart__error`.
- `sentPanel(order)` memuat cap `Baru`, `Pesanan #3 terkirim`, nama, `<ul>` item `2 × Kopi Susu Gula Aren`, total, dan tombol `Pesanan baru` (`data-action="new-order"`). Panel terkirim dan panel keranjang berada dalam wadah `#cart-panel` yang ber-`aria-live="polite"`.
- Semua nilai dari server di-escape.

### `public/app.js` — alur

1. Status modul: `let cart = createCart(); let customer = ''; let note = ''; let sending = false; let lastOrder = null;`
2. Render ulang panel pada setiap perubahan (`renderCart()` mengganti `#cart-panel` dengan `cartPanel(...)` / `sentPanel(...)` dan memperbarui `#cart-bar`), lalu memasang ulang listener.
3. Delegasi klik pada `document`:
   - `[data-add]` → cari item di peta menu, `cart = add(cart, item)`, render.
   - `[data-qty-up]`/`[data-qty-down]` → `setQty(cart, id, qty ± 1)`.
   - `[data-remove]` → `remove`.
   - `[data-action="new-order"]` → `cart = clear(); customer = ''; note = ''; lastOrder = null; render`.
   - `[data-action="toggle-cart"]` → toggle kelas `is-open` pada `.cart` (mobile).
4. `input` delegasi pada `#cart-panel` untuk `#customer` dan `#note` menyimpan nilai ke variabel dan memperbarui status `disabled` tombol tanpa re-render seluruh panel (agar fokus tidak hilang).
5. Submit (`submit` pada `form#order-form`, `preventDefault`): set `sending`, render, `fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ customer: customer.trim(), items: toPayload(cart).items, note: note.trim() }) })`.
   - `201` → `lastOrder = body.order; cart = clear(); customer=''; note='';` render (panel terkirim). Fokus dipindah ke `[data-action="new-order"]`.
   - `400` → `error = body.error`; petakan berdasarkan `code`: `INVALID_CUSTOMER` → field nama; `INVALID_ITEMS`/`INVALID_MENU_ID`/`INVALID_QTY`/`MENU_NOT_FOUND`/`ITEM_UNAVAILABLE` → daftar item; `INVALID_NOTE` → textarea; lainnya → atas tombol. `sending = false`; render; fokus ke field yang error bila ada.
   - Jaringan gagal (`TypeError`) → `error = { code: 'NETWORK', message: 'Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.' }`.
6. Setelah sukses, bila ada `window` (browser), tidak perlu memuat ulang ringkasan di plan ini (plan 08 yang menyegarkan strip lewat polling/aksi).

### Markup `public/index.html` (perubahan plan 06)

Ganti kerangka `<aside class="cart" aria-label="Keranjang">` dengan:

```html
<aside class="cart" id="cart-panel" aria-label="Keranjang"></aside>
<button class="cart-bar" id="cart-bar" type="button" data-action="toggle-cart" hidden></button>
```

`app.js` mengisi keduanya; `#cart-bar` hanya tampil di bawah 960px (CSS `display:none` di desktop, `display:flex` di mobile); `app.js` menghapus atribut `hidden` pada bilah saat `cart.size > 0` dan menambahkannya kembali saat keranjang kosong atau panel sedang terbuka.

### CSS

- `.cart__total{font-size:2rem;font-weight:500;font-variant-numeric:tabular-nums}`.
- `.cart__row{display:grid;grid-template-columns:1fr auto;gap:var(--space-2);padding:var(--space-3) 0;border-bottom:1px dashed var(--line)}`.
- Stepper: dua tombol 44×44 dengan border 1px `--border`, radius 4px, background paper; jumlah tabular di tengah; `min-width:44px`.
- `.cart__error{color:var(--stamp-vermilion);font-size:.875rem;margin:var(--space-1) 0 0}`.
- Mobile (`max-width:959px`): `.cart` menjadi panel `position:fixed;inset:auto 0 0 0;max-height:85vh;overflow:auto;border-radius:var(--radius-lg) var(--radius-lg) 0 0;transform:translateY(100%);transition:transform 160ms ease-out` dengan `.cart.is-open{transform:none}`; `.cart-bar{display:flex;position:fixed;bottom:0;...;padding-bottom:env(safe-area-inset-bottom)}`. Jangan sembunyikan tombol kirim; tombol selalu di dalam panel.
- `prefers-reduced-motion`: `transition:none`.

### Test boundary

`tests/client-cart.test.js` mengimpor `public/client/cart.js` dan memakai objek item literal `{ id, name, price, available }`; `tests/client-cart-render.test.js` mengimpor `cartPanel`/`cartBar`/`sentPanel` dan memeriksa string. Tidak ada DOM di tes (browser tidak tersedia); alur DOM dibuktikan lewat `detect` dan pembacaan kode.

## Steps

### Step 1: `public/client/cart.js`

- **Files:** create `public/client/cart.js`, `public/client/cart.d.ts`, `tests/client-cart.test.js`.
- **Change:** fungsi murni sesuai `## Design`.
- **Test first:** `tests/client-cart.test.js` — `menambah item menaikkan jumlah dan total` (2×24000 + 1×20000 = 68000), `batas 20` (add 20 kali lalu sekali lagi tetap 20), `setQty 0 menghapus`, `setQty 25 dijepit 20`, `remove`, `toPayload hanya menuId dan qty`, `add item habis diabaikan`.
- **Done when:** `npm test` lulus.

### Step 2: `cartPanel`, `cartBar`, `sentPanel`

- **Files:** modify `public/client/render.js`, `public/client/render.d.ts`; create `tests/client-cart-render.test.js`.
- **Change:** tiga fungsi sesuai `## Design`.
- **Test first:** `tests/client-cart-render.test.js` — `cartPanel kosong memberi tombol kirim disabled`, `cartPanel berisi menampilkan total dan stepper`, `error tampil dengan role alert`, `sentPanel memuat nomor, total, dan Pesanan baru`, `nama berbahaya di-escape`.
- **Done when:** `npm test` lulus.

### Step 3: `index.html`, CSS, dan alur di `app.js`

- **Files:** modify `public/index.html`, `public/styles.css`, `public/app.js`.
- **Change:** markup panel dan bilah, gaya, alur submit/error sesuai `## Design`. Panel 390px punya tombol tutup `Tutup keranjang` (`data-action="close-cart"`) di kepala panel; `data-action="toggle-cart"` membuka panel, `close-cart` menutupnya.
- **Test first:** none (DOM).
- **Done when:** `npm run typecheck` keluar 0 (`app.js` tidak diperiksa tipe, tapi `render.js`/`cart.js` lewat `.d.ts`); `impeccable detect public/index.html public/styles.css` keluar 0.

### Step 4: Bukti manual

- **Files:** none.
- **Change:** tidak ada.
- **Test first:** none.
- **Done when:** `npm start`, buka `/`, tambah dua item, isi nama, kirim lewat `curl` tidak berlaku (butuh browser); gunakan `POST` API langsung untuk memastikan kontrak, dan baca `app.js` untuk jalur UI. Catat di laporan bahwa verifikasi DOM perlu browser, dan `detect` adalah gerbang mekanis yang dijalankan.

## Files

May touch:
- `public/index.html`, `public/styles.css`, `public/app.js`, `public/client/render.js`, `public/client/render.d.ts`
- `public/client/cart.js`, `public/client/cart.d.ts`
- `tests/client-cart.test.js`, `tests/client-cart-render.test.js`, `tests/client-render.test.js`
- `package.json` hanya bila skrip tes perlu diubah (tidak diharapkan)

Must not touch:
- `public/barista.html`, `public/icons.js`, `public/format.js`
- `src/**` (kontrak API sudah cukup; bila API kurang, plan ini `blocked`)
- `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **Klik `+` sampai 20:** berhenti di 20; tombol `+` `disabled` pada 20 dan `−` pada 1 menghapus (bukan menonaktifkan).
- **Item habis dari server saat keranjang sudah berisi:** POST → `ITEM_UNAVAILABLE`; pesan tampil di daftar item, keranjang tetap; kasir menghapus baris itu dan mencoba lagi.
- **Nama 61 karakter:** `maxlength` mencegah di UI; bila tetap terkirim, server menolak; pesan di field nama.
- **Double submit:** `sending` menonaktifkan tombol dan mencegah handler kedua.
- **Respons non-JSON (proxy error):** `res.json()` gagal → perlakukan sebagai jaringan, pesan generik.
- **`note` kosong:** dikirim `''` (server menerima).
- **Keranjang kosong setelah `Pesanan baru`:** fokus ke field nama (bukan tombol kirim yang disabled); `#cart-panel` ber-`aria-live="polite"` mengumumkan "Pesanan #3 terkirim".
- **390px panel penuh terbuka saat keyboard muncul:** panel `max-height:85vh` dan `overflow:auto`; tombol kirim tetap dapat dicapai.

## Decisions

- **Harga dikirim tanpa harga di payload** — server menghitung total (plan 04); keranjang hanya menyimpan `menuId` + `qty` saat mengirim.
- **Cart immutable, fungsi murni** — bisa diuji tanpa DOM, satu sumber kebenaran menghitung total.
- **Konfirmasi sebagai panel pengganti keranjang** (User, sesi ini: "Panel terkirim") — bukan toast, bukan cetak.
- **Error dipetakan ke field** — pesan server dipakai langsung (plan 04 menjamin bahasa dan isi), sehingga tidak ada pesan ganda di klien.
- **Bilah bawah 390px + panel** — mempertahankan pola dari LE-PLAN/DESIGN.md (Layout) dan jawaban "rapi di HP 390px".

## Risks

- **Re-render menghapus fokus input:** karena itu input nama/catatan tidak memicu render ulang penuh; hanya `disabled` tombol diperbarui. Bila tetap render, simpan seleksi dan kembalikan fokus.
- **`detect` tidak menangkap alur JS:** gerbang mekanis hanya HTML/CSS. Jalur DOM diuji dengan pembacaan kode; bila nanti ada Chrome, tambahkan skrip manual (di luar plan).
- **Cart di `Map` diimpor lintas modul dengan `tsx`:** `.d.ts` harus mencocokkan ekspor persis; `npm run typecheck` menangkap ketidakcocokan.
- **`detect` berjalan pada HTML statis** dan tidak melihat panel yang dihasilkan JS; karena itu `cartPanel` ditulis dengan elemen semi-statis dan diuji lewat string, bukan disisipkan ke `index.html` saat build (tidak ada build). Jangan mengandalkan `detect` untuk menemukan masalah yang hanya muncul setelah render.

## Verify

- `npm test` — keluar 0, `fail 0`, tes `client-cart` dan `client-cart-render` lulus.
- `npm run typecheck` — keluar 0.
- `/opt/le-skills/vendor/impeccable/scripts/impeccable detect public/index.html public/styles.css` — keluar 0. `techgate.mjs` dan `shoot.mjs` tidak dijalankan: keduanya butuh Chrome/Chromium yang tidak ada di sandbox; dicatat, bukan dilewati diam-diam.

## Done

Kedelapan kriteria terpenuhi, ketiga `verify` keluar 0, `src/**` tidak berubah, dan panel terkirim menampilkan nomor harian dari respons server.

## Design contract

Mode: **Operate**. Read `LE-PLAN/DESIGN.md` and `/opt/le-skills/vendor/impeccable/reference/craft-floor.md` before any UI edit.

Tokens from `LE-PLAN/DESIGN.md`: paper `#FCFAF5`, ground `#E2D5BC`, ink `#231A12`, ink-soft `#574430`, border `#7A6249`, line `#D8C9B2`, stamp-vermilion `#A83B1C`; Figure 2rem/500 tabular for the total; Small 0.875rem for error messages; button 44px minimum (48px for the send button), radius 4px; inputs paper with 1px border, 16px text; dashed 1px rules for ticket-like separators; no shadows except the fixed mobile bar's top edge.

Targeted gates: `impeccable detect public/index.html public/styles.css` — exit 0. `techgate.mjs`/`shoot.mjs` are not run (no Chrome in the sandbox); recorded in `## Verify`.
