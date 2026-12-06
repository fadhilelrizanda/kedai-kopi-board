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

## Context

- Seluruh `src/**`, `public/**`, `tests/**` dari plan 01–09; `README.md` saat ini hanya `# kedai-kopi-board` (isi dari plan 01–05 menambah bagian API bertahap — plan ini menulis ulang menjadi satu dokumen akhir).
- `package.json` dengan skrip dan dependensi yang ditetapkan plan 01; `.gitignore` dari plan 01.
- `docs/adr/0001-frontend-tanpa-build.md`, `0002-better-sqlite3.md`, `0003-hari-jakarta.md` — README menautkan ketiganya.
- `LE-PLAN/DESIGN.md`, `LE-PLAN/PRODUCT.md`, `GLOSSARY.md` — README menyebut keberadaannya, tidak menyalin isinya.
- Fakta sandbox untuk kriteria 1: `npm install` bersih berhasil (probe), `PORT=3456 npm start` menjawab health (probe). Chrome tidak ada; tidak ada instruksi screenshot.
- `GLOSSARY.md`: istilah yang dipakai README harus cocok (`Pesanan`, `Nomor harian`, `Status pesanan`, `Kasir`, `Papan barista`, `Hari ini`).

## Design

Tidak ada kode baru. Bentuk dokumen yang ditulis adalah kontrak; semua isi `<...>` diganti teks nyata saat build. Kerangka README:

````markdown
# Kedai Kopi Board

<kalimat satu baris di bawah judul: kasir dan papan barista untuk kedai kopi kecil, satu repo, tanpa login.>

## Menjalankan

```bash
npm install
npm start
```

Buka http://localhost:3000 (kasir) dan http://localhost:3000/barista (papan barista).

| Variabel | Default | Arti |
|---|---|---|
| `PORT` | `3000` | port HTTP |
| `DATABASE_FILE` | `data/kedai.db` | berkas SQLite; dibuat otomatis |

`npm run dev` menjalankan ulang server saat `src/` berubah.

## Dua layar

<diagram teks: kasir = grid menu + keranjang; papan = empat kolom kanban; strip ringkasan di atas keduanya.>

## API

| Metode | Path | Isi |
|---|---|---|
| GET | `/api/menu` | 12 item, dua habis |
| POST | `/api/orders` | ... |
| GET | `/api/orders` | pesanan hari ini |
| PATCH | `/api/orders/:id/status` | maju satu langkah |
| GET | `/api/stats` | ringkasan hari ini |
| GET | `/api/health` | pemeriksaan server |

<contoh curl: GET /api/menu; POST /api/orders dengan `customer`, `items: [{ menuId: 1, qty: 2 }]`, `note`; GET /api/orders; PATCH dengan `{ "status": "diseduh" }`; GET /api/stats; GET /api/health; id menu memakai 1 dan 4 dari seed>

Error selalu `{ "error": { "code": "...", "message": "..." } }`.

## Hari ini

<batas hari Asia/Jakarta; nomor harian reset tiap hari; omzet semua status.>

## Tes

```bash
npm test
npm run typecheck
```

## Struktur

<src/, public/, tests/, docs/adr/, LE-PLAN/ (termasuk LE-PLAN/PRODUCT.md dan LE-PLAN/DESIGN.md), GLOSSARY.md>

## Keputusan

<tautan ke docs/adr/0001..0003>

## Lisensi

MIT
````

`package.json`: tambah `"description": "Kasir dan papan barista untuk kedai kopi kecil."`, `"license": "MIT"`. Jangan mengubah dependensi atau skrip.

`.gitignore` final (gabungan):

```
node_modules/
data/
public/fonts/*.woff2
.le/
LE-PLAN/*/reports/
.taste-skill/
.impeccable/*
!.impeccable/design.json
```

Pemolesan: setelah `detect` bersih, jalankan sekali lagi dengan `--json` dan baca advisory (mis. `design-system-font-size`); perbaiki hanya yang tidak mengubah kontrak (ukuran font ke ramp, jarak ke skala). Jangan menambah token tanpa memperbarui `LE-PLAN/DESIGN.md` — bila perlu token baru, `LE-PLAN/DESIGN.md` tidak boleh disentuh plan ini, jadi pilih nilai yang sudah ada.

## Steps

### Step 1: README lengkap

- **Files:** modify `README.md`.
- **Change:** dokumen sesuai `## Design`, semua perintah dan contoh `curl` yang benar (diuji di Step 3).
- **Test first:** none (dokumentasi).
- **Done when:** `grep -c '^## ' README.md` ≥ 6; `grep -c '^# ' README.md` = 1; tidak ada `<...>`.

