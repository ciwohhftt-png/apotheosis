# Engineering Fix Report
## Root cause drawing
Runtime www/app.js begin membuat cur pts=[] untuk non-brush, end hanya push titik akhir. Tap-tap jadi 2 titik, drag satu gestur jadi 1 titik < need2 sehingga trend kedua tidak tercipta; test lalu membaca items[1].pts undefined. Sumber web/src/drawui.ts begin pts=[pt], bukti source drift.
## Perbaikan terkecil
app.js: pts:[s] saat begin; end tidak push ulang pada tap pertama need>1. Tap-tap dan drag keduanya benar.
## Bukti
Repro Playwright: after1 n=1, down cur pts=1, move float, up n=2 tool null. Sebelumnya up n=1 cur tetap.
## Regression
TEST_ONLY=draw lanjut melewati pembuatan trend, tetapi masih FAIL lain: piksel titik, sentuh geser chart, selection/drag handle, undo button tidak terlihat timeout. Belum hijau, tidak diklaim hijau.
## CSS inventory
Lihat hitungan selector di laporan chat; style/dock strata duplikat, reverse-ui.css modular kecil. Migrasi besar tidak dilakukan misi ini.
## Source of truth
Runtime APK memakai app/src/main/assets/www (index.html link style+dock+reverse-ui, app.js). web/ sumber lama tidak otomatis jadi www; edit www yang dipakai aplikasi, risiko drift nyata terbukti drawing.
## Build/emulator
Build APK tidak dijalankan misi ini; adb/emulator tidak tersedia. Mock browser saja.
## Risiko
app.js minified, patch rapuh; perlu sinkronisasi sumber/build resmi sebelum perubahan besar.
