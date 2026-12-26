# Audit Total Data/Live Apotheosis — 2026-12-26 malam (putaran baru)

Peran: Data/riset. **Audit saja, kode tidak diubah.** Satu-satunya file yang ditulis laporan ini.
Sumber: `web/src/{exchanges,feed,ws,net,market,lists,watchui,backup,store,alerts,replay,indicators,ind2,tf}.ts`
(VERSION `1.7.0`), probe publik tanpa API key dari komputer Verllya, dan pemakaian sebagai pemakai
lewat versi web review `http://127.0.0.1:8765/` (`tools/web-review.py`, www sama dengan isi APK +
proxy `/x/` allowlist Gateway) memakai Playwright 412×915.
**Geo-block di komputer ini bukan bukti geo-block di HP/jaringan Leo, dan sebaliknya.**
Tanda: [SUDAH DICEK] = benar-benar dijalankan/dibaca; [DUGAAN] = simpulan dari kode, belum dibuktikan live.

---

## 1. Probe live 4 exchange spot/perp [SUDAH DICEK ±21:13–21:17 WIB]

Satu request per endpoint persis yang dipakai app (path dari `exchanges.ts`, host allowlist Gateway).
Tidak ada 429.

| Endpoint | HTTP | Bukti |
|---|---|---|
| Binance spot `api.binance.com/api/v3/ticker/24hr` + `klines BTCUSDT 1h` | **451 BLOCKED** | 224 B "Service unavailable from a restricted location…" |
| Binance perp `fapi.binance.com/fapi/v1/ticker/24hr` + `klines` | **451 BLOCKED** | badan sama |
| Bybit spot+perp `api.bybit.com/v5/market/tickers` + `kline` | **403 BLOCKED** | 96 B CloudFront "block access from your country" (bukan JSON) |
| Bitget spot tickers | 200 | `code 00000`, 3.650 baris, BTCUSDT last 49.439,5 `usdtVolume` 291,9 jt |
| Bitget perp tickers | 200 | 927 baris, BTCUSDT last 49.411,3 `usdtVolume` 2,117 M |
| OKX spot tickers | 200 | `code 0`, 1.265 baris, BTC-USDT last 49.435,7 `volCcy24h` 314,1 jt (quote) |
| OKX perp tickers | 200 | 576 baris, BTC-USDT-SWAP last 49.412,9 `volCcy24h` 112.169,35 (base BTC) |
| Bitget spot candles 1h / perp candles `1H` / `6Hutc` / history-candles | 200 | 5/5/3 bar, urut naik, celah tepat 3.600.000 ms, bar berjalan terakhir = jam berjalan |
| OKX spot+perp history-candles 1H | 200 | 5 bar urut **turun** (app membalik lewat sort — terbukti di UI: 1.000 candle urut naik, 0 duplikat) |
| Bitget symbols/contracts, OKX instruments SPOT/SWAP | 200 | 3.650 (6 `halt`)/927; 1.260/573 semua `live`; 0 id duplikat, 0 id internal duplikat |

Catatan probe: `granularity=1h` di Bitget **perp** ditolak 400 `400171` — token app memang `1H`
(`tf.ts`), jadi itu kesalahan probe, bukan bug app. Satuan Vol Bitget/OKX konsisten dengan
normalisasi app (lihat `docs/live-probe-20261226.md` sore tadi; angka malam ini seorde sama).
Binance/Bybit satuan Vol tetap **belum terbukti live** dari sini.

### WebSocket [SUDAH DICEK, Node `WebSocket`, subscribe persis `exchanges.ts:ws()`]

| Stream | Hasil |
|---|---|
| Bitget spot BTCUSDT trade | OPEN ±0,9 dtk, `event:subscribe` lalu `action:update` trade nyata (ts/price/size) |
| OKX spot+perp `wss://ws.okx.com:8443/...` (**yang dipakai app**) | Jalan, **tetapi pesan pertama notice resmi: `code 64010` "WebSocket port 8443 will be retired soon. Please migrate to port 443."** |
| OKX spot `wss://ws.okx.com/ws/v5/public` (443) | OPEN, subscribe + trade nyata — jalur migrasi terbukti |
| Bybit perp `publicTrade.BTCUSDT` | OPEN, subscribe sukses + trade nyata — **WS Bybit tidak geo-block dari sini walau REST-nya 403** |
| Binance spot `@trade` | ERROR saat sambung |
| Binance perp `@aggTrade` | OPEN tapi **0 pesan dalam 20 dtk** (diam, bukan error) |

