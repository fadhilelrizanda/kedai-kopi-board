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

## Context

- `public/barista.html` (plan 06): `data-page="barista"`, header, strip ringkasan, `<main class="board" id="board">` dengan empat `<section class="board__col" data-status="...">` dan `.board__list` kosong; plan ini mengisi `.board__list` dan menghitung `.count`.
- `public/client/render.js` (plan 06): `escapeHtml`, `summary`; pola string murni. `public/format.js`: `formatRupiah`.
- `public/app.js` (plan 06): `init` berdasarkan `data-page`; segmen `barista` saat ini menjalankan `startBoardStub()` yang hanya menghitung `.count`; plan ini menggantinya dengan `startBoard()`.
- `public/styles.css` (plan 06): `.board`, `.board__col`, `.board__head`, `.count`, media query 700px flex+snap; token `:root`.
- `GET /api/orders` → `{ orders: OrderView[] }` urut `daily_number` naik, semua status hari ini. `OrderView` = `{ id, dailyNumber, customer, note, status, total, createdAt, items: [{ menuId, name, price, qty }] }` (plan 04).
- `PATCH /api/orders/:id/status` `{ status }`; sukses `200 { order }`; `409 INVALID_TRANSITION`, `404 ORDER_NOT_FOUND`, `400 INVALID_STATUS`; pesan `{ error: { code, message } }` (plan 04).
- `LE-PLAN/DESIGN.md` — komponen Ticket (signature), Stamps (vermilion BARU, brass DISEDUH, green SIAP, ink-mute DIAMBIL), Figure, Layout barista 1440/390; dibaca sebelum edit UI.
- `GLOSSARY.md`: `Tiket`, `Papan barista`, `Status pesanan`, `Nomor harian`.
- User: polling 5 detik (Q3), maju satu langkah (Q7), kolom bisa digeser di 390px (Q10), pesanan diambil tetap tampil hari ini (Q11), tombol di kartu (sesi ini), tanpa login (Q5).

## Design

### `public/client/board.js` (murni)

```js
export const STATUSES = ['baru', 'diseduh', 'siap', 'diambil'];
export const NEXT_STATUS = { baru: 'diseduh', diseduh: 'siap', siap: 'diambil', diambil: null };
export const ACTION_LABEL = { baru: 'Mulai seduh', diseduh: 'Tandai siap', siap: 'Sudah diambil', diambil: null };
export const STATUS_LABEL = { baru: 'Baru', diseduh: 'Diseduh', siap: 'Siap', diambil: 'Diambil' };
export function groupOrders(orders) -> { baru: [], diseduh: [], siap: [], diambil: [] }  // tiap array urut dailyNumber naik
export function statusStamp(status) -> string      // <span class="stamp stamp--baru">Baru</span>
export function ticketHtml(order, { error = '', pending = false } = {}) -> string
export function columnHtml(status, orders, meta) -> string   // meta = { [id]: { error, pending } }
export function boardHtml(orders, meta) -> string            // empat kolom; dipakai tes
export function boardSignature(orders, meta) -> string       // id:status yang diurutkan, untuk deteksi perubahan
```

- `groupOrders` mengabaikan status tak dikenal (tidak mungkin dari server) dan mengembalikan array kosong untuk status tanpa tiket.
- `columnHtml(status, orders, meta)` di mana `meta` adalah **objek** `{ [id: string]: { error?: string, pending?: boolean } }`; `app.js` menyimpan `const meta = new Map()` dan mengubahnya dengan `Object.fromEntries(meta)` sebelum memanggil fungsi render. Tidak ada `metaObject` lain.
- `ticketHtml`:

```html
<article class="ticket" data-order-id="12" data-status="baru">
  <div class="ticket__top"><span class="ticket__num">#12</span><span class="stamp stamp--baru">Baru</span></div>
  <p class="ticket__who">Rani</p>
  <ul class="ticket__items"><li><span class="qty">2 ×</span> Kopi Susu Gula Aren</li></ul>
  <p class="ticket__note">“tanpa gula”</p>
  <p class="ticket__error" role="alert">…pesan…</p>
  <button class="btn btn--advance" type="button" data-advance="12" data-next="diseduh" …disabled>Mulai seduh</button>
</article>
```

  Tiket `diambil`: tanpa tombol dan tanpa `.ticket__note` kosong.
- `statusStamp` memakai kelas `stamp--baru|diseduh|siap|diambil`; warna per kelas di CSS.
- Nama, catatan, dan pesan di-escape.

