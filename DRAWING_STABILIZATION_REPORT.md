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

## Mission 6 magnet ON/OFF satu sesi (2026-12-26, Playwright mock 412x915)
Script: `web/test/magnet-session.mjs` (jalankan dari `web/`: `node test/magnet-session.mjs`, exit 0). Satu sesi, 3 trendline, titik klik identik di semua fase: P1 (57,560), P2 (147,388) relatif pane (pane 338x772). Klik = pusat bar +2,9px dan high bar +8px (di dalam SNAP_PX=14, mode weak). Target snap: P1 (54,31, 551,53) high 90562.6 t=1798164000; P2 (144,44, 379,74) high 91430.7 t=1798203600.
- OFF-1 (default, aria-pressed=false): tersimpan render persis piksel klik (57,560)/(147,388), harga mentah 90519.78/91388.97, jarak dari target snap +2,69/+8,47px dan +2,56/+8,26px. Tidak snap.
- ON lewat tombol UI Magnet: aria-pressed=true, draw.magnet=true, st.magnet=true. Klik sama tersimpan (54,31, 551,53)/(144,44, 379,74) = pusat bar + high persis (p=90562.6/91430.7, t=awal bar), bergeser -2,69/-8,47px dan -2,56/-8,26px dari klik. Snap terbukti.
- OFF-2 lewat tombol UI lagi: aria-pressed=false, tersimpan kembali persis piksel klik dan harga mentah yang sama dengan OFF-1. Tidak snap lagi.
Status: PASS magnet ON/OFF satu sesi (menggantikan catatan "OFF belum diuji" di Mission 4/5). 3 trendline tercipta, tanpa error JS/console. Bukti visual: `~/workspace/proactivity/apotheosis-magnet.png` (garis ON sejajar bergeser ke high, dua garis OFF tumpang tindih). Mock, bukan perangkat Android (tetap BLOCKED adb/emulator). Kode app tidak diubah; tidak ada bug nyata ditemukan.

## Mission 7 legend/watchlist HP (2026-12-26 siang, Playwright mock 412x915)
Suite gambar lama ternyata hijau: TEST_ONLY=draw 269 ok 0 gagal. Suite penuh awalnya crash di H: tombol .sym tidak bisa diklik karena .lg-tg position:static + ::after absolute menempel ke ancestor berposisi, jadi lapisan sentuh tak terlihat menutupi header (elementFromPoint tengah .sym = lg-tg). Fix reverse-ui.css: lg-tg position:relative.
OHLC HP mati total: dock.css display:none!important menimpa pref user. Fix: chart.ts toggle class lg-ohlc-on, reverse-ui menampilkan .lg-ohlc hanya bila pref nyala + legend dibuka; legend digeser left:48 (di kanan tombol lipat), right:76, kolom, font OHLC 11px agar tidak terpotong. Bukti: ~/workspace/proactivity/apotheosis-legend-ohlc.png (O/H/L/C utuh).
Header Daftar Pantau HP disembunyikan CSS untuk desain sr-watch yang JS-nya tidak pernah dibuat: menu daftar/edit/cari/ganti daftar tidak terjangkau. Fix: wbar/wtabs ditampilkan lagi di phone.
Ekspektasi tes usang diselaraskan ke desain acuan HP (bukan fungsi dihapus): A5 gerigi skala memang sembunyi di HP (skala via Lainnya, terbukti G2-G4), fullscreen HP di toolbar bawah (tombol header sembunyi), panel kanan laptop 347px (spec v56).
Hasil sementara: suite penuh A-O lolos tanpa FAIL sampai P; F0/F2 44 ok 0 gagal. Belum push GitHub (perintah Leo selesai total dulu), belum uji HP asli/APK.
