# Rencana Tahap 4 — Rombakan Apotheosis di atas TradeCanvas (2026-12-27)

Penulis: agen internal Verllya (coding+desain). Status: rencana tertulis
sebelum coding (writing-plans). Lingkup sesi ini: Tahap 4.1–4.3 saja, di
`~/workspace/apotheosis/tradecanvas-prototype/` (basis rombakan). Integrasi
ke `www` Apotheosis = tahap berikutnya, belum dikerjakan di sini.

Keputusan Leo yang mengikat rencana ini:
- Rail gambar ramping persis acuan HP-nya ±29px (bukan 44).
- Legend indikator TANPA nilai (nama+parameter+eye-off saja).
- Backup Apotheosis 1.8.0 aman; stack Android WebView+TypeScript+TradeCanvas
  MIT; 4 bursa Binance/Bybit/Bitget/OKX spot+perp; bahasa Indonesia; tema
  iPhone hitam; acuan HP Leo sumber kebenaran; crypto saja; tanpa order/API
  key; jangan salin aset TradingView/Pravex/Apple; jangan push GitHub;
  jangan sentuh secrets/keystore/workflow.

## Aesthetic direction (frontend-design + financial-ui-styles)

"Terminal pro gelap ala iPhone": kanvas hitam pekat, satu aksen biru,
hairline tipis, glass hanya pada permukaan melayang (rail, sheet, nav),
tanpa gradien dekoratif, tanpa kartu di dalam kartu. Warna adalah sinyal
(financial-ui-patterns): hijau/merah hanya untuk arah harga; teks harga
netral. Model/ukuran mengikuti acuan HP Leo; warna candle/tema fleksibel
pengaturan, tidak dikunci dari acuan (reference_ui_parity: pisahkan model
dari warna). Ikon digambar sendiri (SVG stroke 1.5), bukan aset acuan.

## Warna (token)

- Latar `#000`, surface melayang `rgba(28,28,30,.72)` + blur 20 (glass).
- Teks `#f5f5f7`, sekunder `#8e8e93`, hairline `rgba(255,255,255,.07)`.
- Aksen biru `#2962ff` (pill harga, chip aktif), ikon aksen `#6ea8ff`.
- Naik `#089981`, turun `#f23645` (preset bisa diganti: Putih/Pink,
  Biru/Oranye — sudah ada di sheet Lainnya).
- Status data: live hijau `#30d158`, basi oranye `#ff9f0a`, terputus merah
  `#ff453a` — selalu disertai teks Indonesia, tidak warna saja
  (ui-playbook/baseline-ui).
- Harga basi: pill sumbu diabukan `#48484a` (bukan biru) + banner teks.

## Tipografi

- Sistem: `-apple-system,"SF Pro Text",Inter,system-ui` (di WebView Android
  jatuh ke Roboto/system — [BELUM TAHU] rasa di HP Leo).
- Judul header 15px/600 satu baris ellipsis; legend 13px/500; toolbar 14px/600;
  nav 11px/500; angka selalu `tabular-nums` (financial-ui-patterns).
- Format angka id-ID (pemisah ribuan titik, desimal koma), presisi mengikuti
  besar harga; persen bertanda `+0,26%`.

## Layout HP portrait (412×915 acuan tes; safe-area dihormati)

Dari atas: header h46 satu baris (ikon koin 20 radius6 + judul
"BTCUSDT.P · Bitcoin Perpetual · OKX" + unduh + layar penuh, tanpa harga/pill)
→ banner status data (hanya saat basi/offline, di bawah header, tidak
menggeser chart lebih dari tingginya sendiri) → chart penuh (100 candle
default, right-offset 5 bar, grid horizontal putus-putus sangat tipis,
volume mati default, pill harga biru + countdown di sumbu 64px) dengan
overlay: legend kiri-atas (tanpa nilai, eye-off per baris, lipat),
rail ramping ±29px di kanan SEBELUM sumbu harga (parkir di kolom sebelum
sumbu, keputusan Leo 2026-12-26), OHLC satu baris hanya saat crosshair →
toolbar TF h44 ("BTCUSDT.P · 15m" membuka sheet chip TF Indonesia
1m/5m/15m/1j/4j/1h/1mgg + indikator/alert/replay/undo/redo/bagikan) →
nav bawah 5 item Indonesia (Daftar Pantau/Chart/Jelajahi/Alert/Lainnya).

Rail ±29px: lebar visual 29, ikon ±17, tombol setinggi ±34 (target sentuh
lebih kecil dari 44 demi persis acuan — tradeoff disadari Leo; ui-playbook
44px dikalahkan acuan, dicatat jujur). Urutan: kursor, garis tren,
horizontal, Fibonacci, persegi, teks, long/short, ukur, pemisah, magnet
siklus mati→lemah→kuat berindikator titik, semua alat, hapus terpilih.

Watchlist (sheet/panel sendiri, bukan widget): kolom Simbol | Bursa |
Terakhir | Ubah% | Vol. Vol dinormalisasi USDT-equivalent (quote volume
24j dalam USDT; bila bursa hanya memberi base volume, dikali harga terakhir
dan ditandai sebagai hitungan). Dedupe kunci simbol+bursa+tipe
(`OKX:BTCUSDT.P` ≠ `BITGET:BTCUSDT.P` ≠ `OKX:BTCUSDT`). Baris basi diberi
penanda "basi" + diredupkan; gagal total = banner + tombol "Coba lagi".

## Tahapan 1–6

