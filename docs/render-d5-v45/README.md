# Render D5 v45 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v45-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
38 screenshot, 11 JSON, MANIFEST-SHA256.txt (38 PNG).
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `1e67344e8a1714d5534441dd64da307dbe6eb5701bb0864ae6c2053788bee58c`
- app.js `a5af720ea7417f7a9c968127528541cf01d9c1dff71b89cfd643a2b00c25e0b5`
- style.css `40482d53fd679a26dfd53bba0a95da39ba17d4ca0dd0f28f6cfac58420d02fde` (sama v43/v44)
- dock.css `2ad84feeb4715a1483161ac0d57baa032800693c3761403a3516c99d7d2cbe83` (sama v43/v44)
- hasil.json ZIP `{"versi":"v45","selector":"sheet.tall:not(.dock-sheet)","status":"menunggu render"}`;
  tidak ada klaim hash app/style/dock di dalam ZIP untuk dicocokkan.
- Diff v44->v45 hanya selector di handler `.sb-more` (More gambar
  terpilih): `.sheet.dock-more` -> `.sheet.tall:not(.dock-sheet)`.
  Handler tombol Lainnya/More dock tetap tidak disentuh.

## Hasil — gagal visual, identik v44
- D1 regresi **34/38** (v44: 34/38).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (v44: 45/51).
- Console/page error 0 semua probe.

## Lolos
- Pill h32 semua orientasi dua font: portrait 171x32 / 256,3x32;
  laptop 125,6x32 / 176,4x32, bottom38.
- Toggle Gambar bekerja 3 orientasi: buka `sheet tall dock-sheet`
  -> klik tertutup -> klik buka lagi.
- Strip h56 radius28 glass, lingkaran 40x40; portrait strip
  scroll=client; landscape bottom569; desktop bottom892;
  irisan strip/sumbu/legend 0.
- Fungsi A/L/% + drag sumbu manual + reload log + seed idx/ngawur
  + compare pulih utuh. Reduced-motion 1e-05s.
- Menu desktop 18 item36/48, landscape 18 item48, portrait
  long-press 13 item, Tab/Esc. D2 95/95 nama utuh, chip Tren
  95->34->95, pengaturan terjangkau.

## Gagal v45 (sama persis v44)
- **Toggle Lainnya/More tetap gagal 3 orientasi**: klik 3x sheet
  tetap `sheet tall`, tidak pernah tertutup. Selector baru v45
  dipasang di handler `.sb-more` yang salah, bukan tombol
  Lainnya dock.
- **Title/legend scroll>client 6 kasus D5**: portrait font13 title
  scrollH33>28; laptop dua font title scrollW161>160 (246>245),
  scrollH30>28, legend scrollH35>28; simbol panjang font13 title
  scrollW363>330 scrollH33>28.
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua orientasi;
  laptop tanpa logo header.
- Strip laptop scrollW155>clientW146.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Font 1,3x simulasi inline. Toggle Lainnya laptop diklik programatik
pada tombol More tersembunyi, sama cara v44.
