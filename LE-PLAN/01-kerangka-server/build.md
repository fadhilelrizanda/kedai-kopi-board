---
id: 1
title: 'Kerangka server: konfigurasi, SQLite, health, satu perintah'
verify:
  - npm test
  - npm run typecheck
---

## Goal

Repository kosong menjadi aplikasi Node.js 22 + TypeScript yang bisa dijalankan dengan `npm install` lalu `npm start` pada `PORT` (default 3000), membuka koneksi SQLite, dan menjawab `GET /api/health` dengan `200` dan `{ "ok": true }`. Belum ada menu atau pesanan; ini fondasi yang membuat setiap plan berikutnya bisa menambah satu irisan vertikal dan tetap hijau.

## Scope

- In: `package.json` dengan skrip `start`, `dev`, `test`, `typecheck`; `tsconfig.json`; `.gitignore`; `src/server.ts`, `src/app.ts`, `src/db.ts` (koneksi + migrasi skema awal `menu_items`, `orders`, `order_items`), `scripts/copy-fonts.mjs` (postinstall), `public/` dengan `fonts/` hasil salin; tes `tests/health.test.ts`; `tests/helpers.ts` (server di port acak + `fetch`); README berisi cara menjalankan.
- Out: isi menu seed, endpoint lain, halaman UI, pengaturan waktu/tik, CORS, autentikasi, Docker.

## Acceptance criteria

1. [ ] `npm install` selesai tanpa langkah manual dan menghasilkan `public/fonts/fraunces-latin-600-normal.woff2` serta `public/fonts/dm-sans-latin-400-normal.woff2`.
2. [ ] `npm start` dengan `PORT=3456` menjawab `GET /api/health` `200` `{"ok":true}` dan menulis log satu baris berisi port.
3. [ ] `src/db.ts` mengekspor `openDatabase(file: string): Db` dan `migrate(db: Db): void`; keduanya membuat ketiga tabel (`menu_items`, `orders`, `order_items`) bila belum ada, dan `migrate` dapat dipanggil berulang kali tanpa error.
4. [ ] `src/app.ts` mengekspor `createApp(deps: AppDeps): express.Express` dengan `AppDeps` berisi `{ db: Db; now?: () => Date }` (`Db` = tipe dari `src/db.ts`); `src/server.ts` adalah satu-satunya tempat yang membaca `process.env.PORT`.
5. [ ] `npm test` lulus dengan tes `health` yang memakai server di port acak, dan `npm run typecheck` (tsc 5.9, `strict`) keluar 0.
6. [ ] `package.json` memakai `better-sqlite3` dan `node:test` dengan `tsx`; tidak ada Vite, bundler, atau langkah build.
7. [ ] README memuat perintah menjalankan (`npm install`, `npm start`), variabel `PORT`, dan cara menjalankan tes.

## Context

Repo hanya berisi `README.md` (`# kedai-kopi-board`) sebelum plan ini; tidak ada kode, lockfile, CI, atau tes sebelumnya. Karena itu setiap path di bawah dibuat oleh plan ini.

- `docs/adr/0001-frontend-tanpa-build.md`: frontend adalah HTML/CSS/ES module di `public/`, tanpa Vite; karena itu `public/cart.js` kelak diuji lewat `node:test` dan dititipi deklarasi `.d.ts`.
- `docs/adr/0002-better-sqlite3.md`: SQLite lewat `better-sqlite3`, bukan `node:sqlite`.
- `docs/adr/0003-hari-jakarta.md`: hari dan nomor harian memakai `Asia/Jakarta`; kolom `orders.order_date` dan `orders.daily_number` lahir di sini.
- `GLOSSARY.md`: `Pesanan`, `Nomor harian`, `Status pesanan`, `Item menu`, `Ketersediaan`, `Hari ini`.

Fakta sandbox yang sudah diverifikasi (dipakai sebagai dasar versi):

- Node v26.14.0, npm 11.21.3, python3 3.12.3 tersedia.
- `npm install better-sqlite3@12` pada direktori bersih meninggalkan `node_modules/better-sqlite3/build/Release/better_sqlite3.node` dan modul langsung bisa dibuka; `prebuild-install` bekerja, `g++`/`make` tersedia sebagai cadangan.
- `typescript@7.0.2` yang dipilih npm sebagai `latest` menolak `@types/better-sqlite3` (TS7016); `typescript@5.9.3` bekerja dengan `@types/better-sqlite3`. Pakai `"typescript": "5.9.3"` (tanpa `^`).
- `node --import tsx --test tests/*.test.ts` (Node 22+; di sandbox Node 26) menemukan dan menjalankan tes `.ts`.
- `@fontsource/fraunces` dan `@fontsource/dm-sans` menyediakan berkas `files/fraunces-latin-600-normal.woff2` dan `files/dm-sans-latin-400-normal.woff2`, dan `require.resolve('@fontsource/fraunces/files/fraunces-latin-600-normal.woff2')` dapat dipakai dari `scripts/copy-fonts.mjs` (`createRequire`).
- Tidak ada Chrome/Chromium di sandbox, jadi tidak ada perintah browser di `verify`.

