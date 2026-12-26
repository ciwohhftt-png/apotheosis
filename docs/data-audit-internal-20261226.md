# Audit Data/D3 Watchlist Internal — 2026-12-26

Peran DATA/RISET internal Verllya. Audit baca-saja; tidak ada kode/migrasi diubah, tidak push.
Sumber: `FINAL_REPORT.md`, `docs/reverse-ui/INTERACTION-MAPPING.md` (watchlist hanya 1 baris: panel 305px),
`docs/audit-v141-baseline.md:67-68` (P1 Perub% terpotong, BTC/ETH duplikat beda exchange tanpa label),
`web/src/{types,lists,store,watchui,market,main}.ts`, `web/static/style.css`,
runtime `app/src/main/assets/www/app.js` (grep pola; konsisten dengan source untuk watchlist).

## 1. Yang sudah benar (jangan dirombak)

- Kunci penuh sudah simbol+sumber+jenis: `types.ts:52-58` `keyOf` = `EXCHANGE:ID` + `.P` untuk perp;
  `parseKey` regex ketat 4 exchange. Jadi `BYBIT:BTCUSDT.P` ≠ `BITGET:BTCUSDT.P` ≠ `BYBIT:BTCUSDT`.
- Dedupe per daftar atas kunci penuh persis: `lists.ts:17-21 validKeys` (`!out.includes(k)`),
  `toggleSym` indexOf kunci penuh, `tidy` dedupe flags. Dedupe lintas daftar memang TIDAK ada
  (simbol sama boleh di banyak daftar + flags) — itu perilaku wajar, bukan bug.
- Limit ada: `MAX_LISTS=30`, `MAX_SYMS=300`/daftar, `NAME_MAX=30` (`lists.ts:13-15`), toast saat penuh
  (`watchui.ts addSymbol/newList`).
- Migrasi lama ada: `store.ts:135-139` `watch` (larik kunci) -> `normLists` -> satu daftar "Watchlist",
  field `watch` dihapus; `apo.watchui.v1` (`watchui.ts:32`) hanya prefs tampilan (last/chg/avatar/group/collapsed),
  terpisah dari `apo.state.v1`, load defensif per-field.
- Ticker: refresh 15 dtk saat watchlist tampil / 60 dtk selain itu (`main.ts scheduleTickers`),
  hanya kategori yang dibutuhkan (`refreshTickers` dari `activeSyms`), `Promise.allSettled` per kategori
  (`market.ts:83-92`) — satu exchange gagal tidak menjatuhkan yang lain, nilai lama tetap tampil.

## 2. Celah D3 konkret (berbukti)

### D3-1 Sumber tidak ditampilkan di tabel laptop (inti keluhan duplikat)
`watchui.ts rowT()` hanya render `nameOf(p)` (= `BTCUSDT.P`, tanpa exchange); sumber hanya di
`title` tooltip (`desc`). Di HP `row()` sudah benar: `<small>` = `BYBIT · BTC / USDT Perpetual`.
Bukti makin kuat: CSS `.wt-x` (label sumber kecil, `style.css:356,1794`) sudah disiapkan tapi
tidak pernah dibuat JS (grep `wt-x` di `web/src/` = 0; di app.js = 0). Default bawaan sendiri
memicu bug visual ini: `store.ts DEFAULT_WATCH` berisi BYBIT+BITGET BTCUSDT.P dan ETHUSDT.P.

