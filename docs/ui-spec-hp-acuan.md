# Spesifikasi UI HP acuan Leo (Phase 1-2)
Sumber: screenshot Leo 2026-12-25 18:48-18:50 WIB (RIVER, EVAA x2), portrait.
Bukan salinan kode/aset/logo; model layout & perilaku saja, kode/logo Apotheosis sendiri.
Warna candle fleksibel pengaturan user, tidak dikunci dari acuan.

## Zona terukur (proporsi layar portrait)
- Header y0-6%: ikon koin 20dp kiri, judul satu baris 15-16sp "SIMBOL.P · SIMBOL Perpetual Contract", ikon bursa, kanan 2 tombol kotak 34dp radius7 (unduh, layar penuh). Tanpa pill, latar hitam.
- Legend y6-22% kiri: daftar indikator teks abu 13sp baris 26dp, nama+parameter, ikon mata-coret kanan tiap baris; tombol lipat kotak 34x28 radius6 di bawah daftar; keadaan tertutup hanya tombol "v N".
- Rail gambar kanan x79-87%, y14-72%: panel gelap #1c1c1c radius10 lebar44dp, titik seret atas, ikon 20dp target44dp, alat vertikal scroll: garis horizontal, garis tren, fib, segitiga/pola, posisi, garis, kanal, persegi, Elliot, pola harmonik, teks, ukur, magnet, kuas, garis tren miring.
- Plot hitam penuh, grid tak terlihat, candle spacing rapat, sumbu harga kanan x88-100% angka koma desimal, pill harga bertumpuk (biru aktif, putih/abu level), pill terakhir + hitung mundur.
- Sumbu waktu bawah plot: label bulan/tanggal jarang, tengah.
- Toolbar bawah y87-91%: simbol+timeframe kiri 15sp tebal, ikon pensil gambar, indikator, "...", undo, redo, layar penuh, bagikan; pemisah vertikal.
- Nav bawah y91-96%: 5 item ikon24+label11sp Daftar Pantau, Chart (aktif biru), Jelajahi, Komunitas, Profil avatar lingkaran.
- Interaksi wajib uji: pan/zoom chart, crosshair, seret garis gambar, long-press menu, lipat legend, scroll rail, ganti simbol/timeframe, undo/redo, layar penuh, bagikan, nav tab.

## Beda hasil v55 vs acuan (visual comparison awal)
1. Header judul belum format SIMBOL.P · SIMBOL Perpetual Contract; tombol kanan bell/share bukan unduh/layar penuh.
2. Legend indikator kosong saat tanpa indikator; tombol lipat belum tampil benar.
3. Rail alat 8 favorit, acuan belasan alat; titik seret baru ditambah v55.
4. Sumbu harga titik desimal, acuan koma; pill level belum bertumpuk.
5. Sumbu waktu label tanggal pill kiri, acuan label jarang tengah.
6. Toolbar/nav model sudah dekat.

## Kemajuan 2026-12-25 malam (solo)
- Nav bawah terbukti render HP 412x915 Bahasa Indonesia: Daftar Pantau, Chart, Jelajahi, Komunitas, Profil. Label Profil sebelumnya tertutup karena kotak ikon menu masih 23px walau SVG disembunyikan; diperbaiki di reverse-ui.css.
- Komunitas = catatan lokal perangkat, tanpa akun/feed publik (tidak dipalsukan).
- Drift sumber diperbaiki: index.html/style.css/dock.css/reverse-ui.css runtime kini juga di web/static, jadi `npm run build` tidak lagi menghapus dock/reverse UI. Typecheck lulus, render tanpa page error. Belum di-push: menunggu selesai total sesuai perintah Leo.