## Design

### Module `src/db.ts`

```ts
import Database from 'better-sqlite3';
export type Db = Database.Database;
export function openDatabase(file: string): Db;
export function migrate(db: Db): void;
```

- `openDatabase(':memory:')` atau path berkas; menjalankan `PRAGMA journal_mode = WAL` hanya untuk berkas (bukan `:memory:`), `PRAGMA foreign_keys = ON`, lalu `migrate(db)`.
- `migrate` diekspor (dipakai tes idempotensi) dan idempoten: `CREATE TABLE IF NOT EXISTS` untuk ketiga tabel. Skema awal (dipakai plan berikutnya, jangan diubah bentuknya tanpa plan baru):

```sql
CREATE TABLE IF NOT EXISTS menu_items (
  id          INTEGER PRIMARY KEY,
  name        TEXT    NOT NULL UNIQUE,
  category    TEXT    NOT NULL CHECK (category IN ('kopi','non-kopi','makanan')),
  price       INTEGER NOT NULL CHECK (price > 0),          -- rupiah bulat
  available   INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0,1)),
  sort_order  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  daily_number INTEGER NOT NULL CHECK (daily_number > 0),
  order_date   TEXT    NOT NULL,                            -- YYYY-MM-DD Asia/Jakarta
  customer     TEXT    NOT NULL,
  note         TEXT    NOT NULL DEFAULT '',
  status       TEXT    NOT NULL DEFAULT 'baru'
                 CHECK (status IN ('baru','diseduh','siap','diambil')),
  total        INTEGER NOT NULL CHECK (total >= 0),
  created_at   TEXT    NOT NULL,                            -- ISO 8601 UTC
  updated_at   TEXT    NOT NULL,
  UNIQUE (order_date, daily_number)
);
CREATE TABLE IF NOT EXISTS order_items (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_id  INTEGER NOT NULL REFERENCES menu_items(id),
  name     TEXT    NOT NULL,          -- nama saat dipesan (snapshot)
  price    INTEGER NOT NULL,          -- harga saat dipesan (snapshot)
  qty      INTEGER NOT NULL CHECK (qty > 0)
);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);
```

- `openDatabase` tidak menyisipkan data apa pun; seed adalah tugas plan 02.

### Module `src/app.ts`

```ts
export interface AppDeps { db: Db; now?: () => Date }
export function createApp(deps: AppDeps): Express;
```

- `createApp` memasang `express.json({ limit: '64kb' })`, `express.static('public')`, rute `GET /api/health` (mengembalikan `{ ok: true }` dan `db.prepare('SELECT 1').get()` sebagai pemeriksaan koneksi), lalu `app.use('/api', (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint API tidak ditemukan.' } }))` (Express 5 tidak menerima wildcard `*` tanpa nama; `app.use` dengan prefiks menghindari pola wildcard), dan error handler JSON 500.
- `now` default `() => new Date()`; disimpan di `app.locals.now` agar plan berikutnya memakai jam yang sama.
- Tidak ada rute halaman di plan ini; `express.static('public')` hanya menyajikan `fonts/` sampai plan UI menambah `index.html`.
- `createApp` tidak memanggil `listen`; tes yang mengatur port.

### Module `src/server.ts`

Satu-satunya pembaca `process.env`: `PORT` (default `3000`) dan `DATABASE_FILE` (default `data/kedai.db`). Membuat folder induk berkas DB bila perlu, memanggil `openDatabase`, `createApp`, lalu `listen(port)` dan `console.log('Kedai Kopi Board berjalan di http://localhost:<port>')`. Menangani `SIGINT`/`SIGTERM` dengan `server.close()` dan `db.close()`.

### Test boundary

Tes memanggil `createApp` + `listen(0)` dan berbicara HTTP dengan `fetch`; tidak pernah menyentuh `app.locals` atau tabel langsung kecuali lewat seam yang direncanakan plan lain. Helper di `tests/helpers.ts`:

