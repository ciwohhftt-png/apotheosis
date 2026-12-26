# Manifest zip sumber Apotheosis — 2026-12-26

Status: PERSIAPAN saja. Zip final belum dibuat (menunggu final + perintah Leo); dokumen ini daftar persis file yang akan masuk.
Versi sumber: 1.6.0 / versionCode 23 (di atas baseline Leo v1.5.0 / versionCode 22, bisa install-over bila tanda tangan sama).

## Ringkasan

| Kategori | File | Ukuran |
|---|---:|---:|
| .github/ | 1 | 0 KiB |
| app/ (Android + www hasil build) | 20 | 925 KiB |
| docs/ (teks/spec/audit) | 19 | 114 KiB |
| root proyek | 20 | 47 KiB |
| tests-tim-v40/ | 5 | 14 KiB |
| tools/ | 7 | 24 KiB |
| web/ (src + static + test + konfigurasi) | 57 | 1347 KiB |
| **Total inti** | **129** | **2530805 byte (2.41 MiB)** |

Perkiraan ukuran zip inti: ±0.72 MiB (jumlah kompresi zlib-9 per file 753822 byte, belum termasuk overhead header zip ±129 file; perkiraan, bukan zip sungguhan).
Dokumen manifest ini sendiri (`docs/zip-manifest-20261226.md`) ikut masuk zip final dan menambah 1 file teks kecil di atas hitungan saat dibuat.

## Yang TIDAK masuk (wajib)

- Keystore/kredensial apa pun: `*.keystore`, `*.jks`, `keystore.properties`, `*.pem`, `*.key`, `.env*`, folder `private/` — termasuk `app/debug.keystore` (2.666 byte, satu-satunya nama mirip kredensial yang ditemukan pemindaian nama file; debug lokal perlu keystore debug sendiri, rilis tidak memakainya).
- `web/node_modules/`, `web/test-out/`, `.git/`, `.gradle/`, `app/build/`, `*.apk`, `*.zip`, `.DS_Store`.
- Bukti visual bulk `docs/render-*/`, `docs/*-shots/`, `docs/bukti-tim/`, `docs/pravex-audit/`, `docs/referensi/` (opsional zip terpisah bila Leo mau).
- Total dikecualikan dari pemindaian: 1637 file, 114.89 MiB (didominasi bukti visual; node_modules/test-out tidak dihitung).

Catatan `tools/pack.sh`: versi lama TIDAK mengecualikan keystore/APK dan memasukkan seluruh bukti visual; sudah diperbaiki eksklusinya mengikuti manifest ini (2026-12-26), tetapi tetap jangan dijalankan sebelum final/perintah Leo.

## APK rilis (BLOCKED, bukan bagian zip sumber)

APK rilis tetap menunggu Leo: pasang 4 secrets Actions (`APO_KEYSTORE_BASE64`, `APO_KEYSTORE_PASSWORD`, `APO_KEY_ALIAS`, `APO_KEY_PASSWORD`) + buat `.github/workflows/release.yml` mengikuti `docs/CI-RELEASE.md`, lalu push atas perintah Leo. Belum push GitHub. Nilai secrets tidak pernah ditulis di repo/zip/chat.

## Daftar file inti

### .github/ (1 file)

- `.github/workflows/apk.yml` (487 byte)

### app/ (Android + www hasil build) (20 file)

- `app/build.gradle` (2680 byte)
- `app/src/main/AndroidManifest.xml` (1326 byte)
- `app/src/main/assets/www/app.js` (611909 byte)
- `app/src/main/assets/www/app.js.LEGAL.txt` (2881 byte)
- `app/src/main/assets/www/dock.css` (40205 byte)
- `app/src/main/assets/www/index.html` (498 byte)
- `app/src/main/assets/www/licenses/lightweight-charts-LICENSE.txt` (11347 byte)
- `app/src/main/assets/www/licenses/lucide-LICENSE.txt` (3208 byte)
- `app/src/main/assets/www/licenses/mp4-muxer-LICENSE.txt` (1065 byte)
- `app/src/main/assets/www/reverse-ui.css` (18059 byte)
- `app/src/main/assets/www/style.css` (215601 byte)
- `app/src/main/java/id/apotheosis/app/Gateway.java` (15356 byte)
- `app/src/main/java/id/apotheosis/app/MainActivity.java` (17648 byte)
- `app/src/main/java/id/apotheosis/app/ShotProvider.java` (3028 byte)
- `app/src/main/res/drawable/ic_launcher_foreground.xml` (737 byte)
- `app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` (341 byte)
- `app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml` (341 byte)
- `app/src/main/res/values/colors.xml` (123 byte)
- `app/src/main/res/values/strings.xml` (73 byte)
- `app/src/main/res/values/styles.xml` (491 byte)

### docs/ (teks/spec/audit) (19 file)

