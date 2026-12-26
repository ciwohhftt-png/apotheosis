# Audit Total QA/Koreksi — Apotheosis 1.7.0 (2026-12-26 malam)

Peran: QA/koreksi independen. **Audit saja — kode/tes repo tidak diubah,
tidak push, secrets tidak disentuh.**

## Metode [SUDAH DICEK]

- Baca skill `serba-bisa`, `apk-developer`, `verification-before-completion`;
  `PROGRESS-LEO.md` entri tahap 2–8 + putaran audit total 21:13 WIB;
  `docs/perbandingan-visual-20261226/README.md` (10 potongan + after tahap 5/6);
  `docs/rencana-apotheosis-bertahap.md`.
- **Permukaan review utama: web-review `http://127.0.0.1:8765/`**
  (perintah Leo 21:15 WIB). Terverifikasi isinya sama dengan www APK:
  `app.js` md5 `7bd8c97c…` identik file lokal; sinkron www↔web/static 4/4
  byte-identik (index/style/dock/reverse-ui, reverse-ui `c3749a25…`).
  Playwright HP 412×915 DPR2 + laptop 1440×900, bahasa Indonesia,
  seed EMA 20/50/200 + RSI 14, sentuh CDP asli (tap/drag/pinch/long-press).
- Mock Playwright (`web/test/mock.mjs`, data palsu format exchange) untuk
  gestur/gambar/offline yang butuh data terkendali: HP 412×915, HP kecil
  360×740, landscape, laptop 1440/1024/800.
- Suite dijalankan ulang segar: typecheck, base, draw, f15, f5, magnet-session.
- Screenshot bukti di folder ini (`01-…` s.d. `53-…`). Ini bukti
  web-review/mock, **BUKAN HP asli Leo** — penilaian "sama" tetap milik Leo,
  dan Leo sudah menilai 1.7.0 di HP asli masih banyak masalah.

## Klaim tahap 2–8 yang TERKONFIRMASI [SUDAH DICEK]

| Tahap | Klaim | Bukti ulang |
|---|---|---|
| 2 | 10 potongan tersanding, **semua BELUM sama**, diff terukur | Metrik sekarang cocok tabel sisa: rail 44px/r16 kaca x306 y128 h530,7; sumbu harga HP 60px; toolbar alat 38,4×44 pitch 38,4; nav 52px; header tombol 34×34 r7 di [330,19]/[370,19]. Diff yang dicatat "sisa" memang masih ada — tidak ada yang diam-diam tertutup. |
| 3 | Kaca iPhone permukaan utama, glass rgba(24,24,27,.58) blur18–24 | Computed style persis: header/rail/legend-toggle glass .58 blur18–22, toolbar/nav rgba(18,18,20,.82) blur24. Nav aktif putih. |
| 4 | Pan 1:1 + inersia | Seret 120px: range from 945,67→964,87 (=19,2 bar, persis 120px/spacing 6,25) sebelum lepas; sesudah lepas inersia +6,53 bar lalu berhenti. |
| 4 | Pinch kontinu rasio jari | Jari 100→200px: span 56,33→28,17, rasio **2,000**, pusat geser 0,32 bar. |
| 4 | Long-press crosshair, double-tap zoom | Long-press 600ms area kosong: tidak ada sheet/menu, nilai legend berubah mengikuti titik; double-tap span 28,17→15,49. |
| 4/7 | Seret garis lambat tidak membuka menu (fix flake D6) | Seret badan trendline 8 langkah × 160ms: titik berpindah, backdrop/sheet tidak muncul. |
| 5 | Flyout kelompok rail, selbar objek lengkap, handle putih-biru | Tekan lama alat tren di web-review: flyout "GARIS TREN" berisi Garis tren/Sinar/Extended/Arrow/… (`37-…`). Selbar trendline 2 baris (gagang/templates/warna/teks/2px/gaya/gear/alert/lock/hapus/more) + pil harga & tanggal (`14-…`). |
| 6 | Pengaturan 7 tab + tab Alerts nyata, footer Template/Batal/Ok | 7 tab tampil (Simbol/Status line/Scales and lines/Kanvas/Trading/Alerts on drawings/Events), tab Alerts berisi daftar + Tambah alert + catatan jujur tidak mengikuti garis miring (`06-…`,`07-…`). |
| 6 | Dialog indikator: klik pasang dialog tetap terbuka | Klik MACD: pane 2→3, dialog tetap terbuka, `macd=true`. Sheet HP 412×760. Dialog laptop 840×645. |
| 6 | Legend 1 baris/indikator pitch 23, aksi sesudah nama | Sesudah toggle dibuka: 2 baris pitch 23, mata/gear/hapus/more tepat sesudah nama (`50-…`). **Tapi lihat QA-05: default-nya tertutup.** |
| 7 | Toast tidak menelan sentuh | Toast hint [103,70,206×56] `pointer-events:none`, elementFromPoint tengah toast tembus ke CANVAS. |
| 7 | Offline ganti TF: candle lama dipertahankan + pesan + pulih | Offline 1h→15m: candle tetap 1000 + pesan tampil; online lagi pulih live 1000 candle TF baru. |
| 7 | Sheet swipe-down dismiss | Swipe header sheet indikator 180px: sheet tertutup (`39-…`). |
| 7/8 | Suite hijau + versi 1.7.0/24 | **Segar malam ini:** typecheck exit 0; base HP **132/0**; draw **275/0**; f15 gestur **36/0**; f5 laptop **125/0**; `__apo.version=1.7.0`, build.gradle 24/1.7.0. |
| 8 | Push 240df9bf + build rilis | [BELUM TAHU] tidak dicek ulang ke GitHub (audit lokal); yang pasti gerbang "Leo menilai cukup sama" **gagal** — Leo 21:13: masih banyak banget masalah. |

