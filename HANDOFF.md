# HANDOFF — Apotheosis
**Sesi #3 (2026-12-17):** permintaan user: indikator jangan banyak dulu, cukup yang dia pakai = **Volume, RSI, Stochastic, EMA** (indikator lain di daftar Tahap C ditunda, bukan dibatalkan). Status: SELESAI, sudah di-push user (commit 243791b) dan **jalan di HP**: data Bybit tampil (masalah SSL beres), indikator OK. Lalu user lapor sumbu harga tidak bisa digeser atas-bawah -> diperbaiki (lihat "Geser vertikal"), menunggu push + uji.
Diperbarui: 2026-12-17 (sesi lanjutan #2, akun baru) — LAPORAN HP: APK jalan tapi chart BYBIT BTCUSDT.P 1W tampil "Connection problem: HTTP 502 {error:upstream,detail:SSLHandshakeException}" (proxy native -> api.bybit.com gagal handshake TLS; penyebab pasti di HP belum diketahui). PERBAIKAN sudah di kode (bagian "Perbaikan pasca-uji HP"), menunggu hasil uji ulang user; setelah itu Tahap C — Tahap A (web inti, 100 cek e2e) dan Tahap B (bungkus Android v0.1, siap build) SELESAI; berikutnya Tahap C (indikator), CI build #1 (commit d45f3a1) SUKSES 1m18s di https://github.com/ciwohhftt-png/apotheosis (repo PUBLIK, bukan privat seperti rencana awal; aman, tanpa rahasia); hasil uji di HP belum dilaporkan; user minta lanjut Tahap C. Tiap akhir tahap: timpa file ini + timpa zip lama (`bash tools/pack.sh`), jangan bikin versi baru. Fakta API yang sudah diverifikasi ada di `NOTES.md`.

## Tujuan (JANGAN diubah)
- App Android **Apotheosis** (`id.apotheosis.app`), mirip TradingView, HANYA untuk analisa teknikal di HP pribadi user.
- Data: API publik **Bybit + Bitget** (spot + USDT perpetual). TANPA order, TANPA API key/rahasia di app. Jangan minta/terima key/token di chat (kalau terkirim, suruh user reset).
- Bukan salinan TradingView: nama/logo sendiri. Chart = TradingView **Lightweight Charts 5.4.0** (Apache-2.0, atribusi wajib tampil, sudah ada di menu "Tentang"). Lampiran APK TradingView (.zip.001) cuma sebagian (24 MiB dari ~51) dan TIDAK dipakai/disalin.
- Build seperti proyek "Member Bot": tulis kode di sini -> zip -> user `unzip -o` di Termux -> `git push` ke repo GitHub privat baru -> GitHub Actions build APK -> `gh run download`.

## Aturan kerja dari user
- Bahasa: Indonesia santai (gue/lu). Laporan tiap tahap maks 3 baris, tanpa ringkasan progres panjang. Teks untuk user lewat `SendUserMessage`.
- "Mode hemat": tulis banyak file sekaligus; perubahan kecil = edit bagian yang berubah (bukan tulis ulang file); jangan baca ulang file yang baru ditulis; typecheck/build/tes sekali per tahap (ulang hanya kalau error).
- Rencana, fitur, teknologi tidak boleh diubah. Kalau ada yang nggak jelas, tanya user dulu. User: "JANGAN MELAKUKAN KESALAHAN".
- AWAL tiap sesi lanjutan (sebelum lanjut apa pun) DAN akhir tiap tahap: update HANDOFF.md, `bash tools/pack.sh`, kirim `/home/claude/apotheosis-proyek.zip` ke user dengan SendUserFile (display attach); di chat claude.ai (tanpa SendUserFile) salin ke `/mnt/user-data/outputs/apotheosis-proyek.zip` lalu `present_files`. Catatan: di chat claude.ai tidak ada javac/gradle/aapt bawaan (apt boleh, Maven/Google repo diblok). Timpa yang lama, jangan bikin versi baru.
- User di paket gratis (tidak ada jadwal/kontrol browser/komputer). Tidak ada akun GitHub tertaut ke sesi ini, jadi push dilakukan user di Termux.
- Commit/PR (kalau pernah): akhiri dengan `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` + `Claude-Session: https://claude.ai/code/session_01GANnzC1gY2fvfL7Cyk7m8V` (URL sesi aktif sekarang; kalau pindah akun/sesi lagi pakai URL sesi aktif yang baru).

## Status
### Selesai dan teruji (Tahap A)
- `web/src/`: `types, tf, util, net, store, ws, exchanges (Bybit+Bitget), feed (histori+live), market (daftar simbol+ticker), chart (ChartView LWC v5), ui (search/sheet/tipe chart/TF), main (chart, watchlist, menu, nav)`; `web/static/{index.html,style.css}`; `web/build.mjs` (esbuild IIFE -> `app/src/main/assets/www/app.js`, salin static + lisensi LWC).
- Fitur v0.1: candle/hollow/bar/line/area/baseline/Heikin Ashi, TF 1m..1M, legend OHLC+vol (membungkus di layar sempit), skala auto/log/%, tema gelap/terang, zona waktu, volume, grid, pencarian simbol, watchlist (tambah/hapus/buka), pengaturan, kredit LWC.
- `tsc --noEmit` bersih; `npm run build` OK; `npm test` = 100 cek e2e lolos (Playwright + mock Bybit/Bitget di `web/test/{mock,e2e}.mjs`): data awal, 14 TF, selaras waktu, paginasi (manual + otomatis geser kiri), ujung histori, live lewat WS (tick, bar baru, konsisten dengan polling REST), WS gagal -> polling, tangga limit Bitget (200 -> 100), tipe chart & skala, search Bitget, watchlist, pengaturan, error + pulih otomatis, persist setelah reload, jembatan `ApoAndroid.setBars`.
- Bug yang ditemukan tes dan sudah diperbaiki: `setData(reset)` memakai `scrollToRealTime()` (beranimasi) saat offset lama jauh di kiri -> memicu muat-lama berlebih. Sekarang offset di-reset SEBELUM data diganti + masa tenang 250 ms (`quietUntil`, `needOlder()` menunda lalu cek ulang rentang).
- Screenshot dicek manual (dark/light, search, TF, tipe, watchlist, menu): tampilan rapi.
### Selesai dan teruji (Tahap B – bungkus Android v0.1)
- File: `settings.gradle`, `build.gradle`, `gradle.properties`, `app/build.gradle`, `app/debug.keystore` (PKCS12, alias androiddebugkey, sandi android; JANGAN diganti), `app/src/main/AndroidManifest.xml`, `app/src/main/java/id/apotheosis/app/{MainActivity,Gateway}.java`, `app/src/main/res/{values,drawable,mipmap-anydpi-v26}` (ikon adaptive vector: 3 candle naik), `.github/workflows/apk.yml`, `.gitignore`.
- `Gateway.java` = logika murni tanpa kelas Android: aset `www/` (MIME per ekstensi, `Cache-Control: no-cache`, path hanya `[A-Za-z0-9_./-]` tanpa `..`/`//`); proxy `/x/<alias>/...` (bybit -> https://api.bybit.com hanya `/v5/`; bitget -> https://api.bitget.com hanya `/api/v2/`; GET saja, selain itu 405; query ASCII tampak tanpa `#`; 3xx -> 502; 4xx/5xx upstream diteruskan + `Retry-After`; upstream mati -> 502 json; header Origin/Cookie tidak diteruskan); host/port/skema lain pada http(s) -> 403; skema lain (data:, blob:) tidak dicegat. `MainActivity.java` = WebView + `shouldInterceptRequest` + `shouldOverrideUrlLoading` (link luar -> Intent) + `onRenderProcessGone` (WebView dibangun ulang) + Back + bridge; timer WebView dijeda di `onStop` (bukan `onPause`, supaya aman di mode layar terbagi).
- Bridge `window.ApoAndroid.setBars(int argb, boolean lightBars)`: JS mengirim `t === 'light'`, jadi `lightBars=true` di tema terang -> bar putih dengan ikon GELAP (nama `lightIcons` di spek lama menyesatkan). `openExternal(url)` hanya http/https.
- Cek: `bash tools/check-android.sh` = LOLOS (javac vs android.jar API 34, `aapt2 link` manifest+res minSdk 26/targetSdk 34, 62 tes JVM Gateway dengan upstream tiruan). `tsc --noEmit` bersih dan `npm run build` menghasilkan `www` identik dengan yang ada di zip. Build Gradle penuh BELUM pernah jalan (AGP tidak bisa diunduh di sini).
### Perbaikan pasca-uji HP (sesi #2, 2026-12-17)
- `Gateway`: `Upstream(base, prefix, alts...)` + `good` (indeks basis terakhir yang menjawab). Basis cadangan RESMI dipakai hanya kalau sambungan gagal sebelum ada respons HTTP (DNS/TLS/timeout); respons HTTP apa pun (200/403/429/5xx) = jawaban final, tanpa pindah host. Bybit: `api.bybit.com` lalu `api.bytick.com` (keduanya domain "Global" di dokumen resmi Bybit, Integration Guidance). Bitget: tanpa cadangan (belum ada domain cadangan terverifikasi).
- 502 upstream sekarang: `{"error":"upstream","detail":"<host> <Kelas>: <pesan> <- <akar>; <host2> ..."}` (ASCII, tanpa tanda kutip, maks 320 huruf) dan tampil utuh di layar error (`net.ts` memotong 360 huruf, dulu 160).
- Tes: GatewayTest 75 cek lolos (fallback, 403 final, TLS self-signed -> SSLHandshakeException + akar, JSON valid); `check-android.sh` membuat keystore sementara pakai keytool. `tsc` bersih, `npm run build` OK (www dibangun ulang). e2e web belum diulang untuk perubahan ini (cuma konstanta slice); dijalankan di akhir Tahap C.
- Penyebab asli di HP BELUM diketahui. Kandidat: DNS/SNI bybit.com diblok ISP atau VPN/Private DNS, jam HP salah. Diagnosa murah untuk user: baca detail baru di layar chart; Setelan > Private DNS = `dns.google`; Termux `curl -sv https://api.bybit.com/v5/market/time` dan `https://api.bytick.com/v5/market/time`. Kalau semua gagal: domain regional Indonesia `https://api.bybit.id` ada di dokumen resmi Bybit (belum dipakai: datanya bisa beda / belum tentu ada perp); WS cadangan `stream.bytick.com` belum dipasang dan belum diverifikasi (WS gagal -> polling REST sudah otomatis).
### Tahap C inti: EMA, RSI, Stochastic + Volume (sesi #3, SELESAI)
- `web/src/indicators.ts` (rumus + `IND_DEFAULTS`: EMA 20/50/200, RSI 14, Stoch 14/1/3), `web/src/indview.ts` (EMA = series primitive di seri harga supaya benar di skala Log/% dan tidak ikut autoskala; RSI/Stoch = pane LWC). Tombol **fx** di toolbar -> sheet "Indicators" (on/off + parameter, EMA maks 5 garis), tersimpan di `st.ind`. Nilai tampil di legend.
- Indikator dihitung dari OHLC asli (juga saat tipe Heikin Ashi). CSS `--sub` menjaga tombol skala tetap di pane harga.
- `tsc` bersih, build OK, e2e 103 ok / 0 gagal. Angka cocok dengan referensi pandas (EMA = `ta`, RSI = benih SMA ala TradingView, Stoch).

### Geser vertikal (sesi #3, SELESAI, e2e 107 ok)
- Penyebab: `handleScroll.vertTouchDrag:false` juga mematikan geser sumbu harga. Sekarang `true`: geser sumbu = skala, lalu chart bisa digeser atas-bawah; tombol Auto padam saat manual; ganti simbol/TF kembali autoskala. Mode % tidak bisa diskala manual (batasan LWC).

### Belum
- Belum diuji di HP: geser vertikal (perbaikan terakhir), tombol Back, WS live dari origin `apotheosis.local`. Build gagal: `gh run view --log-failed | tail -40`.
- Indikator lain (MA/WMA/BB/VWAP/Supertrend, MACD/ATR/OBV/ADX/CCI/MFI/Williams%R) DITUNDA atas permintaan user; kerjakan hanya kalau diminta. Alat gambar, Phase 2/3 belum dimulai.
- Poles kecil (nanti): ikon tiap tipe chart masih sama (candles); legend mode Heikin Ashi menampilkan OHLC asli, bukan nilai HA.

## Langkah berikutnya (urut, satu tahap = satu laporan + zip)
1. ~~**Tahap A – web inti teruji**~~ (SELESAI): perbaiki typecheck -> `npm run build` -> tes e2e Playwright dengan mock server (`web/test/`): chart muncul, legend OHLC, ganti TF, `loadOlder` (paginasi), tick live via `page.routeWebSocket`, watchlist/search, persist setelah reload, tipe chart/skala. Cek screenshot mobile (Pixel 7 emulasi, jangan set deviceScaleFactor).
2. ~~**Tahap B – bungkus Android (v0.1 siap build)**~~ (SELESAI; user tinggal build di Termux dan lapor. Kalau build/uji di HP bermasalah, perbaiki dulu sebelum Tahap C).
0. **BERIKUTNYA**: user push perbaikan geser vertikal (bagian "Update berikutnya") + uji. Setelah itu Tahap D kalau user minta lanjut.
3. **Tahap C – indikator (inti SELESAI; sisanya ditunda)**: overlay MA/EMA/WMA/BB/VWAP/Supertrend; pane RSI/MACD/Stoch/ATR/OBV/ADX/CCI/MFI/Williams%R. Verifikasi angka vs referensi Python (`ta`/pandas).
4. **Tahap D – alat gambar**: trend line, ray, garis horizontal/vertikal, rectangle, parallel channel, fib retracement/extension, measure, teks; simpan per simbol (titik = waktu+harga), magnet, undo/redo.
5. **Phase 2**: replay, multi-chart, compare symbol, alert harga (foreground service), screenshot/export, template, i18n (UI default Inggris, toggle Indonesia). **Phase 3**: screener/heatmap dari ticker, depth, indikator JS kustom (Pine tidak bisa 1:1).

## Spek bungkus Android (Tahap B)
- AGP 8.5.2, compileSdk 34, minSdk 26, targetSdk 34, Java 17, Gradle 8.9 (workflow: `gradle/actions/setup-gradle@v4` `gradle-version: 8.9`, `gradle assembleDebug --no-daemon`). Tanpa AndroidX/OkHttp; jangan pakai BuildConfig (cek `FLAG_DEBUGGABLE`). Tanpa cleartext; izin cuma INTERNET. `windowSoftInputMode=adjustResize`; `configChanges` lengkap agar tidak recreate; ikon launcher adaptive (vector).
- `MainActivity` + WebView memuat origin palsu `https://apotheosis.local/`, dilayani `shouldInterceptRequest`: path biasa -> `assets/www`; `/x/<alias>/...` -> proxy native HttpURLConnection ke host allowlist saja (`bybit` -> api.bybit.com hanya path `/v5/`; `bitget` -> api.bitget.com hanya `/api/v2/`), hanya GET, 3xx dipetakan 502, host lain diblok. JS cukup `fetch('/x/bybit/v5/...')` (tanpa CORS). WebSocket langsung dari JS ke exchange (kalau gagal, app jatuh ke polling REST).
- JS bridge `window.ApoAndroid`: `setBars(int argb, boolean lightBars)` (lightBars=true di tema terang -> ikon bar gelap; JS mengirim `t === 'light'`), `openExternal(url)`. Tombol back memanggil `window.__apoBack()` (true = sudah ditangani). Link luar dibuka via Intent. Latar window gelap supaya tidak berkedip putih.
- Workflow `.github/workflows/apk.yml`: checkout@v4, setup-java@v4 (temurin 17), setup-gradle@v4 (8.9), `gradle assembleDebug --no-daemon`, upload-artifact@v4 nama `apotheosis-apk`, path `app/build/outputs/apk/debug/app-debug.apk`; trigger push + workflow_dispatch.
- `app/debug.keystore` dibuat sekali: `keytool -genkeypair -keystore app/debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"`, di-commit, JANGAN diganti setelah rilis pertama (supaya update menimpa).
- `www` hasil build di-commit (CI tanpa npm).

## Cara build
- Web: `cd web && npm ci && npm run typecheck && npm run build` (output ke `app/src/main/assets/www`). Tes: `npm test` (butuh Playwright global + hasil build; set `TEST_OUT=/folder/screenshot` untuk menyimpan screenshot; ~1,5 menit).
- Zip serah-terima: `bash tools/pack.sh` -> `/home/claude/apotheosis-proyek.zip` (tanpa node_modules).
- Cek Android tanpa Gradle: `bash tools/check-android.sh` (butuh `apt-get install openjdk-21-jdk-headless aapt` + curl; android.jar API 34 diunduh dari GitHub raw `Sable/android-platforms`).
- Termux, pertama kali (zip bisa berakhiran ` (1)` di Download: sesuaikan nama; kalau git minta identitas: `git config --global user.email a@b.c && git config --global user.name me`):
```bash
termux-setup-storage   # sekali saja
mkdir -p ~/apotheosis && cd ~/apotheosis && unzip -o ~/storage/downloads/apotheosis-proyek.zip &&
git init -b main && git add . && git commit -m "apotheosis v0.1" &&
gh repo create apotheosis --private --source=. --remote=origin --push &&
sleep 15 && ID=$(gh run list -L1 --json databaseId -q '.[0].databaseId') &&
gh run watch $ID --exit-status &&
rm -rf ~/storage/downloads/apk &&
gh run download $ID -n apotheosis-apk -D ~/storage/downloads/apk &&
termux-open ~/storage/downloads/apk/app-debug.apk
```
- Update berikutnya (zip baru):
```bash
cd ~/apotheosis && unzip -o ~/storage/downloads/apotheosis-proyek.zip &&
git add . && git commit -m update && git push && sleep 15 &&
ID=$(gh run list -L1 --json databaseId -q '.[0].databaseId') &&
gh run watch $ID --exit-status &&
rm -rf ~/storage/downloads/apk &&
gh run download $ID -n apotheosis-apk -D ~/storage/downloads/apk &&
termux-open ~/storage/downloads/apk/app-debug.apk
```
  Gagal build: `gh run view --log-failed | tail -40`.

## Risiko / belum terverifikasi
- Bybit tidak bisa dites live dari sini (WebFetch ke api.bybit.com diblok); format dari dokumen resmi + CCXT.
- Bitget: `mix history-candles` live gagal dites (rate limit) -> kode punya tangga fallback limit [200,100]; format pesan WS `trade` diambil dari komentar CCXT; spot `3min` tidak terverifikasi (TF disembunyikan); spot `2h` tidak didukung (disembunyikan).
- Android: kompilasi penuh (Gradle/AGP/D8) hanya terjadi di GitHub Actions. Di chat claude.ai: apt dan GitHub raw boleh (dipakai untuk JDK, aapt2, android.jar), Maven Central/Google Maven/Gradle tidak di allowlist. Perilaku WebView di HP asli belum teruji; kalau WS ditolak exchange karena Origin `apotheosis.local`, app otomatis jatuh ke polling REST (sesuai desain).

## Peta file
- `NOTES.md` keputusan + fakta API + strategi live. `HANDOFF.md` file ini. `tools/pack.sh` pembuat zip. `tools/check-android.sh` cek Android; `tools/gateway-test/GatewayTest.java` tes JVM Gateway.
- Android: `settings.gradle`, `build.gradle`, `gradle.properties`, `.github/workflows/apk.yml`, `.gitignore`, `app/{build.gradle,debug.keystore}`, `app/src/main/{AndroidManifest.xml,res/,java/id/apotheosis/app/{MainActivity,Gateway}.java}`.
- `web/` sumber TypeScript (package.json mem-pin: lightweight-charts 5.4.0, typescript 5.9.3, esbuild 0.28.2). `app/` proyek Android (assets/www = hasil build).
- Kunci simbol: `BYBIT:BTCUSDT` (spot), `BYBIT:BTCUSDT.P` (perp), `BITGET:...` sama. State di localStorage `apo.state.v1`; cache daftar pasar `apo.markets.v1`.
- Debug handle di browser: `window.__apo` (feed, view, st, markets, tickers, openMarket, setTf, setType, showPage, version).
