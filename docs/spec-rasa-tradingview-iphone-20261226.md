# Spec rasa/tampilan acuan + tema iPhone — 2026-12-26 18:04 WIB
Sumber: inspeksi TradingView publik tanpa login 18:02-18:04 WIB. Implementasi kode/aset sendiri, jangan salin aset/kode Apple/TradingView/Pravex.

## Suasana acuan
Terminal profesional padat, chart mendominasi, chrome tipis, warna hanya data, hierarki tipografi kecil konsisten. Desktop: header 38, rail kiri 52, sumbu harga 72-80, panel kanan 300+rail 52, toolbar bawah 38, pane volume 110. Portrait sempit: panel kanan hilang, header 38 strip ikon geser horizontal, rail 46 ikon 20 target 36, sumbu 64 label 12, legend bungkus 2 baris, toolbar bawah menyusut, menu timeframe popover hampir full-height.

## Komponen
- Header: tombol 32 radius 6-8 hover abu muda, ikon garis 18-20, teks 13-14 medium, pemisah vertikal tipis.
- Legend kiri atas dalam chart: nama 15-16 semibold, pill status, OHLC 13 tabular sebaris, indikator 13, aksi mata/gear/hapus saat hover, chevron lipat, update ikut crosshair.
- Rail: ikon garis 1.5px 20px jarak 38-44, aktif latar abu radius 8 36x36, flyout 270 radius 12 bayangan lembut baris 38.
- Toolbar bawah: rentang teks 13 aktif biru, jam UTC tabular, pill nav melayang 150x36 radius 8-10 zoom/reset/geser memudar.
- Sumbu label 12, grid putus-putus sangat pucat, pil harga terakhir solid warna arah teks putih 12 semibold h20 radius 4 lebar 58 + garis putus-putus, pil crosshair hitam radius 4.
- Menu timeframe popover 315 radius 12 chip grid 4 kolom 66x30 terpilih hitam; dialog indikator 840x645 radius 16; pengaturan 750 radius 16 sidebar 200; menu konteks radius 12 baris 36.
- Animasi hemat fade+scale 100-150ms, redraw chart instan. Tipografi judul 20/600 simbol 15-16/600 UI 13-14 sumbu 12; radius tombol 6-8 popover 12 dialog 16; bayangan hanya lapisan melayang lembut.

## Gestur acuan
Crosshair melekat tanpa jeda, legend/pil update real-time, pan bebas sampai area masa depan, zoom diskret skala auto, reset candle terakhir kanan margin.

## Prioritas tema iPhone (adaptasi sendiri)
Chart lega header ramping; material translusen blur radius 16-24 bayangan difus; target sentuh min 44; tipografi iOS angka tabular legend dua tingkat; gestur inersia pinch kontinu long-press crosshair; pil harga radius 8-10 bayangan ringan; sheet berlapis bukan dialog sidebar; pill interval melayang safe area; spring 150-300ms, redraw chart instan.
