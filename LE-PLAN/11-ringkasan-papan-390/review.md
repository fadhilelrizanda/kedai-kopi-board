---
id: 11
title: 'Strip ringkasan selebar konten dan jarak tepi papan di 390px'
verify:
  - npm test
  - npm run typecheck
---

## Goal

Strip Ringkasan hari ini di kedua layar berhenti melebar selebar layar: di layar lebar ia dibatasi selebar konten 1180px dan sejajar dengan header serta isi halaman, dan di 390px ketiga angkanya tersusun ke bawah di dalam tepi layar tanpa terpotong. Di 390px kolom pertama papan barista tidak lagi menempel ke tepi kiri layar, melainkan berjarak 16px, sama dengan tepi kiri isi halaman kasir.

## Scope

- In: `public/styles.css` (aturan `.summary`, `.summary__stat`, `.summary__value`, blok `@media (max-width: 700px)` untuk `.summary` dan `.board`), tes CSS dan tes browser di `tests/client-board.test.js`.
- Out: perubahan HTML, `public/app.js`, `public/client/**`, `src/**`, API, data menu, warna/tipografi, mode gelap, fitur baru, penyuntingan `LE-PLAN/DESIGN.md`, dan perbaikan temuan techgate lama yang tidak berkaitan (flush di halaman error/kosong dan label kolom keranjang).

## Acceptance criteria

1. [ ] Di 390px pada `/` dan `/barista`, `.summary` selebar viewport dengan padding samping 16px sehingga isinya mulai di x=16; ketiga `.summary__stat` seluruhnya di dalam viewport (tepi kanan ≤ 390) dan `document.documentElement.scrollWidth === clientWidth` (tidak ada gulir mendatar).
2. [ ] Di layar lebar, blok `.summary` dibatasi `max-width: 1180px` dan di tengah (`margin: 0 auto`), sehingga tepi kiri/kanannya sama dengan `.topbar`, `.kasir`, dan `.board` (mis. di 1440: 130–1310, isi mulai di 146); strip tidak lagi memakai `overflow-x: auto`.
3. [ ] Di ≤700px `.summary` memakai satu kolom grid (`grid-template-columns: minmax(0, 1fr)`) sehingga ketiga angka tersusun ke bawah; nama item terlaris yang panjang membungkus (`overflow-wrap: anywhere`) dan tidak menambah lebar halaman.
4. [ ] Di 390px papan barista: `scrollLeft` awal `.board` adalah 0 dan kolom pertama bertepi kiri 16px (sama dengan tepi isi `.kasir`), dan setiap posisi snap menaruh kolom aktif di 16px; tidak ada overflow horizontal pada halaman.
5. [ ] `npm test` (termasuk tes layout baru) dan `npm run typecheck` keluar 0; hanya `public/styles.css` dan `tests/client-board.test.js` yang berubah.

## How to check

1. Jalankan `CHROME_PATH=/opt/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npm test` lalu baca tes yang mengukur `/barista` di 390: nilai panjang diisi ke `.summary__value`, lalu `documentElement.scrollWidth === clientWidth`, rect `.summary` 0–390, dan tiap `.summary__stat` `right ≤ 390`. Tanpa browser, baca `public/styles.css` blok `@media (max-width: 700px)` `.summary` (`grid-template-columns: minmax(0, 1fr)`) dan tes CSS.
2. Baca blok `.summary` di `public/styles.css`: ada `max-width: 1180px`, `margin: 0 auto`, `padding: 14px var(--space-4)`, dan tidak ada `overflow-x`. Tes browser 1440 membandingkan `getBoundingClientRect()` `.summary` dengan `.topbar` (kiri dan kanan sama dalam 1px).
3. Baca `public/styles.css`: base `.summary` `flex-wrap: wrap`, `.summary__stat` `min-width: 0`, `.summary__value` `white-space: normal; overflow-wrap: anywhere`; media ≤700px `.summary` `display: grid; grid-template-columns: minmax(0, 1fr)`. Tes CSS memeriksa keempatnya dan memastikan `.summary` tidak lagi `overflow-x: auto`.
4. Baca `public/styles.css` media ≤700px `.board`: ada `scroll-padding-inline: var(--space-4)`; tes browser memuat `/barista` 390 dan memeriksa `scrollLeft === 0`, kolom pertama `left === 16`, dan untuk tiap kolom `scrollIntoView({inline:'start'})` menaruh `left === 16`.
5. `npm test` dan `npm run typecheck` keluar 0; `git diff --stat` hanya `public/styles.css` dan `tests/client-board.test.js`.

## Standards

- `LE-PLAN/DESIGN.md:144-149` — shell 1180px dengan padding 16px di 390; barista 390 kolom `100vw - 32px`; Figure 2rem tidak diturunkan.
- `impeccable/reference/craft-floor.md` — tidak ada teks terpotong (`cut-text`), tidak ada isi di luar viewport (`off-viewport`), tidak ada gulir mendatar halaman; satu dark rail per layar.
- `GLOSSARY.md`: `Ringkasan hari ini` (tiga angka: jumlah pesanan hari ini, omzet, item terlaris).
- Aksesibilitas: angka tetap ≥16px (Figure 2rem), urutan DOM tidak berubah, tidak ada teks yang disembunyikan.
- Kualitas tes: perilaku melalui antarmuka publik (CSS + geometri render), bukan nama kelas atau implementasi JS; tes browser toleran 1px.
- Keamanan: tidak ada input, jaringan, atau secret baru.

## Spec