### `public/app.js` — `startBoard()`

1. `let orders = []; const meta = new Map(); let lastSig = ''; let inflight = null;`
2. `async function refresh({ force = false } = {})`: bila `inflight` ada dan `!force`, kembalikan `inflight`; bila `force`, tunggu `inflight` selesai (`await inflight.catch(() => {})`) lalu mulai permintaan baru. `fetch('/api/orders', { cache: 'no-store' })`; pada `200` set `orders = body.orders`; hitung `sig = boardSignature(orders, Object.fromEntries(meta))`; bila `sig !== lastSig` ganti `innerHTML` dari tiap `[data-status] .board__list` dengan `columnHtml(...)` dan perbarui `.count`; `lastSig = sig`. Pada gagal: set pesan di `.board` (`<p class="board__error" role="alert">Papan gagal diperbarui. Mencoba lagi…</p>`), jangan hapus tiket yang ada.
3. `setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 5000)`; juga `document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); })` untuk refresh saat tab kembali terlihat.
4. Delegasi klik pada `#board` untuk `[data-advance]`:
   - `const id = Number(btn.dataset.advance); const next = btn.dataset.next;`
   - set `meta[id] = { pending: true }`, render tiket itu (atau seluruh papan), lalu `fetch('/api/orders/'+id+'/status', { method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify({ status: next }) })`.
   - `200` → hapus meta, `refresh({ force: true })` segera. `404` → `meta[id] = { error: 'Pesanan tidak ditemukan lagi.' }`, render, lalu `refresh({ force: true })`.
   - `409` → `meta[id] = { error: 'Pesanan sudah berubah. Papan akan disegarkan.' }`, render, `refresh({ force: true })` setelah 400 ms.
   - lain/gagal → `meta[id] = { error: 'Gagal memajukan pesanan. Coba lagi.' }`, render.
5. Render satu tiket saat `pending` tanpa mengganti seluruh papan: ganti `article[data-order-id]` dengan `ticketHtml` yang baru (fokus boleh hilang karena aksi tombol sudah memicu perubahan).
6. `boardSignature(orders, meta)` = `orders.map(o => `${o.id}:${o.status}`).join('|')` + `'|' + ' + `Object.keys(meta).sort().map(k => `${k}:${meta[k].pending ? 1 : 0}${meta[k].error ? 'e' : ''}`).join(',')`. Ini mencegah render ulang saat polling tidak menemukan perubahan; format ini diuji deterministik.
7. Jangan menghentikan interval saat pindah halaman (aplikasi dua halaman penuh, bukan SPA).

### CSS tambahan

- `.ticket{position:relative;background:var(--paper);border:1px solid var(--border);border-radius:var(--radius-md);padding:var(--space-3) var(--space-3) var(--space-2);margin-bottom:var(--space-3)}` dan `.ticket::before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:var(--stamp-brass);border-radius:var(--radius-md) var(--radius-md) 0 0}` (klip kuningan, sesuai LE-PLAN/DESIGN.md).
- `.ticket__num{font-family:var(--font-body);font-size:1.25rem;font-weight:600;font-variant-numeric:tabular-nums}` — memakai Title 1.25rem yang sudah ada di LE-PLAN/DESIGN.md; nomor tetap besar karena tiket sempit, tanpa menambah ukuran di luar ramp.
- `.ticket__items{margin:var(--space-2) 0;padding-left:var(--space-4);font-size:1rem}`; `.qty{font-variant-numeric:tabular-nums;color:var(--ink-soft)}`.
- `.ticket__who{margin:0;font-family:var(--font-display);font-size:1.25rem;font-weight:600}` (Title).
- `.ticket__note{color:var(--ink-soft);font-size:.875rem;margin:0 0 var(--space-2);font-style:italic}`.
- `.ticket__error{color:var(--stamp-vermilion);font-size:.875rem;margin:0 0 var(--space-2)}`.
- Tombol pending menampilkan label `Memajukan…` (menggantikan label aksi) dan `disabled`; label disisipkan oleh `ticketHtml` dari `meta[id].pending`.
- `.btn--advance{width:100%;min-height:44px;border:1px solid var(--rail);background:var(--paper);color:var(--ink);border-radius:var(--radius-md);font:500 1rem var(--font-body)}`; hover `background:#F4ECDD`; `:disabled` warna `--ink-mute` dan border putus-putus.
- `.board__col{min-width:0}` dan di ≤700px `.board__col{min-width:calc(100vw - 32px)}` (sudah ada; tegaskan), `.board__list{min-height:120px}` agar kolom kosong tetap terlihat; `.board__head{position:sticky;top:0;background:var(--ground);z-index:1;padding-block:var(--space-2)}` agar judul kolom tetap terlihat saat kolom digulir di 390px.
- Kolom kosong: `groupOrders` memberi array kosong dan `columnHtml` mengembalikan `<p class="board__empty">Tidak ada tiket</p>`; `.board__empty{color:var(--ink-mute);font-size:.875rem;padding:var(--space-3) 0}`. Fungsi bernama `boardColumnEmpty(status)` didefinisikan di `board.js` dan dipakai `columnHtml`, agar plan 09 dapat memakai teks yang sama tanpa mengubah file ini.

