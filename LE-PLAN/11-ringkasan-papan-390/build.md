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

## Context

- `public/styles.css:179-188` — `.summary` saat ini `display:flex; flex-wrap:nowrap; justify-content:space-between; gap:var(--space-5); overflow-x:auto; padding:14px var(--space-5);` tanpa `max-width`/`margin`, jadi selebar layar dan bisa digeser mendatar.
- `public/styles.css:190-195` — `.summary__stat` memakai `min-width: max-content`, sehingga tiap stat tidak bisa menyusut dan strip terdorong melewati layar.
- `public/styles.css:205-211` — `.summary__value` memakai `white-space: nowrap`, jadi nama item terlaris panjang tidak bisa membungkus.
- `public/styles.css:965-976` — di `@media (max-width: 700px)`, `.summary` tetap flex + `overflow-x:auto`, dan `.summary__stat` `flex: 0 0 auto; min-width: 8rem`; total 3×128px + gap 24px + padding 48px = 480px > 390px. Inilah sebab angka ketiga terpotong.
- `public/styles.css:977-989` — `.board` di ≤700px: `padding: var(--space-4) var(--space-4) var(--space-5)` (16px kiri) tetapi `scroll-snap-type: x mandatory` tanpa `scroll-padding`. Chrome menyetel `scrollLeft` awal ke 16 agar edge snap kolom pertama menempel ke tepi scrollport, sehingga kolom pertama tampil di x=0 dan gutter 16px hilang. Diukur dengan Chromium headless 390px: asli `scrollLeft:16`, kolom kiri 0; setelah `scroll-padding-inline:16px`: `scrollLeft:0`, kolom kiri 16.
- `.topbar` (`public/styles.css:133-141`) dan `.kasir` (`218-226`) sudah `max-width:1180px; margin:0 auto; padding:… var(--space-4)`; `.board` (`688-697`) dan `.board__status` (`885-892`) juga. Jadi `.summary` adalah satu-satunya blok yang belum memakai pola itu.
- `tests/client-board.test.js:22` membaca `public/styles.css`; `:47-59` menyediakan `cssRules`/`declarationsFor`; `:26-30` `browserExecutable` dari `CHROME_PATH`/`LE_HEADLESS_SHELL`/`PUPPETEER_EXECUTABLE_PATH`; `:61-115` `delay`/`connectCdp` bisa dipakai ulang; `:302-321` tes CSS papan; `:324-437` tes browser 390px yang sudah ada (pola fixture + `Emulation.setDeviceMetricsOverride`).
- `tests/helpers.ts` tidak relevan; tes ini murni berkas statis + Chromium opsional.
- `GLOSSARY.md`: `Ringkasan hari ini` (strip tiga angka di atas kasir dan papan barista). `LE-PLAN/DESIGN.md:144-149` — shell: container 1180px, padding 16px di 390; barista 1440 ringkasan rel selebar konten; barista 390 kolom `100vw - 32px`.
- Sandbox menyediakan Chromium di `/opt/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`; tes layout berjalan bila `CHROME_PATH` diarahkan ke sana, dan di-skip (dengan alasan tercetak) bila tidak.

## Design

### CSS final (ganti blok yang ada, jangan menambah selektor baru)

Base, `public/styles.css`:

```css
.summary {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-3) var(--space-5);
  max-width: 1180px;
  margin: 0 auto;
  padding: 14px var(--space-4);
  background: var(--rail);
  color: var(--paper);
}

.summary__stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.summary__value {
  font-size: 2rem;
  font-weight: 500;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: normal;
  overflow-wrap: anywhere;
}
```

- `overflow-x: auto` dihapus dari `.summary` (bukan diganti `clip`): dengan anak yang bisa menyusut dan membungkus, tidak ada isi yang perlu digeser; menghapusnya juga menghilangkan scrollbar yang muncul di desktop 720–1180 saat teks panjang.
- Padding 16px (bukan 24px) membuat isi strip sejajar dengan `.topbar`/`.kasir`/`.board` yang memakai `var(--space-4)`; 14px vertikal dipertahankan.
- `max-width` + `margin: 0 auto` meniru `.topbar`; karena `.summary` bukan elemen dalam container, ia sendiri yang dibatasi.

Media `@media (max-width: 700px)`:

