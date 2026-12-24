# QA Checklist rilis — Apotheosis 0.7.0 (versionCode 10)

Audit total 2026-12-24 atas perintah Gehe: cek satu-satu, tes satu-satu, perbaiki
satu-satu, jangan ada yang terlewat — aplikasi akan dibagikan ke orang lain.
Status: **Lolos** / **Diperbaiki** (cacat ditemukan & dibetulkan siklus ini) /
**Gagal** (belum bisa, alasan jujur). Bukti = suite e2e Playwright + mock format
resmi bursa; **belum ada tes HP fisik / exchange live siklus ini**.

Baseline sebelum perbaikan: tsc bersih, build OK, suite penuh 1033 ok/0 gagal.

## 1. Boot pertama
- Diperbaiki: chart awal sekarang **bersih** tanpa EMA/RSI/Stoch bawaan
  (`IND_DEFAULTS` ema/rsi/stoch=false), seperti screenshot acuan Gehe.
  State lama tidak diubah: pilihan indikator user yang tersimpan tetap utuh
  (`cleanInd` hanya mengisi field yang hilang). Bukti: f16.
- Lolos: tema Acuan default, bahasa+angka Indonesia, pil simbol, legend satu baris.

## 2. Data 4 exchange (Binance/Bybit/Bitget/OKX spot+perp)
- Diperbaiki: candle simbol lama **dibersihkan seketika** saat ganti simbol/TF
  (`feed.open` → `onReset([])`), tidak lagi tampil di bawah nama simbol baru
  saat loading/error. Bukti: f16.
- Diperbaiki: validasi candle ketat (OHLC > 0, high ≥ max(open,close) ≥ min ≥ low),
  volume NaN/negatif → 0; tick WS Bybit/Bitget menyaring price>0 & size valid.
- Diperbaiki: tick bertimestamp masa depan (>2 menit) ditolak — tidak meracuni feed.
- Diperbaiki: OKX perp berawalan 1000 (mis. 1000PEPE-USDT-SWAP) memakai instId asli
  + `ctVal`; volume WS swap dikali ctVal (kontrak → base). Bukti: f16 (mock fixture).
- Diperbaiki: tick spot Bitget tanpa `pricePrecision` tidak lagi NaN.
- Diperbaiki: `net.ts` timeout 15 dtk, hormati `Retry-After`, backoff+jitter,
  4xx deterministik tidak di-retry (anti ban IP rate-limit).
- Diperbaiki: cache daftar simbol hanya segar bila **semua** bursa sukses
  (bursa yang gagal tidak terkunci hilang 6 jam).
- Diperbaiki: ticker basi ditandai (`TickerStore.updatedAt`/`stale()`), harga ≤0 dibuang.
- Diperbaiki: presisi koin kecil — desimal sampai 12, `decimalsOf` 14 digit,
  Jelajahi format per harga (bukan 4 desimal rata) + dedupe koin lintas bursa.
- Lolos: cari/ganti simbol, TF native+kustom agregasi UTC, paging historis,
  WS + polling fallback (f15 Binance/OKX, base/f).
- Gagal/belum terbukti: live di HP & jaringan asli; geo-block Binance tanpa host
  cadangan; lubang paging paralel yang gagal sebagian belum ditambal otomatis
  (grup agregasi bisa parsial, ditandai truncated); status "live" dari socket
  terbuka sebelum ack subscribe (polling REST menambal data).

## 3. Chart
- Lolos: 13 tipe chart, pan/pinch/wheel/drag sumbu/double-tap/long-press,
  crosshair+label, skala auto/log/%, countdown, range bawah Indonesia,
  jump-to, timezone, tema Acuan/Gelap/Terang/Sistem + rotasi (base/draw/f5/f14/f15).
- Gagal: Renko/Kagi/Line Break/P&F/Range + TF detik belum ada (butuh mesin bar
  non-waktu; tidak dipalsukan).

## 4. Header/toolbar/rail/panel/bar bawah — tombol palsu
- Diperbaiki: menu **Chart Pro dicabut** (lihat §13) — sebelumnya membuka iframe
  chart pihak ketiga; tombol laptop-nya bahkan tidak terpasang.
- Diperbaiki: ikon `layout` kosong → terdaftar; bintang favorit TF multi-chart
  sekarang favorit asli + tersimpan; label Inggris tersisa di nav/More/laptop/
  watchlist/multi/paper/script/backtest ditambah ke kamus Indonesia.