### D3-2 Grid CSS 5 kolom vs JS 3 kolom; Vol/ChgAbs yatim; Perub% terpotong
JS hanya membuat kolom Symbol|Last|Chg% (`watchui.ts` tHead; app.js grep `chgabs`=0, `hide-vol`=0, `wt-v`=0).
Tapi strata CSS akhir memaksa 5 trek: `style.css:1453` `--wt-cols …76px 64px 62px 72px` dan
strata laptop `style.css:1773-1777` `1fr 66px 54px 52px 60px` (menang spesifisitas). Akibatnya
3 sel mengisi trek 1-3, trek 52+60px kosong terbuang, simbol terjepit, dan Perub% hanya dapat
54px untuk teks `fmtPct` seperti `+12,34%` (`util.ts:93-96`, 2 desimal) dengan `.wt-c{white-space:nowrap}`
tanpa ellipsis (`style.css:357`) -> terpotong/overflow, persis P1 audit baseline.
Kolom Vol 24h yang direncanakan CSS (`.wt-v`, `hide-vol`, komentar "Panel parity Pravex v0.9.0")
belum ada di JS sama sekali, jadi aturan "Vol sembunyi dulu di layar sempit" belum bisa diterapkan —
belum ada Vol untuk disembunyikan. Data vol sebenarnya tersedia: `Ticker.vol` diisi semua exchange
(`exchanges.ts` tickers: turnover24h/usdtVolume/quoteVolume/volCcy24h), tapi satuan antar-exchange
tidak seragam (quote vs base, lihat komentar OKX `exchanges.ts:407`) — menampilkan Vol lintas sumber
tanpa normalisasi bisa menyesatkan.

### D3-3 Stale tidak pernah ditandai ke pengguna
`TickerStore.stale()` + `updatedAt` ada (`market.ts:74-80`) tapi grep `\.stale(` di `web/src/` = 0 pemanggil.
Refresh gagal = harga lama tetap tampil tanpa penanda basi/error; baris tanpa ticker hanya `–`/kosong,
tak bisa dibedakan "belum dimuat" vs "exchange gagal/geo-block". Ini risiko data-palsu-terlihat-live.

### D3-4 Migrasi/backup: diam-diam destruktif pada data rusak/lebih
- `store.ts loadState` catch total -> DEFAULTS; save berikutnya menimpa `apo.state.v1` asli.
  Tidak ada karantina/backup salinan mentah sebelum migrasi/normalisasi. Grep backup/export JSON
  di `web/src/` = tidak ada fitur backup state (klaim backup di dokumen baseline tidak ditemukan di source ini).
- `normLists`: >30 daftar / >300 simbol dipotong diam-diam (`slice`, `out.length>=MAX_LISTS continue`);
  kunci tak lolos `parseKey` (mis. huruf kecil, exchange baru) dibuang diam-diam; `lists:[]`/semua rusak
  -> daftar default bangkit lagi (pengguna yang sengaja mengosongkan tidak bisa dibedakan dari data rusak,
  walau 1 daftar kosong yang valid tetap dipertahankan).
- `saveState` catch diam (`store.ts:172-178`): kuota penuh = perubahan hilang tanpa toast
  (bandingkan `watchui savePrefs` yang sudah toast).
- `toggleSym` return null ambigu (penuh ATAU kunci invalid), UI selalu toast "penuh".

## 3. Rekomendasi: AMAN sekarang vs MENUNGGU Leo

### Aman sekarang (tanpa risiko migrasi data pengguna; semua tampilan/baca-saja)
1. Tampilkan sumber di `rowT`: tambah `<span class="wt-x">BYBIT</span>` (CSS sudah ada) di samping nama;
   aria-label baris memuat kunci penuh. Nol perubahan format simpan.
2. Perbaiki grid: samakan trek CSS dengan 3 kolom nyata ATAU sekalian implementasi kolom sesuai keputusan
   Leo di bawah. Minimal aman: kembalikan template 3 trek (`1fr 76px 64px` min) dan hapus/parkir strata
   5 trek yatim, beri Perub% ruang penuh (+tabular-nums sudah ada). Ukur: `+100,00%`/`-99,99%` tidak terpotong
   di panel 260px (RP_MIN) dan 305px (spec Pravex).
3. Penanda stale: pakai `tickers.stale(cats)` yang sudah ada — badge/teks "basi HH:MM:SS" atau redupkan
   harga per kategori >60 dtk; bedakan `–` belum-ada vs gagal. Baca-saja, tanpa format baru.
4. Toast saat `saveState` gagal + karantina baca-saja: bila parse `apo.state.v1` gagal, salin mentah ke
   `apo.state.corrupt.<ts>` sebelum default dipakai (menambah kunci baru, tidak mengubah kunci lama).
   Ini pengaman, bukan migrasi.
