# Paritas Fitur (verifikasi source 0.5.0, bukan klaim)

Hitungan dari kode: indikator IND_KEYS=61 + Volume + script ekspresi (dialog 62+);
alat gambar DrawKind=71 (termasuk zoom box); jenis chart CHART_TYPES=13;
multi-chart 1/2/3/4/6/8/9/12/16; TF bawaan 23 + kustom agregasi UTC.

| Fitur | Status | Catatan |
|---|---|---|
| Provider Bybit/Bitget spot+perp | Implemented | publik, tanpa API key, WS+REST fallback |
| Provider Binance spot+USD-M perp | Implemented (0.5.0) | api.binance.com/api/v3 + fapi.binance.com/fapi/v1, WS trade/aggTrade, BINANCE:BTCUSDT(.P); tes fixture format resmi (f15), belum live di HP |
| Provider OKX spot+swap USDT/USDC | Implemented (0.5.0) | www.okx.com/api/v5 publik, WS trades, OKX:BTCUSDT(.P), history-candles paging 300; tes fixture format resmi (f15), belum live di HP |
| Coin-M futures | Missing | belum; fokus USDT/USDC perp dulu |
| TF detik/range bars | Blocked | data candle mulai 1m di Bybit/Bitget; Binance punya 1s tapi mesin TF belum berunit detik — tidak dipalsukan |
| TF kustom 45m/2D/20D dst | Implemented | agregasi base native selaras UTC, semua provider |
| Indikator 62+ + pengaturan Inputs/Style/Visibility + template | Implemented | numerik vs Python maks 2,3e-11 (21 cek); satu instance per jenis |
| Multi-instance indikator | Partial | satu per jenis + script; referensi bisa banyak |
| Drawing 71 + magnet/keep-tool/object tree | Implemented | Fib spiral, Gann square, Elliott combo: Missing |
| Jenis chart 13 | Implemented | Renko/Kagi/Line break/P&F/Range: Missing (butuh mesin bar non-waktu) |
| Alert lengkap + log | Partial | saat app tertutup: Blocked keputusan baterai/service (C3) |
| Replay + paper trading | Implemented | lokal, tanpa order nyata |
| Compare %/Ratio/Spread | Implemented | lintas provider termasuk Binance |
| Watchlist grup/kolom/menu konteks | Implemented | logo koin: Missing (sumber gambar berlisensi, C5) |
| Script editor/backtest | Partial | ekspresi sederhana + SMA-cross/RSI lokal; bukan Pine |
| Kalkulator posisi/jurnal/Jelajahi | Implemented | lokal; Jelajahi dari ticker nyata |
| Komunitas/profil sosial | Blocked | tidak dipalsukan; Profil = setelan lokal |
| Webhook alert | Partial | bisa kena CORS WebView |
| Chart Pro pihak ketiga | Removed (0.7.0) | keputusan Gehe: satu chart Apotheosis; komponen dicabut, aset 35MB->680KB |