Di browser Playwright, WS OKX 8443 gagal "Establishing a tunnel via proxy server failed" (proxy
lingkungan ini) sehingga status feed jujur tampil `poll` dan data tetap segar lewat polling REST
limit=3 tiap ±4 dtk [SUDAH DICEK di web review]. Itu keterbatasan lingkungan uji, bukan bukti HP.

### Sebagai pemakai di web review [SUDAH DICEK]

- **Bawaan pertama `BYBIT:BTCUSDT.P`**: chart kosong, status `error`, 0 candle; request
  `403 /x/bybit/.../kline`, `403 instruments-info spot`, `451 /x/binance/exchangeInfo`;
  Bitget/OKX 200. Toast yang terlihat hanya "BINANCE symbol list unavailable: HTTP 451 …"
  (toast Bybit tertimpa — lihat D-09).
- **Ganti simbol tersimpan ke `OKX:BTCUSDT.P` lalu reload**: 1.000 candle 1h urut naik tanpa
  duplikat, status `poll`, ticker BTC vol ≈5,53 M USDT (base×last, seorde Bitget perp 2,12 M),
  daftar pasar 5.949 (Bitget 4.571 + OKX 1.378; Bybit/Binance 0 karena geo-block).
- **Watchlist**: baris Bybit "– / Gagal dimuat", baris Bitget harga live (49.368,0, −0,80%),
  bilah "Sebagian harga gagal dimuat" — jujur, tidak ada harga palsu.
- Proxy web review menolak alias asing (404) dan path di luar allowlist (403) [SUDAH DICEK curl].

---

## 2. Masalah bernomor

### D-01 (Tinggi) OKX WS port 8443 akan dipensiunkan; app masih memakainya
`exchanges.ts` okx.ws: `wss://ws.okx.com:8443/ws/v5/public`. Notice resmi live `code 64010`
di atas; port 443 terbukti jalan dengan subscribe yang sama. Kalau 8443 mati, OKX kehilangan
tick live (polling REST tetap jalan, jadi degradasi diam-diam: status `poll`, bukan error).
Perbaikan: ganti ke `wss://ws.okx.com/ws/v5/public`, tes ulang di HP.

### D-02 (Tinggi, bersyarat geo) Simbol bawaan Bybit + REST geo-block = app tampak mati, padahal WS Bybit hidup
Bawaan `BYBIT:BTCUSDT.P` (`store.ts` DEFAULTS) dan watchlist bawaan 4 dari 6 baris Bybit.
Di jaringan yang REST Bybit-nya terblokir (terbukti di komputer ini), `Feed.open()` gagal
sebelum `startLive()`, jadi WS Bybit yang sebenarnya mengalir tidak pernah dipakai; chart
kosong dan hanya retry REST tiap 4 dtk. [DUGAAN] Di HP Leo mungkin tidak terblokir — belum
terbukti. Mitigasi yang layak dipertimbangkan: pesan error menyebut bursa terblokir + saran
ganti bursa, atau fallback simbol awal ke bursa yang REST-nya menjawab. Jangan diam-diam
mengganti simbol pilihan pengguna yang sudah tersimpan.

### D-03 (Sedang) `TickerStore.refresh` tidak pernah menghapus simbol yang hilang/delisting
`market.ts`: refresh hanya `map.set` untuk `last > 0`; entri lama tidak dibuang. Simbol yang
delisting/halt berhenti muncul di ticker bursa tetapi harga terakhirnya tetap tampil dengan
`updatedAt` kategori yang segar → `watchui.info()` menandainya `live`, bukan `stale/nodata`.
Sama untuk Explore (D-04). Bukti kode; kasus live malam ini: ticker Bitget spot 3.650 baris
termasuk 6 simbol `halt` yang disaring keluar dari daftar pasar (3.644 online) — ticker-nya
tetap masuk map. Perbaikan: ganti isi kategori secara atomik per refresh sukses, atau tandai
waktu per simbol.

### D-04 (Sedang) Explore menampilkan harga basi tanpa tanda, dan dedupe menyembunyikan quote
`main.ts renderExplore`: refresh 8 kategori, yang gagal mempertahankan entri lama di map
(D-03), lalu Top gainers/losers dirender tanpa penanda basi/gagal sama sekali — beda dengan
watchlist yang jujur. Dedupe kunci `${base}:${type}`: BTCUSDT/BTCUSDC/BTCFDUSD/BTC-ETH-quote
bersaing satu baris (yang menang vol ≈USDT terbesar, quote tidak ditampilkan), jadi baris
"BTC" bisa berasal dari pasangan non-USDT tanpa keterangan. [SUDAH DICEK baca kode]

