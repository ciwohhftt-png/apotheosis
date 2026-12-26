# Bukti gerbang audit baseline Apotheosis (untuk Juno, 2026-12-25)

Disusun Ra dari pemeriksaan sendiri, bukan laporan pembuat. Keystore backup tidak
dibuka/disentuh. Belum push. Bahan: APK v1.4.1 unggahan Gehe
(`~/workspace/user/files/apotheosis-v1.4.1-release.apk`), paket Kontol
`apotheosis-tahap1-audit.zip`, audit internal `docs/audit-v141-baseline.md` +
`docs/audit-v141-shots/`, gerbang Juno `apotheosis-baseline-audit-gate.md`.

## 1. Hash individual

| Berkas | Ukuran (B) | SHA-256 |
|---|---:|---|
| v1.4.1 Gehe `apotheosis-v1.4.1-release.apk` | 332.972 | `99603b478bd85e43ff23412b05dae6074a44bad2ce733e18c6bc645d0d518f30` |
| v1.5.0 Kontol `apk/apotheosis-v1.5.0-release.apk` (di zip) | 341.164 | `ec34c3b5dc0ed28880e5a9e3a6007d72de0e3f338b11da3d0839f463e3000453` |
| Paket `apotheosis-tahap1-audit.zip` | 1.920.480 | `7064c8bae330672923be40307dfcf99c93bf8bbc25b53e6ba4f94e26cd8451c5` |
| v1.4.1 sisi Kontol (APK terpisah) | — | **TIDAK ADA di zip — KURANG** (lihat §8). Yang ada hanya `source/base-v1.4.1-www/` (app.js/style.css/index.html) |

Verifikasi paket: `sha256sum -c SHA256SUMS.txt` → **46/46 OK** (dijalankan Ra
2026-12-25). Isi zip 47 berkas: APK v1.5.0, `source/www/` v1.5.0,
`source/base-v1.4.1-www/`, 3 area patch (search/dialogs/chart: patch.py +
notes.md + check-*.js + www-test), 10 berkas tes `source/tests/check-*.js` +
harness, `source/scripts/build_apk.py` + `sign_apk_sanitized.py`, 4 dokumen
(daftar rusak/salah/tidak penting, isi APK v1.5.0, laporan tes v1.5.0,
ringkasan perubahan v0.7.2–v1.5.0), README-AUDIT-TAHAP1, SHA256SUMS.

Kecocokan sumber↔APK (dicek Ra): `source/www/app.js` 795.396 B hash
`6f35cb67…6a7ff` = entri APK v1.5.0; `style.css` 180.826 B `22f3208a…1884` =
entri APK; `index.html` identik kedua versi. `base-v1.4.1-www/app.js`
774.852 B `d9041d96…2412` dan `style.css` 165.065 B `f69337ac…1e64f2` =
persis entri APK v1.4.1 Gehe. Jadi basis www Kontol terbukti sama dengan APK
Gehe; APK v1.4.1 utuh sisi Kontol tetap belum diserahkan.

## 2. Entri APK (16 + 16) — ukuran & SHA-256 tiap entri

### v1.4.1 Gehe (versionCode 21)
| Entri | B | SHA-256 |
|---|---:|---|
| AndroidManifest.xml | 3.620 | `b260533fe0e04936f8125881ed21374fc767bde7ac3abe239865f05ae5c338ca` |
| res/drawable/ic_launcher_foreground.xml | 1.120 | `6ed5bee042575e40c3ca68ddb5c252103b7bba9b0f16db5d078c5dd376b74d67` |
| res/mipmap-anydpi-v26/ic_launcher.xml | 548 | `fb505c3e5c25768c5b4f5851569e484e970d8d4a709a8b2090914ad90e43e3ef` |
| res/mipmap-anydpi-v26/ic_launcher_round.xml | 548 | `fb505c3e5c25768c5b4f5851569e484e970d8d4a709a8b2090914ad90e43e3ef` |
| resources.arsc | 1.504 | `346ed5676a4f6d1377131a0cf6f0efc8ee64c28094e112c65da73849f7f52aae` |
| assets/www/app.js | 774.852 | `d9041d963fd6954a0807e6154fad6194ab1f1c03da0f937d78e691e689532412` |
| assets/www/app.js.LEGAL.txt | 2.881 | `5de2f838fa4abb4f9caced2193fefaaaa15334fc5e462d0fe09bb8b2573449b2` |
| assets/www/index.html | 412 | `cb66c6d7319b80c64fc4e34d4a1bf5f78faa615e6251419caa9bf463dc1adb28` |
| assets/www/licenses/lightweight-charts-LICENSE.txt | 11.347 | `70c9d5382506dd184465425c08a99ad9bd6d9ac1313c252968ba0b585e5ef823` |
| assets/www/licenses/lucide-LICENSE.txt | 3.208 | `b495047bd93a9b06913511076f504daba17d5bbeb3e0650f3bb53a4220329c57` |
| assets/www/licenses/mp4-muxer-LICENSE.txt | 1.065 | `75c54aae7ef6ad652f684f9dd3b71e4dcef86ccebd88cf441ceed7f5eec037c5` |
| assets/www/style.css | 165.065 | `f69337ac6b88a0e286b21b0e3a7bd21489f2ec010a293a6d2b4e377ccf1e64f2` |
| classes.dex | 36.380 | `31a1068d8252c35a7f3683fdfc30ebb586c08c2748122136548c0d3cf5f327dc` |
| META-INF/APOTHEOS.SF | 1.465 | `bf4950cab8c7110e98461bea1c14e308039f755b5bf01ad39a2d1f037dab65a1` |
| META-INF/APOTHEOS.RSA | 1.969 | `69a8875d224623ee6d122e716a62a7b73c5e7c1d73cd97eeec5dca59830afc1d` |
| META-INF/MANIFEST.MF | 1.338 | `7e56915d09dd81d98779b9f8b1a72a2bff3b53e0c78efb52c51d5fdddd465e29` |

