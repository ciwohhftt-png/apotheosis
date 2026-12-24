# Sistem Desain UI

Token dari audit referensi, diterapkan dengan kode sendiri (web/static/style.css, store.ts applyLook):
- HP portrait: hitam pekat #000 (screenshot TradingView Gehe), panel nyaris hitam, teks putih,
  sekunder abu, aksen biru #2962ff, candle teal #089981 / merah #f23645.
- Landscape/desktop: latar #131722, panel #1e222d, border #2a2e39, teks #d1d4dc, muted #787b86.
- Terang: putih, teks #131722, muted #6a6d78, border #e0e3eb. Tema Dark/Light/System + warna aksen.
- Kepadatan: header ~38px, rail ~52px, panel kanan ~300px + rail 44px, bar bawah 32-38px,
  border hairline, radius 6-12px, hierarki abu, biru hanya aksen aktif.
- Dialog tengah (desktop) / sheet bawah (HP): footer sticky Batal outline + Ok putih,
  bagian huruf besar abu, checkbox putih, dropdown hitam, swatch warna.
- Animasi: fade+scale kecil dialog, slide flyout/panel, toast, hover ~120ms,
  transform/opacity saja, prefers-reduced-motion dihormati, tidak mengganggu pan/zoom/crosshair.
- Logo/identitas: Apotheosis sendiri di launcher/About/ekspor; bukan aset referensi.
Status: Implemented (0.4.0-0.5.0). Partial: swatch/header HP masih bisa dirapikan lagi
menurut penilaian Gehe atas foto UI v5 (belum dinyatakan cukup mirip).
