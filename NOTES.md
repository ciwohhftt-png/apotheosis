# Apotheosis — catatan kerja (baca ini dulu kalau sesi putus)

## Keputusan user (sudah dijawab)
- App: **Apotheosis**, applicationId `id.apotheosis.app`. Hanya analisa teknikal, buat HP sendiri.
- TANPA order, TANPA API key: hanya API publik Bybit & Bitget. Tidak ada rahasia di app.
- UI & fitur dibuat semirip TradingView (bukan salinan; nama/logo sendiri; atribusi TradingView Lightweight Charts wajib tampil).
- File lampiran TradingView APK (.zip.001) hanya bagian pertama (24 MiB dari ~51 MiB terkompresi): TIDAK dipakai, tidak akan disalin/repack.
- Bahasa user: Indonesia santai (gue/lu). UI app default Inggris (seperti TradingView), siapkan i18n.
- Alur build: sama seperti proyek Member Bot: zip -> unzip di Termux -> git push -> GitHub Actions build APK -> `gh run download`.
  Repo baru privat (bukan member-bot-apk). Keystore debug dikomit (jangan diganti setelah rilis pertama).
- Free plan: kena batas 5 jam (reset 18:40 WIB tgl 16 Des 2026). WebFetch mati sampai itu.

## Arsitektur
- Android: satu `MainActivity` + WebView. Halaman dimuat dari origin palsu `https://apotheosis.local/` yang dilayani
  `shouldInterceptRequest`: path biasa -> assets/www; path `/x/<alias>/...` -> proxy HTTPS native (HttpURLConnection)
  ke host yang di-allowlist (api.bybit.com, api.bitget.com). Jadi JS cukup `fetch('/x/bybit/v5/market/kline?...')`,
  tanpa masalah CORS. WebSocket dari JS langsung ke exchange (publik); kalau gagal -> polling REST.
- Web: TypeScript + esbuild jadi 1 bundel IIFE; `lightweight-charts@5.4.0` (dikunci persis, Apache-2.0, wajib atribusi:
  opsi `attributionLogo` + NOTICE). Aset hasil build dikomit di `app/src/main/assets/www` (CI tidak perlu npm).
- Tes: Playwright (Chromium sudah terpasang) dengan API tiruan; indikator dicocokkan dengan pustaka Python.
- Android SDK tidak ada di sini (hanya JDK + Gradle). Cek Java dengan javac terhadap android.jar bila bisa. Build asli di GitHub.
- Build config terbukti (dari Member Bot): AGP 8.5.2, compileSdk 34, minSdk 26, Java 17, Gradle >= 8.7.

## Fakta API (terverifikasi dokumen resmi Bybit / kode CCXT 4.5.97 / respons live Bitget)
### Bybit v5 (host https://api.bybit.com; WebFetch dari sini diblok, jadi tidak diuji live)
- Host REST resmi (dokumen Integration Guidance): Global `api.bybit.com` dan `api.bytick.com` (keduanya tersedia); regional: Turki `api.bybit.tr`, Kazakhstan `api.bybit.kz`, Georgia `api.bybitgeorgia.ge`, UAE `api.bybit.ae`, EEA `api.bybit.eu`, Indonesia `api.bybit.id`, Jepang `api.manepa.jp`, Hong Kong `api.spark-fintech.com`. IP Amerika Serikat / China daratan -> 403. App memakai `api.bybit.com` lalu cadangan `api.bytick.com` (hanya saat sambungan/TLS gagal).
- Kline: `GET /v5/market/kline?category=spot|linear|inverse&symbol=BTCUSDT&interval=...&start=ms&end=ms&limit=1..1000(default 200)`
  interval: 1 3 5 15 30 60 120 240 360 720 D W M. Respons `result.list` = array string, TERBARU DULU:
  `[startMs, open, high, low, close, volume, turnover]` semua string. Candle terakhir belum tertutup (close = harga terakhir).
  Semua TF selaras UTC. Paginasi ke kiri: `end = oldestStart - 1` (end inklusif), dedupe tetap.
- Instrumen: `GET /v5/market/instruments-info?category=...` (linear/inverse: limit<=1000, default 500, paginasi `cursor`/`nextPageCursor`;
  spot tanpa paginasi). Field: symbol, baseCoin, quoteCoin, status ("Trading"), contractType (LinearPerpetual, LinearFutures, ...),
  priceFilter.tickSize, launchTime.
- Tickers: `GET /v5/market/tickers?category=...` (tanpa symbol = semua). Field: symbol, lastPrice, prevPrice24h, price24hPcnt (rasio),
  highPrice24h, lowPrice24h, volume24h, turnover24h.
