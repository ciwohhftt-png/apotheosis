# Render D5 v42 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v42-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
38 screenshot, JSON fixture/probe/probe-ctx/toggle/d2d6/d5/
d5-functions/redesign/auto-check x3, MANIFEST-SHA256.txt.
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `832ad4786045f48fd59a48b53037e7c8aea2e301f7a7566340e663cb4a13b06c`
  (cocok SHA yang diberikan)
- app.js `241d1f0694b45f6ebd6f95f047933ba553e705c65a774915bbdedf05a48f9cef`
  (sama persis v40/v41)
- style.css `ca52f235412b66c3f064b89da50bf362e3fc43fd847074bd8034f85010509078`
- dock.css `efbf3ab2f9b18ec5b87e36fd0ca511cba25f55aced826a4b7c268e1b1c5bf398`
- hasil.json ZIP: selector_sym "app.js 1 template, style 5 aturan",
  status menunggu render. Tidak ada klaim hash app/style/dock lain.
- Diff v41->v42 hanya 1 aturan tambahan di akhir style.css dan
  dock.css: `html .sym,html[data-layout=laptop] .sym{height:32px
  !important;min-height:32px!important;max-height:32px!important;
  overflow:hidden!important}`.

## Hasil — sama persis v41, gagal visual
- D1 regresi **34/38** (v41: 34/38).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (v41: 45/51).
- Console/page error 0 semua probe.

## Lolos / tetap
- Toggle Gambar bekerja 3 orientasi: buka `sheet tall dock-sheet`
  -> klik tertutup -> klik buka lagi.
- Pill portrait h32 tepat (171x32; font13 256,3x32); avatar portrait
  tile40 radius12 glass blur22 saturate1.6.
- Strip h56 radius28 glass, lingkaran A/L/% 40x40 font14; portrait
  gap sumbu 8, strip scroll=client; landscape bottom569; desktop
  bottom892 <=892; irisan strip/sumbu/legend 0.
- Fungsi utuh: L log, % pct, A auto, drag sumbu manual A mati lalu
  klik A hidup, reload log persisten, seed idx tanpa tombol on,
  seed `ngawur` perilaku auto, compare log->ETHUSDT.P stored pct
  (`Compare %`) lalu klik chip pulih log.
- Reduced-motion: media match, transition/animation strip 1e-05s.
- Menu desktop 18 item36 pointer / 48 coarse, landscape 18 item48,
  portrait long-press 13 item bottom915, Tab fokus idx17 bottom893
  outline solid2px, Esc tutup.
- D2 95/95 nama utuh 3 orientasi 2 font, baris min52, chip sticky
  cat48, filter Tren 95->34->95; dialog maks720 footer sticky;
  pengaturan MODIFIKASI/Presisi terjangkau 3 orientasi.

## Gagal v42 (identik v41)
- **Pill laptop tetap h38, aturan v42 kalah spesifik**: landscape/
  desktop `.sym` bbox 125,6x38 (font13 176,4x38), scrollH=clientH=38.
  Aturan lama dock.css `html[data-layout=laptop] .lt-top .sym
  {height:38px!important;max-height:38px!important}` lebih spesifik
  daripada aturan v42 `html[data-layout=laptop] .sym`. Computed
  height tetap 38, bukan 32.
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
pada tombol More tersembunyi (0x0 di layout laptop), sama cara v41.