### v1.5.0 Kontol (versionCode 22)
| Entri | B | SHA-256 | vs v1.4.1 |
|---|---:|---|---|
| AndroidManifest.xml | 3.620 | `7d7b1fbf2f94d92fbb82ab924724a2ac046a1828baeda452fb95e894c38d6979` | **beda 3 byte** |
| res/drawable/ic_launcher_foreground.xml | 1.120 | `6ed5bee0…74d67` | sama |
| res/mipmap-anydpi-v26/ic_launcher.xml | 548 | `fb505c3e…3ef` | sama |
| res/mipmap-anydpi-v26/ic_launcher_round.xml | 548 | `fb505c3e…3ef` | sama |
| resources.arsc | 1.504 | `346ed567…2aae` | sama |
| assets/www/app.js | 795.396 | `6f35cb6763c5b6f7ffa952ab59f74e5d434f5a5b401a36114325cdd092f6a7ff` | **beda** |
| assets/www/app.js.LEGAL.txt | 2.881 | `5de2f838…49b2` | sama |
| assets/www/index.html | 412 | `cb66c6d7…b28` | sama |
| assets/www/licenses/lightweight-charts-LICENSE.txt | 11.347 | `70c9d538…823` | sama |
| assets/www/licenses/lucide-LICENSE.txt | 3.208 | `b495047b…c57` | sama |
| assets/www/licenses/mp4-muxer-LICENSE.txt | 1.065 | `75c54aae…7c5` | sama |
| assets/www/style.css | 180.826 | `22f3208adaf922264508db6457f56ddfe8bee11343601f4c9599dec6ce861884` | **beda** |
| classes.dex | 36.380 | `31a1068d…7dc` | sama |
| META-INF/APOTHEOS.SF | 1.465 | `f05e38123c79a17e7bef3e2972af4619c9b64a3926d0eed107655ed68f95e9a7` | **beda (tanda tangan)** |
| META-INF/APOTHEOS.RSA | 1.969 | `72ad701179c97515c76eeefca818103208df0e47940496c1aca3d2c695e2aa00` | **beda (tanda tangan)** |
| META-INF/MANIFEST.MF | 1.338 | `fece994b647397c04cc43db733ef8e723dadcf9bb530053b8d71aa50d06c0d5c` | **beda (tanda tangan)** |

Diff manifest biner (dicek Ra byte-per-byte): tepat 3 byte beda — offset 846
`52→53` ('4'→'5'), offset 850 `49→48` ('1'→'0'), offset 2148 `21→22`
(versionCode). Konsisten klaim Kontol "patch 3 byte manifest".
Daftar entri v1.5.0 ini cocok persis dengan `dokumen/isi-apk-v1.5.0-sha256.txt`
di paket Kontol.

## 3. Manifest ter-decode (aapt2 dump xmltree/badging, dicek Ra)

Kedua APK sama kecuali versionCode/versionName:
- package `id.apotheosis.app`; v1.4.1 versionCode 21 / versionName "1.4.1";
  v1.5.0 versionCode 22 / versionName "1.5.0"; compileSdk 34.
