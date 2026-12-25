# Drawing Stabilization Report
## Terverifikasi
Trendline drag kedua: down pts=1, move float, up n=2 (Playwright mock). Tap-tap trend pertama n=1.
## Root cause terpisah
A Piksel: test Y=box.y+paneH*f, stored y432 vs ekspektasi465 selisih33px header di dalam .chart; geometri test usang terhadap layout, bukan transformasi chart. X tepat.
B Sentuh geser: koordinat sentuh test ikut offset layout/overlay rail-nav, pan tidak terpicu pada titik uji.
C Selection/handle: koordinat handle test bergeser offset sama, hit-test meleset.
D Undo: tombol ada di drawbar tray; tray tertutup setelah pilih alat pada UI sekarang sehingga locator tidak visible, timeout. History stack belum terverifikasi lewat tombol.
## Regression
TEST_ONLY=draw: pembuatan trend lewat, FAIL piksel/sentuh/selection/handle, timeout Undo. Belum hijau, misi belum selesai.
## Source truth
Runtime www; web/ tidak otomatis masuk APK.
## Risiko
Perlu perbaiki geometri test ke pane top aktual + buka tray sebelum Undo, lalu rerun penuh. Mock bukan perangkat Android; adb/emulator tidak tersedia.
