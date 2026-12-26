# Audit total UI Apotheosis 1.7.0 — 2026-12-26 malam

Audit saja, **kode tidak diubah, tidak push, secrets tidak disentuh.**
Pemicu: Leo tes 1.7.0 di HP asli 21:12 WIB, masih banyak masalah UI/fitur.

## Metode [SUDAH DICEK]

- Permukaan utama: web review `http://127.0.0.1:8765/`
  (`tools/web-review.py`, www sama persis isi APK + proxy `/x/`), Playwright
  HP portrait 412x915 DPR2 sentuh + laptop 1440x900, dipakai sebagai pemakai
  asli: header, legend, rail, flyout, gambar trendline, selbar, dialog objek,
  toolbar bawah, nav, sumbu/pil, sheet/menu/dialog, halaman nav.
- Web live Bybit kena **HTTP 403 geo-block** dan Binance **451** dari jaringan
  mesin ini (log `metrics-web.json`), chart kosong 0 candle; sesudah ganti ke
  Bitget live dapat 1000 candle (`web-hp-10-bitget-live.png`). Karena itu
  permukaan yang butuh data (legend bernilai, selbar, dialog) dilengkapi
  render mock deterministik www yang sama (`web/test/mock.mjs`), seed bahasa
  Indonesia + EMA 20/50/200 + RSI 14. Screenshot mock berprefix `hp-` /
  `laptop-`, web berprefix `web-`. Total **64 screenshot** + `metrics.json`,
  `metrics-web.json`, `metrics-extra.json` (rect/font/warna/radius/kontras/
  target sentuh/tumpang tindih per elemen).
- Acuan: `docs/spec-tradingview-mendalam-20261226.md`,
  `docs/ui-spec-hp-acuan.md`, `docs/perbandingan-visual-20261226/`,
  screenshot Leo di `docs/referensi/`. Warna tidak dinilai dari acuan
  (fleksibel, keputusan Leo); yang dinilai model UI, ukuran, spacing,
  radius, tipografi, kontras, tumpang tindih, target sentuh, animasi.
- Tambahan ukuran: HP kecil 360x740 dan landscape 915x412.
- Belum teruji: HP asli Leo (status bar/notch/gesture bar, WebView Android,
  pinch asli, long-press sentuh magnet), performa blur di HP kelas bawah.
  Klaim di bawah hanya dari render + metrik di folder ini.

## Beda web review vs APK (jujur)

1. Isi www identik (`app/src/main/assets/www`), jadi layout/CSS/JS yang
   diaudit = yang masuk APK. Proxy `/x/` meniru allowlist Gateway Android,
   hanya GET; WebSocket bursa jalan langsung dari browser.
2. Bridge `ApoAndroid` **undefined** di web: setBars/openExternal/
   setLandscape tidak ada; unduh/fullscreen/bagikan berperilaku browser,
   bukan Android. Tombol back Android, safe-area notch/gesture bar, dan
   font Roboto Android tidak terwakili (Chromium desktop, system-ui).
3. Data live web dari IP mesin ini: Bybit 403 / Binance 451, di HP Leo
   (jaringan Indonesia) belum tentu sama. Error-state yang terlihat di web
   tetap relevan sebagai UI, penyebab jaringannya belum tentu sama di APK.
4. Fresh-state beda teramati: mock tanpa bridge tiruan = bahasa Inggris
   (`hp-00`), web tanpa bridge = bahasa Indonesia (`web-hp-00`).
   Penyebab persis [BELUM TAHU]; yang pasti default bahasa tidak konsisten
   antar permukaan dan harus dicek di HP asli.

## Ringkasan jumlah

| Tingkat | Jumlah |
|---|---|
| Kritis | 5 |
| Berat | 34 |
| Sedang | 39 |
| Ringan | 4 |
| **Total** | **82** |

Kritis = data/fungsi tidak bisa dipakai atau tertimpa. Berat = beda jauh
dari acuan / mengganggu pemakaian. Sedang = inkonsistensi nyata.
Ringan = poles.

## Daftar masalah bernomor

