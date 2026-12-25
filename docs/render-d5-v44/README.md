# Render D5 v44 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v44-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
38 screenshot, 11 JSON, MANIFEST-SHA256.txt (38 PNG).
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `b16b1a06ba6e5e504d4635d36c8bd46850d8976c774616716ea6d183c10982a6`
- app.js `2f181a16b9689e26dc6e3445f5b0aabcdd78dc15075d9dccae79ff0a92b21314`
- style.css `40482d53fd679a26dfd53bba0a95da39ba17d4ca0dd0f28f6cfac58420d02fde` (sama v43)
- dock.css `2ad84feeb4715a1483161ac0d57baa032800693c3761403a3516c99d7d2cbe83` (sama v43)
- hasil.json ZIP hanya `{"versi":"v44","status":"menunggu render"}`;
  tidak ada klaim hash di dalam ZIP untuk dicocokkan.
- Diff v43->v44 hanya handler tombol More gambar terpilih
  (`.sb-more`): bila `.sheet.dock-more` ada, klik `button.x`-nya;
  selain itu `t.more()`. Handler Lainnya/More dock tidak disentuh.

## Hasil — gagal visual, identik v43
- D1 regresi **34/38** (v43: 34/38).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (v43: 45/51).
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

## Gagal v44 (sama persis v43)
- **Toggle Lainnya/More tetap gagal 3 orientasi**: klik 3x sheet
  tetap `sheet tall`, tidak pernah tertutup. Perubahan v44 hanya
  menyentuh More gambar terpilih, bukan Lainnya dock.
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
pada tombol More tersembunyi, sama cara v43.