```ts
export interface TestServer { app: Express; db: Db; base: string; close(): Promise<void>; }
export async function startTestServer(opts?: { now?: () => Date; db?: Db }): Promise<TestServer>;
```

`startTestServer` memakai `opts.db` apa adanya bila diberikan (dan tidak menutupnya), jika tidak membuat `openDatabase(':memory:')`; lalu `createApp`, `listen(0)` di `127.0.0.1`, dan `base` berisi `http://127.0.0.1:<port>`.

### Seam yang diuji

| Seam | Menangkap | Tidak menangkap |
|---|---|---|
| `GET /api/health` lewat HTTP | server hidup, router dan JSON benar | isi skema |
| `openDatabase(':memory:')` dipanggil dua kali | migrasi idempoten | kebenaran query domain |

## Steps

### Step 1: `package.json`, `tsconfig.json`, `.gitignore`, font postinstall

- **Files:** create `package.json`, `tsconfig.json`, `.gitignore`, `scripts/copy-fonts.mjs`.
- **Change:** `package.json` dengan `"type": "module"`, `"engines": { "node": ">=22" }`, dependencies persis: `express@^5.3.0`, `better-sqlite3@^12.11.1`, `@fontsource/fraunces@^5.3.0`, `@fontsource/dm-sans@^5.3.0`; devDependencies: `typescript@5.9.3`, `tsx@^4.23.15`, `@types/node@^26.6.11`, `@types/express@^5.0.6`, `@types/better-sqlite3@^7.6.13`. Skrip: `start: "tsx src/server.ts"`, `dev: "tsx watch src/server.ts"`, `test: "node --import tsx --test tests/*.test.ts"`, `typecheck: "tsc --noEmit"`, `postinstall: "node scripts/copy-fonts.mjs"`. `tsconfig.json`: `target ES2022`, `module NodeNext`, `moduleResolution NodeNext`, `strict`, `noUncheckedIndexedAccess`, `skipLibCheck`, `noEmit`, `types: ["node"]`, `include: ["src","tests"]`. `.gitignore` memuat `node_modules/`, `data/`, `dist/`, `.le/`, `LE-PLAN/*/reports/`, `.taste-skill/chrome*`, `.impeccable/*` lalu `!.impeccable/design.json` (pola `*` pada isi folder agar pengecualian bekerja), dan `public/fonts/*.woff2` (hasil salin, bukan sumber). `scripts/copy-fonts.mjs` menyalin empat berkas: `@fontsource/fraunces/files/fraunces-latin-600-normal.woff2`, `@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2`, `...-500-normal.woff2`, `...-700-normal.woff2` ke `public/fonts/`, membuat folder bila perlu, dan menulis log satu baris; idempoten.
- **Test first:** none (konfigurasi); dicek oleh Step 3 dan kriteria 1.
- **Done when:** `npm install` keluar 0 dan `ls public/fonts` menampilkan keempat berkas `woff2`; `npx tsc --version` mencetak `Version 5.9.3`.

### Step 2: `src/db.ts` dan tes migrasi

- **Files:** create `src/db.ts`, `tests/db.test.ts`.
- **Change:** tulis `openDatabase` dan `migrate` sesuai `## Design`.
- **Test first:** `tests/db.test.ts` dengan tes `migrasi membuat ketiga tabel` — `openDatabase(':memory:')`, lalu `db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()` mengandung `menu_items`, `orders`, `order_items`; tes `migrasi idempoten` — memanggil `migrate(db)` (diimpor dari `../src/db.js`) dua kali tidak melempar. Tes ini menegaskan nama tabel lewat koneksi publik `better-sqlite3`, bukan lewat fungsi internal.
- **Done when:** `npm test` lulus dengan dua tes itu.

### Step 3: `tests/helpers.ts`, `src/app.ts`, `src/server.ts`, tes health

- **Files:** create `tests/helpers.ts`, `src/app.ts`, `src/server.ts`, `tests/health.test.ts`; modify `README.md`.
- **Change:** `createApp` dengan `/api/health` sesuai `## Design`; `server.ts` sesuai `## Design`; README ditulis ulang: judul, kalimat satu baris manfaat, blok `npm install` / `npm start`, tabel variabel `PORT` dan `DATABASE_FILE`, perintah `npm test`, `npm run typecheck`, dan catatan bahwa aplikasi disajikan di alamat yang sama untuk kasir `/` dan papan `/barista` (rute halaman menyusul di plan UI; tulis apa adanya untuk plan ini: hanya `/api/health` yang ada).
- **Test first:** `tests/health.test.ts` dengan tes `GET /api/health mengembalikan ok` — `startTestServer()`, `fetch(base + '/api/health')` berstatus 200 dan body `{ ok: true }`; tes `rute api tak dikenal menjawab 404 JSON` — `GET /api/tidak-ada` berstatus 404 dan body punya `error.code === 'NOT_FOUND'`. Server ditutup di `finally`.
- **Done when:** `npm test` (tiga berkas tes) lulus dan `npm run typecheck` keluar 0.

