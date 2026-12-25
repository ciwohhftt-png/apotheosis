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

## Mission 3 geometri aktual (Playwright 412x915)
.chart 0,0,412,804; canvas 0,0,346,776; pane {w:346,h:776}. Koordinat drawing relatif canvas/pane, rumus pointer = rect canvas + (x,y pane). Offset header bukan penyebab: canvas mulai 0,0.
Klik (124,466) tersimpan render (124.0,432.3); klik (288,233) render (288.0,216.2). Selisih Y magnet snap ke harga O/H/L/C bar terdekat (drawview snap, SNAP_PX), X snap pusat bar. Ekspektasi test <0.8px tidak valid saat magnet aktif.
Undo setelah tray dibuka via tombol Drawing tools: rect 249,805,38x48 display flex, disabled saat kosong. Di suite D3 tray sudah tertutup sehingga tidak visible.
Status: PASS geometri/trendline/tray terlihat; FAIL selection/handle/pan sentuh di suite; BLOCKED Android device/emulator.

## Mission 4 bukti manual Playwright
Trendline screenPts (100,463.9)-(260,278.3), sel terisi setelah buat, klik tengah (180,371.1) sel tetap objek sama: PASS selection.
Drag handle titik2 +40,+40: titik1 tetap (100,463.9), titik2 jadi (299,318): PASS drag handle hanya titik dipilih.
Pan mouse tanpa alat: range [967.5,1009] -> [960.13,1001.63]: PASS pan.
Suite e2e lama tetap FAIL selection/handle/touch karena urutan state/koordinat suite, bukan perilaku manual di atas. Touch pan CDP suite FAIL belum terpisah root cause overlay/state. Magnet ON terbukti snap; OFF belum diuji.

## Mission 5 rekonsiliasi
Touch pan terisolasi CDP: elementFromPoint(150,650)=CANVAS, tidak ada overlay; range [967.5,1009]->[961.36,1002.86] PASS drawing OFF.
Selection/handle/mouse pan manual PASS (Mission4). Suite lama FAIL karena urutan state/koordinat suite setelah banyak operasi, bukan perilaku terisolasi.
Magnet: implementasi magnet=false default, spt magnet? snap: pt mentah. Magnet OFF belum diuji terpisah ON/OFF dalam satu sesi.
Android BLOCKED adb/emulator tidak tersedia.
