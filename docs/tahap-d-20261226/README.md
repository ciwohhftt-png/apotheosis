# Tahap D (SEDANG, bahasa & sisa) — 26 Des 2026

Bukti: `web/test/tahap-d.mjs` 32 ok / 0 gagal (unit + UI mock Playwright HP
412×915, bahasa Indonesia). Regresi: tahap-a 62/62, tahap-c 44/44,
vol-backup 73/73, typecheck bersih, www dibangun ulang sinkron
(md5 style.css & reverse-ui.css identik web/static ↔ assets/www).
Belum terbukti HP asli/live. Tidak push.

## 1. Bahasa Indonesia penuh permukaan utama + format konsisten
- Kamus i18n +±360 entri & 25 rule pola: 7 tab Pengaturan chart
  (Baris status/Skala dan garis/Alert pada gambar/Peristiwa, isi tab,
  Batal/Oke/Templat), flyout & hint 75 alat gambar, menu gambar
  (Kunci/Hapus semua gambar (n)), dialog objek (Pengaturan Tren),
  Teknikal (Osilator/Ringkasan/Rata-rata bergerak, Beli/Jual/Netral,
  Jual n · Netral n · Beli n), dialog alert (+ webhook), deskripsi
  indikator, nav bawah (Grafik, bukan Chart), preset candle, tipe grafik.
- Akar format campur: nama bulan/hari dulu ikut pref format angka,
  sekarang ikut bahasa app (`dateLocale()` di util; chart, multi,
  alert, jurnal, notifikasi, gambar, backup). Mode Indonesia selalu
  Des/Kam walau format angka Inggris.
- Angka: label sumbu pane (RSI/MACD/dll) formatter custom koma desimal
  (dulu type price LWC selalu titik 60.00), Teknikal numLocale,
  multi-grafik fmtPx + formatter waktu titik dua (dulu 18.00),
  rangectl fmtNum. Screenshot 01–05.

## 2. Replay + Multi-grafik
- Replay: panel "Mulai replay dari:" + petunjuk "Ketuk candle, atau
  pilih cara mulai lain di bawah", 4 pilihan grid 2 kolom selalu
  terlihat (panel dibatasi calc(100vw - 76px), tidak tertutup rail),
  ketuk candle saat menu terbuka langsung memulai (dulu diam saja).
  Screenshot 06–07.
- Multi-grafik: Escape menutup (sheet di atas didahulukan), Back web
  menutup lewat entri history sendiri (Back Android sudah lewat bridge),
  panel awal tidak hitam kosong (label "Memuat grafik…" di latar tema),
  warna candle ikut pilihan pengguna (putih/pink), harga/waktu locale.
  Screenshot 08–09.

## 3. Data D-05/D-06/D-09/D-10/D-11/D-12
- D-05: ringkasan export menyebut cakupan 4 seksi + peringatan
  "TIDAK ikut backup ini: catatan jurnal (n), tata letak tersimpan (n),
  interval kustom (n), …" dengan jumlah nyata. Seksi ekstra tidak
  ditambahkan sebagai data restore karena loader-nya belum punya
  pembersih bentuk (restore mentah bisa merusak) — peringatan jujur
  sesuai tugas; menambah seksi = pekerjaan lanjutan dengan cleaner.
- D-06: restore file tanpa lists/watch mempertahankan daftar pantau
  pengguna dari keadaan sekarang (field absen lain juga dipertahankan,
  disebut di laporan pratinjau); tanpa keadaan sekarang daftar kosong,
  bukan bawaan 6 simbol.
- D-09: toast antre FIFO (maks 4, dedupe identik); toast aksi Undo
  mendahului antrean, toast polos yang tergeser kembali ke antrean.
  Hint alat segrup menimpa hint lama (tidak mengantre basi).
- D-10: RSI seri datar = 50 netral (naik tanpa turun tetap 100).
- D-11: id alert duplikat diberi id unik saat migrasi; batas 50
  mempertahankan aktif+terbaru; toast gagal simpan sekali sampai
  penyimpanan pulih (tidak spam tiap cek).
- D-12: karantina state korup hanya salinan terbaru (yang lama dibuang,
  termasuk saat kuota penuh dicoba lagi sesudah pembersihan).

## 4. Presisi MACD, label sumbu, crosshair basi
- Akar MACD 8 desimal: `paneDec(undefined)=8` saat ATR mati ikut
  menentukan desimal MACD + orde dari nilai terakhir saja. Sekarang
  undefined=2 dan orde dari rentang nilai tampil (300 bar terakhir):
  sumbu 500,00 / label -842,45 (dulu 500.00000000 / -842.45210964).
  Legenda MACD/ATR/pane generik desimal menurut besar nilai, bukan
  desimal harga simbol. Baseline: 00-baseline-macd.png (sebelum, nama
  file sama ditimpa hasil sesudah — lihat 01-utama-macd-rsi.png).
- Label crosshair basi: dibersihkan sesudah setData (kecuali inspeksi
  sentuh aktif) + pointer mouse keluar chart. Pil tanggal kiri bawah
  sejak boot hilang (01 vs baseline awal).
- Pil harga: label hitung mundur ikut anti-tabrakan sumbu dan lebarnya
  disamakan label harga, tick di belakang pil tidak mengintip lagi.

## Sisa audit yang belum tersentuh (di luar Tahap A–D)
- Fitur: 17 pencarian simbol relevansi+harga, 18 skeleton Jelajahi,
  19 selbar raksasa, 20 toast hint menutupi chart (durasi/posisi;
  antrean sudah), 21/47 sheet Lainnya panjang, 23 bintang TF,
  24/25 label Komunitas/Profil + duplikasi, 27 Ukur permanen,
  28 Path/Polyline Selesai vs rail, 29 Sticker, 30 Brush mouse,
  31 flyout tekan-lama verifikasi HP, 32 hint dialog teks,
  33 lokasi/istilah backup (peringatan D-05 sudah), 34 alur tambah
  watchlist, 36 tema terang, 37/38 header, 39 undo/redo aktif palsu,
  40 menu zoom di chart, 41–45 badge/avatar/magnet/sidebar indikator/
  istilah kaku, 48 proses suite.
- QA: 03 suite magnet rapuh, 07 judul strategi + baris 48px
  (deskripsi sudah Indonesia), 08 dedupe Jelajahi, 09/10 sisa
  360/landscape, 11 lebar sumbu 60px, 12 logo, 13 Back sheet web
  (Multi sudah), 14/15/19/20 label nav/rail/header/Lainnya,
  16 toast hint sesudah gambar jadi.
- UI: 2 bahasa default fresh-state, 4/6/7/8 sistem desain/animasi/
  kaca, 11–14 target sentuh/ikon/identitas/skeleton, 15–28 sisa
  header/legend/sumbu/pane, 29/31/33–35/37–44 flyout/selbar/popover/
  toolbar/nav/cari simbol, 46–48 kategori indikator/Lainnya,
  52–55 footer/alert sheet/Replay kartu, 57 judul Teknikal,
  58–65 watchlist/jelajahi/komunitas/profil/tema terang,
  69–82 laptop/landscape/error/grabber/scrollbar.
- Data: D-13 isolasi replay dari permukaan live (keputusan produk),
  D-14 komentar usang + cleanState zoom non-angka.
