# QA Internal Apotheosis — 2026-12-26 (Verllya, peran QA/KOREKSI)

Verifikasi independen, bukan pembuat. Kode/test TIDAK diubah oleh QA; tidak push.
Mock Playwright 412×915 saja — bukan HP asli, bukan live, bukan final.

## Cara memilih suite (terbaca di `web/test/e2e.mjs`)
Tidak ada satu `TEST_ONLY` untuk A–O. `TEST_ONLY=base` = A–N + cek Z
(`finish()` di baris 646, sebelum `drawSuite()`), `TEST_ONLY=draw` = O saja.
A–O = gabungan keduanya. Perintah persis (dari `web/`):
`TEST_ONLY=draw node test/e2e.mjs` dan `TEST_ONLY=base node test/e2e.mjs`.

## Hasil per run (WIB)
| Run | Waktu | Perintah | Hasil | Exit |
|---|---|---|---|---|
| 1 | 13:50:00–13:51:44 | draw | **269 ok, 0 gagal** | 0 |
| 1 | 13:51:45–13:52:37 | base (A–N) | **131 ok, 0 gagal** | 0 |
| 2 | 13:52:42–13:53:03 | draw | **16 FAIL + crash** di D4 (D5–D11 tidak jalan, total ok tidak tercetak) | 1 |
| 2 | 13:53:08–13:54:10 | base | **130 ok, 1 gagal** (N2) | 1 |
| 3 | 13:55:36–13:55:56 | draw | **16 FAIL + crash**, log identik run 2 | 1 |
| 3 | 13:55:57–13:56:50 | base | **130 ok, 1 gagal** (N2) | 1 |

Run 1 mengonfirmasi klaim awal (gambar 269/269, A–O gabungan 400 ok 0 gagal)
pada snapshot awal. Lalu file berubah oleh agen paralel saat tes berjalan:
`web/test/e2e.mjs` 13:52:14 (309365→309516 B), `reverse-ui.css` berubah
13:52:37, 13:52:57, 13:53:43, 13:57:00. Run 3 dijalankan setelah hash stabil
80 detik dan hash tidak berubah selama run 3, jadi regresi run 2/3
deterministik pada snapshot itu, bukan flake/sandbox:
- `e2e.mjs` sha256 `5bd5077a…a08915a` (awal `8cdd86b8…2547c84`)
- `reverse-ui.css` sha256 `5349d370…6074a` (awal `317b7e81…0b5e0165`)
- `app.js` TIDAK berubah sepanjang QA: `bb1d169a…4f9b4`
- `style.css`, `dock.css`, `mock.mjs`, `index.html` juga tidak berubah.

## FAIL run 3 (persis)
Draw (16): mouse drag tanpa alat menggeser chart `[[968.75,1009],[968.75,1009]]`;
ketuk ruang kosong melepas pilihan; ketukan 25px dari garis tidak memilih;
seret badan menggeser kedua titik (titik tidak berubah); seret badan =
checkpoint ke-2; ketukan di gambar terpilih tidak membuat checkpoint; ketuk
sentuh memilih; seret sentuh pegangan 1 (tidak berubah); menggeser chart
tidak melepas pilihan; tombol Delete menghapus; hapus tersimpan; trend baru
terpilih; tombol keyboard Delete menghapus; ray `[394,0,394,0]`; satu
ketukan membuat garis horizontal; alat kembali ke kursor.
Crash: `page.evaluate: TypeError: Cannot read properties of undefined
(reading 'pts')` di `e2e.mjs:1215` (`loc`) dari `drawSuite` baris 1255.
Base (1): `N2 chart bisa digeser atas-bawah` — top/span identik sebelum-sesudah
(`top=93301.939…, span=1835.377…`).

## Root-cause dugaan + bukti (untuk peran coding/desain, QA tidak memperbaiki)
**Draw — terbukti via probe Playwright terpisah** (keadaan sama seperti suite:
tray dibuka, `dbar={x:0.5,y:1}`): rail `.drawbar.float` sekarang vertikal
44×530,7 di **x184 y273** (tengah chart), `elementFromPoint(206,388)` dan
`(194,406)` = `BUTTON.dt`. Pan mouse tray-terbuka: range tetap
`[968.75,1009]`; tray ditutup pan jalan `[962.16,1002.41]`. Mekanisme:
`placeBar` memetakan fraksi simpan ke `(lebar−44, tinggi−531)`, jadi fraksi
era tray-horizontal (termasuk yang diset tes `{0.5,1}`) kini menaruh rail
tinggi di tengah chart dan menelan drag/selection. Default segar
`dbar:null` memakai CSS `left:calc(100%−120px);top:118px` (kanan), jadi
dampak pengguna = yang pernah menyeret tray (posisi simpan lama) + tes.
Keputusan coding/desain: migrasi/jepit posisi simpan rail, dan/atau tes
menyetel `dbar` ke tepi kanan. Jangan sekadar melonggarkan assertion.
**N2 — dugaan, belum reproduksi persis:** probe pendekatan (legend terbuka +
8 indikator) menunjukkan `.legend` x2 y96 w262 **h364**,
`pointer-events:none` kecuali tombol `.lg-act`, dan
`elementFromPoint(150,240)=BUTTON.lg-act` — tombol aksi legend kini berada
di area badan chart dan dapat menelan awal drag sentuh N2 di (150,200).
Di probe itu drag (150,200) masih jalan, jadi perlu reproduksi keadaan
persis akhir M sebelum menyimpulkan.

