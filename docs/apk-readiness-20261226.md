# Kesiapan Build APK — Audit 2026-12-26 ±15:33 WIB

Audit baca-saja + verifikasi aman oleh agen internal Persiapan APK.
Tidak push GitHub. Keystore/secrets/password tidak disentuh/dibaca.
Tidak ada kode/aset Pravex/TradingView yang disalin.
Build APK **tidak dijalankan** (alasan di §3) — jadi dokumen ini bukan bukti APK jadi.

## Ringkasan PASS / FAIL / BLOCKED

| Hal | Status | Bukti |
|---|---|---|
| `web/static` lengkap + sinkron `www` | **PASS** | 4/4 md5 identik (§1) |
| Typecheck web | **PASS** | `npx tsc --noEmit` exit 0, 15:33 WIB |
| Konfigurasi versi/SDK terbaca | **PASS** | `app/build.gradle` (§2) |
| Versi siap rilis final | **FAIL** | masih `0.7.1` / versionCode 11 — wajib naik (§2) |
| Build Gradle lokal | **BLOCKED** | gradle tidak ada, tidak ada `gradlew`, SDK lokal cuma API 23 (§3) |
| Build debug via `tools/build-apk.sh` | **BLOCKED (sengaja tidak dijalankan)** | menandatangani `app/debug.keystore` + menghapus `www` di tengah kerja agen lain (§3) |
| APK rilis bertanda tangan pribadi | **BLOCKED** | menunggu 4 secrets Actions + `release.yml` dari Leo (§4) |
| Uji HP asli / emulator | **BLOCKED** | adb/emulator tidak ada; belum terbukti di HP Leo |

## 1. Script build + sinkronisasi static/www

### `web/build.mjs` — sumber risiko penghapusan `www`
- Menghapus **semua** isi `app/src/main/assets/www/` (`rmSync` per entri) **sebelum**
  esbuild jalan, lalu menulis `app.js`, menyalin `web/static/` apa adanya, dan
  menyalin lisensi dari `node_modules`.
- Konsekuensi historis: file yang hanya ada di `www` (pernah `dock.css` /
  `reverse-ui.css`) hilang permanen saat rebuild. Aturan aman: **setiap file
  statis wajib ada di `web/static/` dulu**; edit CSS hanya di `web/static/`
  (atau edit keduanya identik), jangan pernah hanya di `www`.
- Risiko sisa: kalau esbuild/`cpSync` gagal di tengah, `www` tertinggal
  kosong/sebagian sampai build berhasil diulang. Backup `www` ke `/tmp`
  sebelum build apa pun yang memanggil `npm run build`.
- Lisensi (`www/licenses/*`) hanya tersalin bila `node_modules` ada; build di
  mesin bersih tanpa `npm ci` bisa menghasilkan APK tanpa file lisensi.

### Verifikasi saat audit (15:33 WIB)
`web/static/` berisi tepat 4 file dan `www/` berisi 4 file itu + `app.js`,
`app.js.LEGAL.txt`, `licenses/` (3 file). `index.html` memuat `style.css`,
`dock.css`, `reverse-ui.css` (urutan itu). Md5 identik 4/4:

- `index.html` `c7bb6eed1c44160f9ae615b3ecc2131a`
- `style.css` `e7e5b88f4be5c2c0c20eea83002fc58b`
- `dock.css` `8b6b0e2c57024c18d63edb4dc0692d97`
- `reverse-ui.css` `18c2f0523f366d0d818c00264c3bf14e`

Jadi rebuild sekarang **tidak** akan menghapus `dock.css`/`reverse-ui.css` —
keduanya sudah di `web/static/`. (Agen lain masih bekerja paralel; md5 bisa
berubah sesudah audit ini, wajib cek ulang tepat sebelum build final.)

### `tools/build-apk.sh` — APK debug tanpa Gradle/SDK
Alur: pasang alat via `apt-get` bila kurang → unduh `android-34.jar` dari
GitHub raw (sekali, **tanpa checksum**) → `npm ci` bila perlu → `tsc --noEmit`
→ `npm run build` (menghapus `www`, lihat di atas) → `aapt2 compile/link`
dengan `--debug-mode`, versi/min/target dibaca dari `app/build.gradle` →
`javac --release 8` → `dx` (gagal bila ada lambda/method-reference) → tes JVM
Gateway dengan keystore sementara di direktori temp → zipalign →
`apksigner sign` memakai **`app/debug.keystore`** → verifikasi tanda tangan +
jumlah aset di APK sama dengan jumlah file di `app/src/main/assets`.

