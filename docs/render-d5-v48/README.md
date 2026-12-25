# Render D5 v48 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v48-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline !important.
38 screenshot, 12 JSON, MANIFEST-SHA256.txt (38 PNG).
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `0c593ab6747d2d0fdd31505b3f83c031d23c423c342fb3e3789fc6ca1dca800c`
  cocok klaim.
- app.js `2c9ddefa896f618f583b6bb05381db82449ee9934119737a6509cc155cbdd954`
  cocok klaim, sama v46/v47.
- style.css `d366bd0ef06b14f8b0a8ac005445026c3459925c6af56175dd498dbb5d56a0a6`
  cocok klaim (berubah).
- dock.css `510d464ae3672eeb0d4588a08651e4418c6f0d7157751a061da0a1c2a2c342c7`
  cocok klaim (berubah).
- hasil.json ZIP `{"versi":"v48","status":"menunggu render"}`;
  tidak ada klaim hash app/style/dock di dalam ZIP untuk dicocokkan.
- Diff v47->v48 hanya CSS di akhir style+dock (app.js dan
  patch_d4_d1.py identik):
  `html .scales{padding:0!important;width:155px!important;min-width:155px!important}`
  dan
  `html .legend .lg-title{line-height:20px!important;font-size:15px!important}`.

## Hasil — gagal visual, skor identik v47
- D1 regresi **37/38** (sama v46/v47).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (sama v46/v47; gagalnya 6 kasus title).
- Console/page error 0 semua probe.

## Kemajuan terukur v48
- Strip laptop terbuka scrollW155=clientW155 dua font
  (v47 155>146): aturan width155+padding0 menyelesaikan
  scroll strip laptop. Strip h56, landscape bottom569,
  desktop bottom892 dipertahankan.
- Title portrait font13 scrollH29>28 (v47 31>28) dan
  simbol panjang font13 scrollH29>28: membaik, belum lolos.
- Title laptop menyempit (w145,1 normal; 177,8 font13)
  karena font15, tapi scroll tetap melebihi client.

## Lolos / dipertahankan
- Toggle Lainnya/More dan Gambar bekerja 3 orientasi
  (buka -> tertutup -> buka lagi).
- Pill h32 semua orientasi dua font.
- Strip terbuka (klik gear skala) h56 radius28 glass
  lingkaran 40x40; irisan strip/sumbu/legend 0; jarak
  sumbu portrait 8.
- Fungsi A/L/% + drag sumbu manual + reload log + seed
  idx/ngawur + compare pct sementara pulih log.
  Reduced-motion 1e-05s.
- Menu desktop 18 item36/48, landscape 18 item48, portrait
  long-press 13 item bottom915, Tab index17 outline2px Esc.
  D2 95/95 nama utuh, chip Tren 95->34->95, pengaturan
  terjangkau 3 orientasi.

## Gagal v48 (sisa sama v47)
- **Title/legend scroll>client 6 kasus D5**: portrait font13
  title scrollH29>28; laptop dua font title scrollW146>145
  (179>178 font13), scrollH30>28, legend scrollH35>28;
  simbol panjang font13 title scrollH29>28. Ini juga
  satu-satunya gagal D1 (legend portrait font13).
  Aturan v48 font15/line-height20 tidak menurunkan
  scrollHeight laptop (tetap 30) dan legend (tetap 35).
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua
  orientasi; laptop tanpa logo header.
- Strip portrait terbuka sekarang scrollW162>clientW155
  (font13 170>155); v47 portrait 162=162. Width155 tetap
  memotong konten strip portrait (termasuk label USDT),
  walau strip laptop beres.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Font 1,3x simulasi inline !important (metode harness render ini).
Toggle Lainnya landscape/desktop diklik programatik pada tombol
More tersembunyi 0x0. Simbol panjang mock tidak ada di
fixture exchange, chart menampilkan connection problem,
title/pill tetap terukur.
