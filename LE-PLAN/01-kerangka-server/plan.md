---
id: 1
title: 'Kerangka server: konfigurasi, SQLite, health, satu perintah'
kind: infra
status: done
depends: []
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

1. [x] `npm install` selesai tanpa langkah manual dan menghasilkan `public/fonts/fraunces-latin-600-normal.woff2` serta `public/fonts/dm-sans-latin-400-normal.woff2`.
2. [x] `npm start` dengan `PORT=3456` menjawab `GET /api/health` `200` `{"ok":true}` dan menulis log satu baris berisi port.
3. [x] `src/db.ts` mengekspor `openDatabase(file: string): Db` dan `migrate(db: Db): void`; keduanya membuat ketiga tabel (`menu_items`, `orders`, `order_items`) bila belum ada, dan `migrate` dapat dipanggil berulang kali tanpa error.
4. [x] `src/app.ts` mengekspor `createApp(deps: AppDeps): express.Express` dengan `AppDeps` berisi `{ db: Db; now?: () => Date }` (`Db` = tipe dari `src/db.ts`); `src/server.ts` adalah satu-satunya tempat yang membaca `process.env.PORT`.
5. [x] `npm test` lulus dengan tes `health` yang memakai server di port acak, dan `npm run typecheck` (tsc 5.9, `strict`) keluar 0.
6. [x] `package.json` memakai `better-sqlite3` dan `node:test` dengan `tsx`; tidak ada Vite, bundler, atau langkah build.
7. [x] README memuat perintah menjalankan (`npm install`, `npm start`), variabel `PORT`, dan cara menjalankan tes.

## Log
- base: c2df3dc665a786b59f354753534058f112f5c870
- build: done -> LE-PLAN/01-kerangka-server/reports/01-builder-r0.md
- review 1: CHANGES_REQUESTED, 1 blocking -> LE-PLAN/01-kerangka-server/reports/02-reviewer-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- fix 1: done -> LE-PLAN/01-kerangka-server/reports/03-fixer-r1.md
- review 2: PASS, 0 blocking -> LE-PLAN/01-kerangka-server/reports/04-reviewer-r2.md
- verify r2: ok -> reports/04-verify-r2.md
- done
