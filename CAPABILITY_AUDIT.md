# Capability Audit (2026-12-25, bukti terminal)
## Tersedia
Node24, npm10, Java21+javac, git2.43, Python3.12+Pillow10.2, curl, unzip, ffmpeg, Playwright+esbuild+tsc lokal web/node_modules, browser cloud inspeksi web, screenshot mock phone/landscape/desktop, GitHub push teks.
## Tidak tersedia
adb, Android Emulator, gradle sistem, ImageMagick convert/magick, tsc global. Uji APK emulator/perangkat tidak bisa dibuktikan di lingkungan ini.
## Arsitektur proyek
Android WebView id.apotheosis.app, www app.js minified + style.css 3311 baris + dock.css 642 baris strata override + reverse-ui.css modular 10 baris, web/ TS sumber lama, Playwright e2e mock.
## Masalah kualitas
1. CSS strata bertumpuk, selector ditebak berulang, hasil visual tidak akurat.
2. app.js minified sulit diaudit, sumber web dan www bisa drift.
3. Regression draw gagal: seret trend ke-2, TypeError pts.
4. Gateway test sandbox 57 lolos 21 gagal lingkungan localhost.
5. Push GitHub lambat, screenshot PNG tidak ikut push teks.
6. Klaim visual melebihi bukti mock, bukan HP/live.