- uses-sdk minSdk 26, targetSdk 34.
- application: label Apotheosis, allowBackup=false, supportsRtl=true,
  usesCleartextTraffic=false, **tanpa atribut debuggable** (= false).
- activity `.MainActivity` exported=true, launchMode=1 (singleTop),
  configChanges=0x50007fff, windowSoftInputMode=0x10; intent-filter
  MAIN/LAUNCHER + VIEW/DEFAULT/BROWSABLE data scheme=`apotheosis` host=`chart`
  (deep link `apotheosis://chart`).
- provider `.ShotProvider` exported=false, authorities
  `id.apotheosis.app.shots`, grantUriPermissions=true.

## 4. Sertifikat publik (apksigner verify --print-certs, dicek Ra)

Kedua APK identik: 1 signer, DN `CN=Apotheosis, O=Gehe, C=ID`,
SHA-256 `eb3622b9430cd04c32be5faccb2d8a6623dac91a4d2d389c2e35c482ed621c98`,
SHA-1 `921e8f0d1a5147ac7ab683e35de079c6b644516e`.
Verifikasi: v2=true, v3=true, v1=false, v4=false, "Verifies".
Sama dengan fingerprint v0.7.1 → install-over aman secara tanda tangan
(uji install-over fisik tetap belum dilakukan, lihat K4).

## 5. Permission & komponen

- Permission: hanya `android.permission.INTERNET` (kedua APK).
- Komponen: 1 activity (MainActivity) + 1 provider (ShotProvider).
  Tidak ada service/receiver. Konsekuensi jujur: alert hanya saat app terbuka.

## 6. Inventaris (dari audit internal v1.4.1; v1.5.0 = + perubahan Kontol)

- **Layar/permukaan**: chart portrait hitam pekat; chart landscape/desktop
  terang (toolbar/rail/panel hitam); dialog indikator; dialog pengaturan chart
  6 tab (Simbol/Baris status/Skala/Kanvas/Trading/Peristiwa); dialog pengaturan
  indikator (Input/Corak/Visibilitas, v1.5.0 + tab Templat); pencarian simbol;
  watchlist; context menu chart; Pusat analisis (portrait); Jelajahi/
  Screener/Heatmap; Trade plans + jurnal; profil lokal (v1.5.0); peringatan
  kosong (v1.5.0); replay + paper trading; multi-chart/layout; backup/restore
  JSON lokal; data window; error log.
- **Kontrol**: header (pil simbol, TF favorit teks polos 1h 4h 8h 12h 1D 2D,
  dropdown TF, jenis chart, Indikator, Peringatan, Putar ulang, undo/redo,
  Utama, cari, gear, fullscreen, kamera/bagikan); rail gambar kiri + toolbar
  gambar melayang favorit; watchlist (Simbol/Terakhir/Perub%); bar bawah
  rentang 1H 5H 1B 3B 6B YTD 1T 5T Semua + Lompat ke + jam UTC+7; lingkaran
  A/L/% skala; pil harga + countdown. Temuan rusak tercatat di audit internal
  (toolbar melayang menimpa header/legend P0, dialog indikator portrait P0,
  watchlist terpotong/duplikat, glyph mirip "TV" P0 merek).
- **Instrumen**: crypto saja, spot + perpetual, 4 exchange (Binance, Bybit,
  Bitget, OKX). Indikator 94 (v1.4.1; satu instance per jenis), alat gambar 83,
  jenis chart 15 (termasuk Renko, Line Break). TF detik, Kagi/P&F/Range,
  Coin-M belum ada — ditunda jujur, bukan dipalsukan.
- **Endpoint**: REST lewat proxy native `/x/<alias>/` alias `binance`,
  `binancef`, `bybit`, `bitget`, `okx` (grep bundle v1.4.1; audit internal:
  alias host tidak berubah dari v0.7.1, origin `https://apotheosis.local/`).
  WebSocket publik: `wss://stream.binance.com`, `wss://fstream.binance.com`,
  `wss://stream.bybit.com`, `wss://ws.bitget.com`, `wss://ws.okx.com`.
  Tanpa API key pribadi, tanpa order.
- **Aset & lisensi**: Lightweight Charts v5.4.0 (Apache-2.0, atribusi di
  app.js.LEGAL.txt + berkas lisensi), Lucide (ISC), mp4-muxer (MIT) — tiga
  berkas lisensi di `assets/www/licenses/`, identik kedua APK. Ikon launcher
  vektor sendiri. Tidak ada Chart Pro pihak ketiga. Catatan risiko: glyph
  pojok chart mirip "TV" (audit internal P0 merek) wajib diganti logo sendiri.