- WS publik: `wss://stream.bybit.com/v5/public/{spot|linear|inverse}`; subscribe `{"op":"subscribe","args":["publicTrade.BTCUSDT"]}`
  (spot maks 10 args/permintaan). Ping `{"op":"ping"}` tiap 20 dtk; pong `{"success":true,"ret_msg":"pong","op":"ping",...}`.
  Putus otomatis 10 menit tanpa data/ping.
  `publicTrade.{symbol}`: `{topic,type,ts,data:[{T,s,S,v,p,L,i,BT,seq}]}` real-time, data naik menurut waktu, satu pesan s/d 1024 trade.
  `kline.{interval}.{symbol}`: data[{start,end,interval,open,close,high,low,volume,turnover,confirm,timestamp}] (push 1-60 dtk).
  `tickers.{symbol}`: linear/inverse snapshot+delta (field hilang = tidak berubah), spot snapshot saja.

### Bitget klasik v2 (host https://api.bitget.com; respons live terverifikasi lewat WebFetch)
- Spot candle: `GET /api/v2/spot/market/candles?symbol=BTCUSDT&granularity=...&startTime&endTime&limit(<=1000)`
  Respons `{code:"00000",msg:"success",requestTime,data:[[ts,o,h,l,c,baseVol,quoteVol,usdtVol],...]}` URUT NAIK (terlama dulu), semua string.
- Futures candle: `GET /api/v2/mix/market/candles?symbol=BTCUSDT&productType=USDT-FUTURES&granularity=...` -> data 7 elemen
  `[ts,o,h,l,c,baseVol,quoteVol]`, urut naik. (Inverse pakai indeks volume 6.)
- Riwayat: `.../spot/market/history-candles` (limit <= 200; param endTime) dan `.../mix/market/history-candles`
  (limit <= 200, rentang start-end <= 90 hari). Uji live spot: `endTime=E&limit=3` mengembalikan candle yang SELESAI sebelum/di E
  (urut naik). Paginasi ke kiri: `endTime = oldestStart` (bukan -1; kalau -1 bisa bolong), lalu dedupe+sort.
  Endpoint "recent" hanya untuk rentang baru (CCXT: 1m/3m/5m/15m/30m: 30 hari, 1h: 60, 2h: 120, 4h: 240, 6h: 360, 12h: 720, 1d: 1440 hari).
- Granularity SPOT: 1min 5min 15min 30min 1h 4h, lalu **6Hutc 12Hutc 1Dutc 3Dutc 1Wutc 1Mutc**. (`2h` spot DITOLAK; `3min` belum terverifikasi).
  Granularity FUTURES: 1m 3m 5m 15m 30m 1H 2H 4H, lalu **6Hutc 12Hutc 1Dutc 3Dutc 1Wutc 1Mutc**. (2H live OK.)
  PENTING: `1day` (spot) selaras UTC+8 (buka 16:00 UTC); `1Dutc` selaras 00:00 UTC (terverifikasi). Selalu pakai varian `utc` untuk >= 6h agar sama dengan TradingView.
- Simbol spot: `GET /api/v2/spot/public/symbols` (field: symbol, baseCoin, quoteCoin, pricePrecision, quantityPrecision, status "online"|"offline"|"gray"|"halt").
- Kontrak: `GET /api/v2/mix/market/contracts?productType=USDT-FUTURES` (terverifikasi live): symbol, baseCoin, quoteCoin, pricePlace,
  priceEndStep (tick = priceEndStep / 10^pricePlace), volumePlace, symbolType ("perpetual"|"delivery"), symbolStatus ("normal"), launchTime, deliveryTime.
- Tickers: `GET /api/v2/spot/market/tickers` dan `GET /api/v2/mix/market/tickers?productType=USDT-FUTURES` (semua simbol):
  symbol, lastPr, high24h, low24h, bidPr, askPr, ts, change24h (RASIO, mis. -0.07291 = -7.291%), baseVolume, quoteVolume, usdtVolume, open24h/open, openUtc, changeUtc24h.
- WS publik: `wss://ws.bitget.com/v2/ws/public`; subscribe `{"op":"subscribe","args":[{"instType":"SPOT"|"USDT-FUTURES","channel":"trade","instId":"BTCUSDT"}]}`.
  Ping = teks `ping` tiap 30 dtk, balasan teks `pong`. Channel candle: `candle1m`... (nama WS `1H 4H 6H 12H 1D 1W` TIDAK selaras UTC untuk >= 6H -> jangan dipakai; pakai trade + polling REST).
  Pesan candle: `{action:"snapshot"|"update",arg:{instType,channel,instId},data:[[ts,o,h,l,c,baseVol,quoteVol,usdtVol]],ts}`.

## Strategi live (sama untuk dua exchange)
Candle otoritatif dari REST (polling 2 bar terakhir tiap ~3-5 dtk); tick dari WS trade memperbarui close/high/low bar berjalan dan
membuat bar baru saat lewat batas; kalau WS mati -> hanya polling. Watchlist: polling tickers semua simbol per kategori tiap ~10 dtk.

## TF yang didukung per pasar
- Bybit semua kategori: 1m 3m 5m 15m 30m 1h 2h 4h 6h 12h 1D 1W 1M
- Bitget spot: 1m 5m 15m 30m 1h 4h 6h 12h 1D 3D 1W 1M (tanpa 2h; 3m belum terverifikasi -> disembunyikan)
- Bitget futures: 1m 3m 5m 15m 30m 1h 2h 4h 6h 12h 1D 3D 1W 1M
- Simbol gaya TradingView: `BYBIT:BTCUSDT` (spot), `BYBIT:BTCUSDT.P` (perp), `BITGET:BTCUSDT`, `BITGET:BTCUSDT.P`.