### Global / sistem

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 1 | Kritis | Web live: Bybit 403, chart kosong total, pesan error mentah Inggris "Connection problem: HTTP 403 { error:The Amazon CloudFront… } — retrying automatically" tanpa tombol coba lagi / ganti bursa; retry menembak 403 berulang (10+ request di log). Sumbu kosong, pane RSI kosong. | web-hp-00, web-hp-02, metrics-web.json |
| 2 | Berat | Bahasa default tidak konsisten: fresh mock Inggris penuh (Watchlist/Explore/Community/Profile, "BTC Perpetual Contract"), fresh web Indonesia. Pemakai baru bisa dapat bahasa salah. | hp-00 vs web-hp-00 |
| 3 | Kritis | Rail gambar **terbuka secara bawaan** menutup chart 44x531px di x306 (di atas sumbu harga), dan tombol Magnet menimpa item "Horizontal ray" **94%** (overlap 1817px²). Alat di bawahnya tidak bisa diketuk. | hp-00/01/05, metrics overlaps |
| 4 | Berat | Rail berisi 60+ alat satu kolom scroll tanpa scrollbar/fade/penanda; item di luar viewport tetap di DOM menimpa toolbar bawah+nav (overlap terukur), grip seret hanya 44x20. Acuan: belasan alat terkurasi. | hp-05, probe DOM |
| 5 | Berat | Watermark mirip logo "TV" di kiri bawah menimpa pane RSI di semua layar. Selain mengganggu, ini aset merek pihak lain secara visual — bertabrakan dengan aturan logo sendiri. | semua hp-*, laptop-01 |
| 6 | Berat | Sistem desain tidak tunggal: 3 file CSS 4.554 baris, **524 `!important`**, radius 0/4/6/7/8/10/12/14/16/20/24/999 dan font 9–26px termasuk pecahan 11,5/12,5/13,5/14,5/15,5 tanpa skala. Hasilnya tiap permukaan terasa dari aplikasi berbeda. | www/*.css hitung statis |
| 7 | Sedang | Animasi sheet 0,38s scale 0,984→1 + translate 19px (terukur per 40ms) terasa zoom, bukan slide iPhone; durasi transisi campur 0,12–0,38s antar komponen, sebagian `transition:none`. | sampel animasi extra |
| 8 | Sedang | Kaca blur 18–28px + saturate di hampir semua chrome/sheet vs acuan opak #131313; teks chart bocor terbaca di belakang sheet, risiko jank di HP. | hp-13/15/18, metrik bf |
| 9 | Berat | Bahasa campur di mana-mana walau mode Indonesia: "Trend settings", "Lock/Hide all drawings", "Extended line/Arrow/Cross line", "Oscillators/Summary/Strong sell", "Color bars based on previous close", "Precision/Date format", "+ Add custom timeframe", deskripsi indikator Inggris. | hp-06/08/13/18/23/31/34 |
| 10 | Sedang | Format angka/tanggal campur: sumbu harga koma (95500,0) tapi RSI titik (60.00), teknikal titik Inggris (88,896.44), tanggal "25 Dec" vs "26 Des" dalam satu sumbu. | hp-02/09/23 |
| 11 | Berat | Target sentuh <44 sistematis: header 34x34, legend-toggle 34x28, toolbar bawah 38x44, aksi legend 22x22, chip filter 30x28, swatch 32x32, checkbox 20x20, tombol X sheet 36x36, laptop 20–38px. | metrics.json semua permukaan |
| 12 | Sedang | Ikon tidak satu keluarga ukuran/stroke: toolbar bawah 18–26px campur, rail 20, nav 24, sheet 20–24; pensil/indikator/undo beda bobot garis terlihat. | hp-02/15 |
| 13 | Ringan | Tiga identitas sekaligus: avatar "B" biru di header, logo "A" ungu di legend laptop, avatar "V" biru di nav Profil. | hp-02, laptop-01 |
| 14 | Sedang | Tidak ada skeleton/loading yang terlihat: saat data gagal/lambat chart hitam kosong puluhan detik, hanya teks error di tengah. | web-hp-00/02 |

### Header, legend, chart, sumbu (HP)

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 15 | Berat | Judul header ellipsis: fresh "BTCUSDT… · BTC Perpetual Contract…", tema terang ellipsis lagi, 360px ellipsis ganda "BTCUS… · BTC Kontrak Perpe…". Simbol utama justru terpotong. | hp-00/29/35 |
| 16 | Sedang | Avatar koin hanya huruf "B" biru generik + badge "BY" kecil; acuan ikon koin + pill bursa. Semua simbol terlihat sama. | hp-02, referensi 02 |
| 17 | Sedang | Tombol header 34x34 radius7, ikon meluber (scroll 39>32); target jauh di bawah 44 dan rapat ke tepi. | metrics hp-02 |
| 18 | Berat | Legend expand meluber: kontainer 262px, isi 371px, nilai EMA "89.703,7 50 91.011,5 200 91.322,9" menabrak sumbu harga. Font 11,5px vs acuan ±14,3px pitch 22,9. | hp-03, metrics legend |
| 19 | Berat | Aksi legend 4 tombol 22x22 (mata/gear/sampah/more) selalu tampil rapat sesudah nama; acuan mata saja. Sampah 22px di samping gear = rawan hapus tak sengaja. | hp-03 |
| 20 | Sedang | Tombol lipat legend di **atas** daftar (acuan di bawah), 34x28, angka "2" tanpa label; saat tertutup tidak ada nama indikator sama sekali. | hp-02/03 |
| 21 | Sedang | Legend tanpa latar di atas candle/garis EMA, teks abu sulit dibaca; "RSI 14" duplikat di legend dan di pane. | hp-03 |
| 22 | Berat | Sumbu harga hanya 60px label ±11px (acuan ±83px/14,3px), angka "95500,0" tanpa pemisah ribuan; sumbu RSI label 100.00/20.00 terpotong tepi pane. | hp-02, web-hp-10, laptop-01 |
| 23 | Kritis | Pil harga biru terpotong tepi kanan layar dan sisa angka sumbu "0" mengintip di belakangnya; saat rail terbuka pil tertimpa rail. Harga terakhir = info terpenting, justru rusak. | hp-00/02, web-hp-10 |
| 24 | Sedang | Grid chart terlihat penuh (vertikal+horizontal) vs acuan plot hitam bersih; garis pemisah pane/sumbu keras. | hp-02 vs referensi 02 |
| 25 | Sedang | Pil tanggal crosshair format campur "25 Dec, 05:59" / "Jum 25 Des '26 13:00", kotak putih besar menimpa label sumbu waktu. | hp-09/11/35 |
| 26 | Sedang | Area plot sempit (canvas 352px dari 412) karena sumbu+rail; candle besar, ruang kanan kosong saat harga jatuh, EMA 200 keluar pane. | hp-02, web-hp-10 |
| 27 | Berat | Pane RSI ±25% tinggi chart dengan BB fill ungu dominan + MA kuning selalu tampil; chart utama terdesak. Di laptop pane yang sama jauh lebih proporsional. | hp-02 |
| 28 | Sedang | Crosshair: pil harga/tanggal putih radius kecil tidak seragam pil biru, titik-titik di pane RSI, nilai legend berubah tanpa OHLC yang jelas di header. | hp-04/11 |

### Rail, flyout, selbar, dialog objek

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 29 | Berat | Flyout kelompok 300x560px menutup 73% lebar layar, isi scroll 793px, item terakhir terpotong tanpa penanda scroll; spec popover 270–330 tapi baris 38, ini baris 44 teks besar. | hp-06, metrics dfly |
| 30 | Sedang | Flyout bahasa campur: Garis tren/Sinar lalu Extended line/Arrow/Trend angle/Cross line/Flat top-bottom channel. | hp-06 |
| 31 | Sedang | Long-press Magnet tidak membuka flyout dalam uji mouse (layar tidak berubah); [BELUM TAHU] di sentuh asli — wajib verifikasi HP karena magnet tertimpa item rail (no.3). | hp-07 = hp-05 |
| 32 | Berat | Menu gambar sheet 412x657: hampir semua item disabled abu pudar, Inggris "Lock all drawings (0)", toggle ditulis "Gambar terus: mati" tanpa switch visual. | hp-08 |
| 33 | Berat | Toolbar objek terpilih 290x101px dua baris radius24, 13 kontrol ikon tanpa label; spec bar 440x40 radius8 satu baris. Menutup candle di belakangnya. | hp-09, metrics selbar |
| 34 | Sedang | Toast petunjuk "Garis tren: ketuk dua titik, atau seret" tetap tampil menutup legend sesudah garis selesai digambar dan dipilih. | hp-09/31 |
| 35 | Sedang | Popover warna menyatu jadi kartu 290x292, swatch 32x44, slider opasitas checkerboard biru penuh; dua kartu bertumpuk terasa satu blok raksasa. | hp-10 |
| 36 | Berat | Dialog objek judul Inggris "Trend settings", grid swatch 4 kolom renggang dengan label "Warna" jauh di kiri tengah, tab pill putih; footer Ok biru (pengaturan chart Ok putih — tidak konsisten). | hp-31 vs hp-18 |
| 37 | Sedang | Segmented dialog objek biru penuh, sedangkan More/Profil segmented abu; checkbox "Tampilkan label harga" jauh dari label kirinya. | hp-31/15/27 |

### Toolbar bawah dan nav

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 38 | Berat | Alat toolbar bawah 38x44 pitch 38,4 (acuan ±45), undo/redo abu hampir tak terlihat, fullscreen duplikat dengan header. | hp-02, metrics |
| 39 | Sedang | Roda simbol/timeframe: item tersembunyi di atas/bawah bar (y902/950 di luar layar), ketuk TF membuka sheet Interval; di 360px simbol terpotong "BTCUS" dan "1h" ditimpa ikon pensil. | hp-34/35, metrik ssym |
| 40 | Berat | Nav: label "Daftar Pantau" terpotong tepi kiri; saat Profil aktif ikonnya hilang, tersisa pill label saja di kanan atas item. Avatar "V" biru terang mencolok. | hp-24/27 |
| 41 | Sedang | Nav aktif pill abu hanya di ikon, glyph Jelajahi (kaca pembesar) dan Komunitas (dokumen) beda model acuan (kompas, orang). | hp-02 vs referensi 02 |
| 42 | Sedang | Header 54 + toolbar 44 + nav 52 = 150px chrome (16% tinggi); chart efektif kecil, sheet menutup nav tanpa transisi konteks. | metrics kontainer |

### Sheet, menu, dialog

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 43 | Kritis | Chip filter Cari simbol 30x28 berbentuk lingkaran, teks tumpang tindih tak terbaca: "emu / BybitBitgetBinanceOKX / Any Spot Perp / ua q USDT". Filter bursa tidak bisa dipakai. | hp-12 |
| 44 | Berat | Cari simbol: 8 baris BTC berurutan, badge PERP+BYBIT mengulang subjudul, avatar semua huruf "B"; pemindaian lambat. | hp-12 |
| 45 | Berat | Indikator sheet 412x760, sidebar 112px + daftar; baris hasil tinggi 40 (<44), nama/deskripsi ellipsis Inggris, pencarian pill garis fokus biru mencolok. | hp-13/14, metrics |
| 46 | Sedang | Kategori indikator pitch renggang teks besar, label "BAWAAN", pill "Semua" abu; daftar scroll tanpa fade, baris terbawah terpotong. | hp-13 |
| 47 | Berat | Menu Lainnya sheet 412x824 hampir layar penuh, 25+ item scroll; segmented lebar tak seragam antar baris, baris aksi tanpa chevron, ikon hanya di sebagian baris. | hp-15/16 |
| 48 | Sedang | Lainnya mencampur pengaturan (skala/volume/tata letak/zoom) dengan aksi (alert/bandingkan/reset) tanpa pengelompokan; Reset dan Tangkapan layar sejajar tanpa beda bahaya. | hp-15/16 |
| 49 | Berat | Tipe grafik: **semua 13 tipe ikonnya sama persis** (candle), jadi ikon tidak membantu; label campur "Volume candles/High-low bars". | hp-17 |
| 50 | Berat | Pengaturan chart HP: sidebar ±92px label wrap "Scales and lines"/"Alerts on drawings", tab Inggris campur Indonesia, konten terjepit sempit. | hp-18 |
| 51 | Berat | Pengaturan: swatch 36x36, checkbox 20x20, chip preset wrap tidak rata (White/Pink, White/Blue, Classic, White/Magenta, Mono), select pill hitam, Inggris "CANDLES/Color bars/Precision/Date format". | hp-18, laptop-11 |
| 52 | Sedang | Footer dialog tidak konsisten: Pengaturan Template/Batal/Ok putih, dialog objek Ok biru, grabber + X 36x36 di semua sheet. | hp-18/31 |
| 53 | Sedang | Interval: chip ±89x44 radius12 dengan bintang **dan** titik oranye (dua penanda favorit), "+ Add custom timeframe" Inggris, teks bantuan terpotong di bawah fold. Spec chip 66x30. | hp-34 |
| 54 | Berat | Replay bukan toolbar melayang (spec 520x44) tapi kartu besar menutup chart+pil harga, tombol wrap 3+1, X sendirian; panel **tetap terbuka** sesudah ganti tema dan pindah halaman. | hp-21/29/30 |
| 55 | Sedang | Alert sheet setinggi 760px untuk keadaan kosong; segmented + tombol "Alert baru" biru, ruang kosong ±60%, catatan "hanya berbunyi saat app terbuka" tanpa jalan keluar. | hp-22 |
| 56 | Berat | Teknikal: gauge jarum tanpa skala/zona warna, label Inggris, nilai 6 desimal (27.91569), format angka Inggris, kolom "Jual" terpotong tepi kanan, padding kiri 0. | hp-23 |
| 57 | Sedang | Teknikal menulis simbol "BYBIT:BTCUSDT" padahal aktif BTCUSDT.P; judul sheet dan isi tidak sinkron. | hp-23 |

### Halaman nav dan tema

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 58 | Berat | Daftar Pantau: bar atas "…" dan search berjauhan, chip besar, avatar huruf, subjudul "Perpetual" Inggris, tombol Tambah Simbol melayang di tengah, ±45% layar kosong hitam. | hp-24 |
| 59 | Sedang | Daftar Pantau tanpa header kolom/sparkline/flag seperti acuan; BTC muncul 3x (Bybit perp, Bitget perp, spot) tanpa pembeda visual kuat. | hp-24 vs referensi 03 |
| 60 | Berat | Jelajahi: judul seksi nempel tepi kiri x=0, baris duplikat spot/perp berurutan, kolom harga/% tidak rata, tanpa tab/filter, baris terbawah tertutup nav. | hp-25 |
| 61 | Sedang | Komunitas isinya catatan lokal: textarea + tombol nempel tepi kiri x=0, ±55% kosong; nama tab menjanjikan feed yang tidak ada. | hp-26 |
| 62 | Berat | Profil judulnya "Menu", swatch aksen 32x32 wrap menyisakan 1 orphan, "Zona waktu" muncul dua kali, baris ±75px, konten terbawah tertutup nav. | hp-27/28 |
| 63 | Sedang | Profil memuat "Pintasan keyboard" di HP dan duplikasi Orientasi/Zoom dari menu Lainnya; pilihan bahasa di bawah fold. | hp-27/28 |
| 64 | Sedang | Tema terang: judul ellipsis lagi, tombol legend kontras ±1,43:1, legend abu di atas putih, toolbar bawah gradien abu, nav berkotak-kotak, candle naik putih border hitam. | hp-29/30, metrics |
| 65 | Sedang | Watchlist web gagal: kata "gagal" masuk kolom Perub%, banner oranye "Sebagian harga gagal dimuat", harga Bitget tampil 49.364,7 tanpa penanda stale/sumber saat bursa lain gagal. | web-laptop-01 |

### Laptop dan landscape

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 66 | Kritis | Laptop tema "ref" tidak koheren: chart putih terang, chrome hitam pekat, dialog putih radius24 (spec 16). Terasa dua aplikasi ditempel. | laptop-01/10/11 |
| 67 | Berat | Legend laptop tinggi 28px isi 43px overflow hidden: baris EMA terpotong hilang, hanya RSI inline sesudah judul Inggris "BTC / TetherUS PERPETUAL CONTRACT". | laptop-01, metrics legend |
| 68 | Berat | Top bar laptop isi 1490px di lebar 1440 (overflow scroll), kontrol kanan terpotong; 25+ kontrol rapat, dua ikon grid mirip berdampingan. | laptop-01, metrics lt-top |
| 69 | Sedang | Semua target laptop 20–38px (legend 20, rail 36, TF tinggi 28); padat dan sulit diklik presisi. | metrics laptop-01 |
| 70 | Berat | Panel kanan 325px kosong ±60% di bawah tabel; volume format Inggris "1,11B/38,27M", tombol hapus X muncul di baris. | laptop-01/07 |
| 71 | Sedang | Rail kiri 56px ikon 36, kelompok magnet/kunci/mata/sampah di bawah tanpa pemisah jelas; flyout hover tidak terverifikasi berubah. | laptop-01/07 |
| 72 | Berat | Dialog indikator laptop putih, sidebar kategori pitch besar, deskripsi Inggris, baris terbawah terpotong; beda total dari sheet HP gelap. | laptop-10 |
| 73 | Sedang | Pengaturan laptop chip preset wrap, label Inggris sama seperti HP, swatch/select tidak satu bahasa visual dengan chrome hitam. | laptop-11 |
| 74 | Sedang | Interval laptop dialog di tengah (bukan popover dekat tombol), chip besar, "1M" terpotong di bawah, bintang+titik oranye ganda. | laptop-12 |
| 75 | Berat | Landscape HP 915x412 dipaksa layout laptop: panel kanan makan ±35% lebar, simbol watchlist ellipsis semua, chart terjepit, top bar penuh. | hp-37 |
| 76 | Sedang | Bar bawah laptop singkatan campur "1H 5H 1B 3B 6B YTD 1T 5T Semua Lompat ke" + jam "UTC+7" + gear kecil; tidak terbaca sebagai rentang tanggal. | laptop-01 |
| 77 | Sedang | DOM laptop masih memuat tombol HP tersembunyi dengan aria-label sama ("Indikator" class tool fx) — duplikat untuk aksesibilitas/otomasi, klik pertama bisa nyasar. | log web/extra |
| 78 | Ringan | Sumbu RSI laptop label "20.00" terpotong di dasar pane; pil harga tetap terpotong walau ruang sumbu cukup. | laptop-01 |

### Keadaan error/kosong dan sisa

| No | Parah | Masalah terukur | Bukti |
|---|---|---|---|
| 79 | Berat | Keadaan tanpa data: legend expand tidak menampilkan apa-apa, pane RSI kosong berlabel, strip sumbu kosong tetap memakan 60px. | web-hp-02/03 |
| 80 | Sedang | Error tidak memberi jalan keluar di UI: tidak ada tombol ganti bursa/pilih simbol lain dari pesan 403, padahal Bitget jalan. | web-hp-00, web-hp-10 |
| 81 | Ringan | Grabber sheet selalu tampil walau sheet tidak bisa diseret turun secara terverifikasi; affordance palsu. | hp-13/15/18 |
| 82 | Ringan | Scrollbar tidak terlihat di sheet/rail/flyout mana pun; pemakai tidak tahu masih ada isi di bawah (More, indikator, menu gambar). | hp-06/08/15 |

## Yang sudah dekat (jangan dirusak saat perbaikan)

- Model nav bawah 5 item + toolbar bawah simbol/TF/alat sudah searah acuan.
- Rail target 44px dan flyout kelompok berlabel; trendline 2 ketuk + handle
  putih border biru + pil harga/tanggal sudah jalan.
- Sheet punya animasi masuk dan grabber; dialog laptop ukurannya mendekati
  spec (indikator ±840, pengaturan ±750).
- Bahasa Indonesia di permukaan utama (web) dan angka koma di sumbu harga.

## Urutan perbaikan yang disarankan

1. Kritis dulu: pil harga terpotong (23), magnet tertimpa + rail bawaan
   terbuka (3), chip filter cari simbol (43), error-state + jalan keluar
   ganti bursa (1/80), legend laptop terpotong (67), koherensi tema laptop
   (66).
2. Satu sistem desain: token radius/font/spacing/warna, hapus perang
   `!important`, target sentuh ≥44 di HP, ikon satu keluarga.
3. Legend + sumbu + header sebagai satu paket lawan acuan (18/22/15).
4. Bahasa Indonesia tuntas + format angka/tanggal satu aturan (9/10).
5. Halaman nav (watchlist/jelajahi/komunitas/profil) didesain ulang, bukan
   ditambal; watermark TV diganti logo Apotheosis sendiri (5).

Belum push GitHub, belum terbukti di HP asli Leo — jangan klaim sama/final.