```css
@media (max-width: 700px) {
  .summary {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .board {
    display: flex;
    gap: var(--space-4);
    overflow-x: auto;
    overflow-y: clip;
    padding: var(--space-4) var(--space-4) var(--space-5);
    scroll-padding-inline: var(--space-4);
    scroll-snap-type: x mandatory;
  }

  .board__col {
    flex: 0 0 calc(100vw - 32px);
    min-width: calc(100vw - 32px);
    scroll-snap-align: start;
  }
}
```

- Hapus aturan `.summary__stat { flex: 0 0 auto; min-width: 8rem; }` di media ini; base `min-width: 0` sudah cukup dan grid membuat tiap stat selebar kolom.
- Satu kolom dipilih (bukan 3 kolom kecil): di 390px tiap kolom 3-up hanya ~78px, sementara nilai memakai Figure 2rem; nama item dan "Rp 1 287 000" akan membungkus menjadi 3–4 baris dan tetap terbaca buruk. User mengizinkan tersusun ke bawah. Diukur: 390px satu kolom = tiap stat 358px, semua tepi kanan 374 ≤ 390.
- `scroll-padding-inline` adalah perbaikan inti masalah (2): menyelaraskan snap ke tepi ber-padding, jadi kolom pertama dan setiap kolom hasil snap duduk di 16px.

### Batas uji

- Tes CSS (selalu jalan) membaca `public/styles.css` string dan menyatakan deklarasi/kunci media. Ini mengunci kontrak tanpa browser.
- Tes browser (jalan bila `browserExecutable !== undefined`, skip bila tidak) memakai pola fixture yang sudah ada di `tests/client-board.test.js:324`: tulis `barista.html` ke direktori sementara dengan `href` CSS absolut, buka lewat CDP di 390×600, ukur `getBoundingClientRect`.
  - Di 390: isi `.summary__value`/`.summary__note` dengan nilai panjang (`137`, `Rp 1 287 000`, `Kopi Susu Gula Aren Spesial`, `120 terjual`) lewat `Runtime.evaluate` sebelum mengukur; hasil harus `documentElement.scrollWidth === clientWidth`, `.summary` 0–390, setiap `.summary__stat` kanan ≤ 390.
  - Di 390: `.board.scrollLeft === 0`; kolom pertama `.left === 16`; untuk tiap kolom, `col.scrollIntoView({inline:'start'})` lalu `col.getBoundingClientRect().left === 16`.
  - Di 1440 (panggil `Emulation.setDeviceMetricsOverride` lagi dan muat ulang): `.summary` rect sama dengan `.topbar` rect (kiri/kanan), dan `max-width` efektif 1180.
- Jangan menguji kode sumber `public/app.js` atau string HTML; tes ini hanya mengukur geometri hasil CSS.

## Steps

### Step 1: tes CSS strip dan jarak tepi

- **Files:** modify `tests/client-board.test.js`.
- **Change:** tambah satu tes `CSS strip ringkasan dibatasi lebar konten, membungkus, dan menumpuk di 390px` sebelum tes `CSS papan: kolom kosong terlihat…`; assert `.summary` memuat `max-width: 1180px`, `margin: 0 auto`, `flex-wrap: wrap`, `padding: 14px var(--space-4)`, **tidak** memuat `overflow-x: auto`; `.summary__stat` `min-width: 0`; `.summary__value` `overflow-wrap: anywhere`; dan regex blok `@media (max-width: 700px)` yang memuat `.summary` dengan `grid-template-columns: minmax(0, 1fr)`. Tambah ke tes papan yang ada: regex blok ≤700px memuat `.board` dengan `scroll-padding-inline: var(--space-4)`.
- **Test first:** tes ini merah sebelum CSS diubah (saat ini `max-width` tidak ada di `.summary`, `flex-wrap: nowrap`, `overflow-x: auto`).
- **Done when:** `npm test` merah hanya pada tes baru; setelah Step 2 hijau.

### Step 2: CSS `.summary` dan `.board`

- **Files:** modify `public/styles.css`.
- **Change:** ganti blok `.summary`, `.summary__stat`, `.summary__value` dan blok `@media (max-width: 700px)` persis seperti `## Design`. Tidak ada selektor lain yang disentuh. Hapus aturan `.summary__stat` di dalam media 700px.
- **Test first:** tes Step 1.
- **Done when:** `npm test` lulus (137+ tes, 0 gagal).