### Step 2: Metadata, `.gitignore`, pemeriksaan yatim

- **Files:** modify `package.json`, `.gitignore`.
- **Change:** `description`, `license`, `.gitignore` sesuai `## Design`; daftar berkas `public/` dan rujukannya (laporan).
- **Test first:** none.
- **Done when:** `node -e "const p=require('./package.json');console.log(p.description,p.license)"` mencetak keduanya; `git status --short` tidak menampilkan `public/fonts/*.woff2` sebagai untracked (diabaikan).

### Step 3: Bukti satu perintah di salinan bersih

- **Files:** none.
- **Change:** tidak ada.
- **Test first:** none.
- **Done when:** `tmp=$(mktemp -d); tar -C . --exclude=node_modules --exclude=.git -cf - . | tar -C "$tmp" -xf -; cd "$tmp"; npm install; PORT=3456 timeout 15 npm start & sleep 4; curl -sf localhost:3456/api/menu | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).items.length))"` → `12`; `curl -sf localhost:3456/ | grep -c 'Kedai Kopi Board'` ≥ 1; server dihentikan. README memuat langkah `npm install` + `npm start` + `PORT` yang sama.

### Step 4: Audit akhir

- **Files:** hanya perbaikan kecil di `public/**` atau `README.md` bila audit menemukan.
- **Change:** `impeccable detect public/index.html public/barista.html public/styles.css --json`; perbaiki temuan primer; advisory hanya yang murah.
- **Test first:** none.
- **Done when:** `detect` keluar 0; `grep -rniE --include=*.ts --include=*.js --include=*.html --include=*.css "todo|fixme" src public` kosong; `grep -rn "console.log" src` hanya baris start server.

## Files

May touch:
- `README.md`, `package.json`, `.gitignore`
- `public/**` (perbaikan kecil audit saja), `tests/**` (bila perbaikan kecil memerlukan penyesuaian asersi teks)

Must not touch:
- `src/**` (bila ada bug, plan ini `blocked`; perbaikan perilaku milik plan sebelumnya)
- `public/fonts/**`, `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `LE-PLAN/PRODUCT.md`, `LE-PLAN/DESIGN.md`

## Edge cases

- **README menyebut perintah yang tidak ada:** Step 3 menjalankan persis perintah README; bila gagal, perbaiki README, bukan menambah skrip baru.
- **`npm install` di salinan tanpa `package-lock.json`:** pastikan lockfile ada di repo (plan 01 menghasilkan); bila tidak, `npm install` tetap bekerja tetapi versi bisa berbeda — catat.
- **Port 3000 terpakai saat pengguna menjalankan:** README menyebut `PORT=3456 npm start` sebagai contoh ganti port.
- **`data/` tidak ada:** `server.ts` membuat folder (plan 01); README tidak menyuruh `mkdir`.
- **Berkas yatim dari plan lama:** hapus hanya bila tidak dirujuk; jangan menghapus yang dirujuk.
- **Advisory `cream-palette`:** latar `#E2D5BC` lolos probe; bila `detect` menandainya, jangan mengubah palet (itu keputusan User) — catat sebagai risiko di laporan.

## Decisions

- **README bahasa Indonesia** — seluruh produk berbahasa Indonesia (LE-PLAN/PRODUCT.md); perintah shell tetap apa adanya.
- **Tanpa screenshot** — tidak ada browser di sandbox; diganti diagram teks dan daftar rute.
- **Lisensi MIT** — repo publik; tidak ada klaim yang bertentangan.
- **Tidak mengubah `LE-PLAN/DESIGN.md` di plan ini** — pemolesan hanya memakai token yang sudah ada; bila butuh token, plan terpisah.

## Risks

- **README dan kode menyimpang setelah plan lain:** Step 3 menjalankan perintah nyata; contoh `curl` diuji terhadap server yang berjalan.
- **Perbaikan audit mengubah kontrak** (teks tombol, label): dilarang; batasi pada ukuran/jarak/warna yang sudah ada di LE-PLAN/DESIGN.md.
- **Salinan tanpa `.git`:** `git status` tidak relevan di sana; pemeriksaan `.gitignore` dilakukan di repo asli.

## Verify

- `npm test` — keluar 0, `fail 0`, seluruh tes plan 01–09.
- `npm run typecheck` — keluar 0.

## Done

Keenam kriteria terpenuhi, kedua `verify` keluar 0, salinan bersih berjalan dengan dua perintah, dan tidak ada berkas di `Must not touch` berubah.