Risiko/catatan:
- Hasilnya APK **debug**: tanda tangannya beda dari APK rilis pribadi, jadi
  tidak bisa menimpa instalasi rilis di HP Leo (harus uninstall dulu, data
  lokal hilang). Hanya untuk uji, bukan APK final/bagikan.
- Output bawaan `/home/claude/apotheosis-v<versi>.apk` (path mesin lama);
  set `OUT=` eksplisit bila dipakai.
- Menyertakan **semua** file `assets/`; Gradle mengecualikan sisa
  `www/chart/**` + `www/chart.html` (Chart Pro lama). Saat audit tidak ada
  file chart itu, jadi keduanya sama — tapi bila sisa itu muncul lagi,
  isi APK kedua jalur bisa beda.
- `apt-get` butuh root + jaringan; `android.jar` tanpa verifikasi integritas.

### `tools/check-android.sh` — cek Android tanpa Gradle/SDK
Alur: unduh `android-34.jar` ke `/tmp` bila belum ada (tanpa checksum) →
`javac --release 17 -Xlint:all` terhadap jar itu → `aapt2 compile/link`
manifest+res → tes JVM Gateway (keystore sementara). Tidak menyentuh
keystore proyek, tidak mengubah `www`.

Keterbatasan:
- `--min-sdk-version 26 --target-sdk-version 34` **hardcode**, tidak membaca
  `app/build.gradle` — bisa drift diam-diam bila SDK di gradle berubah
  (saat audit masih cocok).
- `javac --release 17` meloloskan lambda yang akan gagal di `dx`
  (`build-apk.sh`); Gradle/D8 men-desugar, jadi cek ini tidak membuktikan
  jalur dx aman.
- Tidak memeriksa aset `www`, versi, dex, maupun tanda tangan; direktori
  temp tidak dibersihkan (tidak ada `trap`).

## 2. Versi, package, SDK (`app/build.gradle`)

- `applicationId` / `namespace`: `id.apotheosis.app`
- `versionName 0.7.1`, `versionCode 11` — **FAIL untuk rilis final**: ini versi
  lama yang sudah pernah dirilis, dan baseline sisi Jo/Kontol sudah sampai
  v1.5.0 (versionCode 22). APK versionCode 11 tidak bisa menimpa instalasi
  versionCode lebih tinggi (Android menolak downgrade). Sebelum build final
  wajib naikkan, minimal versionCode ≥ 23 dan versionName baru — angka
  pastinya keputusan koordinator/Leo, tidak diubah audit ini.
- `minSdk 26`, `targetSdk 34`, `compileSdk 34`.
- AGP `8.5.2` (root `build.gradle`), Java 17, minify/shrink sengaja mati.
- Signing rilis: dari env `APO_KEYSTORE_*` (CI secrets) atau
  `keystore.properties` lokal (di-.gitignore); tanpa kredensial
  `assembleRelease` sengaja gagal, tidak jatuh ke kunci debug — perilaku benar.
- Manifest: izin INTERNET saja, `allowBackup=false`, cleartext mati,
  provider screenshot tidak diekspor. (Dibaca sekilas, bukan audit keamanan.)

## 3. Build lokal di lingkungan ini

Terpasang: OpenJDK 21.0.13.1, `aapt2`, `zipalign`, `apksigner`,
`dalvik-exchange` (dx), `node`/`npm`, `zip`/`unzip`, `keytool`, `curl`.
Tidak ada: `gradle`, `gradlew` (repo memang tanpa wrapper), `adb`, `emulator`.
Android SDK lokal hanya `/usr/lib/android-sdk` platform **android-23**
(compileSdk proyek 34) — tidak cukup untuk Gradle. CI memakai Java 17 +
Gradle 8.9 (`gradle/actions/setup-gradle`), jalur itu yang terpercaya.

