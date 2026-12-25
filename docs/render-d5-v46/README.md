# Render D5 v46 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v46-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
38 screenshot, 12 JSON, MANIFEST-SHA256.txt (38 PNG).
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `f08d6602c263d5b91613ee8d8744fecbf25fdd397c1e0b1ed724f90db932dd45`
- app.js `2c9ddefa896f618f583b6bb05381db82449ee9934119737a6509cc155cbdd954` (berubah dari v45)
- style.css `40482d53fd679a26dfd53bba0a95da39ba17d4ca0dd0f28f6cfac58420d02fde` (sama v43-v45)
- dock.css `2ad84feeb4715a1483161ac0d57baa032800693c3761403a3516c99d7d2cbe83` (sama v43-v45)
- hasil.json ZIP `{"versi":"v46","tombol":"button.tool aria-label=More","status":"menunggu render"}`;
  tidak ada klaim hash app/style/dock di dalam ZIP untuk dicocokkan.

## Hasil — gagal visual, tapi toggle Lainnya BERES
- D1 regresi **37/38** (v45: 34/38, naik karena toggle Lainnya).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (sama v45; gagalnya 6 kasus title).
- Console/page error 0 semua probe.

## Lolos / kemajuan nyata v46
- **Toggle Lainnya/More bekerja 3 orientasi**: klik buka
  `sheet tall` -> klik tertutup (null) -> klik buka lagi.
  Handler sekarang di tombol dock yang benar
  `button.tool[aria-label="More"]`.
- Bbox tombol More (`bbox-toggle-v46.json`): portrait terlihat
  38,4x48 di x205,9 y813; landscape/desktop 0x0 tersembunyi
  (klik programatik, sama cara v45).
- Toggle Gambar bekerja 3 orientasi: `sheet tall dock-sheet`
  -> tertutup -> buka lagi.
- Pill h32 semua orientasi dua font: portrait 171x32/256,3x32;
  laptop 125,6x32/176,4x32.
- Strip h56 radius28 glass lingkaran 40x40; landscape bottom569;
  desktop bottom892; irisan strip/sumbu/legend 0.
- Fungsi A/L/% + drag sumbu manual + reload log + seed idx/ngawur
  + compare pulih utuh. Reduced-motion 1e-05s.
- Menu desktop 18 item36/48, landscape 18 item48, portrait
  long-press 13 item, Tab/Esc. D2 95/95 nama utuh.

## Gagal v46 (sisa sama v45)
- **Title/legend scroll>client 6 kasus D5**: portrait font13
  title scrollH33>28; laptop dua font title scrollW161>160
  (246>245 font13), scrollH30>28, legend scrollH35>28; simbol
  panjang font13 title scrollW363>330 scrollH33>28. Ini juga
  satu-satunya gagal D1 (legend portrait font13).
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua
  orientasi; laptop tanpa logo header.
- Strip laptop scrollW155>clientW146.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Font 1,3x simulasi inline. Toggle Lainnya landscape/desktop
diklik programatik pada tombol More tersembunyi 0x0.