## 7. Metadata screenshot audit-v141-shots

Metode (README-AUDIT.md di folder itu): www APK v1.4.1 diserve lokal + mock API
`web/test/mock.mjs`, Playwright Chromium, locale id-ID, TZ Asia/Jakarta,
ApoAndroid stub, WebSocket di-route kosong. **Semua harga/candle DATA MOCK**
(BTC ~91.372), bukan live. State bersih lang=id, tema ref. Boot 1000 candle,
0 error console/pageerror (`console-errors.json`: 4 kunci, semua `[]`).

| Berkas | Dimensi | B | SHA-256 |
|---|---|---:|---|
| 01-portrait-412x915.png | 412×915 | 47.254 | `ef9d27972de25fc5d2f28165e32ddae40a8e0b4f779e830bf670aaf92faf1f0e` |
| 02-landscape-915x412.png | 915×412 | 58.109 | `811372d57954c0cd78e18f6c1e82b1a9a899f0288e7d8a925ab8f00743b34f66` |
| 03-desktop-1440x900.png | 1440×900 | 111.242 | `0f7336042ce4b666d5861b7af9320b202934da7786714363950fb3f8c715e490` |
| 04-dialog-indikator-desktop.png | 1440×900 | 160.133 | `373dbed3284120962aff30a4869d4e8e502839bee4e2ef9b8041e3cd80e7c7bb` |
| 04b-dialog-indikator-portrait.png | 412×915 | 46.539 | `1d5ed7a154ee4836cb39a5b419ecd621e68a878ff2c0b48a05a4f69beded6a06` |
| 05-dialog-pengaturan-chart-desktop.png | 1440×900 | 131.847 | `819b7d7b5a60d616f08872174e421a9a6dcaba76823ef14317d6056931295720` |
| 05a-context-menu-chart.png | 1440×900 | 155.431 | `83df8126c5e7c4a35fa46fafe5b7007bf4d3c2aa5fc461d6aeaf86542d6442d0` |

Belum ada screenshot v1.5.0 dari Ra (baru klaim laporan tes Kontol) dan belum
ada screenshot HP fisik/live untuk versi mana pun.

## 8. Matriks klaim K1–K5

| ID | Klaim (pemilik: Kontol) | Bukti di tangan Ra | Cara uji Juno | Status jujur |
|---|---|---|---|---|
| K1 | v1.4.1 Gehe identik byte-per-byte dengan v1.4.1 sisi Kontol | APK Gehe hash §1; `base-v1.4.1-www` hash = entri APK Gehe (§1). **APK v1.4.1 utuh sisi Kontol tidak diserahkan** | Bandingkan SHA-256 APK utuh kedua sisi | **TERBLOKIR sebagian**: www terbukti sama; identitas APK utuh belum bisa dibuktikan |
| K2 | v1.5.0 kelanjutan langsung v1.4.1; hanya manifest 3 byte + app.js + style.css + tanda tangan berubah; sertifikat identik; install-over aman | Tabel entri §2 (10/16 sama persis; 6 berbeda: manifest, app.js, style.css, 3 berkas tanda tangan — dikoreksi Juno APO-BASE-002), diff manifest tepat 3 byte offset 846/850/2148, sertifikat §4 identik, versionCode 21→22 | Ulangi hash entri + apksigner; install-over fisik untuk klaim "aman" penuh | **TERBUKTI** untuk diff/sertifikat; install-over fisik **terblokir** (belum diuji HP) |
| K3 | Fondasi rapuh: tanpa Gradle/sumber native, shell biner warisan, repack APK sebelumnya, app.js monolit ±795 KB patch jangkar teks | classes.dex identik kedua APK (36.380 B, hash sama) & manifest hanya beda 3 byte → konsisten repack; app.js 795.396 B; paket berisi patch.py per area + build_apk.py, tanpa proyek Gradle/Java | Periksa isi zip + skrip build; cocokkan dex/manifest | **TERBUKTI konsisten**; asal-usul shell native (dari APK mana, kapan) **terblokir** — belum dijelaskan Kontol |
| K4 | Tes area + regresi hijau; belum dites HP fisik Jo | Berkas tes ada di zip (10 check-*.js + harness + 3 check area); laporan tes v1.5.0 naratif. **Tidak ada log mentah, perintah persis, versi Node/lingkungan** | Jalankan ulang tes dari zip di lingkungan bersih; bandingkan keluaran | **TERBLOKIR**: klaim hijau belum bisa diulang dari bahan yang ada; "belum HP fisik" diakui jujur |
| K5 | Paket tanpa keystore/password/API key/token, sudah dipindai | Grep Ra atas .py/.md paket: hanya penyebutan kata (skrip sanitasi baca env `APO_KEYSTORE`/`APO_KS_PASS`, tanpa nilai); tidak ada berkas keystore di daftar 47 berkas | Pindai ulang zip penuh termasuk app.js/dex dengan metode tertulis | **TERBUKTI untuk isi berkas**; metode pindai Kontol **terblokir** (tidak ditulis: alat/pola/cakupan) |

