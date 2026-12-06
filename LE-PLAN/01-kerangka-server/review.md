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

## How to check

1. Hapus `node_modules/` dan `public/fonts/` di salinan kerja (`mktemp -d`), jalankan `npm install`, lalu `ls public/fonts`: kedua berkas yang disebut ada dan tidak ada langkah tambahan yang diminta. Baca `package.json` untuk memastikan `postinstall` ada.
2. Jalankan `PORT=3456 npm start` di latar belakang dari salinan bersih; `curl -si localhost:3456/api/health` menunjukkan `HTTP/1.1 200`, `content-type: application/json`, body `{"ok":true}`; log stdout memuat `3456`. Hentikan proses.
3. Jalankan `node --import tsx -e "import {openDatabase} from './src/db.ts'; const d=openDatabase(':memory:'); openDatabase(':memory:'); console.log(d.prepare(\"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name\").all().map(r=>r.name).join(','))"`; keluaran memuat `menu_items`, `order_items`, `orders` (plus `sqlite_sequence`).
4. Jalankan `npx tsc --noEmit` (keluar 0) dan `grep -rn "process.env.PORT" src/` → hanya `src/server.ts`. Tanda tangan `createApp`/`AppDeps` dapat dipastikan dari kompilasi tes yang memanggilnya dengan `{ db }`.
5. `npm test` dan `npm run typecheck` dari salinan bersih; keduanya keluar 0. `grep -n "listen(0)" tests/helpers.ts` ada; `npx tsc --version` mencetak `5.9.3`; `grep -n '"strict"' tsconfig.json` ada.
6. `grep -n "vite\|webpack\|rollup\|esbuild" package.json` kosong (kecuali `esbuild` sebagai dependensi transitif `tsx`, yang tidak boleh muncul di `package.json`); `package.json` memuat `better-sqlite3`, skrip `test` memakai `node --import tsx --test`.
7. Baca `README.md`: ada blok `npm install`, `npm start`, `PORT` (default 3000), `npm test`.

## Standards

- `docs/adr/0001-frontend-tanpa-build.md` (tanpa build step), `docs/adr/0002-better-sqlite3.md`, `docs/adr/0003-hari-jakarta.md` (kolom `order_date`/`daily_number` sudah ada).
- `GLOSSARY.md`: `Pesanan`, `Nomor harian`, `Status pesanan`.
- Keamanan: tidak ada secret di repo; `DATABASE_FILE` berasal dari env, bukan masukan pengguna; `express.json({ limit: '64kb' })` membatasi body; error handler tidak membocorkan stack ke klien.
- Mutu tes: tes berbicara lewat HTTP atau API publik modul, bukan lewat variabel internal; tidak ada mock `better-sqlite3` (pakai `:memory:`).

## Spec

Harus ada: tiga modul `src/`, helper tes, dua berkas tes, font tersalin, README yang menjalankan.

Tidak boleh ada: rute menu/pesanan/stats, seed, halaman HTML, dependensi UI, berkas `dist/`, perubahan `LE-PLAN/`, `GLOSSARY.md`, `docs/adr/`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`.

Permukaan regresi: belum ada perilaku lama; yang harus tetap: `npm test` dan `npm run typecheck` yang dipakai semua plan berikutnya.

## Probes

- Salinan bersih di `tmp=$(mktemp -d)`; `cp -r` isi repo tanpa `node_modules`; `npm install`; `ls public/fonts/*.woff2` → tiga atau empat berkas termasuk dua yang disebut kriteria 1.
- `PORT=3456 npm start &`, tunggu 2 detik, `curl -s -o /dev/null -w '%{http_code}' localhost:3456/api/health` → `200`; `curl -s localhost:3456/api/tidak-ada` → `{"error":{"code":"NOT_FOUND",...}}`; `kill %1`.
- `DATABASE_FILE=$(mktemp -d)/kedai.db PORT=3457 npm start &` → berkas DB muncul di folder itu setelah server mulai; hentikan.
- `node --import tsx -e "import {openDatabase} from './src/db.ts'; const a=openDatabase(':memory:'); const b=openDatabase(':memory:'); console.log(a.prepare(\"SELECT name FROM sqlite_master WHERE type='table'\").all(), b.prepare('SELECT 1 x').get())"` → dua hasil tanpa error dengan tiga nama tabel domain.
- Body JSON rusak ke `/api/health` tidak relevan (GET); probe `curl -s -X POST -H 'content-type: application/json' -d '{' localhost:3456/api/health` → `400` atau `404`, bukan crash.

## Read first

1. `src/db.ts` — tempat skema dan migrasi; kesalahan paling mahal (kolom salah, `CHECK` keliru) muncul di sini dan menyebar ke plan 02–04.
2. `src/app.ts` — seam utama semua plan berikutnya; pastikan dependensi disuntikkan, bukan dibuat di dalam.
3. `src/server.ts` — satu-satunya pembaca env; bocornya `process.env` ke modul lain menandakan seam rusak.
4. `tests/helpers.ts` dan `tests/health.test.ts` — apakah tes benar-benar lewat HTTP dan menutup server.
5. `package.json` — versi dikunci (TypeScript 5.9.3), tidak ada bundler.

## Severity

- **P0:** `verify` gagal; `npm install` butuh langkah manual; `npm start` tidak menjawab health; skema tidak membuat ketiga tabel; tes menutup server dengan cara yang menggantung proses.
- **P1:** kriteria tidak terpenuhi; `process.env` dibaca di luar `server.ts`; error handler membocorkan stack; README tanpa `PORT`.
- **P2:** penamaan berkas/fungsi menyimpang dari `## How to check`; log start berlebihan; komentar berlebihan.

## Verify

- `npm test` — keluar 0, `fail 0`, tes health ada dan lulus.
- `npm run typecheck` — keluar 0.

## Design check

Tidak ada (kind `infra`); plan ini tidak menyentuh UI. Tidak menjalankan `techgate.mjs` atau `impeccable detect`.