- Lolos: hamburger, layout Utama, undo/redo, fullscreen (CSS), kamera/screenshot,
  share/copy link/image (clipboard kini fallback execCommand), command palette.

## 5. Indikator
- Diperbaiki: parameter generik kedua tidak lagi menimpa yang pertama
  (baca `paramsOf` terbaru); Defaults mereset legacy+hide+pin;
  menyalakan indikator yang ter-hide/dibatasi TF membuatnya terlihat. Bukti: f16.
- Lolos: dialog dua kolom, tambah/hapus/sembunyi, Inputs/Style/Visibility live
  preview, template, legend, pane; numerik vs Python maks 2,3e-11 (siklus lalu).
- Gagal: satu instance per jenis; pin-to-scale indikator legacy belum diterapkan
  (generik pane saja); hitung ulang penuh tiap tick (risiko jank banyak pane).

## 6. Drawing 71 alat
- Diperbaiki: **Snap to indicators benar-benar berfungsi** (nilai overlay
  EMA/SMA/BB/VWAP/generik masuk snap) dan mode magnet + keep-tool dari laptop
  kini persisten. Bukti: f16.
- Diperbaiki: Backspace/Ctrl+Z saat mengetik (textarea/select/contenteditable)
  tidak lagi menghapus/meng-undo drawing. Bukti: f16.
- Lolos: flyout kategori, drag-create seret, klik-klik, pilih/geser/handle,
  floating toolbar, pengaturan, lock/hide/clone/hapus, undo/redo, object tree,
  persist reload + ganti TF/simbol (draw 269, f10, f14, f15).
- Gagal: persistensi drawing bisa gagal diam-diam saat localStorage penuh
  (belum ada toast/rollback); Fib spiral/Gann square/Elliott combo belum ada.

## 7. Alert
- Diperbaiki: kondisi AND cross dievaluasi semua (side tidak basi); ID unik
  (ms+acak); gagal simpan tidak lagi dilaporkan sukses; batas 50 hanya alert
  aktif; parse harga menolak `1e999`/`0x10`/Infinity.
- Lolos: buat/edit/hapus, harga/indikator/gambar, log/notifikasi, bunyi/getar.
- Gagal (jujur): alert hanya saat app terbuka — app tertutup butuh service +
  keputusan baterai Gehe (C3); cek ticker 10 dtk bisa melewatkan spike sesaat;
  webhook bisa kena CORS WebView.

## 8. Replay + paper trading
- Diperbaiki: prepend riwayat saat replay tidak lagi menggeser viewport
  (geser hanya sebanyak bar yang benar-benar tampil).
- Diperbaiki: Flatten posisi simbol lain dinonaktifkan (PnL tidak hilang jadi 0).
  Bukti: f16.
- Diperbaiki: tab Trading Pengaturan chart kini **terhubung**: tombol Jual/Beli
  Replay, garis posisi paper di chart, tampil/sembunyi PnL.
- Lolos: pilih titik/random/earliest, play/step/speed 0,1–10x, buy/sell/flatten,
  keluar data live utuh (f14 regresi laporan HP).
- Gagal: animasi forming bisa membocorkan arah bar; step-back tidak me-rewind
  paper; drawing masa depan tetap terlihat saat replay; dua buku paper
  (replay vs panel) belum terhubung; tanpa margin/fee/likuidasi.

## 9. Multi/compare/watchlist/layout/palette/kalkulator/jurnal/script/backtest/Jelajahi/Profil
- Diperbaiki: compare ratio/spread ikut bergerak saat harga utama bergerak
  (signature memuat close utama); throttle fetch compare selalu 5 dtk.
- Diperbaiki: kalkulator stop presisi per koin (bukan 2 desimal), parse angka
  Indonesia, risiko ≤100%; jurnal disanitasi (data rusak tidak crash);
  Jelajahi dedupe + presisi (lihat §2).
- Lolos: multi 1–16 + sync, watchlist grup/sort/konteks/tambah, layout
  simpan/muat, palette, script ekspresi, backtest SMA/RSI (f5/f6/f13).
- Gagal: compare tidak persisten & satu simbol; multi tanpa indikator/drawing;
  layout tersimpan sebagian; backtest tanpa fee/slippage/short, eksekusi di
  close yang sama; script satu garis overlay; Profil belum ada export/import.