### Test boundary

`tests/client-board.test.js` mengimpor `public/client/board.js` dan memakai objek order literal (`{ id, dailyNumber, customer, note, status, total, items }`). Tidak ada DOM; `boardSignature` menguji deteksi perubahan. `detect` dijalankan pada `barista.html` + `styles.css` (markup statis tidak berubah banyak; tiket dihasilkan JS dan tidak dapat diperiksa `detect`, jadi struktur tiket diuji string).

## Steps

### Step 1: `public/client/board.js` dan tes

- **Files:** create `public/client/board.js`, `public/client/board.d.ts`, `tests/client-board.test.js`.
- **Change:** konstanta, `groupOrders`, `statusStamp`, `ticketHtml`, `columnHtml`, `boardHtml`, `boardSignature`.
- **Test first:** `tests/client-board.test.js` — `groupOrders memisahkan status` (tiga order di tiga status → array yang tepat, urut nomor), `groupOrders kosong`, `ticketHtml memakai label aksi per status` (baru/diseduh/siap/`diambil` tanpa tombol), `ticketHtml menampilkan catatan dalam kutip`, `ticketHtml meng-escape nama`, `boardSignature berubah saat status berubah` dan tetap saat objek order baru dengan id/status sama.
- **Done when:** `npm test` lulus dan `npm run typecheck` keluar 0.

### Step 2: `startBoard` di `app.js` dan CSS papan

- **Files:** modify `public/app.js`, `public/styles.css`.
- **Change:** alur polling, delegasi, render; gaya tiket/kolom.
- **Test first:** none (DOM); Step 3 memeriksa `detect` dan jalur statis.
- **Done when:** `impeccable detect public/barista.html public/styles.css` keluar 0; `npm run typecheck` keluar 0.

### Step 3: Bukti HTTP dan perilaku

- **Files:** none.
- **Change:** tidak ada.
- **Test first:** none.
- **Done when:** `npm start`; `POST /api/orders` dua kali, `PATCH` satu; `GET /api/orders` menunjukkan status berubah; `curl` terhadap endpoint status tidak mengubah `public/app.js`. Catat bahwa verifikasi render/polling di browser tidak dapat dilakukan di sandbox (tidak ada Chrome); `detect` dan tes modul murni adalah bukti mekanis.

## Files

May touch:
- `public/client/board.js`, `public/client/board.d.ts`
- `public/app.js`, `public/styles.css`, `public/barista.html` (hanya bila perlu menambah `id`/kelas wadah)
- `tests/client-board.test.js`

