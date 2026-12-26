# Apotheosis

Aplikasi Android analisis teknikal chart crypto satu chart, kode/nama/logo sendiri, khusus cryptocurrency, tanpa order sungguhan dan tanpa API key pribadi.

Status: v1.9.0 (versionCode 26) — rombakan di atas TradeCanvas (MIT, lihat
THIRD_PARTY_NOTICES.md + menu Tentang & Lisensi di aplikasi). Sumber chart di
web-tradecanvas/src, build `cd web-tradecanvas && npm install && npm run build`
menghasilkan app/src/main/assets/www/ + web/static/ yang sinkron persis.
Backup 1.8.0 aman di luar repo. Belum rilis final dan belum terbukti di HP
asli untuk versi ini — Leo menilai di HP; bukti tes/screenshot di
docs/prototipe-tradecanvas-20261227/ dan PROGRESS-LEO.md.

Folder web/ (sumber lama 1.8.0) dan tools/ jangan dihapus tanpa audit;
web/static sekarang hasil build TradeCanvas, bukan lagi statik lama.
