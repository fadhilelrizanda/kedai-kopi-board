---
id: 10
title: 'README lengkap, satu perintah terbukti, dan pemolesan akhir'
kind: docs
status: done
depends: [1, 2, 3, 4, 5, 6, 7, 8, 9]
verify:
  - npm test
  - npm run typecheck
---

## Goal

Siapa pun yang membuka repo bisa menjalankan aplikasi dengan `npm install` lalu `npm start`, memahami dua layar dan API-nya, dan melihat aplikasi yang rapi di desktop serta HP 390px. README menyatukan semua yang sudah dibangun, dan pemolesan akhir menutup celah kecil tanpa menambah fitur.

## Scope

- In: `README.md` ditulis ulang lengkap (deskripsi, diagram teks dua layar, cara menjalankan, `PORT`, `DATABASE_FILE`, dua rute, daftar endpoint dengan contoh `curl`, format error, tes, struktur folder, catatan hari `Asia/Jakarta`), `package.json` metadata (`description`, `license`), `.gitignore` final, pemeriksaan berkas yatim di `public/`, perbaikan kecil hasil audit `detect` tanpa mengubah kontrak.
- Out: fitur baru, endpoint baru, perubahan kontrak UI, screenshot, terjemahan Inggris, CI, Docker.

## Acceptance criteria

1. [x] Menyalin repo ke `mktemp -d` (tanpa `node_modules`), `npm install`, `npm start` dengan `PORT=3456` berjalan dan `curl localhost:3456/` mengembalikan HTML kasir; `curl localhost:3456/api/menu` mengembalikan 12 item; prosedur itu juga tertulis di README dan cocok kata per kata dengan yang dijalankan.
2. [x] README memuat: kalimat satu baris produk, dua rute (`/` kasir, `/barista` papan), tabel variabel (`PORT` default 3000, `DATABASE_FILE` default `data/kedai.db`), perintah `npm install`, `npm start`, `npm run dev`, `npm test`, `npm run typecheck`, contoh `curl` untuk kelima endpoint (`GET /api/menu`, `POST /api/orders`, `GET /api/orders`, `PATCH /api/orders/:id/status`, `GET /api/stats`) plus `GET /api/health`, bentuk error `{ "error": { "code", "message" } }`, catatan hari `Asia/Jakarta`, dan daftar folder `src/`, `public/`, `tests/`, `docs/adr/`, `LE-PLAN/`.
3. [x] `package.json` memuat `description` dan `license: "MIT"`; `README.md` memuat lisensi yang sama bila ada bagian lisensi.
4. [x] `.gitignore` memuat `node_modules/`, `data/`, `public/fonts/*.woff2`, `.le/`, `LE-PLAN/*/reports/`, `.taste-skill/`, dan `.impeccable/*` dengan `!.impeccable/design.json`; `git check-ignore -v public/fonts/fraunces-latin-600-normal.woff2` cocok dan `git check-ignore -v .impeccable/design.json` **tidak** cocok (berkas tetap dapat dilacak).
5. [x] Tidak ada berkas di `public/` yang tidak dirujuk oleh HTML/JS/CSS (dicek dengan daftar manual di laporan), tidak ada `console.log` debug tersisa di `src/` selain log start server, dan tidak ada komentar penanda tugas tertunda (kata kunci todo/fixme) di `src/` atau `public/`.
6. [x] `impeccable detect public/index.html public/barista.html public/styles.css` keluar 0; `npm test` lulus tanpa `.only`/`.skip` baru; `grep -rniE --include=*.ts --include=*.js --include=*.html --include=*.css "todo|fixme" src public` kosong.

## Log
- base: 6a2a7ad53d364c8bd04406f101a5582c508843cb
- build: done -> LE-PLAN/10-readme-poles/reports/01-builder-r0.md
- review 1: PASS, 0 blocking -> LE-PLAN/10-readme-poles/reports/02-reviewer-r1.md
- verify r1: ok -> reports/02-verify-r1.md
- done