## PASS / FAIL / BLOCKED
- PASS (snapshot awal run 1): draw 269/269; A–N 131/131.
- FAIL (snapshot run 3): draw 16 FAIL + crash; A–N 130 ok 1 FAIL (N2).
- BLOCKED: Android device/emulator (`adb`/`emulator` tidak ada di PATH,
  dicek 13:49 WIB). HP asli/live/APK: terbuka, tidak diklaim.
- Tidak dijalankan ulang QA ini: magnet ON/OFF 7/7 dan suite layout laptop
  (30 cek dimensi) — statusnya terbaca dari laporan, bukan terbukti di sini.

## Penilaian regresi
Regresi nyata dan deterministik yang masuk bersama perubahan paralel
`reverse-ui.css`/`e2e.mjs` setelah 13:52 WIB; bukan kegagalan lingkungan
sandbox (run 1 hijau di lingkungan sama, `app.js` tidak berubah). Karena
agen paralel masih mengubah `reverse-ui.css` sesudah run 3 (13:57 hash
`f5d6ca9e…`), vonis ini berlaku untuk snapshot run 3 — QA ulang wajib setelah
coding/desain membeku, sebelum klaim hijau/final apa pun.

## Verifikasi fase 4 — QA independen akhir putaran (14:15–14:20 WIB)
Sesudah: coding laptop hijau, rail HP vertikal, regresi rail/N2 diperbaiki,
perbaikan data aman fase 3 (sumber watchlist, grid 3 trek, penanda basi,
karantina state). QA tidak mengubah kode/test, tidak push. Perintah dari `web/`.

| Suite | Perintah | Waktu (WIB) | Hasil persis | Exit |
|---|---|---|---|---|
| draw | `TEST_ONLY=draw node test/e2e.mjs` | 14:15:44–14:17:26 | **269 ok, 0 gagal** | 0 |
| base (HP A–N) | `TEST_ONLY=base node test/e2e.mjs` | 14:17:26–14:18:18 | **131 ok, 0 gagal** | 0 |
| f4 | `TEST_ONLY=f4 node test/e2e.mjs` | 14:18:18–14:18:40 | **62 ok, 0 gagal** | 0 |
| f5 | `TEST_ONLY=f5 node test/e2e.mjs` | 14:18:40–14:19:11 | **124 ok, 0 gagal** | 0 |
| f6 | `TEST_ONLY=f6 node test/e2e.mjs` | 14:19:11–14:19:37 | **97 ok, 0 gagal** | 0 |
| f7 | `TEST_ONLY=f7 node test/e2e.mjs` | 14:20:08–14:20:37 | **96 ok, 0 gagal** | 0 |
| magnet | `node test/magnet-session.mjs` | 14:20:37–14:20:44 | **7/7 PASS, HASIL: PASS** | 0 |
| typecheck | `npm run typecheck` (`tsc --noEmit`) | 14:20:49 | bersih | 0 |

Catatan run: runtime restart memutus batch sesudah f6 selesai; f7+magnet
dijalankan ulang terpisah (tes idempoten, tidak ada proses tersisa) dan
hasilnya di atas. Magnet kini terkonfirmasi ulang sesudah fase 3: tombol UI
ON/OFF (`aria-pressed` ikut), OFF-1/OFF-2 titik mentah = piksel klik tidak
snap, ON snap persis ke OHLC, 3 trendline satu sesi, tanpa error JS/console.

Sinkronisasi `app/src/main/assets/www/` vs `web/static/` (md5 identik):
- `reverse-ui.css` `19b9168ec18bf4a5749f794016fb9007`
- `style.css` `5504c892d64ae16e908b6321e4f60ba5`
- `index.html` `c7bb6eed1c44160f9ae615b3ecc2131a`
- `dock.css` `8b6b0e2c57024c18d63edb4dc0692d97`

### PASS / FAIL / BLOCKED fase 4
- PASS: draw 269/0, base 131/0, f4 62/0, f5 124/0, f6 97/0, f7 96/0,
  magnet 7/7, typecheck, sinkronisasi www↔web/static 4/4 file.
- FAIL: tidak ada. Regresi rail (16 FAIL + crash) dan N2 dari run 2/3 tidak
  muncul lagi; angka f6 97 dan f4 62 cocok klaim fase 3 (cek baru termasuk).
- BLOCKED: Android device/emulator (`adb`/`emulator` tidak ada di PATH,
  dicek ulang fase 4). HP asli/live/APK belum terbukti, tidak diklaim.

### Penilaian fase 4
Klaim hijau terakhir **terkonfirmasi persis** oleh verifikasi independen:
semua angka cocok (269/131/124/97/96/62, magnet 7/7), semua exit 0.
Ini bukti mock Playwright saja — bukan HP asli, bukan live, bukan final.
