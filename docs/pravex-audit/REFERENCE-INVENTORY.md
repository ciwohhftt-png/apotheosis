# Inventaris Referensi Pravex

Sumber: audit langsung pravex.app/chart (2026-12-24, dua sesi inspeksi browser oleh agen utama,
termasuk audit menyeluruh toolbar/rail/panel/dialog/TF/jenis chart/cari simbol/replay/layout/
watchlist/warna/animasi), video HP Gehe (~7 menit, chart Pravex bahasa Indonesia landscape),
7 screenshot TradingView HP Gehe (dialog Pengaturan Indonesia, UI hitam pekat).
Siklus 0.5.0: subagent pekerja tidak bisa mengoperasikan live browser, jadi tidak ada inspeksi
langsung ulang; gap diambil dari audit terdokumentasi + verifikasi source Apotheosis.
Dialog alert dan simpan layout akun Pravex terkunci login (Blocked untuk diamati);
acuan alert = video Gehe.

## Yang diamati di referensi
- Header padat ~38px: logo, simbol+cari, TF favorit teks polos (aktif = pil abu), indikator,
  alert, replay, menu More/hamburger, layout, bagikan, fullscreen, tema/bahasa.
- Rail gambar kiri ~52px, flyout per kategori (ikon+nama+shortcut+bintang favorit).
- Panel kanan ~300px + rail ikon ~44px: Watchlist, Alerts, Layers/object tree, Paper trading,
  Script editor, Backtest, Notifications, Support. Klik ikon aktif = panel ciut.
- Chart: candle teal #089981 / merah #f23645, grid hairline, legend OHLC satu baris,
  pil harga terakhir + hitung mundur, garis putus-putus harga terakhir, pil crosshair gelap,
  bar bawah rentang 1D 5D 1M 3M 6M YTD 1Y 5Y All + Jump to + jam berjalan/zona waktu.
- Dialog indikator dua kolom ~880x640 (kategori kiri ~200px, cari besar, baris 36-40px,
  bintang saat hover, klik = tambah + dialog tetap terbuka + toast), ~90 built-in.
- Pengaturan indikator ~520x560 tab Inputs/Style/Visibility, Defaults/Cancel/Ok, pratinjau live.
- Pengaturan chart ~760x600 tab ikon+label Symbol/Status line/Scales/Canvas/Trading/Events.
- Menu TF berkelompok Seconds/Minutes/Hours/Days/Weeks/Months/Ranges + favorit + Add your own.
- Jenis chart: Bars, Candles, Hollow, Volume candles, Line, Line+markers, Step, Area, HLC area,
  Baseline, High-low, Heikin Ashi, Renko, Line break, Kagi, Point & figure, Range.
- Cari simbol: dialog, chip kategori, kolom, bintang, Enter/Esc. Compare terpisah.
- Replay: pilih titik, bar melayang, Sell/Buy/Flatten/qty, play/step, kecepatan 0.1x-10x.
- Layout grid s.d. 16 + sync simbol/interval/crosshair/waktu; layout tersimpan; command palette.
- Drawing: toolbar melayang saat terpilih, palet+opasitas, pengaturan Style/Text/Coordinates/
  Visibility, menu konteks, lock/hide/clear berkelompok, magnet Weak/Strong/Snap-to-indicators,
  keep-tool-on.
- Watchlist: kolom Symbol/Last/Chg%, bisa diurutkan, grup, hapus saat hover, menu konteks,
  pengaturan kolom/avatar/grup, dialog tambah simbol tetap terbuka.
- Animasi halus cepat: dialog fade+scale kecil, flyout/panel slide, toast, hover ~120ms,
  transform/opacity saja, hormati prefers-reduced-motion.

## Batas legal (tetap)
Tidak menyalin kode/logo/ikon/aset Pravex/TradingView. Logo Apotheosis sendiri (A+candle).
Kemiripan = layout/warna/spasi/perilaku dengan kode sendiri. Atribusi Lightweight Charts tampil.