### D-05 (Sedang) Backup tidak mencakup semua data pengguna, tanpa disebut di ringkasan export
`backup.ts` hanya 4 seksi: state, watchui, draw, alerts. Kunci localStorage lain yang berisi
data buatan pengguna tidak ikut dan tidak diperingatkan: `apo.journal.v1` (catatan),
`apo.layouts.v1`, `apo.charttpl.v1`, `apo.indtpl.v1`, `apo.indfav.v1`, `apo.multi.v1`,
`apo.tf.custom.v1` (TF kustom — state bisa merujuk TF yang tidak ada di perangkat tujuan),
`apo.paper.v1`, `apo.draw.templates`, `apo.replay.v1`. Pemakai yang pindah HP akan kehilangan
itu diam-diam. Minimal: sebut di ringkasan export apa yang TIDAK ikut; idealnya tambah seksi.

### D-06 (Sedang) Restore file state tanpa `lists` menyisipkan watchlist bawaan 6 simbol
[SUDAH DICEK harness] `parseBackup({sections:{state:{symbol:'BYBIT:ETHUSDT'}}})` →
laporan "1 daftar, **6 simbol** masuk" (DEFAULT_WATCH dari `cleanState→normLists`), dan
restore akan menimpa watchlist pengguna dengan bawaan itu. File backup resmi selalu punya
lists, jadi ini hanya kena file parsial/buatan tangan — tetapi laporan pratinjau tidak
menyebut bahwa 6 simbol itu bawaan, bukan dari file. Hal sama untuk field state lain yang
absen (diganti bawaan, bukan dipertahankan).

### D-07 (Sedang) Cache daftar pasar korup bisa mematikan `Markets.load()` tanpa pesan
`market.ts load()`: `cached.list` hanya dicek array tak kosong; isinya tidak divalidasi.
Entri `null`/bentuk rusak → `keyOf(m)` melempar di `set()`, promise `load()` reject, dan
pemanggil di `main.ts` hanya `.then(...)` tanpa `.catch` → daftar pasar kosong, pencarian
mati, tanpa toast. [DUGAAN dari kode; belum direproduksi di browser] Perbaikan: validasi
bentuk tiap entri cache seperti pembersih lain, atau bungkus try/catch → abaikan cache.

### D-08 (Rendah–Sedang) Status `live` hanya berarti soket terbuka, bukan tick mengalir
`ws.ts onopen` → `feed.wsOpen=true` → status `live`, tanpa watchdog tick. Terbukti relevan:
Binance perp WS OPEN tetapi 0 pesan 20 dtk dari sini; dalam keadaan itu app akan mengaku
`live` walau hanya polling yang memberi data (polling tetap jalan 4 dtk, jadi data tidak
salah, labelnya yang berlebihan). Perbaikan: `live` hanya bila tick terakhir < N detik.

### D-09 (Rendah) Toast kegagalan daftar pasar saling menimpa; pesan chart error generik
Saat Bybit+Binance sama-sama gagal, yang terlihat hanya toast terakhir (Binance) berisi
potongan mentah `HTTP 451 { "code": 0, "msg": …` [SUDAH DICEK screenshot/teks UI]. Pengguna
tidak tahu Bybit (simbol aktifnya) yang gagal. `markets()` juga berhenti di kegagalan spot
sehingga perp tidak pernah dicoba untuk bursa yang sama (Bybit/Binance) — masuk akal untuk
geo-block, tetapi kegagalan sesaat di spot mengorbankan perp yang sehat.

### D-10 (Rendah) RSI seri datar = 100
[SUDAH DICEK harness] `rsi(closes konstan,14)[14] === 100` karena `dn===0 → 100` tanpa cek
`up===0`. Seri datar seharusnya netral/tidak terdefinisi (Stochastic di kode yang sama
mengembalikan 50 untuk rentang nol — tidak konsisten). Dampak kecil (simbol benar-benar
datar 14 bar), tetapi di chart stablecoin/illiquid RSI akan menempel 100 menyesatkan.

### D-11 (Rendah) Alert: id duplikat & batas 50 memotong yang salah
`migrateAlerts` tidak mendupe id; dua alert ber-id sama (file restore buatan tangan) →
`deleteAlert(id)` menghapus keduanya, log/badge bisa rancu. Batas `slice(0,50)` mempertahankan
50 pertama, membuang sisanya tanpa laporan di jalur load normal (di jalur backup dilaporkan).
Juga `save()` alert gagal kuota memunculkan toast tiap cek yang kotor — berpotensi spam toast
tiap 10 dtk selama kuota penuh. [SUDAH DICEK baca kode + harness migrasi sampah → kosong]

