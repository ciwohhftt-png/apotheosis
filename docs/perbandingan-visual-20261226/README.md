# Perbandingan visual per potongan — Tahap 2, 2026-12-26 (perintah Leo 18:10, bertahap 18:12 WIB)

Metode: Apotheosis mock Playwright HP portrait 412x915 DPR2, seed EMA
20/50/200 + RSI 14, bahasa Indonesia (`full-*-before.png` /
`full-*-after2.png`, metrik `metrics-before.json` /
`metrics-after2.json`, tanpa error console). Acuan: screenshot Leo
720x1600 (`Screenshot_20261211_171829.jpg`,
`Screenshot_20261225_184928.jpg`, `Screenshot_20261225_184937.jpg`
di media library lokal; potongan acuan hanya di dokumen internal
ini, belum push, jangan salin aset TradingView/Pravex ke repo
publik) dinormalkan x412/720 ke px CSS, + spec tertulis
`docs/spec-tradingview-mendalam-20261226.md`. Sandingan:
`sandingan-01..10-*-before.png` dan `*-after2.png` (acuan/spec
kiri, Apotheosis kanan). Ini bukti mock, BUKAN HP asli/live; tidak
ada potongan yang diklaim sama/final — Leo menilai di HP.

## Tabel per potongan (jujur: semua BELUM sama)

| # | Potongan | Sama? | Beda terukur (acuan -> Apotheosis before -> after2) |
|---|---|---|---|
| 1 | Header | Belum | Judul acuan ~16px/400 satu bobot, avatar koin 19,5, ikon ≈ lingkaran, tombol 35x35 radius~6 outline bg hitam ikon17. Ours 15,5/600 -> 15,5/500 (16/15 terbukti ellipsis di 412px), avatar huruf 20, badge BY, tanpa ≈, tombol 34x34 radius8->7 kaca rgba(32,32,36,.62)->(24,24,27,.58) blur18 ikon20->18, sub "BTC Kontrak Perpetual" vs acuan "EVAAUSDT Perpetual Contract" |
| 2 | Legend | Belum | Acuan ~14,3px pitch baris 22,9 abu, 1 baris/indikator tanpa nilai, mata-coret tepat sesudah nama (x~132), tombol lipat 35x27 radius6 outline di BAWAH daftar. Ours 13px pitch26-27 -> 14px pitch23, EMA pecah 3 baris + nilai, 3 aksi (mata/gear/sampah) x194-264 -> x152-222, lipat 34x28 radius7 kaca di ATAS + angka "2", warna #9598a1 |
| 3 | Rail gambar | Belum (tahap 5) | Acuan x290-319 lebar30, atas127 tinggi523, radius~4, bg #131313 opak, 16 ikon pitch43,5 ikon~19,5 garis tipis. Ours x306-350 lebar44 (target sentuh 44), atas128 tinggi531, radius16 kaca blur22, 10 ikon+magnet pitch46 ikon20 putih88% garis lebih tebal, urutan alat beda (Fib ext/Segitiga/Long/Short di urutan atas) |
| 4 | Toolbar bawah | Belum, dekat | Acuan tinggi~40, simbol/TF ~14,5/600+14, ikon~19 pitch~45, roda simbol/TF terlihat di atas-bawah baris. Ours tinggi44, chip13,5 -> 14,5/600, alat 38,4x44 pitch38,4 ikon20, pensil biru muda -> putih, roda terpotong rapi (tidak terlihat) |
| 5 | Nav | Belum, paling dekat | Acuan tinggi51 ikon24 label11, aktif putih pill abu radius10, Profil avatar+titik merah. Ours tinggi52 ikon24 label11, aktif biru #2962ff -> putih pill fg14% radius10 (after2), glyph Jelajahi/Komunitas beda, avatar V biru terang tanpa titik |
| 6 | Sumbu harga/pil | Belum (canvas JS) | Acuan strip ~83px label ~14,3 rata kanan, pil bertumpuk lebar~63 tinggi20 radius4 (biru/putih/abu), pil terakhir 2 baris harga+jam. Ours sumbu60 label11, pil biru harga+hitung mundur lebar~60 radius kecil canvas, pil RSI ungu 35,66; grid garis penuh tipis vs acuan tanpa grid terlihat |
| 7 | Dialog pengaturan | Belum (tahap 6) | Spec 750x635 radius16 sidebar200 7 tab (termasuk Alerts on drawings), footer Template/Cancel/Ok. Ours sheet HP 412x760 radius24 atas saja + grabber, sidebar ikon ~86, 6 tab (Simbol/Baris status/Skala/Kanvas/Trading/Peristiwa), baris besar, footer Bawaan/Batal/Ok, kaca blur28 |
| 8 | Dialog indikator | Belum (tahap 6) | Spec 840x645 pencarian+tab kategori, klik baris langsung pasang dialog tetap terbuka. Ours sheet 412x760, sidebar kategori ~118, pencarian pill radius999 garis fokus biru, baris hasil 44-66px (nama panjang wrap 2 baris) font besar |
| 9 | Toolbar objek terpilih | Belum (tahap 5) | Spec bar PUTIH 440x40 radius8: gagang/Templates/warna garis+teks/ketebalan1-4/gaya/isi/Settings/Add alert/Lock/Remove/More, handle lingkaran putih border biru 10px. Ours bar hitam kaca 286x48 radius20 blur22, 7 kontrol (gear/warna/2px/gaya/lock/clone/sampah), handle lingkaran biru kosong, toast petunjuk menutupi legend saat memilih |
| 10 | Menu timeframe | Belum | Spec popover 315x640 chip66x30. Ours sheet 412x760 radius24, chip ~89x44 radius12 + bintang oranye + titik favorit, judul "Interval", teks "+ Add custom timeframe" belum terjemah |

