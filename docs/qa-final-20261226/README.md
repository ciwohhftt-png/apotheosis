# QA final + persiapan rilis 1.8.0 — 26 Des 2026 (malam)

Putaran audit total Tahap A/C/D/E ditutup dengan QA segar (mock Playwright,
bukan HP asli/live):

- typecheck `tsc --noEmit` exit 0.
- `web/test/tahap-a.mjs` 62 ok / 0 gagal; `tahap-c.mjs` 44/44;
  `tahap-d.mjs` 32/32; `tahap-e.mjs` 35/35; `vol-backup.mjs` 73/73.
- e2e penuh: lari pertama 1063 ok / 3 gagal (F7 All 1m: bar live masuk
  membuat n=20001 saat render screenshot jalan paralel), lari ulang bersih
  tanpa beban paralel 1066 ok / 0 gagal, dan sesudah naik versi 1.8.0/25
  lari penuh lagi 1066 ok / 0 gagal exit 0. Catatan jujur: F7 sensitif
  timing bar live; `TEST_ONLY=f16` sendirian gagal 1 cek (urutan status
  EMA beda dari lari penuh) — kerapuhan suite, bukan regresi versi.
- www dibangun ulang (`web/build.mjs` exit 0, app.js 664,1 kB), sinkron
  web/static ↔ assets/www identik 4/4 (index.html, style.css, dock.css,
  reverse-ui.css), lisensi www lengkap 3 file.
- Versi 1.7.0/versionCode 24 → 1.8.0/versionCode 25
  (`app/build.gradle`, `VERSION` web/src/main.ts, README status,
  ekspektasi versi f13+f16 di e2e dengan bukti tertulis).

Render akhir (mock, sudah dilihat): `hp/01-start.png` chart HP hitam
(rail alat di kolom sebelum sumbu harga, pil harga biru + hitung mundur,
toolbar simbol/TF bawah, nav Watchlist/Chart/Explore/Jurnal/Menu),
`hp/03-watch.png`, `hp/04-menu.png`, `laptop/01-start.png` mode laptop
terang (rail kiri, toolbar atas, watchlist kanan, bar rentang bawah).
Sanding singkat lawan acuan: model UI HP/laptop sudah searah acuan
(rail sebelum sumbu, pil biru, nav bawah, Jurnal/Menu jujur); sisa beda
yang terlihat di render ini: bahasa bawaan fresh-state Inggris
(Watchlist/Explore/Journal/Menu, UI-2), simbol toolbar bawah terpotong
"BTCUS", legend OHLC redup, watchlist laptop memuat BTCUSDT.P BYBIT
dua kali (data mock), tema laptop terang vs HP hitam (warna fleksibel
keputusan Leo). Daftar sisa audit persis ada di
`docs/tahap-e-20261226/README.md` bagian "Sisa audit yang belum
tersentuh" — belum beres semua, jangan klaim sama/final.

Belum terbukti: HP asli, live bursa dari HP, build APK rilis GitHub
Actions untuk 1.8.0. Leo yang menilai di HP.
