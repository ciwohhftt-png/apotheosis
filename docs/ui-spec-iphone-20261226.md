# Spec suasana iPhone + terminal padat (2026-12-26 18:02 WIB)
Sumber: perintah Leo sesudah uji APK 1.6.0 di HP asli (masih jauh dari
acuan) + inspeksi publik acuan 18:02-18:04 WIB oleh koordinator.
Model suasana saja; kode/aset/logo/ikon sendiri, dilarang menyalin aset
Apple/TradingView/Pravex. Warna candle fleksibel pengaturan user.

## Suasana
Terminal padat, chart dominan, chrome tipis, warna hanya dari data.
Tema iPhone: material translusen blur, radius 16-24, bayangan difus,
spring 150-300ms, target sentuh min 44, sheet berlapis (bukan dialog
sidebar), pill interval melayang di safe area.

## Ukuran acuan (portrait sempit)
- Header 38, strip ikon geser horizontal; tombol 32 radius 6-8, ikon
  garis 18-20, teks 13-14 medium, pemisah tipis.
- Legend kiri atas: nama 15-16 semibold, OHLC 13 tabular, indikator
  13, chevron lipat; bungkus 2 baris di portrait sempit.
- Rail 46, ikon 20 target 36 (tema iPhone: target 44), jarak 38-44,
  aktif latar abu radius 8; flyout 270 radius 12 baris 38.
- Sumbu 64 label 12; grid putus-putus sangat pucat; pil harga solid
  warna arah teks putih 12 semibold h20 radius 4 (iPhone: radius 8-10
  bayangan ringan); pil crosshair hitam radius 4.
- Toolbar bawah menyusut, rentang 13 aktif biru; pill nav melayang
  radius 8-10; menu timeframe popover hampir full-height.
- Animasi hemat fade+scale 100-150ms (iPhone spring 150-300ms).

## Pemetaan Apotheosis (CSS reverse-ui.css, putaran 18:02)
Sudah sesuai: judul 15,5 semibold, indikator legend 13/26, rail 44
ikon 20 pitch 44, header tombol 34 radius 8 ikon 20, toolbar bawah
h44 teks 13, nav h52 pill aktif radius 10, sheet 90dvh.
Diperbaiki: material kaca translusen blur 18-28 saturate 1,6-1,7 +
hairline + highlight dalam + bayangan lembut di rail/header/lipat
legend/toolbar bawah/nav/sheet/menu/toast/jump; radius rail 16,
sheet 24 atas + grabber, seg 14/thumb 11, flyout 16 baris 38;
ikon rail putih 88%; tipografi tabular rapat; spring 180-300ms.
Sisa murni JS/canvas: sumbu 60 label 11 (spec 64/12, label BTC utuh),
pil harga/crosshair radius canvas, grid putus-putus, header strip
geser, legend OHLC 2 baris, flyout lebar 270, pill interval melayang.