## Diff diperbaiki putaran ini (HANYA tahap 3 permukaan utama, CSS)

`reverse-ui.css` www (`app/src/main/assets/www/`) + `web/static/`
identik byte-per-byte, md5 e683ed0c -> ef9a9b10. JS/file tes tidak
disentuh; rail/dialog/toolbar objek (tahap 5-6) tidak disentuh.

1. Material chrome lebih gelap menyatu plot hitam acuan, tetap kaca
   iPhone: `--apo-glass` rgba(32,32,36,.62)->(24,24,27,.58),
   `--apo-glass-strong` (28,28,32,.78)->(18,18,20,.82) blur tetap.
2. Header: judul bobot 600->500, sub putih88% (sebelum #d1d4dc),
   tombol radius8->7 ikon20->18. Ukuran font dipertahankan
   15,5/14,5: percobaan 16/15 membuat judul ellipsis
   "BTCUSDT... · BTC Kontrak Perpetual..." (terbukti render, dibatalkan).
3. Legend: 13px/pitch26-27 -> 14px/pitch23 (acuan 14,3/22,9),
   tinggi legend 110->98, aksi mata/gear/sampah 42px lebih kiri
   (x194-264 -> x152-222; kolom tetap selebar legend, regresi N2
   tidak kembali), lipat radius8->7.
4. Toolbar bawah: chip simbol/TF 13,5->14,5px, alat aktif
   biru muda -> putih seperti acuan.
5. Nav aktif: biru #2962ff -> putih, pill aksen17% -> fg14%
   radius10 tetap (strata lama `html nav.bottom .nav.on` sempat
   menang, dipaksa !important dan terverifikasi metrik putih).

Render ulang + sandingan after2 untuk 10 potongan; tanpa error
console. Tes: `TEST_ONLY=base` HP 132 ok 0 gagal,
`TEST_ONLY=f5` laptop 125 ok 0 gagal, exit 0 keduanya.

## Sisa diff terbesar (urutan, untuk tahap berikutnya)

1. Rail lebar44/radius16/kaca vs acuan30/radius~4/opak + urutan
   alat + ikon garis tipis (tahap 5; tradeoff target sentuh 44).
2. Legend EMA 1 baris tanpa nilai + mata sesudah nama + lipat di
   bawah (struktur DOM JS, tahap 6).
3. Sumbu harga 60/label11 + pil canvas + grid (JS chart).
4. Toolbar objek hitam286x48 vs spec putih440x40 + handle (tahap 5).
5. Dialog pengaturan/indikator sheet vs spec + tab Alerts (tahap 6).
6. Header format judul/ikon ≈/avatar koin (JS header).
7. Menu timeframe sheet/chip besar vs popover315/chip66x30.
8. Toolbar bawah pitch alat 38,4 vs acuan~45 (memperlebar memotong
   simbol/TF di 412px).

Belum push GitHub, secrets tidak disentuh, belum terbukti di HP
asli Leo — jangan klaim sama/final.

## After Tahap 5 — alat gambar + pengaturan objek (2026-12-26 malam)

Mock Playwright HP 412x915 DPR2, seed trend+rect+fib, tanpa pageerror.
Bukti: `full-selbar-after-tahap5.png`, `full-selpop-warna-after-tahap5.png`,
`full-flyout-rail-after-tahap5.png`, `full-flyout-magnet-after-tahap5.png`,
`full-rect8handle-after-tahap5.png`, `full-dialog-objek-after-tahap5.png`,
`full-menu-gambar-after-tahap5.png`, sandingan
`sandingan-03-rail-after-tahap5.png`, `sandingan-09-selbar-after-tahap5.png`.
Probe khusus 13/13 PASS. BUKAN HP asli/live, belum sama/final.

| Potongan | Before (after2) | After tahap 5 terukur | Sisa beda jujur |
|---|---|---|---|
| Rail | lebar44 r16 kaca, 10 ikon terlihat+magnet pitch46, urutan beda, tanpa flyout | lebar44 (sentuh 44 dipertahankan) r16 kaca, ikon garis 1,7 + penanda flyout sudut, tekan lama = flyout kelompok spec 300px r16 baris44 judul uppercase (Trend lines 17 alat terbukti), magnet tekan lama = Weak/Strong/Snap to indicators/Off + Keep drawing | Acuan lebar30 r~4 opak #131313 16 ikon pitch43,5 tetap tidak dikejar (tradeoff sentuh 44 + tema iPhone); urutan rail datar tetap urutan acuan HP, kelompok spec hanya di flyout |
| Gambar | handle lingkaran biru kosong, rect 4 handle, pil harga saja | handle putih border biru Ø10 spec, rect 8 handle (sudut+tepi, seret tepi satu sumbu, offset pegangan dipertahankan), pil harga sumbu + pil tanggal sumbu waktu, Fib level/pita/label rasio(harga) tetap | Pratinjau ikut jari sudah ada sebelumnya; label Fib posisi/font belum bisa diatur per level |
| Toolbar objek | bar hitam kaca 286x48 r20, 7 kontrol, tanpa templates/alert/more | bar kaca 290x101 r24 dekat objek (2 baris wrap, sentuh 44): gagang seret/Templates/warna garis/warna teks/ketebalan popover 1-4/gaya popover/isian/Settings/Add alert/Lock/Remove/More; popover warna 300px grid 16 swatch + slider opasitas checkerboard; templates simpan/terapkan/hapus lokal | Spec bar putih 440x40 r8 satu baris tidak dikejar di HP (tema iPhone gelap + sentuh 44); Clone pindah ke More |
| Dialog objek | Style/Text/Coordinates/Visibility pratinjau langsung, tanpa Cancel, tab selalu Style | footer Template/Cancel/Ok, Cancel/X/backdrop mengembalikan snapshot persis (terbukti), tab diingat antar buka/objek (terbukti Coordinates), Style +Extend L/R/Both +label harga, Text +Bold/Italic/Background +warna teks terpisah | Style Fib daftar 18 level, stats/angle trendline, alignment teks, Visibility rentang min-max per satuan belum ada (masih per timeframe) |
| Menu gambar | lock/hide/remove tanpa hitungan, remove konfirmasi, tanpa keep/hide-all | terhitung Lock all (n)/Unlock (n)/Hide-Show all (n)/Remove all (n) tanpa konfirmasi bisa undo, Keep drawing toggle | Lock/hide gabungan drawings+indicators+both spec belum ada |

Tes: draw 275/0, base HP 132/0, f9 32/0, magnet satu sesi PASS,
typecheck bersih, www rebuild backup dulu + sinkron 4/4
(reverse-ui.css md5 64ffa857). Satu ekspektasi f9 diperbarui ke alur
popover spec (substansi sama). Belum push, secrets tidak disentuh.

## After Tahap 6 — pengaturan chart + indikator (2026-12-26 malam)

Mock Playwright HP 412x915 DPR2 + laptop 1440x900, seed EMA
20/50/200 + RSI 14, tanpa pageerror. Bukti:
`full-legend-after-tahap6.png`, `full-legend-hide-after-tahap6.png`,
`full-pengaturan-after-tahap6.png`,
`full-pengaturan-alerts-after-tahap6.png`,
`full-indikator-after-tahap6.png`, `full-rsi-inputs-after-tahap6.png`,
`full-pengaturan-laptop-after-tahap6.png`,
`full-indikator-laptop-after-tahap6.png`, sandingan
`sandingan-02-legend-after-tahap6.png`,
`sandingan-07-dialog-pengaturan-after-tahap6.png`,
`sandingan-08-dialog-indikator-after-tahap6.png` (before tahap2 kiri,
after tahap6 kanan). Probe khusus 24/24 PASS dua kali. BUKAN HP
asli/live, belum sama/final.

| Potongan | Before (after2) | After tahap 6 terukur | Sisa beda jujur |
|---|---|---|---|
| Dialog pengaturan | sheet 412x760 r24, sidebar ikon ~86, 6 tab, footer Bawaan/Batal/Ok | HP sheet 412x760 r24 kaca+grabber, sidebar 92 target 54, 7 tab Symbol/Status line/Scales and lines/Canvas/Trading/Alerts on drawings/Events, footer Template (simpan/terapkan/hapus/Defaults lokal nyata)/Cancel/Ok pratinjau langsung snapshot; laptop 750x635 sidebar 200 r16 | Spec sidebar laptop 200 tercapai; HP sidebar ikon+label bukan 200 (ruang HP); session/min-tick terpisah, bid-ask/pre-post, apply-to-all, sound/instant trading tidak ditampilkan (backend tidak ada) |
| Tab Alerts | tidak ada | daftar alert backend nyata + Add alert simbol ini + Delete, catatan alert harga titik tidak mengikuti garis miring | Alert geometri garis (mengikuti trendline bergerak) belum ada |
| Dialog indikator | sheet 412x760, sidebar ~118, baris 44-66 wrap font besar | baris 44 satu baris ellipsis nama+desc, bintang/gear/hapus target 44, sidebar HP 112 kategori 44, klik pasang dialog tetap terbuka (terbukti MACD pane 2->3); laptop 840x645 | Kategori spec tab atas vs sidebar kiri dipertahankan (model existing); strategi/metrics tidak ada |
| Legend indikator | EMA pecah 3 baris + nilai, aksi mata/gear/sampah absolut kanan x152-222 | 1 baris/indikator pitch 23, mata/gear/hapus/more tepat sesudah nama (eye x61 sesudah nama x10-58), EMA 20/50/200 nilai lengkap satu baris, menu More nyata, mata mati = pane kosong tetap + legend abu, hapus bisa Undo | Acuan tanpa nilai + mata saja sesudah nama; ours nilai tetap tampil (pref indVal bisa dimatikan) + 4 aksi; target aksi efektif ~36x26 (pitch baris 23 membatasi, bukan 44) |
| RSI | length saja, source/bands teks mati | Inputs length/source 7 pilihan/smoothing MA SMA-EMA-RMA-WMA 14/BB stddev 2; Style warna RSI+MA kuning/show MA/BB/fill/band 70-50-30; pane MA+BB+fill nyata | Timeframe lain (wait closes) belum ada; precision/status-line per indikator belum ada (global saja) |

Tes: base HP 132/0, f5 125/0, f13 13/0, f11 17/0 — masing-masing
dua kali hijau; typecheck bersih; www rebuild backup dulu sinkron
4/4 (reverse-ui.css md5 042102d2). f11 sempat timeout karena
aria-label selbar "More" ambigu dengan tombol More HP (tahap 5),
diperbaiki jadi "More drawing actions" di kode, bukan tes. f16
14 ok 1 gagal pre-existing: ekspektasi versi 0.7.0 basi sejak
VERSION naik 1.6.0, tidak diubah di tahap ini. Belum push GitHub,
secrets tidak disentuh, belum terbukti HP asli Leo.