Harus ada: `.summary` dengan `max-width: 1180px; margin: 0 auto; padding: 14px var(--space-4); flex-wrap: wrap` tanpa `overflow-x`; `.summary__stat { min-width: 0 }`; `.summary__value { white-space: normal; overflow-wrap: anywhere }`; media ≤700px `.summary` satu kolom grid; media ≤700px `.board` `scroll-padding-inline: var(--space-4)`; satu tes CSS baru dan satu tes browser baru di `tests/client-board.test.js`.

Tidak boleh ada: perubahan `public/index.html`, `public/barista.html`, `public/app.js`, `public/client/**`, `src/**`; perubahan teks ringkasan; perubahan warna/tipografi; lebar kolom papan selain `calc(100vw - 32px)`; perbaikan techgate di luar area (`.state`, `.cart`); perubahan `package.json`/`package-lock.json`.

Permukaan regresi: strip ringkasan kosong (`—`, `Belum ada pesanan`), strip terisi, header dan nav di semua lebar, tinggi rail (tidak memicu lompatan layout), snap papan 390 dengan empat kolom, header kolom lengket saat digulir, keranjang mobile dan bilah bawah, `impeccable detect` exit 0.

## Probes

- `grep -n "overflow-x" public/styles.css` → tidak ada `overflow-x` di aturan `.summary` (hanya di `.cart`/`.board`/`.board__status` bila memang ada).
- `node -e "const c=require('fs').readFileSync('public/styles.css','utf8'); const m=/@media \\(max-width: 700px\\)[\\s\\S]*?\\.summary\\s*\\{([^}]*)\\}/.exec(c); console.log(m[1])"` → memuat `grid-template-columns: minmax(0, 1fr)`.
- Dengan server berjalan (`PORT=3456 npm start`) dan Chromium tersedia: buka `http://localhost:3456/barista` di 390×700, isi `.summary__value` terlaris dengan `Kopi Susu Gula Aren Spesial` → `documentElement.scrollWidth === 390`, tidak ada angka terpotong; `scrollIntoView` tiap kolom → `left === 16`.
- Lebar 320: ulangi probe di atas pada 320×700 → tidak ada overflow, semua stat `right ≤ 320`.
- Lebar 1440: `.summary` rect kiri 130, kanan 1310; `.topbar` juga 0..1440 penuh dengan konten mulai 130 → isi strip sejajar dengan isi header.
- `impeccable detect public/index.html public/barista.html public/styles.css` → exit 0 (baseline, harus tetap).
- Data kosong (server baru): strip menampilkan `—` dan `Belum ada pesanan`; tata letak sama dengan strip terisi.
- Halaman `/` 390: bandingkan tepi kiri `.summary__stat` (16) dengan `.kasir` padding (16) → sama.

## Read first

1. `public/styles.css:179-217` — blok `.summary`; sumber kedua masalah (tak ada `max-width`, `nowrap`, `max-content`, `overflow-x:auto`).
2. `public/styles.css:965-990` — media ≤700px `.summary` dan `.board`; sumber masalah papan (snap tanpa `scroll-padding`).
3. `tests/client-board.test.js:296-330` — tes CSS papan yang ada; tes baru harus mengikuti bentuknya dan tidak melemahkan asersi lama.
4. `tests/client-board.test.js:325-450` — tes browser yang ada; pakai ulang `connectCdp`, fixture, dan guard skip.
5. `LE-PLAN/DESIGN.md:144-149` — kontrak lebar shell dan kolom papan.

## Severity

- **P0:** `verify` gagal; salah satu angka ringkasan masih terpotong atau halaman punya gulir mendatar di 390; kolom papan masih menempel tepi (kiri 0); perubahan di berkas di luar `May touch`.
- **P1:** strip tidak sejajar dengan header di layar lebar; `overflow-x: auto` masih ada; lebar kolom papan berubah; tes browser dimatikan/dilewati tanpa alasan; asersi lama dihapus agar lulus.
- **P2:** selisih jarak subpiksel >1px; aturan CSS duplikat; komentar/catatan yang menyimpang dari ukuran sebenarnya.

## Verify

- `npm test` — keluar 0, `fail 0`; tes CSS baru dan tes browser lulus (browser lulus bila `CHROME_PATH` tersedia, selain itu `skip` dengan alasan).
- `npm run typecheck` — keluar 0.

## Design check

Gerbang: `impeccable detect public/index.html public/barista.html public/styles.css` exit 0 (baseline diukur 0; dicek ulang pada kerja akhir). Screenshot tidak wajib; tes browser baru membaca geometri 390 dan 1440 langsung (bukan piksel). `techgate.mjs` tidak dipakai sebagai gerbang: baseline halaman ini sudah gagal pada temuan lama di luar permintaan (flush keadaan kosong/error, label keranjang) — lihat `build.md` `## Design contract`.

Reviewer membaca `public/styles.css` terhadap `LE-PLAN/DESIGN.md` (shell, Figure) dan `impeccable/reference/critique.md` (hierarki, keterbacaan, konsistensi jarak) serta `audit.md` (kontras — palet tidak berubah; target sentuh — tidak ada kontrol baru). Checklist khusus: ketiga angka terlihat utuh di 390 tanpa gulir; strip dan header berbagi tepi yang sama di 1440; kolom pertama dan setiap kolom hasil snap papan duduk 16px dari tepi; tidak ada elemen meluap ke luar viewport; tinggi rail tidak berubah sehingga header kolom lengket tetap bekerja.

Karena sandbox tidak punya browser secara default, kriteria yang butuh render dinilai dengan tes CSS (selalu jalan) + tes browser yang dijalankan dengan `CHROME_PATH` bila tersedia; jika tes browser di-skip, reviewer mencatatnya dan tidak memberi skor palsu pada kriteria 1/2/4.