### Step 3: tes browser geometri 390 dan 1440

- **Files:** modify `tests/client-board.test.js`.
- **Change:** tambah satu tes `di 390px strip ringkasan muat penuh dan kolom papan berjarak 16px dari tepi` memakai `connectCdp`/`delay` dan pola fixture yang ada. Langkah: buka `barista.html`; `setDeviceMetricsOverride` 390×700; isi nilai panjang; ukur; lalu 1440×900, muat ulang, ukur `.summary` vs `.topbar`. Guard `browserExecutable === undefined` → `t.skip('tanpa browser …')` seperti tes yang ada.
- **Test first:** tes ini (dengan `CHROME_PATH` diset) merah pada CSS lama: `.summary` 0–390 tetapi stat ketiga kanan 456, dan kolom pertama kiri 0 serta `scrollLeft` 16.
- **Done when:** `CHROME_PATH=/opt/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npm test` lulus; tanpa `CHROME_PATH`, `npm test` lulus dengan 2 skip.

## Files

May touch:
- `public/styles.css`
- `tests/client-board.test.js`

Must not touch:
- `public/index.html`, `public/barista.html`, `public/app.js`, `public/client/**`, `public/format.js`, `public/icons.js`
- `src/**`, `tests/*.ts`, `tests/client-render.test.js`, `tests/client-states.test.js`
- `LE-PLAN/**`, `GLOSSARY.md`, `docs/adr/**`, `README.md`, `package.json`, `package-lock.json`

## Edge cases

- **390px, nama item terlaris panjang tanpa spasi** (mis. `KopiSusuGulaArenSpesial`): `overflow-wrap: anywhere` memotong di dalam stat, halaman tetap tanpa gulir mendatar.
- **390px, omzet besar** (`Rp 12 345 000`): satu kolom 358px, tidak terpotong; tes browser memakai nilai ini.
- **320px**: satu kolom, padding 16px, tidak ada overflow (diukur 320: stat 288px, kanan 304).
- **480–700px**: grid satu kolom tetap menumpuk (bukan 3-up) karena batas 700px; nilai tidak terpotong.
- **701–1180px**: `.summary` flex-wrap boleh membungkus stat ketiga ke baris kedua bila nilainya panjang; ini pengganti yang lebih baik daripada gulir mendatar yang memotong.
- **>1180px**: strip berhenti di 1180 dan di tengah, sejajar header/isi.
- **Data kosong** (`—`, `Belum ada pesanan`): tetap tampil, tidak ada perubahan teks.
- **Papan tanpa tiket di 390px**: `.board__list` min-height 120px, snap dan padding sama; kolom tetap di 16px.
- **`prefers-reduced-motion`**: tidak tersentuh.
- **Keranjang mobile / panel bawah**: tidak tersentuh; jangan mengubah `.cart`, `.cart-bar`.
- **`scroll-padding-inline` tidak didukung browser lama**: properti diabaikan, perilaku kembali seperti sekarang; tidak ada kerusakan tambahan.

## Decisions

- **Satu kolom di ≤700px, bukan 3 kolom kecil.** User mengizinkan keduanya; diukur bahwa 3-up di 390px menyisakan ~78px per stat sehingga nilai 2rem membungkus 3–4 baris. Satu kolom memberi setiap angka 358px dan memenuhi "ketiga angka terlihat semua" dengan margin terbesar.
- **`max-width: 1180px; margin: 0 auto` di `.summary`, bukan membungkusnya dalam container baru.** HTML tidak boleh berubah (Scope Out) dan pola ini sudah dipakai `.topbar`/`.kasir`/`.board`; 1180px adalah lebar konten yang sudah ditetapkan `LE-PLAN/DESIGN.md:144`.
- **Padding strip `var(--space-4)` (16px) di semua lebar.** Menyamakan tepi isi dengan `.topbar` dan `.kasir`; 14px vertikal dipertahankan agar tinggi rail tidak berubah.
- **`overflow-x: auto` dihapus, bukan `clip`.** Dengan `flex-wrap` + `min-width:0` + `overflow-wrap`, isi tidak pernah butuh geser; menghapusnya membuang scrollbar yang mengganggu pada 720–1180px.
- **`scroll-padding-inline` sebagai perbaikan papan.** Diukur di Chromium: tanpa itu `scrollLeft` awal 16 dan kolom kiri 0; dengan itu 0 dan 16. Tidak mengubah lebar kolom (`calc(100vw - 32px)`) atau `scroll-snap-align`, jadi perilaku snap tetap.
- **Tidak mengubah `public/barista.html`.** Kolom sudah benar; masalahnya murni geometri snap.
- **Tidak memperbaiki temuan techgate lama.** Baseline `techgate.mjs` pada halaman ini sudah gagal karena `flush` di keadaan kosong/error dan `field-label` di keranjang — semuanya di luar permintaan. Gate desain yang dipakai: `impeccable detect` (baseline exit 0); lihat `## Design contract`.
- **Verify tetap persis `npm test` dan `npm run typecheck`** sesuai Repo Profile; tes layout baru ikut keduanya, dan dijalankan dengan `CHROME_PATH` bila browser tersedia.