## Klaim yang GUGUR / hanya sebagian [SUDAH DICEK]

1. **Magnet lewat tombol sungguhan (tahap 5/7) — GUGUR saat pane RSI ada.**
   Lihat QA-01. Suite magnet lolos karena tanpa pane indikator kedua.
2. **Magnet satu sesi PASS 7/7 — TIDAK TERULANG malam ini.**
   `node test/magnet-session.mjs` exit 1: `FAIL tidak ketemu bar target
   {pane 352×790, spacing 6,14, a:null, b:null}`. Suite rapuh terhadap
   waktu/harga mock; klaim hijau tidak bisa direproduksi sekarang.
3. **Toolbar laptop muat 1440 (f11) — GUGUR sekarang.**
   `.lt-top` scrollWidth **1490** > clientWidth 1440; tombol Tangkapan
   layar kanan di 1461, Bagikan 1462–1490, di luar layar 1440.
4. **Dialog pengaturan laptop 750×635 sidebar 200 (tahap 6) — TIDAK COCOK.**
   Terukur **748×565** di [346,201]. HP terukur **410×697** di [1,218],
   bukan sheet 412×760 seperti dialog indikator.
5. **Baris indikator 44px (tahap 6) — TIDAK COCOK.** Terukur **48px**
   (5 baris pertama), sidebar kategori ±112px dengan label terpotong
   kebutuhan ruang ("Momentum" mepet tepi).
6. **Legend mata sesudah nama sebagai tampilan utama (tahap 6) — SEBAGIAN.**
   Benar sesudah toggle, tapi keadaan awal legend **tertutup total**
   (`display:none`), hanya tombol "⌄ 2". Acuan legend selalu terlihat.
7. **Bahasa Indonesia (sandingan HP ID) — SEBAGIAN BESAR BELUM.**
   Pengaturan, alert, offline, timeframe, deskripsi indikator masih
   campur Inggris (QA-06/QA-07/QA-18).

## Masalah baru bernomor (prioritas urut)

### QA-01 — [KRITIS] Tombol Magnet mati total saat pane RSI/indikator kedua tampil
- Reproduksi mock + web-review, HP 412×915 seed EMA+RSI: magnet di
  [307,613,44×44], `elementFromPoint` tengahnya = `DIV` chart (bukan
  tombol), tap CDP tidak mengubah `__apo.draw.magnet` (tetap false),
  tekan lama tidak membuka flyout magnet (`36-…`).