### D-12 (Rendah) Karantina state korup bisa menumpuk & ikut makan kuota
`store.ts quarantine()`: salinan identik dipakai ulang [SUDAH DICEK harness: 2× load korup =
1 kunci karantina], tetapi tiap isi korup yang berbeda menambah kunci
`apo.state.corrupt.<ts>` baru tanpa batas/pembersihan. Di perangkat yang kuotanya sudah
penuh, ini memperparah. Perbaikan: simpan hanya karantina terbaru.

### D-13 (Info) Replay tidak terisolasi dari permukaan live lain
Chart replay bersih (lihat §4), tetapi selama replay: watchlist tetap menampilkan harga live
[SUDAH DICEK: replay di bar Nov 2026, watchlist Bitget BTC 49.353,7 live], strip simbol,
Explore, dan mesin alert tetap berjalan dengan harga sekarang. Ini sama seperti banyak
platform, tetapi untuk latihan jujur sebaiknya minimal diberi tanda, atau watchlist dibekukan
selama replay. Keputusan produk, bukan bug data.

### D-14 (Info) Komentar/usang kecil
Komentar Bitget WS "snapshot pertama berisi trade lama" — live malam ini pesan pertama sesudah
subscribe langsung `action:update` (filter `update` tetap benar). Komentar contoh 1000PEPE OKX
sudah usang (probe sore). `cleanState` tidak membersihkan `zoom` non-angka (harness: `zoom:'x'`
lolos), tetapi `clampZoom` di `main.ts` menahannya saat dipakai; simbol/TF rusak juga
divalidasi di `main.ts` — jadi tidak berdampak, hanya tidak rapi.

---

## 3. Yang terbukti benar [SUDAH DICEK]

**Watchlist**: dedupe kunci dalam daftar, id daftar duplikat diganti, nama unik
case-insensitive ("A"/"a" → "a 2"), kunci rusak/huruf kecil dibuang, bendera hanya untuk
simbol yang ada di daftar dan ter-dedupe (`lists.ts` harness). Sumber harga per baris =
kategori `ex:type` simbol itu sendiri; Vol kolom laptop = notional ≈USDT, NaN tampil "–"
dan sortir Vol menaruh NaN/tanpa-ticker paling akhir dua arah (tes lama + baca kode).
Stale: refresh gagal mempertahankan harga lama **dengan** tanda "basi"/bilah peringatan;
belum pernah termuat = "Gagal dimuat", bukan angka karangan (UI live di atas).
Batas 30 daftar/300 simbol ditegakkan di load maupun restore.

**Backup/restore** (harness Node, modul asli dibundle esbuild, KV tiruan): roundtrip
export→parse→apply→prerestore→balik utuh; webhook alert **tidak** ikut file (token tidak
bocor) dan dilaporkan; seksi draw korup diperingatkan dan diekspor versi bersih; file bukan
JSON / skema lebih baru ditolak utuh dengan pesan jelas; restore saat snapshot pra-restore
gagal kuota dibatalkan tanpa mengubah apa pun; alert hasil restore dihitung ulang
armed/side dari harga sekarang, atau tidak bersenjata bila harga belum diketahui (tidak
langsung bunyi); laporan pratinjau menyebut yang dibuang (limit/duplikat/kunci rusak).

**Persistensi korup/kuota**: state JSON rusak → karantina salinan mentah + bawaan + toast
jujur, tidak menimpa diam-diam; `saveState` kuota penuh mengembalikan `false` (pemanggil
memperingatkan); `cleanState` mengganti field rusak per field (symbol/tf/accent/dbar dijepit,
favTf rusak → bawaan); cache pasar: timestamp segar hanya bila **semua** bursa sukses,
kegagalan sebagian memakai cache lama per bursa dan dicoba lagi muat berikutnya.
`cacheSet` gagal diam (cache, bukan data pengguna — dapat diterima).

**Alert** (harness mesin `stepAlert`): above yang sudah terpenuhi bunyi cek pertama lalu
`done`; cross dengan base menunggu potong sungguhan; cross tanpa base: tick pertama hanya
catat sisi, transisi sisi bunyi; `every` tidak bunyi ulang sebelum kondisi lepas lalu
terpenuhi lagi ([true,false,false,true]); kedaluwarsa menang atas picu di tick sama;
`parsePriceInput` menerima `1.234,56`/`1,234.56`/`0,5`, menolak `1e5`; webhook hanya https
tanpa kredensial URL, timeout 8 dtk, hasil dicatat jujur di log. Cek tiap 10 dtk per kategori
bursa, tab tersembunyi: hanya sapu kedaluwarsa (alert harga tidak bunyi di latar — sesuai
catatan "aktif hanya selama app terbuka"; pastikan UI menyatakannya, di luar cakupan data).

