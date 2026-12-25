# Render D5 v47 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www repo
v40, app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v47-bukti.zip` (route override, dock setelah style).
`patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline !important.
38 screenshot, 12 JSON, MANIFEST-SHA256.txt (38 PNG).
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `d4f43bcf423a2cc197b78258bcdc8dd03dbba3808b7e1cf88e45f38438b240c4`
- app.js `2c9ddefa896f618f583b6bb05381db82449ee9934119737a6509cc155cbdd954` (sama v46)
- style.css `05efe9a7cdbc01da521ca56865567b85fc163cba38796539d3c8079bfa265aa1` (berubah)
- dock.css `6443ac026aa7cc23fde0dcb06c838f22f7999bfe45ca010038101ec2e67e952d` (berubah)
- hasil.json ZIP `{"versi":"v47","status":"menunggu render"}`;
  tidak ada klaim hash app/style/dock di dalam ZIP untuk dicocokkan.
- Diff v46->v47 hanya CSS di akhir style+dock:
  `.legend,.lg-title{height:28px;max-height:28px;overflow:hidden}`
  dan `.scales{width:auto;min-width:146px}`.

## Hasil — gagal visual, identik skor v46, tanpa kemajuan terukur
- D1 regresi **37/38** (sama v46).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (sama v46; gagalnya 6 kasus title).
- Console/page error 0 semua probe.

## Lolos / dipertahankan
- Toggle Lainnya/More dan Gambar bekerja 3 orientasi
  (buka -> tertutup -> buka lagi).
- Pill h32 semua orientasi dua font.
- Strip terbuka (klik gear skala) h56 radius28 glass
  lingkaran 40x40; landscape bottom569; desktop bottom892;
  irisan strip/sumbu/legend 0.
- Fungsi A/L/% + drag sumbu manual + reload log + seed
  idx/ngawur + compare pct sementara pulih log.
  Reduced-motion 1e-05s.
- Menu desktop 18 item36/48, landscape 18 item48, portrait
  long-press 13 item bottom915, Tab index17 outline2px Esc.
  D2 95/95 nama utuh, chip Tren 95->34->95, pengaturan
  MODIFIKASI/Presisi terjangkau 3 orientasi.

## Gagal v47 (sisa sama v46)
- **Title/legend scroll>client 6 kasus D5**: portrait font13
  title scrollH31>28; laptop dua font title scrollW161>160
  (198>197 font13), scrollH30>28, legend scrollH35>28;
  simbol panjang font13 title scrollH31>28. Ini juga
  satu-satunya gagal D1 (legend portrait font13).
  Aturan v47 height28+overflow:hidden tidak mengubah
  scrollHeight konten, jadi tidak menyelesaikan.
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua
  orientasi; laptop tanpa logo header.
- Strip laptop terbuka scrollW155>clientW146;
  `width:auto;min-width:146px` tidak melebarkan strip.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Font 1,3x simulasi inline !important (metode harness render ini;
nilai font13 bisa beda tipis dari render v46). Toggle
Lainnya landscape/desktop diklik programatik pada tombol
More tersembunyi 0x0. Simbol panjang mock tidak ada di
fixture exchange, chart menampilkan connection problem,
title/pill tetap terukur.
