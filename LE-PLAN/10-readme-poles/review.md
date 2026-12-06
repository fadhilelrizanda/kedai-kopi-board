---
id: 10
title: 'README lengkap, satu perintah terbukti, dan pemolesan akhir'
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

1. [ ] Menyalin repo ke `mktemp -d` (tanpa `node_modules`), `npm install`, `npm start` dengan `PORT=3456` berjalan dan `curl localhost:3456/` mengembalikan HTML kasir; `curl localhost:3456/api/menu` mengembalikan 12 item; prosedur itu juga tertulis di README dan cocok kata per kata dengan yang dijalankan.
2. [ ] README memuat: kalimat satu baris produk, dua rute (`/` kasir, `/barista` papan), tabel variabel (`PORT` default 3000, `DATABASE_FILE` default `data/kedai.db`), perintah `npm install`, `npm start`, `npm run dev`, `npm test`, `npm run typecheck`, contoh `curl` untuk kelima endpoint (`GET /api/menu`, `POST /api/orders`, `GET /api/orders`, `PATCH /api/orders/:id/status`, `GET /api/stats`) plus `GET /api/health`, bentuk error `{ "error": { "code", "message" } }`, catatan hari `Asia/Jakarta`, dan daftar folder `src/`, `public/`, `tests/`, `docs/adr/`, `LE-PLAN/`.
3. [ ] `package.json` memuat `description` dan `license: "MIT"`; `README.md` memuat lisensi yang sama bila ada bagian lisensi.
4. [ ] `.gitignore` memuat `node_modules/`, `data/`, `public/fonts/*.woff2`, `.le/`, `LE-PLAN/*/reports/`, `.taste-skill/`, dan `.impeccable/*` dengan `!.impeccable/design.json`; `git check-ignore -v public/fonts/fraunces-latin-600-normal.woff2` cocok dan `git check-ignore -v .impeccable/design.json` **tidak** cocok (berkas tetap dapat dilacak).
5. [ ] Tidak ada berkas di `public/` yang tidak dirujuk oleh HTML/JS/CSS (dicek dengan daftar manual di laporan), tidak ada `console.log` debug tersisa di `src/` selain log start server, dan tidak ada komentar penanda tugas tertunda (kata kunci todo/fixme) di `src/` atau `public/`.
6. [ ] `impeccable detect public/index.html public/barista.html public/styles.css` keluar 0; `npm test` lulus tanpa `.only`/`.skip` baru; `grep -rniE --include=*.ts --include=*.js --include=*.html --include=*.css "todo|fixme" src public` kosong.

## How to check

1. `tmp=$(mktemp -d)`; salin repo tanpa `node_modules`/`.git`; `cd "$tmp" && npm install && PORT=3456 npm start &`; `curl -s localhost:3456/ | head -1` → `<!doctype html>`; `curl -s localhost:3456/api/menu | python3 -c "import json,sys; print(len(json.load(sys.stdin)['items']))"` → `12`. Bandingkan blok perintah README dengan yang dijalankan.
2. `grep -n "npm install\|npm start\|npm run dev\|npm test\|npm run typecheck\|PORT\|DATABASE_FILE\|/api/menu\|/api/orders\|/api/stats\|/api/health\|Asia/Jakarta\|docs/adr\|LE-PLAN" README.md` → semua hadir; hitung enam contoh `curl` (menu, POST orders, GET orders, PATCH, stats, health).
3. `node -e "const p=require('./package.json');console.log(p.description, p.license)"`; `grep -n "MIT" README.md`.
4. `cat .gitignore` → semua entri; `git check-ignore -v public/fonts/fraunces-latin-600-normal.woff2` cocok; `git check-ignore -v .impeccable/design.json` **tidak** cocok (pengecualian bekerja).
5. `ls public public/client public/fonts`; setiap berkas non-font harus muncul di `grep -rn "<nama berkas>" public/*.html public/*.js public/client public/styles.css`; berkas font dirujuk dari `@font-face` di `styles.css`. `grep -rniE --include=*.ts --include=*.js --include=*.html --include=*.css "todo|fixme" src public` kosong; `grep -rn "console.log" src` hanya baris start di `server.ts`.
6. `impeccable detect public/index.html public/barista.html public/styles.css` → exit 0; `grep -rn "\.only(\|\.skip(" tests` kosong.

## Standards

- `GLOSSARY.md` — istilah README cocok (`Pesanan`, `Nomor harian`, `Status pesanan`, `Kasir`, `Papan barista`, `Hari ini`).
- Tiga ADR — README menautkan dan tidak bertentangan.
- Keamanan: README tidak menulis secret, tidak menyarankan `PORT` terbuka ke publik, tidak mengklaim autentikasi.
- Dokumentasi: setiap klaim dapat diverifikasi dengan perintah di README; tidak ada janji fitur yang tidak ada.

## Spec

Harus ada: README lengkap, metadata `package.json`, `.gitignore` final.

Tidak boleh ada: fitur/endpoint baru, perubahan perilaku `src/**`, perubahan kontrak UI, screenshot palsu, klaim deploy, lisensi berbeda antara README dan `package.json`.

Permukaan regresi: seluruh tes plan 01–09, `detect` yang sudah hijau, `npm start` satu perintah.

## Probes

- Salinan bersih di `mktemp -d`: `npm install` lalu `PORT=3456 npm start`, `curl` tiga endpoint → 200 dan bentuk benar.
- README: jalankan setiap blok `bash` secara berurutan di salinan itu; tidak ada yang gagal.
- `PORT=3456 npm start` dua kali pada DB sama → mulai normal, data tetap 12 menu.
- `grep -c '^## ' README.md` ≥ 6 dan `grep -c '^# ' README.md` = 1.
- `node --check public/app.js public/client/*.js` → sintaks benar.
- `git status --short` di repo asli → hanya berkas yang diizinkan plan ini (README, package.json, .gitignore, perbaikan kecil public/tests).

## Read first

1. `README.md` — klaim yang tidak bisa dijalankan adalah cacat utama plan docs.
2. `.gitignore` — kebocoran `public/fonts` atau `data/` adalah P1.
3. `package.json` — metadata dan skrip yang sudah dipakai semua plan.
4. Daftar berkas `public/` — yatim menandakan sisa pekerjaan plan lain.
5. `public/index.html`, `public/barista.html` — tempat audit akhir menyentuh; pastikan tidak mengubah kontrak.

## Severity

- **P0:** `verify` gagal; perintah README tidak berjalan; `.gitignore` membocorkan `data/` atau font; lisensi bertentangan.
- **P1:** bagian README hilang (variabel, endpoint, hari); contoh `curl` salah; berkas yatim; `console.log` debug.
- **P2:** urutan bagian berbeda; diagram teks kurang rapi; tautan ADR relatif salah.

## Verify

- `npm test` — keluar 0, `fail 0`.
- `npm run typecheck` — keluar 0.

## Design check

Tidak ada (kind `docs`); plan ini tidak menambah UI baru. `impeccable detect` pada tiga berkas tetap dijalankan sebagai bagian pengujian kriteria 6, bukan sebagai `verify` plan ini.