- Kontrol: tanpa indikator (1 pane) elementFromPoint = svg tombol,
  tap menyalakan magnet. RSI saja (2 pane) juga mati.
- [DUGAAN] lapisan pane kedua/separator chart menimpa ujung bawah rail
  (rail h530,7 berakhir y≈659, menyeberangi batas pane RSI y≈620),
  z-index rail kalah. Alat rail lain di atasnya masih bisa; magnet
  satu-satunya yang terkubur. Ini yang terlewat audit tahap 5–7 karena
  semua probe magnet tanpa pane kedua.

### QA-02 — [KRITIS] Web-review/live: simbol bawaan BYBIT kosong, HP tanpa pesan error terlihat
- Boot web-review HP+laptop: candle **0**, status `error`, Bybit
  HTTP 403 CloudFront block-country, Binance HTTP 451 restricted.
  Bitget di watchlist hidup (BTC 49.356,2).
- Di HP chart hitam kosong **tanpa banner/pesan apa pun** (`30-…`);
  pengguna tidak tahu kenapa dan tidak ditawari pindah exchange.
  Di laptop pesan tampil tapi mentah Inggris + JSON:
  "Connection problem: HTTP 403 { error:The Amazon CloudFront… }".
- Tidak ada fallback otomatis/ajakan satu ketuk ke Bitget/OKX yang hidup.
  [BELUM TAHU] apakah di HP Leo Bybit juga terblokir — tapi jalur
  "exchange bawaan gagal" terbukti buruk.

### QA-03 — [TINGGI] Suite magnet-session rapuh, gagal tanpa perubahan kode
- Lihat klaim gugur #2. Pencarian bar target bergantung harga mock
  saat jam berjalan; spacing 6,14 tidak menemukan field terisolasi.
  Gerbang QA tahap 7 tidak stabil sebagai bukti regresi.

### QA-04 — [TINGGI] Toolbar atas laptop meluber, Screenshot/Share di luar layar
- scrollWidth 1490 vs 1440; Bagikan sepenuhnya di luar viewport.
  Regresi dari penambahan tombol sesudah klaim f11 "muat 1440".

### QA-05 — [TINGGI] Legend: default tertutup, nilai meluber ke bawah rail, ikon gear mirip matahari
- Awal: hanya "⌄ 2" [10,62,34×28]; legend `display:none`.
- Dibuka: baris EMA nilai "95.221,2 50 94.295,7 200 91.479,6" meluber
  sampai x≈370 menembus rail/sumbu (lebar baris resmi 254) (`50-…`).
- Ikon pengaturan legend terbaca seperti matahari/brightness, bukan gear.
- Nilai RSI "55,50 57,91" tanpa label mana RSI mana MA; label "RSI 14"
  juga muncul lagi di pane bawah (duplikat).