**Feed/live**: tick masa depan/rusak disaring, trade lama diabaikan, merge REST otoritatif
dengan perlindungan tick lebih baru (volume `max`, bukan dobel), polling mundur saat gagal
(5 dtk) dan saat WS hidup (4 dtk), `getJSON` timeout 15 dtk, 4xx deterministik tidak
di-retry (anti ban), 429/418 hormat Retry-After. Satuan volume candle konsisten base di
4 bursa (OKX perp memakai `volCcy` a[6], bukan kontrak a[5]).

## 4. Replay: kebocoran data masa depan

- [SUDAH DICEK UI] Mulai "Tanggal paling awal" di OKX BTCUSDT.P 1h: `view.data` = 1 bar
  (14 Nov 2026, close 64.124,8) walau feed memegang 1.000 bar sampai harga live 49.368;
  sumbu harga chart hanya di sekitar bar replay. Maju 5 langkah → 6 bar, label waktu
  mengikuti bar terakhir yang tampil. Indikator dihitung dari `view.data` yang sudah
  dipotong (`indview.ts computeInd(meta.key, cs)`), bukan feed utuh.
- `slice()` memotong `startMs..cut`, prepend data lama tidak membocorkan bar sesudah cut,
  bar berjalan terakhir tidak ikut direplay (`startAt` jepit ke `length-2`, `next()` berhenti
  di bar tertutup terakhir), `feed.onUpdate` tidak menggambar saat replay aktif.
- `forming()` animasi intra-bar jujur dicatat di kode sebagai animasi (urutan O-L-H-C /
  O-H-L-C karangan dari OHLC akhir) — pemakai paper bisa "melihat" high/low bar berjalan
  sebelum bar selesai terbentuk penuh di akhir animasi; itu sifat animasi 0,35–1 dtk,
  bukan kebocoran bar berikutnya. Volume bar terbentuk diskalakan `volume*p` (perkiraan).
- Sisa permukaan live: D-13.

## 5. Indikator numerik sampel [SUDAH DICEK harness, seri deterministik 30 close]

Dihitung ulang manual di harness dan cocok (toleransi 1e-9 relatif): SMA20, EMA20
(benih close pertama, alpha 2/21, tampil mulai bar ke-20), Bollinger 20/2 (sd **populasi**),
RSI14 Wilder, VWAP harian UTC (typical price, reset hari UTC), MACD 12/26/9 (garis mulai
indeks 25, sinyal sesudah 9 nilai garis), ATR14 Wilder (nilai pertama indeks 14),
Stochastic 14/1/3 dalam 0–100. Seluruh 53 indikator generik `IND_META` di `ind2.ts`
dijalankan atas seri sampel: tidak ada yang melempar error dan tidak ada nilai
NaN/Infinity di hasil. `paramsOf` menjepit parameter (adx `[9999,-5,NaN]` → `[1000]`),
walaupun `cleanInd` menyimpan `p` mentah apa adanya (`[1e9,-1,0]` lolos tersimpan; penjepitan
terjadi saat hitung). Pengecualian: RSI datar D-10. Belum dicek: kesesuaian angka dengan
TradingView langsung per indikator (butuh acuan eksternal), dan perilaku seri sangat
pendek/bercelah untuk tiap indikator generik.

## 6. Belum terbukti / BLOCKED

- Binance & Bybit REST (tickers, kline, instruments, satuan Vol) dari jaringan yang tidak
  geo-block, mis. HP Leo. WS Bybit terbukti hidup dari sini; WS Binance spot error, perp diam.
- Perilaku di Android/HP asli (WebView, Gateway native, kuota localStorage perangkat,
  bunyi/getar alert, unduh/unggah file backup) — web review bukan pengganti.
- Kesesuaian indikator dengan TradingView/Pravex secara numerik langsung.
- Restore file backup sungguhan dari perangkat lain dan file >10 MB (batas kode ada,
  harness hanya file kecil).

## 7. Prioritas perbaikan yang disarankan (untuk coding, bukan dikerjakan di audit ini)

1. D-01 migrasi OKX WS 8443→443 (satu baris + tes).
2. D-03/D-04 harga delisting/basi tidak boleh tampil live (watchlist + Explore).
3. D-02 pesan/fallback saat bursa simbol aktif terblokir geo.
4. D-05/D-06 kejujuran cakupan backup + restore parsial.
5. D-07 validasi cache pasar; D-08 watchdog tick untuk label `live`; sisanya rendah.
