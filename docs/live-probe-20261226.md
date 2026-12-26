# Probe Live Endpoint Exchange — 2026-12-26 ±15:33 WIB

Peran Data/live internal Verllya. Read-only publik, tanpa API key, tanpa order, tidak push.
Satu request `curl -m 20` per endpoint persis yang dipakai app: path dari `web/src/exchanges.ts`
(`tickers()`), host dari allowlist `app/src/main/java/id/apotheosis/app/Gateway.java`
(`defaultUpstreams()`). Endpoint app memang tanpa parameter simbol (semua simbol sekaligus),
jadi BTC + PEPE/1000× dibaca dari payload yang sama, tanpa request tambahan.
Probe dari komputer Verllya (bukan HP Leo, bukan jaringan Indonesia) — geo-block di sini
tidak membuktikan geo-block di HP Leo, dan sebaliknya.

## Hasil per endpoint

| Endpoint persis | HTTP | Bukti |
|---|---|---|
| `https://api.binance.com/api/v3/ticker/24hr` | **451 BLOCKED** | 224 B: "Service unavailable from a restricted location according to 'b. Eligibility'…" |
| `https://fapi.binance.com/fapi/v1/ticker/24hr` | **451 BLOCKED** | badan sama persis |
| `https://api.bybit.com/v5/market/tickers?category=spot` | **403 BLOCKED** | 96 B CloudFront: "configured to block access from your country" |
| `https://api.bybit.com/v5/market/tickers?category=linear` | **403 BLOCKED** | badan sama persis |
| `https://api.bytick.com/v5/market/tickers?category=spot` (cadangan resmi di Gateway) | **403 BLOCKED** | badan sama persis |
| `https://api.bytick.com/v5/market/tickers?category=linear` | **403 BLOCKED** | badan sama persis |
| `https://api.bitget.com/api/v2/spot/market/tickers` | 200 | `code:"00000"`, 3.650 baris |
| `https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES` | 200 | `code:"00000"`, 927 baris |
| `https://www.okx.com/api/v5/market/tickers?instType=SPOT` | 200 | `code:"0"`, 1.265 baris |
| `https://www.okx.com/api/v5/market/tickers?instType=SWAP` | 200 | `code:"0"`, 576 baris |

Tidak ada 429. Binance/Bybit: format respons + satuan Vol **belum terbukti live** dari sini;
asumsi app (`quoteVolume`/`turnover24h` = quote) tetap berstatus asumsi fixture, bukan fakta live.
Catatan Gateway: host cadangan Bybit hanya dipakai bila sambungan/handshake gagal, jadi
respons HTTP 403 geo-block seperti di atas tidak memicu cadangan (dan cadangannya pun 403 di sini).

## Field volume persis (BTC, payload ±15:33:42 WIB)

- **Bitget spot BTCUSDT**: `lastPr:"49145.33"`, `baseVolume:"6812.506467"`,
  `quoteVolume:"338484149.686504"`, `usdtVolume:"338484149.68650348"`.
- **Bitget perp BTCUSDT**: `lastPr:"49121.4"`, `baseVolume:"51416.5098"`,
  `quoteVolume:"2555661218.4513"`, `usdtVolume:"2555661218.4513"`.
- **OKX spot BTC-USDT**: `last:"49145.3"`, `vol24h:"8822.53253311"` (base BTC),
  `volCcy24h:"439336137.243149446"` (quote USDT; rasio volCcy/vol = 49.797 ≈ harga rata-rata 24j).
- **OKX perp BTC-USDT-SWAP**: `last:"49110.6"`, `vol24h:"14031902.13"` (kontrak),
  `volCcy24h:"140319.0213"` (base BTC; rasio 0,01 = ctVal). `volCcy24h × last ≈ 6,89 Miliar USDT`,
  seorde dengan Bitget perp 2,56 Miliar — bukan beda faktor harga.

## Kesimpulan satuan vs normalisasi app saat ini (`web/src/exchanges.ts`)

1. **Bitget `usdtVolume` = setara-USDT: TERBUKTI.** Spot ETHBTC: `quoteVolume:"0.776"` (BTC)
   vs `usdtVolume:"38784.499…"` (USDT); BTCUSDC `usdtVolume` ≠ `quoteVolume` (USDC dikonversi).
   `volUsdtDirect()` benar.
2. **OKX spot `volCcy24h` = quote: TERBUKTI.** BTC-USDT di atas; ETH-BTC `volCcy24h:"94.4826…"`
   (BTC), dikonversi app via harga BTCUSDT dari peta spot yang sama. `volQuoteUsdt()` benar.
3. **OKX perp `volCcy24h` = base: TERBUKTI.** BTC di atas; ETH-USDT-SWAP
   `volCcy24h:"3793877.872"` ETH × `last 1566.25` ≈ 5,94 Miliar USDT (Bitget perp ETH 1,18 Miliar,
   seorde). `volBaseUsdt(volCcy24h, last)` benar, tanpa faktor tambahan.
4. **Jebakan 1000× OKX: tidak ada kasusnya saat ini.** Daftar SWAP live (576 simbol) tidak
   memuat simbol `1000…` sama sekali (awalan angka hanya `0G`, `1INCH`, `2Z`); PEPE kini
   `PEPE-USDT-SWAP` dengan harga asli `last:"0.0000039004"`, `volCcy24h:"24101643000000"`
   (24,1 T PEPE base; `vol24h:"2410164.3"` kontrak → ctVal 10.000.000 PEPE).
   `volCcy24h × last ≈ 94,0 Juta USDT`, seorde Bitget perp PEPEUSDT `usdtVolume 14,9 Juta`
   dan OKX spot PEPE `volCcy24h 8,86 Juta` — jadi **tidak** perlu dibagi/dikali 1000;
   rumus app sekarang menghasilkan angka yang benar untuk PEPE. Komentar "1000PEPE belum
   terbukti" di kode kini usang sebagai contoh, tapi faktor koreksi tetap tidak boleh ditebak
   bila OKX kelak mendaftarkan simbol 1000× lagi (wajib probe ulang saat itu).
5. **Binance/Bybit: BLOCKED geo dari komputer Verllya** (451/403 di atas), satuan
   `quoteVolume`/`turnover24h` belum terbukti live. Bukan bukti soal HP/jaringan Leo.

## Koreksi yang dibutuhkan

- **Tidak ada koreksi kode data**: asumsi normalisasi Vol yang terprobe (Bitget, OKX spot/perp
  termasuk PEPE) terbukti benar; kode tidak diubah, tes tidak perlu dijalankan ulang untuk probe ini.
- Opsional kosmetik: perbarui komentar contoh 1000PEPE di `exchanges.ts`/`types.ts` karena
  simbol itu tidak ada lagi di daftar OKX live — bukan perbaikan perilaku, serahkan ke coding.
- Masih BLOCKED: bukti live Binance/Bybit (perlu jaringan yang tidak geo-block, mis. HP Leo)
  dan seluruh bukti HP asli/Android.
