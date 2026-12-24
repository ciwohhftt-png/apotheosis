# Roadmap Implementasi

Selesai: Fase 0 dokumentasi audit (folder ini, 0.5.0); Fase 1 fondasi visual (0.3.0-0.4.0);
Fase 2 interaksi/gestur (pinch/pan/sumbu F8/f14; tekan-tahan + ketuk-dua-kali 0.5.0);
Fase 3 pasar crypto (Bybit/Bitget; Binance+OKX 0.5.0, izin eksplisit Gehe); Fase 4 indikator 62+; Fase 5 drawing 71;
Fase 6 lanjutan (multi 16/compare/alert/replay/layout); Fase 7 Android (Gateway allowlist
termasuk alias binance/binancef/okx 0.5.0); Fase 8 QA (e2e per suite + numerik; HP fisik oleh Gehe).

Berikutnya (urut nilai/usaha):
1. Tes HP fisik 0.5.0 oleh Gehe: Binance+OKX live, tekan-tahan, ketuk dua kali, replay/zoom/soak.
2. Multi-instance indikator (model instance id, legend per instance).
3. Mesin bar non-waktu: Renko/Kagi/Line break/Point&figure/Range (dari bar 1m, jujur soal data).
4. TF detik khusus Binance 1s (unit detik di tf.ts + agregasi) bila Gehe mau.
5. Keputusan Gehe: Chart Pro keep/remove (D1); alert saat app tertutup vs baterai (C3);
   logo koin berlisensi bebas (C5).
6. Panel kanan paper/script/backtest dari sheet menjadi panel sejajar watchlist.