### QA-06 — [TINGGI] Pengaturan chart campur bahasa + ukuran tidak konsisten
- Tab: Simbol/**Status line**/**Scales and lines**/Kanvas/Trading/
  **Alerts on drawings**/**Events**; isi: "Color bars based on previous
  close", "Borders", "DATA MODIFICATION", "Precision", "Date format",
  "Local (device)" di samping "Badan/Sumbu/Zona waktu" (`06-…`).
- Tab Alerts: "Alert baru di **this symbol**", "No alerts yet. Add one
  here…" (`07-…`).
- Ukuran HP 410×697 vs sheet indikator 412×760; laptop 748×565.

### QA-07 — [SEDANG] Dialog indikator: baris 48px, deskripsi Inggris, judul menjanjikan strategi
- Baris 48 bukan 44; deskripsi "ADX with +DI / -DI (Wilder)", "SMA5 -
  SMA34 of median price", dll. belum Indonesia (`03-…`).
- Judul "Indikator, metrik, dan strategi" padahal strategi/metrics
  dicatat belum ada — janji UI melebihi isi.

### QA-08 — [SEDANG] Jelajahi: duplikat spot/perp memenuhi daftar, gainers∩losers
- "Kenaikan teratas" berisi pasangan yang sama dua kali
  (1000PEPEUSDT.P + 1000PEPEUSDT, SOL spot+perp, DOGE, XRP, ETH…)
  dan ETH yang sama muncul lagi di "Penurunan teratas" (`08-hp-jelajahi.png`).
  Daftar terasa hasil gabungan mentah 4 exchange tanpa dedupe/ranking bersih.

### QA-09 — [SEDANG] HP kecil 360×740: judul & toolbar terpotong/bertumpuk
- Header "BTCUS… · BTC Kontrak Perpe…", toolbar bawah simbol "BTCUS"
  terpotong, chip "1h" menempel ikon pensil (`25-…`). Rail x254 menutup
  porsi chart lebih besar; magnet tetap di zona mati QA-01.

### QA-10 — [SEDANG] Landscape/laptop sempit: watchlist & legend terpotong, tema belang
- 915×412 (emulasi memberi 1280×577, layout laptop): simbol watchlist
  "BTCUSDT…" sumber tinggal "B", tombol × hapus tampil di semua baris,
  baris legend EMA terdesak judul — yang terlihat hanya RSI (`26-…`).
- Chart laptop/landscape **putih terang** sementara chrome hitam;
  HP hitam penuh. Satu aplikasi dua suasana bertolak belakang
  (look bawaan), jauh dari tema iPhone menyatu yang diklaim tahap 3.
- Judul legend laptop berbayang/tebal ("BTCUSDT.P · BTC / TetherUS
  PERPETUAL CONTRACT") dan bahasa Inggris penuh.

### QA-11 — [SEDANG] Pil harga menimpa label sumbu, terpotong tepi kanan
- Pil biru harga+hitung mundur menutupi label sumbu di belakangnya
  (sisa "0" mengintip di kanan pil) di HP, laptop, 360px (`01-…`,`20-…`).
  Sumbu HP 60px label 11px vs acuan ±83/14,3 (sisa tahap 2, masih ada).

### QA-12 — [SEDANG] Logo pojok kiri bawah terbaca mirip logo pihak lain & kasar
- Glyph putih di kiri bawah plot terbaca seperti "TV" miring di semua
  render HP/laptop. Untuk aplikasi yang akan dibagikan ini risiko
  merek + terlihat belum jadi. [DUGAAN] maksudnya monogram Apotheosis,
  tapi yang terbaca bukan itu.

### QA-13 — [SEDANG] Back browser keluar aplikasi saat sheet terbuka (web-review)
- Sheet indikator terbuka → `goBack()` → `about:blank`, aplikasi hilang,
  bukan sheet tertutup. Klaim tahap 7 "Back menutup sheet" hanya terbukti
  lewat bridge Android; di web tidak ada history handling.
  [BELUM TAHU] perilaku tombol back HP asli Leo.

### QA-14 — [SEDANG] Nav "Komunitas" isinya jurnal lokal, bukan komunitas
- Halaman: "Komunitas — Catatan lokal di perangkat ini. Tanpa akun atau
  feed publik. Tambah catatan" (`35-…`, data-p=`journal`). Label nav
  menjanjikan fitur sosial yang tidak ada; jujur di isi, menyesatkan di label.

### QA-15 — [SEDANG] Rail gambar menutup chart, 75 alat tersembunyi tanpa petunjuk gulir
- Rail 44×531 menimpa candle + sumbu; hanya ±10 alat terlihat,
  total 75 tombol `.dt` memanjang sampai y>3400 di dalam rail gulir
  tanpa indikator gulir/fade yang jelas. Alat penting (rect, teks,
  ukur, hapus, menu) tidak terlihat sama sekali di keadaan awal.
- Urutan terlihat: H-line, tren, Fib, Fib-ext, segitiga, Long, Short,
  extended, sinar, arrow — Fib-ext/Segitiga/Long/Short di atas seperti
  dicatat sisa tahap 2, belum berubah.

### QA-16 — [RENDAH] Toast petunjuk alat tetap tampil sesudah gambar jadi
- Sesudah trendline tercipta + selbar muncul, toast "Garis tren: ketuk
  dua titik, atau seret" 206×56 masih menutupi area legend atas (`14-…`).
  Tidak menelan sentuh (terkonfirmasi), tapi menghalangi pandangan.

### QA-17 — [RENDAH] Kotak tanggal abu menetap di sumbu waktu kiri bawah
- "Kam 24 Des '26 15:00" tampil terus di kiri sumbu waktu walau tidak
  ada crosshair aktif (`01-…`,`50-…`). [DUGAAN] pil crosshair sisa/
  label awal rentang; terbaca seperti elemen nyangkut.

### QA-18 — [RENDAH] Pesan offline campur bahasa
- "Masalah koneksi: offline — no internet connection. Showing previous
  data. Retrying automatically." (`18-…`). Fungsi benar, bahasa belum.

### QA-19 — [RENDAH] Inkonsistensi nama simbol header vs toolbar
- Header "BTCUSDT.P · BTC Kontrak Perpetual [BY]", toolbar bawah
  "BTCUSDT", avatar huruf "B" + badge "BY" dobel penanda sumber.
  Acuan satu format bersih; di sini tiga gaya sekaligus.

### QA-20 — [RENDAH] Menu "Lainnya" sangat panjang, duplikasi Profil
- ±35 baris (Tipe grafik s.d. Setelan aplikasi) termasuk Zona waktu &
  Pintasan keyboard yang juga ada di Profil/Menu (`05-…`,`08-hp-profil.png`).
  Profil sendiri berisi pengaturan aplikasi, bukan profil pengguna
  (avatar "V" biru terang tanpa titik notifikasi seperti acuan).

## BLOCKED / belum terbukti

- HP asli Leo (WebView Android, sentuh/haptic/latensi, back fisik,
  boot dingin offline dari aset APK): BLOCKED di lingkungan ini.
- Live Bybit/Binance dari lingkungan ini: terblokir 403/451 (QA-02);
  live Bitget terbukti tampil di watchlist web-review.
- Push/commit GitHub tahap 8 dan artifact rilis: tidak diverifikasi
  ulang (di luar audit lokal, tanpa push).
- Emulasi landscape persis 915×412: headless memberi 1280×577;
  temuan QA-10 dari render itu, perlu cek HP asli.

## Bukti screenshot (folder ini)

- Web-review live: `30` HP kosong Bybit gagal, `35` Komunitas/jurnal,
  `36` flyout magnet tidak muncul, `37` flyout rail muncul, `39` sheet
  swipe, `40` laptop error mentah + watchlist Bitget hidup.
- Mock data terkendali: `01` utama EMA+RSI, `03` indikator, `06/07`
  pengaturan+alerts, `08-*` daftar pantau/jelajahi/profil, `11/12`
  long-press, `13` toast, `14` selbar, `18` offline, `20/21` laptop,
  `25` HP 360, `26` landscape, `50` legend dibuka, `51` timeframe,
  `52` cari simbol, `53` pengaturan laptop.

## Kesimpulan QA

Fondasi gestur/gambar/dialog tahap 4–6 **nyata bekerja** di mock
(pan/pinch/long-press/seret lambat/toast/offline/selbar/flyout hijau,
suite base/draw/f15/f5 hijau segar). Tapi gerbang tahap 7–8 **tidak
lolos audit ulang**: magnet mati pada konfigurasi paling umum
(EMA+RSI), suite magnet tidak terulang, toolbar laptop meluber,
dan jalur live bawaan kosong tanpa penjelasan di HP. Ditambah sisa
diff tahap 2 yang memang belum tertutup (rail, sumbu, legend default,
bahasa), penilaian Leo "masih banyak banget masalah" **konsisten
dengan bukti** — bukan sekadar rasa. Perbaikan berikutnya mulai dari
QA-01, QA-02, QA-04, QA-05 sebelum klaim hijau lagi.