### Step 4: Bukti `npm start`

- **Files:** none (verifikasi manual di dalam plan).
- **Change:** tidak ada.
- **Test first:** none.
- **Done when:** `PORT=3456 npm start` di latar belakang, `curl -sf localhost:3456/api/health` mencetak `{"ok":true}`, lalu proses dihentikan. Bila port 3456 terpakai, pakai `PORT=3457`.

## Files

May touch:
- `package.json`, `package-lock.json`, `tsconfig.json`, `.gitignore`, `README.md`
- `src/server.ts`, `src/app.ts`, `src/db.ts`
- `scripts/copy-fonts.mjs`
- `tests/helpers.ts`, `tests/health.test.ts`, `tests/db.test.ts`
- `public/fonts/*.woff2`

Must not touch:
- `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`
- `public/cart.js`, `public/*.html`, `public/*.css` (milik plan 06–10)

## Edge cases

- **`:memory:` dua kali:** setiap panggilan `openDatabase` adalah database baru; jangan berbagi state antar tes.
- **Folder DB belum ada:** `server.ts` membuat `path.dirname(DATABASE_FILE)` dengan `mkdirSync(..., { recursive: true })`.
- **`PORT` bukan angka atau di luar rentang:** biarkan `listen` melempar dan proses keluar dengan pesan Node; jangan menambah validasi di plan ini.
- **`npm install` kedua kali:** postinstall menimpa berkas font yang sama tanpa error.
- **Aset statis tidak ada:** sebelum plan UI, `GET /` jatuh ke handler default Express `Cannot GET /` (bukan JSON); hanya `/api/*` yang menjawab JSON 404. Itu benar untuk plan ini.
- **Error tak terduga di handler:** error handler JSON mengembalikan `500` `{ error: { code: 'INTERNAL', message: 'Terjadi kesalahan di server.' } }` dan mencatat `err` ke `console.error`.

## Decisions

- **Frontend tanpa build** — `docs/adr/0001-frontend-tanpa-build.md`; dipilih User lewat cakupan awal dan dipertahankan di sini.
- **SQLite lewat `better-sqlite3`** — `docs/adr/0002-better-sqlite3.md`; User memilih "File SQLite", sandbox membuktikan install bersih bekerja.
- **TypeScript 5.9.3 dikunci** — `7.0.2` (npm `latest` saat probe) tidak memuat tipe `@types/better-sqlite3`; versi dikunci supaya `npm install` di mesin lain menghasilkan perilaku sama.
- **`tsx` untuk menjalankan TS langsung** — syarat "satu perintah" tanpa langkah build; `start` menjalankan `tsx src/server.ts`, bukan `tsc && node dist`.
- **Jam disuntikkan (`AppDeps.now`)** — plan 03 membutuhkan "hari ini" yang bisa diuji tanpa mengubah jam sistem; seam ini dipasang sekarang agar tidak perlu refactor.
- **Skema awal ditaruh di plan infra** — ketiga tabel lahir sekaligus agar plan 02–04 tidak saling menunggu urutan migrasi; plan berikutnya hanya menambah query dan seed.

## Risks

- **Binary `better-sqlite3` gagal di mesin target** (Node tidak punya prebuild untuk versi itu). Tanda: `npm install` gagal di `prebuild-install`. Tangani dengan `node-gyp` (butuh g++/make/python3, sudah dicek ada di sandbox).
- **`tsx` menambah waktu mulai** (~200 ms). Bukan risiko bagi skala ini.
- **`express.static('public')` dianggap sudah "ada UI"** padahal baru font. Periksa daftar berkas saat review.

## Verify

- `npm test` — keluar 0, `ℹ fail 0`, minimal 4 tes lulus (2 db, 2 health). Bila jumlah tes berbeda karena penamaan, syaratnya tetap: `fail 0`.
- `npm run typecheck` — keluar 0 tanpa keluaran error.

## Done

Semua tujuh kriteria terpenuhi, kedua perintah `verify` keluar 0, `npm install` bersih menghasilkan font, `npm start` terbukti menjawab health, dan tidak ada berkas di `Must not touch` yang berubah.
