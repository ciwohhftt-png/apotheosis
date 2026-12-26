# Tahap E (sisa audit sedang/rendah paling terasa) — 26 Des 2026

Bukti: `web/test/tahap-e.mjs` 35 ok / 0 gagal (unit + UI mock Playwright HP
412×915, bahasa Indonesia), screenshot 01–10 di folder ini, sudah dilihat.
Regresi: e2e penuh 1066/1066 (termasuk draw), tahap-a 62/62, tahap-c 44/44,
tahap-d 32/32, vol-backup 73/73,
typecheck bersih, www dibangun ulang sinkron (md5 reverse-ui.css identik
web/static ↔ assets/www). Belum terbukti HP asli/live. Tidak push.

## Yang diperbaiki (akar, bukan tambalan)

- **QA-08 Jelajahi**: dedupe kini per koin+quote (spot DAN perp koin sama
  tidak lagi memenuhi daftar; pemenang volume terbesar, jenis ditampilkan),
  gainers hanya chg>0, losers hanya chg<0, tidak tumpang tindih, seksi
  kosong berpesan. Screenshot 04.
- **Fitur18**: skeleton baris saat memuat (03), semua bursa gagal = pesan +
  Coba lagi (bukan "Memuat…" selamanya), hasil basi tidak menimpa halaman lain.
- **QA-13 Back sheet**: satu entri history sentinel untuk tumpukan sheet;
  Back web menutup sheet teratas saja, app tidak keluar; sheet bertumpuk
  ditutup satu-satu; sheet di atas Multi-grafik ditutup lebih dulu (guard
  popstate multi). Back Android tetap bridge `__apoBack`. Catatan jujur:
  tutup sheet programatik membiarkan sentinel, Back berikutnya tertelan
  sekali (app tetap tidak keluar) — dipilih daripada `history.back()` async
  yang balapan dengan sheet pengganti sinkron (Lainnya → Pengaturan).
- **QA-14/Fitur24 label jujur**: nav "Komunitas" → **Jurnal** (judul halaman
  sama, isi catatan lokal), "Profil" → **Menu** (isinya memang menu
  pengaturan). Screenshot 01–02, 04 (nav).
- **Fitur25**: "Zona waktu" satu kontrol (baris picker kota + nilai
  sekarang); seg duplikat dibuang, picker sudah mencakup Perangkat/UTC. 02.
- **Fitur17 pencarian**: baris hasil menampilkan harga + perubahan 24j
  (`.sr-px`, diperbarui di tempat sesudah refresh kategori hasil, tanpa
  menggeser scroll/fokus), relevansi persis-di-atas dibuktikan unit
  (BTCUSDT > WBTC/BGBTC), pesan tidak ditemukan jelas. Semua pemanggil
  openSearch (chart, bandingkan, multi, watchlist, palet) dapat harga. 05.
- **Fitur19 selbar**: satu baris geser horizontal (dulu 290×101 dua baris),
  urutan sering-dipakai di depan, label teks kecil tiap tombol
  (Warna/Lebar/Gaya/Atur/Alarm/Kunci/Hapus/Lainnya/…), fade tepi kanan,
  lebar menghindari rail. TP hanya untuk posisi (sudah, dibuktikan kode
  `tps: isPos ? … : 0`). 08.
- **Fitur20+QA-16 toast hint**: hint alat di bawah (di atas toolbar/nav),
  durasi 1,8 dtk, dan langsung ditutup saat gambar jadi/terpilih
  (`dismissToastHint` dari syncSel). Toast penting tetap di atas + antre.
- **Fitur21 Lainnya**: pencarian lengket di atas (cocok teks tampil
  Indonesia), kepala kelompok Grafik/Alat/Lanjutan, sheet tinggi. 06.
- **Fitur23 TF**: titik oranye fav dicabut (duplikat bintang), bintang
  target 40px, petunjuk bintang di atas sheet, bawaan fav ramping
  15m/1h/4h/1D (pengguna lama tidak ditimpa), TF tak didukung disabled +
  alasan. 07. Ekspektasi e2e TF cepat disesuaikan ke bawaan baru.
- **UI aksi legend 44**: gear+sampah 22px rapat dicabut dari baris legend
  (sudah ada di menu more: Pengaturan/Hapus), mata+more kini target efektif
  44×44 lewat ::after (visual 36×23, pitch baris tidak berubah). 09–10.
- **D-14**: `cleanState` menolak zoom non-angka/NaN/Infinity (→100, clamp
  10–300), komentar usang Bitget/OKX 1000x diluruskan.

## Sisa audit yang belum tersentuh (persis, di luar Tahap A–E)

- Fitur: 22 tab Pengaturan tanpa label/pencarian (isi sudah Indonesia),
  26 offline kontras/penanda basi, 27 Ukur permanen, 28 Path/Polyline
  Selesai vs rail, 29 Sticker, 30 Brush mouse, 31 flyout tekan-lama
  verifikasi HP, 32 hint dialog teks, 33 lokasi backup (peringatan D-05
  sudah), 34 alur tambah watchlist, 35 Teknikal label (sebagian Tahap D),
  36 tema terang, 37 logo, 38 header unduh/fullscreen, 39 undo/redo aktif
  palsu, 40 menu zoom di chart, 41–45 badge/avatar/magnet/sidebar
  indikator/istilah kaku, 46 format harga watchlist vs sumbu, 47 toast
  Inggris (cek live), 48 proses suite.
- QA: 03 suite magnet rapuh, 07 judul strategi + baris 48px (deskripsi
  sudah Indonesia), 09/10 sisa 360/landscape, 11 lebar sumbu 60px,
  12 logo, 15 rail 75 alat tanpa petunjuk gulir, 17 kotak tanggal,
  18 offline campur bahasa, 19 nama simbol header vs toolbar,
  20 label Lainnya (sebagian: pencarian+kelompok sudah).
- UI: 2 bahasa default fresh-state, 4/6/7/8 sistem desain/animasi/kaca,
  11–14 target sentuh lain/ikon/identitas, 15–28 sisa header/legend/
  sumbu/pane (aksi legend 44 sudah), 29/31/33–35/37–44 flyout/popover/
  toolbar/nav/cari simbol, 46–48 kategori indikator, 52–55 footer/alert
  sheet/Replay kartu, 57 judul Teknikal, 58–65 watchlist/jelajahi/
  komunitas/profil/tema terang (label Jurnal/Menu sudah), 69–82
  laptop/landscape/error/grabber/scrollbar.
- Data: D-13 isolasi replay dari permukaan live (keputusan produk),
  D-05 seksi ekstra backup belum jadi data restore (loader belum punya
  pembersih bentuk).
