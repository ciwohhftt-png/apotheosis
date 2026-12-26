# Audit baseline Apotheosis v1.4.1 (tahap 1, 2026-12-25)

Audit saja — belum ada coding fitur besar, belum push. Keystore backup tidak dibuka.
Tujuan Gehe: pengalaman/suasana/cara pakai/tampilan semirip mungkin TradingView/Pravex,
ganti rusak, buang nggak penting/salah, perbaiki fitur salah — dengan kode/aset/logo
sendiri, crypto saja, satu chart, tanpa data/tombol palsu, tanpa order/API key pribadi.
Literal "100% TradingView" tidak mungkin (kode/logo/Pine/broker mereka tidak disalin);
yang dikejar paritas tampilan+perilaku semaksimal mungkin.

## Baseline terverifikasi

- APK `apotheosis-v1.4.1-release.apk` SHA-256
  `99603b478bd85e43ff23412b05dae6074a44bad2ce733e18c6bc645d0d518f30`, 326K.
- aapt2: `id.apotheosis.app`, versionCode 21, versionName 1.4.1, minSdk 26, target 34,
  izin hanya INTERNET, MainActivity + ShotProvider, deep link `apotheosis://chart`
  (VIEW+BROWSABLE, baru).
- apksigner: DN CN=Apotheosis,O=Gehe,C=ID, SHA-256 sertifikat
  `eb3622b9…621c98` = sama dengan v0.7.1 → install-over aman.
- Assets www: app.js 774.852 B (v0.7.1 lokal 595.960, +178.892), style.css 165.065
  (68.519, +96.546), index.html lang=id + color-scheme, lisensi identik
  (Lightweight Charts/Lucide/mp4-muxer, atribusi tetap ada).
- Gateway alias host tidak berubah: bybit/bytick, bitget, binance, binancef, okx;
  origin `https://apotheosis.local/`. Tidak ada host pihak ketiga baru mencurigakan.
- www dijalankan lokal (mock API dari web/test/mock.mjs, data MOCK bukan live):
  boot bersih, 1000 candle, 0 pageerror/console error/request gagal di portrait,
  landscape, desktop, dialog indikator, dialog pengaturan.
  Screenshot: `docs/audit-v141-shots/` (01 portrait, 02 landscape, 03 desktop,
  04/04b indikator, 05 pengaturan, 05a context menu, console-errors.json).

## Apa yang berubah v0.7.1 → v1.4.1 (bukti grep bundle)

- Indikator 61 → 94 (+33: ADL, PVT, VROC, NATR, StDev, ChaikinVol, Ulcer, DeMarker,
  BOP, BullBear, AC, Qstick, TSI, SMMA, ZLEMA, ALMA, ER, Klinger, WaveTrend, STC,
  SMI, Laguerre RSI, LinRegSlope, RSquared, StdErr, MedianMA, Inverse Fisher,
  Guppy, Pivot Woodie/Fib/Camarilla, VWAP Bands, PrevDay H/L/C). Mendekati ~90 Pravex.
- Alat gambar 71 → 83 (+12: info, Schiff/modSchiff/inside fork, arc, pin, comment,
  Gann square/fixed, Fib spiral, Fib time, bars pattern). Hint 18 alat lama berubah
  ke model drag-posisi-tiap-titik — gestur terasa beda, wajib uji HP.
- Jenis chart 13 → 15 (+Renko, Line Break). Renko sumbu waktu sintetis, brick
  dibatasi ~4000 diam-diam; risiko mismatch indikator/drawing/alert/replay.
- Baru: Trade plans + journal post-mortem (storage apo.plans.v1), Screener/Heatmap
  dari ticker lokal, Backup/restore JSON lokal, Error log, Data window, favorite
  drawing toolbar melayang, Pusat analisis portrait, deep link native, webhook
  native (postWebhook + validator), NativePatch/NativeValidate, rebuildWebView.
- Alert/layout/compare/watchlist/journal diperluas; bahasa ID jauh lebih lengkap.
- Dibuang/diabaikan: bottom drawing bar v1.3 (state lama ditinggalkan), pilihan
  layout manual Phone/Laptop (portrait=phone, landscape=laptop).
- Default berubah: grid off, candle classic teal/merah (bukan putih/pink acuan),
  TF favorit 1h 4h 8h 12h 1D 2D, keepTool direset sekali saat migrasi.
- Tetap sempit: backtest 2 strategi hardcoded (SMA cross, RSI 30/70), script
  ekspresi terbatas bukan Pine, screener bukan backend, semua lokal tanpa sync.
- Tidak ditemukan TODO/coming-soon/mock/fake; placeholder hanya atribut input.

## Temuan per area (prioritas P0 kepercayaan/HP, P1 paritas terasa, P2 pelengkap)

### UI (P0/P1) — bukti screenshot
- Landscape/desktop fondasi dekat acuan: chart putih, bar hitam pekat, pil harga
  hitam, grid nyaris tak terlihat, TF teks polos aktif pil abu, watchlist rapat
  tanpa avatar, label Indonesia.
- P0: toolbar gambar melayang menimpa header portrait (tertutup total, terpotong
  tepi atas) dan menimpa legend landscape/desktop — rusak sejak boot.
- P0: dialog indikator portrait rusak (layout desktop dipaksa, nama terpotong ~7
  huruf, deskripsi hilang). Desktop rapi tapi deskripsi campur Inggris.
- P1: candle default teal/merah, bukan putih/pink; pil harga portrait teal;
  legend portrait terpotong; lingkaran A/L/% menimpa sumbu, % terpotong; tombol
  Bagikan keluar layar; pil tanggal menimpa sumbu waktu.
