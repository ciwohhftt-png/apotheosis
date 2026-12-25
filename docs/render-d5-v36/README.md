# Render D5 v36 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h id mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis: www
rekonstruksi v35 (docs/render-d5-v35/work/www), style.css dan dock.css
diganti file persis dari ZIP Kontol
`apotheosis-v36-bukti.zip`. `patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577 layout
laptop), desktop 1440x900, font normal + 1,3x simulasi inline sama v26.
Data: fixture-results-v36.json, d2d6-results-v36.json,
d5-results-v36.json, d5-functions-v36.json, redesign-results-v36.json,
probe-v36.json, probe-ctx-v36.json, auto-check-v36.json (D1),
auto-check-d2d6-v36.json, auto-check-d5-v36.json, 59 screenshot.
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `62f18dc226b2ff27975bdab80488b7020a5a94952f2f121aee822e56ac4742c0`
  cocok persis tugas. Isi: README.md
  `a77d300c3d8158fdbafd7fdb913771d0c32034ae7a550c32487033796269d7cf`,
  hasil.json
  `7617d93d6dc2866816697157a728575b7f7fa2167fe2152c604ae82e4857c17a`,
  dock.css
  `fa92ab7b04efec4cd341765a3702260409f73093510f274ad7bb661987597330`,
  patch_d4_d1.py
  `9d459b92859799f8d408a729ddf13d2570fc78bf4730d9a517e4cbf7da3d250f`,
  style.css
  `b4c00b03683f7bcdee06049af64304e25377c4c0cf04bb3d2a46993e9334a0aa`.
- Render: app.js
  `55bc9f303d6d7aae4d2660512bd248516532e05b2258bf91f6708670d0f7c2a5`,
  style.css `b4c00b03…a0aa`, dock.css `fa92ab7b…7330` —
  **ketiganya cocok persis klaim Kontol** (bukan rekonstruksi lagi;
  file asli memuat komentar + aturan yang salinan v35 tidak punya).
- Klaim cek model Kontol (check-layout 9/9, check-d4d1 52/52,
  check-tools 14/14) tidak dijalankan ulang — berkasnya tidak ada di
  ZIP/lingkungan Verllya.

## Cek otomatis Verllya
- Regresi D1 **32/38** (v35: 38/38) — regresi toggle, lihat bawah.
- D2+D6 kriteria final **41/41 PASS** (v35: 40/41; menu coarse kini 48).
- D5 **43/51 PASS** pada cek ketat check-d5-v36.py (v35: 37/51).
- Console/page error 0 semua probe.

## Lolos v36
- Lingkaran A/L/% 40x40 target ::after 48 semua orientasi dua font
  (specificity laptop 44 v35 tertutup). Strip h56 radius28
  backdrop blur(22px) saturate(1.6) semua orientasi dua font.
- Menu desktop pointer 18 item36 bbox 256,6x630, item terakhir fokus
  Tab idx17 bottom893<894 outline solid 2px, Esc menutup;
  desktop-coarse item48, landscape-touch item48, portrait-touch
  item48 (baris judul 36), Esc semua.
- Portrait + simbol panjang: strip h56, jarak sumbu tepat 8, irisan
  sumbu/legend/ff/sel/USDT 0, title+legend scroll=client
  (330=330, panjang 324=324, scrollH28=clientH28) dua font.
- Fungsi nyata: klik L stored log, % stored pct, A stored auto;
  drag sumbu manual A on hilang, klik A hidup lagi; reload log
  persisten; seed idx tanpa tombol on tetap idx sesudah reload;
  seed invalid `ngawur` perilaku auto A on; compare desktop dari log
  ke ETHUSDT.P mode `Compare %` stored pct, hapus chip pulih log.
- D2 95/95 nama utuh tiga orientasi dua font; dialog/footer/chip/
  pengaturan D6 utuh (41/41).

## Gagal v36
- **Regresi D1 toggle sheet (6 kasus, 3 orientasi)**: sheet
  `dock-more` fixture tidak pernah tertutup. Klik Lainnya 3x dan
  Gambar 3x (mouse, hitTitle benar Lainnya/Gambar) sheet tetap
  `sheet dock-more`; klik `.sheet .x` pun tidak menutup
  (closed masih sheet 370,8x519,9 portrait). Di basis v35 klik yang
  sama mengenai `backdrop on` lalu sheet tertutup; di v36 backdrop
  tidak lagi menutupi tombol (aturan asli backdrop portrait
  padding-bottom219/align-items:flex-end) dan handler Lainnya saat
  sheet terbuka tidak menutup. Screenshot `*-closed.png` masih
  menampilkan sheet terbuka.
- **Desktop strip keluar viewport dua font**: strip
  1286,855 146x56 bottom911 > 900 dan syarat ≤892; tombol
  bottom903 terpotong bawah di screenshot. Irisan sumbu 462px²
  (strip right1432 melewati axis left1326; gap terukur -106).
  Landscape strip 1126,522 146x56 bottom578 > inner577, gap -106,
  tombol L/% berada di rentang x sumbu (irisan 0 hanya karena strip
  di bawah plot). Syarat gap8 hanya lolos portrait/simbol panjang.
- **Title/legend laptop scroll>client dua font**: title
  scrollH30/clientH28, legend scrollH42/clientH28, title bbox
  melebar penuh (landscape 70,54 1000x28; desktop 70,54 1160x28)
  karena aturan asli `.legend{display:block;flex-wrap:wrap}`.
  Teks terbaca satu baris, tapi scroll≠client.
- **Redesign logo tidak tampil**: `.lg-logo` display:none bbox 0x0
  semua orientasi dua font — aturan width/height40 radius12 v36
  kalah dari aturan sembunyi sebelumnya, jadi logo40 target48
  tidak terbukti. Yang terlihat portrait avatar `.pt-ava` A biru
  36x36 radius50% font17; laptop tidak ada logo header.
- **Redesign teks sebagian**: title font portrait13px, laptop15px
  semibold (spec 17); pill h38,2 portrait / h38 laptop radius999
  (spec h32), font pill 16/14; tombol strip font portrait11px,
  laptop14px. Legend h28 lolos portrait, laptop h28 tapi
  scrollH42. Strip glass radius28 blur22 saturate1.6 lolos computed,
  tapi strip laptop terpotong viewport dan padding8 membuat
  scrollW155>clientW146.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Hash style/dock/app kini identik klaim Kontol, jadi hasil ini menilai
file aslinya; kegagalan di atas bukan artefak rekonstruksi.