## Rencana fase
- Fase 1: bungkus Android; chart (candle/hollow/bar/line/area/baseline/Heikin Ashi), TF, legenda OHLC, skala auto/log/persen,
  tema gelap/terang; indikator (MA/EMA/BB/VWAP/Supertrend overlay; RSI/MACD/Stoch/ATR/OBV panel) diuji vs Python;
  alat gambar dasar (trend line, horizontal, vertical, rectangle, fib retracement, parallel channel, measure) tersimpan per simbol;
  watchlist + cari simbol + pengaturan.
- Fase 2: replay bar (SELESAI sesi #40), multi-chart, bandingkan simbol, alert harga (foreground service), tangkapan layar/ekspor, template, lebih banyak alat & indikator.
- Fase 3: screener & heatmap dari tickers, depth/orderbook, editor indikator kustom (JS) — Pine Script TIDAK bisa 1:1.

## Status
(isi terus di bawah ini)
- Tahap A (web) dan Tahap B (Android) selesai 2026-12-17 (rincian di HANDOFF.md). `Gateway.java` = logika murni yang dites di JVM; `setBars(int argb, boolean lightBars)`: lightBars=true di tema terang (ikon bar gelap).
- Tahap D (alat gambar, D0-D12) selesai di sisi web 2026-12-18 (sesi #23): `npm test` 376 cek lolos (A-N + Tahap D), `check-android.sh` OK. Build APK Tahap D belum dijalankan/diuji (rincian dan alasan di HANDOFF.md).

## Referensi TradingView Android (sesi #20; hanya metadata, tidak ada yang disalin)
- Sumber: APK `com.tradingview.tradingviewapp` v1.20.87 (versionCode 1002610, targetSdk 36; 8 dex, ~1100 layout) dari lampiran user (.zip.001-.005 = satu APK 114 MB, digabung `cat`). Dibaca HANYA lewat `aapt2 dump badging|resources|xmltree` (nama layar, id, label string). TIDAK dibaca: DEX (kode), `assets/chart.js` + `feature_chart_kotlin_js_client.js` (chart proprietary di WebView). Ikon/layout/string/aset tidak disalin; APK tidak ikut zip/repo. Di sesi berikutnya tidak perlu diulang: semua yang berguna ada di bawah.
- Arsitektur mereka: satu `RootActivity` -> `MainFragment` = konten bertab (`TabView`) + `BottomTabView` + panel melayang; layar native (watchlist, search, symbol details/contracts, alerts, news/ideas, kalender ekonomi, settings, menu); chart = WebView (UI chart dirender JS mereka, bukan native). Izin relevan: INTERNET, notifikasi, foreground service (alert).
- Panel "More" di chart (aksi): Alerts, Autosave, Bar Replay, Financials, Chart layout/Layout setup, Chart settings, Compare, Forecast, Fullscreen mode, Indicators, Load/Open/Save/Make a copy/Rename/New, Object Tree, Pine Editor, Publish idea, Share/Share link, Symbol details, Technicals, Undo/Redo.
- Toolbar gambar: kategori Trend tools, Gann and Fibonacci, Patterns, Geometric shapes, Annotation (+ Prediction and measurement, Visuals). Utilitas: Magnet (Off/Weak/Strong), Lock all drawings, Hide (drawings/indicators/all), Remove (drawings/indicators/all objects), Measure, Zoom in/out, Eraser, Stickers/Icons/Emojis, Hide tooltip.
- Nama alat yang ada di TV: trend line, ray, info line, extended line, horizontal line/ray, vertical line, cross line, trend angle, parallel channel, regression trend, flat top/bottom, disjoint channel, pitchfork (+Schiff, modified Schiff, inside), pitchfan; fib retracement, trend-based fib extension, fib channel/time zone/speed resistance fan+arcs/circles/spiral/wedge, trend-based fib time; Gann box/fan/square; patterns (XABCD, Cypher, ABCD, head and shoulders, triangle, three drives, Elliott wave x5); forecast, long/short position, date range, price range, date and price range, anchored VWAP, volume profile; brush, highlighter, arrow, rectangle, rotated rectangle, circle, ellipse, arc, triangle, polyline, path, curve; text, anchored text, note, price note, price label, pin, signpost, callout, comment, flag, table, image.
- Interval: kelompok Ticks/Seconds/Minutes/Hours/Days/Weeks/Months/Ranges + interval kustom. Tipe chart: Candles, Heikin Ashi, Kagi, Renko, Volume candles (+ daftar favorit). Template indikator: My templates / Favorites / Technicals / Financials / Last used.
- Dipakai sebagai daftar fitur + urutan UX untuk Tahap E (HANDOFF). Perilaku detail (mis. gaya measure) ditulis sendiri berdasarkan pengetahuan umum analisa teknikal, bukan dari kode mereka.
