# Render D5 v43 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v43-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
38 screenshot, 11 JSON fixture/probe/probe-ctx/toggle/d2d6/d5/
d5-functions/redesign/auto-check x3, MANIFEST-SHA256.txt (38 PNG).
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `8a174b52b1e30545d777b64fc050ba4b90fe8eaf2ac0d82a9ca101c5c902d224`
- app.js `241d1f0694b45f6ebd6f95f047933ba553e705c65a774915bbdedf05a48f9cef`
  (sama persis v40/v41/v42)
- style.css `40482d53fd679a26dfd53bba0a95da39ba17d4ca0dd0f28f6cfac58420d02fde`
- dock.css `2ad84feeb4715a1483161ac0d57baa032800693c3761403a3516c99d7d2cbe83`
- hasil.json ZIP hanya `{"versi":"v43","status":"menunggu render"}`;
  tidak ada klaim hash app/style/dock di dalam ZIP untuk dicocokkan.
- Diff v42->v43 hanya 1 aturan tambahan di akhir style.css dan
  dock.css: `html[data-layout=laptop] .lt-top .sym{height:32px
  !important;min-height:32px!important;max-height:32px!important}`
  (selector persis aturan lama pill38).

## Hasil — gagal visual, pill laptop beres
- D1 regresi **34/38** (v42: 34/38).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (v42: 45/51).
- Console/page error 0 semua probe.

## Lolos / kemajuan
- **Pill laptop h32 computed BERES**: landscape/desktop `.sym`
  bbox 125,6x32 normal, 176,4x32 font13, y6 bottom38,
  scrollW=clientW (126/176), scrollH=clientH=32. Portrait tetap
  h32 (171x32; font13 256,3x32).
- Toggle Gambar bekerja 3 orientasi: buka `sheet tall dock-sheet`
  -> klik tertutup -> klik buka lagi.
- Avatar portrait tile40 radius12 glass blur22 saturate1.6.
- Strip h56 radius28 glass, lingkaran A/L/% 40x40 font14; portrait
  gap sumbu 8 strip scroll=client; landscape bottom569; desktop
  bottom892 <=892; irisan strip/sumbu/legend 0.
- Fungsi utuh: L log, % pct, A auto, drag sumbu manual A mati lalu
  klik A hidup, reload log persisten, seed idx tanpa tombol on,
  seed `ngawur` perilaku auto, compare log->ETHUSDT.P stored pct
  (`Compare %`) lalu klik chip pulih log.
- Reduced-motion: media match, transition/animation strip 1e-05s.
- Menu desktop 18 item36 pointer / 48 coarse, landscape 18 item48,
  portrait long-press 13 item bottom915, Tab fokus idx17 outline
  solid2px, Esc tutup.
- D2 95/95 nama utuh 3 orientasi 2 font, baris min52, chip sticky
  cat48, filter Tren 95->34->95; dialog maks720 footer sticky;
  pengaturan MODIFIKASI/Presisi terjangkau 3 orientasi.

## Gagal v43 (sisa sama v42)
- **Toggle Lainnya/More tetap gagal 3 orientasi**: klik 3x sheet
  tetap `sheet tall`, tidak pernah tertutup. (Gambar beres.)
- **Title/legend scroll>client 6 kasus D5**: portrait font13 title
  scrollH33>28; laptop dua font title scrollW161>160 (246>245
  font13), scrollH30>28, legend scrollH35>28; simbol panjang
  font13 title scrollW363>330 scrollH33>28.
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua orientasi;
  portrait avatar glass yang terlihat, laptop tidak ada logo header.
- Strip laptop scrollW155>clientW146 (isi lebih lebar dari strip).

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Font 1,3x simulasi inline. Toggle Lainnya laptop diklik programatik
pada tombol More tersembunyi (0x0 di layout laptop), sama cara v42.
