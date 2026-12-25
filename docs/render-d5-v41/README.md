# Render D5 v41 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
`app/src/main/assets/www` (v40), app.js/style.css/dock.css diganti
file persis ZIP Kontol `apotheosis-v41-bukti.zip` (route override,
dock.css dilink setelah style.css di index.html basis).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
38 screenshot, JSON fixture/probe/probe-ctx/toggle/d2d6/d5/
d5-functions/redesign/auto-check x3, MANIFEST-SHA256.txt.
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `45ef13977c00baa7cc22926d277844562b0e79b1b5fcdaafe3fd90d992cd585a`
  (cocok SHA yang diberikan)
- app.js `241d1f0694b45f6ebd6f95f047933ba553e705c65a774915bbdedf05a48f9cef`
  (sama persis v40)
- style.css `361ed26573aa57588dff786b38dfde520b4e70142647d0c6a9dc70b240fdd5f4`
- dock.css `31b475602be2995ba1e2182aae98671fd1d5b98c8a93774206b719f745f28d4a`
- hasil.json ZIP hanya `{"versi":"v41","status":"menunggu render"}`,
  tidak ada klaim hash app/style/dock dari Kontol untuk dicocokkan
  selain ZIP.

## Hasil — sama persis v40, gagal visual
- D1 regresi **34/38** (v40: 34/38).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (v40: 45/51).
- Console/page error 0 semua probe.

## Lolos / tetap
- Toggle Gambar bekerja 3 orientasi: buka `sheet tall dock-sheet`
  → klik tertutup → klik buka lagi.
- Pill portrait h32 tepat (171x32; font13 tetap h32; simbol panjang
  181,5x32); avatar portrait tile40 radius12.
- Strip h56 radius28 glass blur22 saturate1.6, lingkaran A/L/% 40x40
  font14; portrait gap sumbu canvas 8; landscape bottom569;
  desktop bottom892 ≤892; irisan strip/sumbu/legend 0.
- Fungsi utuh: L log, % pct, A auto, drag sumbu manual (x405)
  A mati lalu klik A hidup, reload log persisten, seed idx tanpa
  tombol on, seed `ngawur` perilaku auto, compare log→ETHUSDT.P
  stored pct (`Compare %`) lalu klik chip pulih log.
- Reduced-motion: media match, transition/animation strip 1e-05s.
- Menu desktop 18 item36 pointer / 48 coarse, landscape 18 item48,
  portrait long-press 13 item (36+48x12) bottom915, Tab fokus
  idx17 bottom893 outline solid2px, Esc tutup.
- D2 95/95 nama utuh 3 orientasi 2 font, baris min52, chip sticky
  cat48, filter Tren 95→34→95; dialog maks720 footer sticky;
  pengaturan MODIFIKASI/Presisi terjangkau 3 orientasi
  (portrait lewat menu konteks → Chart settings).

## Gagal v41 (identik v40)
- **Toggle Lainnya/More tetap gagal 3 orientasi**: klik 3x sheet
  tetap `sheet tall`, tidak pernah tertutup. (Gambar beres.)
- **Title/legend scroll>client 6 kasus D5**: portrait font13 title
  scrollH33>28; laptop dua font title scrollW161>160 (246>245
  font13), scrollH30>28, legend scrollH35>28; simbol panjang
  font13 title scrollW363>330 scrollH33>28.
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua orientasi;
  portrait avatar glass yang terlihat, laptop tidak ada logo header.
- **Pill laptop h38** (bukan 32): landscape/desktop 125,6x38,
  font13 lebar176,4 h38.
- Strip laptop scrollW155>clientW146 (isi lebih lebar dari strip).

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Font 1,3x simulasi inline. Toggle Lainnya laptop diklik programatik
pada tombol More tersembunyi (0x0 di layout laptop), sama cara v40.