- `docs/CI-RELEASE.md` (3402 byte)
- `docs/KEBERSIHAN-REPO.md` (594 byte)
- `docs/QA-CHECKLIST.md` (10281 byte)
- `docs/RENCANA-UI.md` (13250 byte)
- `docs/apk-readiness-20261226.md` (9828 byte)
- `docs/audit-v141-baseline.md` (9072 byte)
- `docs/bukti-gerbang-baseline.md` (16358 byte)
- `docs/data-audit-internal-20261226.md` (9276 byte)
- `docs/data-design-vol-backup-20261226.md` (12366 byte)
- `docs/live-probe-20261226.md` (5238 byte)
- `docs/qa-internal-20261226.md` (7432 byte)
- `docs/reverse-ui/INTERACTION-MAPPING.md` (1924 byte)
- `docs/reverse-ui/PHASE4-AUDIT.md` (446 byte)
- `docs/reverse-ui/README.md` (332 byte)
- `docs/status-tim-v40/README.md` (269 byte)
- `docs/status-tim-v40/SHA256SUMS.txt` (394 byte)
- `docs/status-tim-v40/patch_d4_d1.py` (12138 byte)
- `docs/ui-spec-hp-acuan.md` (2826 byte)
- `docs/ui-spec-pravex.md` (1290 byte)

### root proyek (20 file)

- `.gitignore` (263 byte)
- `ATURAN-TIM.md` (1246 byte)
- `CAPABILITY_AUDIT.md` (1052 byte)
- `DRAWING_STABILIZATION_REPORT.md` (5722 byte)
- `ENGINEERING_FIX_REPORT.md` (1377 byte)
- `ENGINEERING_IMPROVEMENT_PLAN.md` (561 byte)
- `ENVIRONMENT.md` (975 byte)
- `FINAL_REPORT.md` (793 byte)
- `HANDOFF.md` (124 byte)
- `INTEGRATION.md` (124 byte)
- `MULAI.md` (124 byte)
- `NOTES.md` (124 byte)
- `PRAVEX_REUSE_AUDIT.md` (760 byte)
- `PROGRESS-LEO.md` (33171 byte)
- `PROMPT.md` (124 byte)
- `README.md` (642 byte)
- `TUGAS.md` (124 byte)
- `build.gradle` (69 byte)
- `gradle.properties` (110 byte)
- `settings.gradle` (209 byte)

### tests-tim-v40/ (5 file)

- `tests-tim-v40/check-d4d1.js` (7854 byte)
- `tests-tim-v40/check-layout.js` (1358 byte)
- `tests-tim-v40/check-sheet.js` (843 byte)
- `tests-tim-v40/check-tools.js` (1206 byte)
- `tests-tim-v40/harness.js` (3497 byte)

### tools/ (7 file)

- `tools/build-apk.sh` (3842 byte)
- `tools/check-android.sh` (1443 byte)
- `tools/gateway-test/GatewayTest.java` (17300 byte)
- `tools/h28.py` (459 byte)
- `tools/handoff.py` (764 byte)
- `tools/hblock.py` (513 byte)
- `tools/pack.sh` (400 byte)

### web/ (src + static + test + konfigurasi) (57 file)

- `web/build.mjs` (1706 byte)
- `web/package-lock.json` (17241 byte)
- `web/package.json` (458 byte)
- `web/src/alerts.ts` (27565 byte)
- `web/src/backup.ts` (16123 byte)
- `web/src/backupui.ts` (6813 byte)
- `web/src/camera.ts` (2615 byte)
- `web/src/candle.ts` (1854 byte)
- `web/src/chart.ts` (51194 byte)
- `web/src/chartset.ts` (14153 byte)
- `web/src/compare.ts` (4853 byte)
- `web/src/draw.ts` (14720 byte)
- `web/src/drawui.ts` (61959 byte)
- `web/src/drawview.ts` (82560 byte)
- `web/src/exchanges.ts` (22646 byte)
- `web/src/feed.ts` (10985 byte)
- `web/src/guide.ts` (2445 byte)
- `web/src/i18n.ts` (20546 byte)
- `web/src/icons.ts` (9570 byte)
- `web/src/ind2.ts` (33605 byte)
- `web/src/indicators.ts` (11179 byte)
- `web/src/indview.ts` (21118 byte)
- `web/src/laptop.ts` (32963 byte)
- `web/src/lastbar.ts` (3005 byte)
- `web/src/layout.ts` (3740 byte)
- `web/src/lists.ts` (8605 byte)
- `web/src/main.ts` (87157 byte)
- `web/src/market.ts` (4156 byte)
- `web/src/multi.ts` (14636 byte)
- `web/src/net.ts` (1359 byte)
- `web/src/objtree.ts` (3669 byte)
- `web/src/position.ts` (1447 byte)
- `web/src/rangectl.ts` (3474 byte)
- `web/src/ranges.ts` (3272 byte)
- `web/src/recorder.ts` (6042 byte)
- `web/src/replay.ts` (26575 byte)
- `web/src/selbar.ts` (5036 byte)
- `web/src/shot.ts` (3814 byte)
- `web/src/store.ts` (9339 byte)
- `web/src/technicals.ts` (4707 byte)
- `web/src/tf.ts` (10466 byte)
- `web/src/types.ts` (2393 byte)
- `web/src/ui.ts` (17184 byte)
- `web/src/util.ts` (5069 byte)
- `web/src/watchui.ts` (25879 byte)
- `web/src/ws.ts` (3177 byte)
- `web/src/zoom.ts` (2284 byte)
- `web/static/dock.css` (40205 byte)
- `web/static/index.html` (498 byte)
- `web/static/reverse-ui.css` (18059 byte)
- `web/static/style.css` (215601 byte)
- `web/test/e2e.mjs` (327257 byte)
- `web/test/magnet-session.mjs` (7999 byte)
- `web/test/mock.mjs` (16441 byte)
- `web/test/shot.mjs` (3201 byte)
- `web/test/vol-backup.mjs` (24563 byte)
- `web/tsconfig.json` (332 byte)