## Risks

- **`white-space: normal` membuat rupiah terpotong di tengah baris** pada lebar sangat sempit. Mitigasi: `overflow-wrap: anywhere` hanya aktif bila baris benar-benar tidak muat; di 390px satu kolom 358px, `Rp 1 287 000` 32px muat satu baris (diukur).
- **`min-width: 0` membuat stat menyusut di desktop** sehingga label "Pesanan hari ini" bisa membungkus dua baris pada 701–720px. Dapat diterima; tidak ada konten yang hilang, dan techgate/probe tidak menemukan clip.
- **Tes browser regresif terhadap versi Chromium**: gunakan `getBoundingClientRect` + toleransi 1px, jangan mengunci nilai subpiksel.
- **Tes browser di-skip diam-diam**: tulis alasan skip dan nama variabel (`CHROME_PATH`) seperti tes yang ada, dan catat di laporan build bila skip.
- **`scroll-padding-inline` mengubah posisi snap semua kolom**, bukan hanya yang pertama. Probe memeriksa keempatnya; jangan hanya memeriksa yang pertama.
- **`overflow-x:auto` dihapus dari `.summary`** sementara aturan scrollbar `.summary::-webkit-scrollbar*` tetap ada; aturan itu jadi tidak terpakai tetapi tidak merusak, dan tes plan 09 tidak memeriksanya. Biarkan agar diff kecil.

## Verify

- `npm test` — keluar 0, `fail 0`; tes CSS baru lulus; tes browser lulus bila `CHROME_PATH` diset, atau tercatat `skip` bila tidak.
- `npm run typecheck` — keluar 0.

## Done

Kelima kriteria terpenuhi, kedua `verify` keluar 0, hanya `public/styles.css` dan `tests/client-board.test.js` yang berubah, dan tidak ada perubahan HTML/JS/API.

## Design contract

Mode: **Operate** (alat kerja dua orang di balik meja; ringkasan harus terbaca sekilas). Baca `LE-PLAN/DESIGN.md` dan `/opt/le-skills/vendor/impeccable/reference/craft-floor.md` sebelum menyunting UI.

Token dari `LE-PLAN/DESIGN.md`: ground `#E2D5BC`, paper `#FCFAF5`, ink `#231A12`, ink-soft `#574430`, rail `#4A3623` (latar strip), border, space 4/8/12/16/24 (dipakai: 12 untuk gap vertikal stat, 16 untuk padding tepi, 24 untuk gap antarkolom), radius 4px, Figure 2rem `tabular-nums` (tidak diturunkan). Shell: container 1180px, padding 16px di 390, 24px dari 720 ke atas.

Gate desain:
- `impeccable detect public/index.html public/barista.html public/styles.css` — baseline sudah exit 0 (diukur) dan harus tetap 0; tidak menambah berkas.
- `scripts/techgate.mjs` tidak dipakai sebagai gate: baseline pada halaman ini **sudah gagal** karena temuan lama di luar permintaan (`flush` pada `.state--error`/`.state--empty`, `field-label` pada `#customer`/`#note`) — diukur dengan Chromium di 390 dan 1440. Memperbaikinya masuk Scope Out. Karena itu keduanya tidak ditulis sebagai baris `verify` (Repo Profile menetapkan `verify` = `npm test` dan `npm run typecheck`), tetapi tes browser baru mengukur geometri yang sama dengan `flush`/`off-viewport` untuk area yang diubah: tidak ada elemen di luar viewport, tidak ada teks terpotong, kolom papan tidak menempel tepi.
