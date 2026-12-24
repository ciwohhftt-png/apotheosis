# Apotheosis

Aplikasi Android analisis teknikal chart crypto — pengalaman chart sedekat mungkin
dengan terminal chart profesional (toolbar, rail gambar, dialog indikator dua kolom,
pengaturan bertab, replay + paper trading, multi-chart), khusus cryptocurrency,
dengan kode, nama, dan logo sendiri.

**Versi 0.7.1** · Android (WebView) · Bahasa Indonesia + Inggris

## Cara pasang

1. Unduh `app-release.apk` dari artifact GitHub Actions repo ini
   (tab **Actions** → **Build APK Rilis** → **Artifacts** →
   `apotheosis-release-apk`, ekstrak zip-nya).
2. Pasang APK. Catatan transisi: versi ≤0.7.0 ditandatangani kunci debug,
   mulai 0.7.1 APK rilis ditandatangani kunci rilis pribadi pemilik proyek —
   pengguna lama harus **uninstall sekali** lalu pasang APK rilis (data lokal
   watchlist/gambar/alert/layout ikut hilang). Update sesudahnya menimpa
   seperti biasa, data tetap ada.
3. Buka app. Tidak perlu akun, tidak perlu API key.

> Catatan: pasang hanya APK rilis dari sumber resmi proyek ini (repo/artifact
> di atas). APK yang ditandatangani kunci lain bukan rilis resmi.

## Fitur

- **4 bursa, data publik**: Binance, Bybit, Bitget, OKX — spot + perpetual USDT/USDC.
  Candle historis + harga live WebSocket dengan fallback polling REST.
- **Chart**: 13 tipe (candle, hollow, heikin ashi, line, area, baseline, dll),
  timeframe favorit + kustom (45m, 2D, 20D…), skala auto/log/%,
  hitung mundur candle, tema Acuan (chart terang + bar hitam) / Gelap / Terang / Sistem.
- **62+ indikator** dengan pengaturan Inputs/Style/Visibility dan templat.
- **71 alat gambar**: seret untuk menggambar, magnet (termasuk tempel ke indikator),
  floating toolbar, object tree, undo/redo, tersimpan per simbol.
- **Alert** harga/indikator/gambar dengan log (berbunyi saat app terbuka).
- **Bar Replay + paper trading** lokal (simulasi, bukan order sungguhan).
- **Multi-chart 1–16** tersinkron, compare %/rasio/spread, watchlist berkelompok,
  layout tersimpan, command palette, kalkulator posisi, jurnal, Jelajahi (gainer/loser).
- Screenshot, salin gambar/tautan, rekam video replay.

## Batasan jujur

- **Bukan aplikasi trading**: tidak ada order, tidak ada API key, tidak ada akun.
  Paper trading hanya simulasi lokal tanpa biaya/margin/likuidasi.
- Alert hanya berbunyi **saat app terbuka** (tidak ada service latar belakang).
- Data dari API publik bursa; bisa tertunda, terputus, atau diblokir wilayah/ISP.
  Harga yang tampil bukan jaminan harga eksekusi.
- Belum ada: timeframe detik/range bars, Renko/Kagi/Line Break/Point & Figure,
  Pine Script/komunitas, logo koin, data forex/saham/komoditas (fokus crypto).
- Indikator satu instance per jenis (selain script ekspresi sederhana).
- **Bukan nasihat keuangan.** Keputusan trading tanggung jawabmu sendiri.

## Lisensi pihak ketiga

- Grafik: [TradingView Lightweight Charts™](https://github.com/tradingview/lightweight-charts)
  (Apache-2.0), © TradingView, Inc. — atribusi tampil di chart, teks lisensi di
  `licenses/` dalam paket app dan lewat menu Profil → Lisensi pihak ketiga.
- Ikon: [Lucide](https://lucide.dev) (ISC).
- Rekaman video: mp4-muxer (MIT).

Apotheosis adalah aplikasi independen dan **tidak terafiliasi** dengan TradingView,
Pravex, Binance, Bybit, Bitget, atau OKX. Nama bursa dipakai hanya untuk menyebut
sumber data.

## Lapor bug

Sertakan: versi app (menu Profil), simbol + bursa + timeframe, langkah reproduksi,
dan screenshot bila soal tampilan.