## 10. Pengaturan chart 6 tab
- Diperbaiki: tab Trading terhubung (lihat §8) — sebelumnya 3 sakelar palsu.
- Lolos: Simbol/Baris status/Skala/Kanvas/Peristiwa setiap kontrol mengubah
  chart, live preview, Batal mengembalikan, Bawaan (f15 + audit pemakaian prefs).
- Gagal: slider transparansi mati saat warna "auto"; Bawaan bukan reset penuh
  (volume/grid/countdown/zona waktu/skala tidak ikut); label chartset hardcoded
  Indonesia saat bahasa EN.

## 11. Android
- Diperbaiki: Back dobel cepat tidak lagi menutup sheet lalu keluar
  (guard `backBusy`); safe browsing WebView diaktifkan lagi.
- Lolos: rotasi (configChanges, WebView tidak dibuat ulang), fullscreen UI,
  clipboard fallback, Gateway alias bybit/bitget/binance/binancef/okx allowlist
  ketat, keystore tidak diganti, Java tanpa lambda/`::` (grep: nol, hanya komentar).
- **BLOKER RILIS SELESAI (keputusan Gehe 2026-12-24 12:58 WIB: keystore rilis
  pribadi).** APK rilis 0.7.1 ditandatangani keystore rilis pribadi (RSA 4096,
  alias `apotheosis`), `debuggable=false`, minify/shrink sengaja mati (WebView
  JS belum dites R8). Keystore+password hanya di penyimpanan pribadi pemilik +
  GitHub Secrets, tidak masuk repo (lihat docs/CI-RELEASE.md). Konsekuensi:
  pengguna ≤0.7.0 (kunci debug) harus uninstall sekali, data lokal hilang.
  Hilang keystore = tidak bisa update lagi selamanya; backup wajib dijaga.

## 12. Soak/stabilitas
- Lolos: buka-tutup dialog berulang, ganti simbol/TF cepat, rotasi,
  tidak ada backdrop sisa/tombol hilang, zoom menu (f14 soak + regresi laporan HP).
- Diperbaiki: validasi state lama (`favTf`/`scale`/`vol`/`grid`/`magnet`/
  simbol/TF) — state rusak tidak crash.
- Gagal: penyimpanan lokal lain (template/layout/paper/jurnal) masih menelan
  quota error diam-diam.

## 13. Rilis/dibagikan — Chart Pro & lisensi
- **DIPUTUSKAN Gehe (2026-12-24 12:25 WIB): "Chart pro itu jadi kan satu SMA
  proyek gw aja tapi nanti cuma ada satu chart ya"** → satu chart Apotheosis.
  Komponen pihak ketiga `assets/www/chart/` + `chart.html` (870 file,
  33.464.667 byte) **dicabut dari proyek**; menu/tombol Chart Pro, panel iframe,
  `Gateway.CHART_HOSTS`, pengecualian build dicabut. Aset www 35 MB → 680 KB.
  Bloker lisensi redistribusi selesai: tidak ada lagi komponen tak jelas izinnya.
  Fitur yang dulu hanya di Chart Pro sudah dibuat ulang di chart utama
  (indikator/drawing/replay/alert/multi/compare); sisanya gap jujur di atas.
  Penghapusan 870 path dari repo GitHub: snapshot push tidak mendukung deletion,
  parent menangani (daftar path di laporan siklus).
- Diperbaiki: About menyebut 4 bursa + non-afiliasi lengkap; halaman
  **Lisensi pihak ketiga** di Profil membuka teks Lightweight Charts (Apache-2.0),
  Lucide (ISC), mp4-muxer (MIT); atribusi LWC tetap tampil di chart;
  README pengguna baru (pasang, fitur, batasan jujur, lapor bug).
- Gagal: build menyalin file lisensi hanya bila ada (belum gagal keras bila hilang).

## Angka tes siklus ini
tsc bersih, build OK. Suite penuh **1033 ok/0 gagal**; draw 269, f 527, f0 44,
f5 124, f6 89, f7 96, f8 74, f9 32, f10 47, f11 16, f12 11, f13 13, f14 27,
f15 36, **f16 15 (baru)** — semua 0 gagal. Catatan jujur: f7 sempat 3 gagal
sekali jalan (flaky batas bar) lalu 96/0 pada dua pengulangan; suite penuh
sempat 3 gagal (F6 tick batas jam karena toleransi masa depan terlalu ketat —
diperbaiki ke maks(2 mnt, 1 TF) — + 2 F7 flaky) lalu 1033/0.