5. Tes unit murni untuk `lists.ts` (validKeys dedupe kunci penuh incl .P, normLists legacy, limit) —
   fungsi sudah murni dan belum ada tes khusus watchlist di `web/test/`.

### Menunggu keputusan Leo (jangan kerjakan sepihak)
1. Kolom Vol + ChgAbs: tampil atau tidak, urutan kolom, dan normalisasi satuan vol antar-exchange;
   aturan sembunyi-di-sempit (breakpoint panel berapa) mengikuti keputusan ini. CSS yatim jangan
   dijadikan spec diam-diam.
2. Perubahan format/limit: menaikkan MAX_SYMS/MAX_LISTS, menerima kunci huruf kecil/exchange baru,
   atau dedupe lintas daftar — semuanya mengubah data tersimpan pengguna.
3. Backup/restore JSON resmi (export/import file): format, cakupan (state saja vs semua apo.*),
   dan perilaku timpa-vs-gabung harus diputuskan Leo; import adalah jalur migrasi paling berisiko.
4. Menghapus daftar default yang bangkit lagi / mengubah DEFAULT_WATCH (menghilangkan duplikat
   BYBIT+BITGET) — keputusan produk, dan hanya berpengaruh ke instalasi baru.

### Rencana implementasi terukur (untuk koordinator, urutan aman)
- Langkah A (tampilan): wt-x sumber + grid 3 trek + cek visual panel 260/305/560px, baris default
  BYBIT vs BITGET BTCUSDT.P bisa dibedakan tanpa hover; Perub% ekstrem tidak terpotong.
- Langkah B (stale): simulasi refresh gagal (mock 403/451) -> penanda basi muncul <=60 dtk, hilang setelah sukses.
- Langkah C (pengaman simpan): state rusak -> karantina terbentuk, app boot default, toast; state sehat tidak berubah byte-per-byte.
- Langkah D (baru setelah keputusan Leo): Vol/ChgAbs + breakpoint sempit, atau backup/restore.
- Setiap langkah: rebuild app.js dari source (jangan edit minified), suite lama tetap hijau, screenshot sebelum/sesudah.

## 4. Risiko migrasi (ringkas)
Risiko terbesar bukan dedupe (sudah kunci penuh) melainkan penimpaan diam-diam: parse gagal -> default ->
save menimpa; pemotongan limit/kunci invalid tanpa laporan. Mitigasi aman = karantina + toast (di atas),
tanpa mengubah `apo.state.v1`/`apo.watchui.v1` format. Downgrade APK: field baru apa pun di state akan
diabaikan versi lama (`{...DEFAULTS,...j}` + normalisasi), tapi daftar yang terpotong limit lama tidak bisa kembali.

## 5. Status live exchange (hanya dari dokumen/kode; TIDAK ada probe baru di audit ini)
- Kode: REST publik 4 exchange spot+perp via Gateway `/x/<alias>` allowlist GET tanpa key/cookie/auth
  (`Gateway.java:93-102`: bybit+fallback bytick, bitget, binance, binancef, okx; `exchanges.ts` endpoint tickers/markets/klines).
- Dokumen repo: `docs/QA-CHECKLIST.md:7` "belum ada tes HP fisik / exchange live siklus ini";
  `docs/bukti-gerbang-baseline.md:149-164` screenshot mock, bukan live, belum ada bukti HP fisik/live;
  audit baseline: Binance/OKX belum live di HP, geo-block Binance tanpa host cadangan.
- Konteks audit lama 2026-12-25 (dari koordinator, bukan probe audit ini): Binance spot LIVE mirror,
  Binance perp 451, Bybit 403 blokir negara di lingkungan audit, Bitget/OKX spot+perp REST LIVE,
  WebSocket probe gagal dugaan proxy.
- Vonis: PASS = tidak ada yang bisa diklaim PASS dari audit ini. FAIL = tidak ada kegagalan baru terbukti.
  BLOCKED = verifikasi region Indonesia + HP asli + WebSocket live untuk keempat exchange;
  jangan klaim live sebelum probe di HP/jaringan Leo.
