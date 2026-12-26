# Perbaikan Tahap A Desain/UI — 2026-12-26 malam

CSS saja di `app/src/main/assets/www/reverse-ui.css` (+ mirror
`web/static/reverse-ui.css` identik, md5 sama). JS tidak disentuh
(agen coding Tahap A jalan paralel). Tidak push, secrets tidak disentuh.
Screenshot before/after mock deterministik (EMA 20/50/200 + RSI 14):
`before/` dan `after/` (HP 412x915, HP kecil 360x740, laptop 1440x900).
Bukan bukti HP asli Leo.

## Yang diperbaiki [SUDAH DICEK render + probe DOM]

| Audit | Sebelum | Sesudah |
|---|---|---|
| No.3 rail + Magnet | Rail 44x531 (58vh), bawah y659 menyeberangi pane RSI (zona mati Magnet QA-01), Magnet 44x44 di y614 menimpa alat scroll di bawahnya | Rail 46x430 maks 47vh, bawah y557 di atas pane RSI; Magnet dipin di `.dfix` latar pekat z di atas daftar alat, fade bawah daftar = penanda scroll; ketuk Magnet sungguhan dengan pane RSI: `magnet false->true, aria-pressed=true`, alat trend aktif, tanpa error console |
| No.23 pil harga | Pil biru bold lebih lebar dari sumbu 60px, sudut kanan terpotong tepi layar | Kanvas HP +8px digeser kiri 8px: sumbu tetap 60px, sudut membulat pil + margin terlihat utuh (crop terverifikasi). Laptop tidak diubah (sumbu 70px pil sudah utuh, tes f5 mengunci pane+sumbu=slot) |
| No.18 legend HP | Isi 363px di kontainer 262px, nilai EMA meluber ke rail/sumbu | Lebar sampai sebelum rail (kanan x298 < rail x304), nilai membungkus baris berikut, `scrollWidth == clientWidth` semua baris, latar kaca tipis |
| No.67 legend laptop | Tinggi 28px isi 43px, baris EMA terpotong hilang | Kolom judul -> indikator, tinggi mengikuti isi (87px), EMA + RSI utuh, latar mengikuti tema chart (terang/gelap) |
| No.15 header simbol | "BTCUSDT... · BTC Perpetual Contract..." dua-duanya ellipsis | Simbol utama tidak menyusut: "BTCUSDT.P · BTC Perpetual Contract [BY]" utuh di 412px; di 360px simbol tetap utuh, hanya subjudul ellipsis |
| No.5 watermark | Logo mirip merek pihak lain (`#tv-attr-logo` library chart) kiri bawah menimpa pane RSI | Disembunyikan via CSS, diganti merek netral sendiri "A" gradien di posisi sama; atribusi lisensi tetap di halaman Tentang |

## Sisa / wilayah agen coding (JS)

- Akar watermark: `attributionLogo:true` di `web/src/chart.ts` —
  matikan di JS agar logo tidak dibuat sama sekali.
- Sisa angka sumbu "0" mengintip di belakang pil countdown: gambar
  canvas LWC (anti-tabrakan label), tidak bisa diperbaiki CSS.
- Legend HP membungkus 2 baris untuk EMA (acuan 1 baris): 1 baris
  penuh butuh mengurangi aksi/nilai dari JS atau font jauh lebih kecil.

## Tes

- Probe Playwright before/after HP + HP360 + laptop: tanpa error.
- Ketuk Magnet + alat trend HP dengan pane RSI: PASS.
- `TEST_ONLY=base`: 131 ok, 1 gagal (N2 geser chart atas-bawah).
  A/B terbukti N2 gagal juga TANPA blok CSS ini di pohon saat ini
  (agen coding mengubah JS paralel) — bukan regresi CSS ini.
- `TEST_ONLY=f5`: berhenti di "hapus semua -> 0 gambar" karena dialog
  konfirmasi JS baru agen coding (`clearAllConfirm`) menghalangi klik
  tes lama; tes perlu diperbarui agen coding. Satu-satunya FAIL
  sebelum timeout itu.
- Belum hijau penuh base+f5; jangan klaim regresi bersih sampai agen
  coding selesai dan suite dijalankan ulang di pohon final.