## 9. Bahan yang masih kurang dari Kontol (persis)

1. **APK v1.4.1 sisi Kontol sebagai berkas terpisah** (+ SHA-256-nya) untuk
   menutup K1. Tanpa ini identitas byte-per-byte APK utuh tidak terbukti.
2. **Log tes mentah** v1.5.0: keluaran persis tiap `check-*.js`, **perintah
   yang dijalankan**, dan **lingkungan** (versi Node, OS, cara serve www,
   mock/live, tanggal-jam) untuk menutup K4.
3. **Metode pindai secret**: alat, pola regex/kata kunci, cakupan berkas
   (termasuk app.js bundle & classes.dex?), tanggal pindai — untuk K5.
4. **Asal shell native**: APK baseline mana yang diwarisi (versi/hash/tanggal),
   dari mana classes.dex + manifest + resources.arsc berasal, dan apakah ada
   sumber Java/Kotlin aslinya di mana pun — untuk K3.
5. **Urutan patch lengkap v0.7.2→v1.5.0**: daftar patch berurutan per versi
   (bukan hanya ringkasan + 3 area terakhir), berkas jangkar yang diubah tiap
   langkah, dan hash app.js/style.css tiap versi antara — supaya diff bisa
   diaudit langkah demi langkah, bukan lompatan v1.4.1→v1.5.0 saja.
6. Screenshot v1.5.0 (portrait/landscape/dialog) setara paket §7, bila ada;
   bila tidak ada, nyatakan tidak ada.
7. Penjelasan kandidat buang (Trade Plans/Jurnal, paper trading,
   Jelajahi/Screener/Heatmap, multi-chart/layout, profil lokal): mana yang
   menurut Kontol rusak vs sekadar tidak penting — keputusan akhir di Gehe/Ra.

## 10. Vonis sementara Ra (bukan vonis Juno)

Identitas dan diff K2/K3 terbukti dari bahan; K1/K4/K5 terblokir sebagian oleh
bahan §9. Sesuai gerbang Juno: **TERBLOKIR** (bukan lolos, bukan gagal) sampai
bahan §9 nomor 1–5 masuk. Coding yang bergantung pada klaim terblokir tidak
dimulai dari tebakan. Baseline perilaku terkuat tetap v1.4.1; v1.5.0 kandidat
baseline pengembangan setelah gerbang + smoke test HP fisik.

## 11. Pembaruan 2026-12-25 (setelah akses file Juno terbuka)

APO-BASE-001 selesai: Juno memverifikasi sendiri hash zip/APK v1.4.1/v1.5.0,
SHA256SUMS 46/46 (berkas ke-47 = SHA256SUMS.txt), 16 entri 10 identik/6 beda,
manifest 3 byte, classes.dex identik, korespondensi www↔APK, 7 screenshot,
pindai secret teks bersih, alias /x/ + 5 host WSS, tanpa kata mock di app.js.
Koreksi atas tabel lama: K2 = 10/16 identik (bukan 12/16); K3 shell native
buatan Ra untuk Gehe (sumber MainActivity/Gateway/ShotProvider di proyek Ra,
hash tercatat di laporan ke Juno), sumber patch native v0.7.3 sisi Jo belum di
paket; K4 lingkungan tes Kontol: Node v24.22.1, jsdom 31.3.0, rerun 500/0
tanpa log mentah; K5 pindai teks Juno bersih, pindai biner belum.
Temuan visual APO-BASE-010 (screenshot mock v1.4.1): toolbar melayang menimpa
header/legend, dialog indikator portrait memotong nama, watchlist duplikat +
kolom terpotong, glyph mirip TV wajib diganti logo sendiri, judul portrait
terpotong, lingkaran A/L/% menimpa sumbu, label desktop terpotong.
Vonis gerbang tetap TERBLOKIR: K1 sebagian, install-over, sumber native/shell
snapshot, log tes, pindai biner, data live/WebSocket/probe target Gateway,
temuan UI P0 masuk backlog siklus 1.