Keputusan: **build tidak dijalankan**, alasan:
1. `tools/build-apk.sh` menandatangani dengan `app/debug.keystore` —
   melanggar aturan keras audit ini (jangan sentuh keystore).
2. Script itu menjalankan `npm run build` yang menghapus `www`, sementara
   agen internal lain masih mengubah kode/CSS paralel — rebuild sekarang
   berisiko menangkap keadaan setengah jadi atau menimpa hasil mereka.
3. Butuh unduh `android-34.jar` tanpa checksum dari GitHub raw.
4. Hasilnya pun APK debug yang tidak bisa menimpa instalasi rilis Leo,
   jadi nilai buktinya kecil dibanding risikonya.

Verifikasi aman yang dijalankan: `npx tsc --noEmit` PASS (exit 0).
`check-android.sh` juga tidak dijalankan karena unduhan jar tanpa checksum;
jalankan hanya bila koordinator menerima risiko itu, atau sediakan
`ANDROID_JAR` lokal API 34 tepercaya.

## 4. Langkah aman APK final + zip

Urutan yang disarankan (belum ada yang dieksekusi audit ini):

1. **Bekukan kode**: semua agen selesai, QA independen hijau, lalu cek ulang
   md5 `web/static` ↔ `www` 4/4 tepat sebelum build. Backup `www` ke `/tmp`.
2. **Naikkan versi** di `app/build.gradle` (versionCode ≥ 23, versionName
   baru) — satu-satunya perubahan wajib yang sudah terbukti kurang.
3. **Leo pasang 4 secrets Actions sendiri** (nilai dari backup pribadinya,
   tidak lewat chat/repo): `APO_KEYSTORE_BASE64`, `APO_KEYSTORE_PASSWORD`,
   `APO_KEY_ALIAS`, `APO_KEY_PASSWORD` — detail di `docs/CI-RELEASE.md`.
   Muse tidak bisa memasang secrets/workflow untuk Leo.
4. **Leo buat `.github/workflows/release.yml`** persis blok di
   `docs/CI-RELEASE.md` (saat audit repo lokal hanya punya
   `.github/workflows/apk.yml` = build debug tiap push; `release.yml`
   belum ada). Ingat tampilan GitHub Leo bahasa Indonesia:
   Actions = Tindakan, branch `main` = utama; pandu satu-satu.
5. Push ke GitHub **hanya sesudah** langkah 1–2 dan atas perintah Leo
   (aturan sekarang: belum push). Push memicu `apk.yml` (debug) otomatis;
   rilis dijalankan manual: Tindakan → Build APK Rilis → Run workflow.
6. Unduh artifact `apotheosis-release-apk` (`app-release.apk`), verifikasi:
   `apksigner verify`, versionCode/name sesuai, isi aset `www` lengkap
   (index/style/dock/reverse-ui/app.js + lisensi), ukuran wajar.
7. **Zip final** berisi APK rilis + catatan versi/perubahan; jangan pernah
   memasukkan keystore/password/`keystore.properties` ke zip. `.gitignore`
   sudah mengecualikan `*.apk`, `*.zip`, `keystore.properties`, `*.jks`,
   `apotheosis-release.keystore` — tetap periksa isi zip manual sebelum kirim.
8. Kirim ke Leo lewat jalur yang bisa ia unduh dari HP (GitHub Tindakan /
   Google Drive), bukan lampiran chat. Leo pasang menimpa (tanpa uninstall,
   selama tanda tangan + versionCode benar) dan uji HP asli: UI vs acuan,
   seret garis, live exchange, Replay, zoom, pengaturan lama.

### Yang masih kurang / terbuka
- Kenaikan versi (langkah 2) — belum dilakukan.
- 4 secrets Actions + `release.yml` — menunggu Leo (langkah 3–4).
- Bukti HP asli/live + emulator — BLOCKED, belum ada.
- `check-android.sh` hardcode SDK + jar tanpa checksum; `build-apk.sh`
  output `/home/claude/...` + jar tanpa checksum — perbaikan kecil opsional,
  bukan penghalang rilis lewat CI.
- Keputusan Leo yang masih terbuka dari PROGRESS-LEO.md (rail, Vol, backup)
  tidak menghalangi kesiapan build, tapi menentukan isi APK final.