- P1: watchlist sempit — Perub% terpotong (+1, -2,), baris BTC/ETH duplikat beda
  exchange tanpa label (terlihat bug); desktop 5 kolom ellipsis, topbar terpotong.
- P1: dialog pengaturan putih terang tidak konsisten tema portrait; label
  "Batas-Batas", baris Presisi terpotong footer, preset aktif tak ditandai,
  "Trade" belum diterjemahkan di context menu.
- P0 merek: glyph pojok kiri bawah chart mirip "TV" — risiko kemiripan merek,
  ganti logo Apotheosis sendiri sebelum dibagikan.
- CSS +96KB, @media 20→64, !important 17→39: risiko override portrait/laptop.

### Gestur/drawing (P0)
- 83 alat, drag-create, handle, selbar, magnet; model gestur 18 alat berubah.
- Persistensi bisa gagal diam-diam saat localStorage penuh (tanpa toast/rollback).
- Semua gestur belum dites HP fisik sejak v0.4/0.5; laporan HP lama (replay, zoom,
  pengaturan/screenshot hilang) belum terkonfirmasi sembuh di HP Gehe.

### Indikator (P1)
- 94 mendekati Pravex; satu instance per jenis (referensi bisa banyak),
  pin-to-scale legacy belum, hitung ulang penuh tiap tick = risiko jank.
- Numerik 33 indikator baru belum terverifikasi (baru terdaftar di UI).

### Data 4 exchange (P0)
- Binance/Bybit/Bitget/OKX spot+perp publik, endpoint/WS identik v0.7.1.
- Binance/OKX belum live di HP; geo-block Binance tanpa host cadangan; lubang
  paging paralel; status live sebelum ack subscribe; Coin-M & TF detik belum.

### Alert (P1, keputusan Gehe)
- Diperluas + webhook native; hanya saat app terbuka (app tertutup = keputusan
  baterai C3); cek 10 detik bisa lewatkan spike; backup bisa berisi URL webhook
  (diperingatkan seperti password) — keamanan import/SSRF belum terbukti.

### Replay/paper (P1)
- Forming bisa bocorkan arah bar; step-back tak rewind paper; drawing masa
  depan terlihat; dua buku paper belum terhubung; tanpa margin/fee.

### Multi/compare/watchlist/layout/script/backtest (P1/P2)
- Compare tak persisten 1 simbol; multi tanpa indikator/drawing; layout lokal;
  backtest tanpa fee/slippage/short; script bukan Pine; Profil tanpa export/import
  (backup JSON baru sebagian menjawab, perlu uji migrasi).

### Pengaturan (P1)
- 6 tab hidup; Bawaan bukan reset penuh; slider transparansi mati saat warna
  auto; label hardcoded ID saat bahasa EN.

### Android/rilis (P0/P1)
- Signing sama, debuggable false, allowBackup false, cleartext false.
- User-Agent native basi `Apotheosis/0.7.3`; about basi ("kedua exchange",
  tidak menyebut Binance/OKX); komentar patch Pravex ikut terdistribusi.
- Deep link + validator native belum diuji input jahat; minify/R8 mati;
  CI rilis belum otomatis (secrets+release.yml manual Gehe).

### Performa/stabilitas (P0/P1)
- Boot/console bersih (mock); quota error storage ditelan diam-diam;
  indikator hitung ulang penuh; tidak ada angka FPS/memori HP asli — jangan karang.

## Buang / jangan palsukan
- Permanen buang: Chart Pro pihak ketiga (sudah dicabut), komunitas sosial,
  Pine/broker/order/API key, salinan kode/logo/ikon TradingView/Pravex,
  emas/forex/indeks, tombol palsu apa pun, glyph mirip TV.
- Tunda jujur: TF detik, Kagi/P&F/Range, Coin-M, logo koin tanpa lisensi,
  alert app-tertutup sebelum keputusan baterai, layout server/akun.

## Rencana siklus 1 (maks 3 kelompok besar)
A. Kunci baseline + bukti HP/live (gerbang): dapatkan source v1.5.0 Kontol,
   audit diff v0.7.2–v1.5.0, build dari source, suite penuh, uji HP fisik +
   4 exchange live, seret garis, replay/zoom/pengaturan lama, install-over.
   Selesai: checklist HP per item + screenshot HP + log live, cacat masuk antrean.
B. Paritas inti terasa harian: perbaiki toolbar melayang (header/legend),
   dialog indikator portrait, default putih/pink + pil hitam, watchlist
   terpotong/duplikat, glyph logo sendiri; multi-instance indikator;
   persistensi anti-diam (toast+rollback); Bawaan reset penuh.
   Selesai: screenshot berdampingan acuan lolos koreksi Juno+Ra, tes baru hijau.
C. Kejujuran replay/paper + alert: tutup bocoran masa depan, step-back rewind,
   satukan buku paper, batas webhook/alert tertulis jujur di UI.
   Selesai: tes replay tanpa info masa depan, saldo konsisten maju-mundur.

Sengaja bukan siklus 1: mesin chart non-waktu baru, alat langka tambahan,
panel kanan paper/script — risiko fitur banyak tapi HP belum terbukti.

## Masih butuh dari Kontol
Source lengkap v1.5.0 + APK + laporan + ringkasan perubahan v0.7.2–v1.5.0 +
hasil tes/log. Tanpa source: numerik indikator baru, alat gambar baru,
Renko/LineBreak, NativePatch/webhook/deep-link, dan apakah v1.5.0 memperbaiki
atau menambah regresi dari v1.4.1 tidak bisa dipastikan. Baseline aman yang
terverifikasi penuh tetap v0.7.1; v1.4.1 APK = referensi perilaku terkuat
saat ini, bukan fondasi patch.