Must not touch:
- `public/index.html`, `public/client/cart.js`, `public/client/render.js`, `public/format.js`, `public/icons.js`
- `src/**` (kontrak API sudah cukup)
- `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **Tidak ada pesanan:** empat kolom menampilkan `Tidak ada tiket` dan `.count` `0`; papan tidak error.
- **Pesanan baru muncul saat polling:** muncul di kolom `Baru`; signature berubah; tidak mengganggu posisi geser karena hanya `.board__list` yang diganti (bukan `.board`).
- **Dua barista menekan tombol bersamaan:** satu `200`, satu `409`; yang `409` melihat pesan dan papan disegarkan ke status terbaru.
- **Pesanan berubah hari (lewat tengah malam) saat papan terbuka:** `GET` mengembalikan daftar hari baru; kolom kosong lagi.
- **Fokus keyboard pada tombol yang tiketnya hilang setelah polling:** fokus jatuh ke `body`; tidak crash. Tidak ada janji mempertahankan fokus lintas perubahan tiket; janji di kriteria 5 hanya bahwa pembaruan yang tidak mengubah data tidak menyentuh DOM.
- **PATCH sukses tetapi refresh gagal:** tiket tetap di kolom lama sampai refresh berikutnya; meta error tidak ditampilkan (pesan jaringan hanya untuk PATCH). Toleran.
- **Tab tersembunyi lama:** interval tetap berjalan tapi tidak memanggil `fetch`; saat terlihat, refresh segera.
- **Nomor harian dari hari berbeda** (tidak mungkin di daftar): tidak ada penanganan khusus.

## Decisions

- **Polling 5 detik saat tab terlihat** (User Q3) — tanpa WebSocket/SSE; `visibilityState` mencegah beban saat tab latar.
- **Satu tombol maju di tiket** (User, sesi ini: "Tombol di kartu") — tanpa drag, tanpa dialog.
- **`boardSignature` mencegah render ulang** — menjaga posisi baca dan mencegah kedip; lebih penting daripada animasi masuk tiket. Satu signature per seluruh papan (bukan per kolom) karena setiap perubahan status mengubah dua kolom sekaligus.
- **Tanpa animasi masuk tiket pada polling** — LE-PLAN/DESIGN.md melarang entrance di setiap poll.
- **Pesan `409` dipakai dari server bila ada; teks tetap lokal** — kontrak plan 04 menjamin `error.message`; di sini teks lokal dipakai agar kalimat konsisten dengan aksi.
- **Kolom geser dengan snap di 390px** (User Q10) — setiap kolom selebar viewport minus 32px.
- **Nomor tiket memakai Title 1.25rem, bukan ukuran baru** — menghindari ukuran di luar ramp LE-PLAN/DESIGN.md dan temuan `design-system-font-size`.

## Risks

- **Interval ganda** bila `startBoard` dipanggil dua kali (mis. `DOMContentLoaded` dan modul dieksekusi ulang): pasang penjaga `let started = false`.
- **`innerHTML` pada `.board__list` menghapus fokus** saat data berubah; diterima karena data memang berubah; pastikan signature mencegah penggantian saat data sama.
- **`detect` hanya melihat markup statis**; tiket hasil JS tidak diperiksa. Uji string menutup struktur dan escape.
- **Ukuran font di luar ramp:** pakai `--type-title`; bila menambah ukuran, perbarui LE-PLAN/DESIGN.md di plan ini (bukan menyimpang diam-diam).
- **Papan 1440 dengan 30 tiket:** kolom tinggi; halaman menggulir biasa. Tidak ada virtualisasi (tidak diperlukan).
- **Plan 09 memindahkan status gagal ke `#board-status`:** plan 08 menulis `.board__error` di dalam `.board`; plan 09 menggantinya dengan wadah `aria-live`. Tidak ada duplikasi: plan 09 menghapus `.board__error` dan memakai `#board-status` untuk keduanya.

## Verify

- `npm test` — keluar 0, `fail 0`, tes `client-board` lulus.
- `npm run typecheck` — keluar 0.
- `/opt/le-skills/vendor/impeccable/scripts/impeccable detect public/barista.html public/styles.css` — keluar 0. `techgate.mjs`/`shoot.mjs` tidak dijalankan: butuh Chrome/Chromium yang tidak tersedia; dicatat.

## Done

Kedelapan kriteria terpenuhi, ketiga `verify` keluar 0, `LE-PLAN/DESIGN.md` dibaca sebelum edit UI, dan tidak ada berkas di `Must not touch` berubah.

## Design contract

Mode: **Operate**. Read `LE-PLAN/DESIGN.md` and `/opt/le-skills/vendor/impeccable/reference/craft-floor.md` before any UI edit.

Tokens from `LE-PLAN/DESIGN.md`: the Ticket signature component (brass clip, paper, 4px radius, 1px border, no shadow), stamps per status (vermilion BARU, brass DISEDUH, green SIAP, ink-mute DIAMBIL, 1.5px border, -3deg, 0.75rem/700/0.12em), Title 1.25rem for the ticket number and name, Small 0.875rem for note and error, primary/secondary button rules (44px), paper `#FCFAF5` on ground `#E2D5BC`, line `#D8C9B2` for dashed separators.

Targeted gates: `impeccable detect public/barista.html public/styles.css` — exit 0. `techgate.mjs`/`shoot.mjs` are not run (no Chrome in the sandbox); recorded in `## Verify`.
