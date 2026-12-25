# Render D5 v38 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h id mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis: www render
v37 (docs/render-d5-v37/work/www), style.css dan dock.css diganti file
persis dari ZIP Kontol `apotheosis-v38-bukti.zip`.
`patch_d4_d1.py` TIDAK dijalankan. Viewport portrait 412x915,
landscape 915x412 (inner 1280x577 layout laptop), desktop 1440x900,
font normal + 1,3x simulasi inline sama v26. Data:
fixture-results-v38.json, d2d6-results-v38.json, d5-results-v38.json,
d5-functions-v38.json, redesign-results-v38.json, probe-v38.json,
probe-ctx-v38.json, auto-check-v38.json (D1),
auto-check-d2d6-v38.json, auto-check-d5-v38.json,
toggle-results-v38.json, MANIFEST-SHA256.txt, 59 screenshot.
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `5f06a23dad62cffd2f7e1eaeb3e3b0aae5c86bf916a7c1aacb39355f9f9e0c03`
  cocok persis tugas. Isi: README.md
  `7fffed4bdad8cce9e8050d7395b68fe1dfd71703b0025a7f96657308947d9723`,
  hasil.json
  `d7f664b64d09095c8cb69a123326a3f57f5a4586a88a00aade5123f992ef821b`,
  dock.css
  `204f42de8c086d6be40d91650f6d980821ee554a2c4f26027dd9b4b114a061eb`,
  patch_d4_d1.py
  `9d459b92859799f8d408a729ddf13d2570fc78bf4730d9a517e4cbf7da3d250f`,
  style.css
  `eb0ce0256819e56b4db601f0aeac8181201e0ea73b77999a75de3c72b8288ecc`.
- Render: app.js
  `55bc9f303d6d7aae4d2660512bd248516532e05b2258bf91f6708670d0f7c2a5`,
  style.css `eb0ce025…8ecc`, dock.css `204f42de…61eb` —
  **ketiganya cocok persis klaim Kontol**.
- Klaim model Kontol (layout 9/9, d4d1 52/52) tidak dijalankan ulang —
  berkasnya tidak ada di ZIP/lingkungan Verllya.

## Cek otomatis Verllya
- Regresi D1 **31/38** (v37: 30/38).
- D2+D6 kriteria final **41/41 PASS** (sama v37).
- D5 **41/51 PASS** cek ketat check-d5-v38.py (turun dari v37 43/51).
- Console/page error 0 semua probe.

## Lolos v38
- Desktop strip kini di dalam viewport: 1214,836 146x56 bottom892
  tepat syarat ≤892 dua font, tombol bottom884 tidak terpotong
  (v37 bottom903). Landscape strip bottom569 di dalam inner577.
- Portrait avatar `.pt-ava` kini tile 40x40 radius12 (v37 36 radius50%),
  font17 weight800. Title 17px semibold semua orientasi dua font.
- Lingkaran A/L/% 40x40 target48, strip h56 radius28 glass blur22
  saturate1.6, font tombol14. Portrait + simbol panjang gap sumbu
  tepat 8, irisan 0.
- Menu desktop pointer 18 item36, Tab terakhir idx17 bottom893<894
  outline solid2px, Esc; coarse/touch item48, Esc semua.
- Fungsi nyata utuh: L log, % pct, A auto; drag sumbu manual A hilang
  lalu klik A hidup; reload log persisten; seed idx tanpa tombol on
  tetap idx; seed invalid `ngawur` auto A on; compare log→ETHUSDT.P
  `Compare %` stored pct, hapus chip pulih log.
- D2 95/95 nama utuh tiga orientasi dua font; D6 dialog/footer/chip utuh.

## Gagal v38
- **Toggle sheet Lainnya/Gambar tetap gagal 6 kasus 3 orientasi**:
  klik 3x sheet tetap `sheet dock-more`, tidak pernah tertutup.
- **Strip laptop menimpa sumbu**: landscape irisan sumbu 578px²,
  tombol % irisan sumbu 72px², gap terukur -34 bukan 8; desktop
  irisan sumbu 884px², tombol % 144px², gap -34. Strip scrollW155>
  clientW146. Bottom lolos tapi posisi horizontal salah.
- **Title/legend laptop scroll>client dua font**: title scrollW208>
  clientW207 (245>244 font13), scrollH40>clientH28; legend
  scrollH35>clientH28. Portrait font13 + simbol panjang font13
  title scrollH31>clientH28.
- **Logo belum utuh**: portrait `.lg-logo` display:none 0x0, avatar
  tile40 radius12 tapi background transparan tanpa glass; laptop
  logo 40x40 radius12 di dalam legend h28 overflow hidden terpotong,
  title jadi `A BTCUSDT.P · 1h` + dot tampil (gagal D1 legend).
- **Pill belum h32**: h38,2 portrait / h46,6 font13 / h38 laptop.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Hash style/dock/app identik klaim Kontol, jadi hasil menilai file
aslinya; kegagalan bukan artefak rekonstruksi.