### Tahap 1 — Shell HP (sesi ini)
Rail ±29 + magnet siklus, legend tanpa nilai + eye-off + lipat, header satu
baris, pill biru+countdown, toolbar TF Indonesia, nav bawah.
QA: tes Playwright fail-dulu (lebar rail 27–31 terukur, legend tanpa angka
nilai, magnet siklus 3 keadaan, header/nav/TF), screenshot 412×915,
sandingan crop per zona lawan acuan di `docs/prototipe-tradecanvas-20261227/sandingan/`.

### Tahap 2 — Adapter 4 bursa (sesi ini)
Satu `DataAdapter` router: Binance spot+perp, Bybit spot+perp, Bitget
spot+perp, OKX spot+perp (REST riwayat + WS candle + polling penjamin +
quotes + search/resolve). Binance perp & Bybit ditulis sendiri (adapter
bawaan hanya Binance spot). Keadaan live/stale/offline jujur: banner
Indonesia, harga basi diabukan, tidak ada harga karangan.
QA: tes routing/simbol fail-dulu (parse 8 kombinasi, URL endpoint benar),
bukti geo-block Binance 451/Bybit 403 dari komputer ini dicatat apa adanya,
OKX/Bitget live terukur tick bergerak. DILARANG klaim Binance/Bybit live.

### Tahap 3 — Watchlist (sesi ini)
Kolom bursa, Vol USDT-equivalent, dedupe simbol+bursa+tipe, stale marker +
retry, ketuk baris ganti simbol.
QA: tes fail-dulu (kolom Bursa+Vol tampil, duplikat kunci sama tidak dobel,
baris basi berpenanda, retry memuat ulang), screenshot watchlist.

### Tahap 4 — Alat gambar & indikator lengkap (berikutnya)
Semua alat sidebar terverifikasi satu-satu, pengaturan per objek,
katalog indikator penuh + pengaturan, label pane Indonesia.
QA: matriks alat×gestur (gambar/seret badan/seret ujung/magnet/hapus),
screenshot per kelompok alat.

### Tahap 5 — Integrasi www Apotheosis + APK (berikutnya)
Pindah prototipe ke `app/src/main/assets/www` (TypeScript), migrasi data
lama (watchlist/alert/gambar), build APK lokal/CI sesuai izin Leo.
QA: typecheck, tes penuh dua kali, ukuran APK, install-over aman.

### Tahap 6 — Uji HP asli Leo (penentu)
Leo memasang APK, menilai UI vs acuan, gestur seret garis, live 4 bursa
dari jaringannya, Replay/alert/pengaturan lama.
QA: daftar masalah dari Leo dituntaskan satu-satu; tidak ada klaim
"sama/selesai" sebelum tahap ini (verification-before-completion).

## Aturan kerja tiap tahap

- TDD: tes Playwright ditambah/diubah dulu, dibuktikan FAIL, baru implementasi.
- Cek dua kali: tes penuh dijalankan dua kali di akhir sesi.
- Aturan Jujur: klaim ditandai [SUDAH DICEK]/[DUGAAN]/[BELUM TAHU].
- Motion hanya transform/opacity, hormati prefers-reduced-motion
  (fixing-motion-performance); fokus terlihat, aria-label Indonesia
  (web-design-guidelines/baseline-ui).
- PROGRESS-LEO.md diperbarui tiap milestone dengan jam WIB.
- Tidak push GitHub, tidak sentuh secrets/keystore/workflow, tidak salin
  aset TradingView/Pravex/Apple.

## Lanjutan Tahap 4.4–4.6 (2026-12-27 01:41 WIB, sesi agen internal)
4.4 Pengaturan+indikator: sheet Pengaturan Chart Indonesia (tema latar
Hitam/Abu/Putih fleksibel, preset+warna candle kustom, grid H/V, volume,
garis harga terakhir, countdown, skala Biasa/Log/Persen, sumbu kiri,
crosshair), tersimpan localStorage; katalog indikator dari
getAvailableIndicators + nama Indonesia, parameter periode bisa diubah,
tambah/hapus undoable (undo TradeCanvas mencakup indikator), legend
eye-off + lipat DI BAWAH daftar (acuan), label pane sendiri Indonesia
(paneTitles bawaan dimatikan, overlay dari getIndicatorPanes), dialog
Pengaturan Gambar (warna/tebal/gaya/hapus; Batal mengembalikan persis).
4.5 Alert sendiri Indonesia (di atas/di bawah/memotong, daftar, aktif/
nonaktif, hapus, terpicu toast+notifikasi bila diizinkan, tersimpan) +
Cadangan JSON tanpa secrets (ekspor unduh, impor berkas/tempel, validasi
whitelist + tolak kunci rahasia, pratinjau hitungan, snapshot pra-restore
+ pulihkan snapshot) untuk watchlist+pengaturan+indikator+gambar+alert+
simbol/timeframe. Bahasa Indonesia permukaan utama diaudit tes.
4.6 Integrasi: build satu berkas (tanpa chunk module, aman WebView),
REST lewat /x/<alias> Gateway saat host apotheosis.local, bridge
ApoAndroid.saveDownload + __apoBack, salin ke app/src/main/assets/www +
web/static sinkron, versi 2.0.0/versionCode 26, atribusi MIT TradeCanvas
di Tentang + licenses/ + repo, QA penuh dua kali HP+laptop, sandingan,
code review dicatat. TIDAK push (menunggu kartu Leo), snapshot siap-push
didokumentasikan. Secrets/keystore/release.yml tidak disentuh.
