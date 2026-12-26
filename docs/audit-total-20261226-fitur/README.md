# Audit Total Fitur Apotheosis 1.7.0 — 26 Des 2026 (malam)

Audit saja, **tidak ada kode diubah, tidak push, tidak sentuh secrets**.
Skill dibaca: `serba-bisa`, `apk-developer`, `verification-before-completion`.

## Metode & permukaan

- **Utama (sesuai arahan Leo 21:15 WIB):** web review `http://127.0.0.1:8765/`
  (www sama persis isi APK 1.7.0 + proxy `/x/`; OKX/Bitget live 200,
  Binance 451 / Bybit 403 geo-block komputer ini) — Playwright Chromium,
  viewport HP 412×915, sentuh, Asia/Jakarta, bahasa Indonesia.
- **Pendamping:** mock lokal `web/test/mock.mjs` (data Bybit/Bitget palsu)
  untuk simbol/timeframe/jenis chart/indikator awal.
- Dipakai sebagai pemakai asli: tap/seret sungguhan (touchscreen + CDP touch),
  bukan panggil fungsi internal — kecuali membaca state `__apo` untuk
  memverifikasi hasil (jumlah gambar, indikator aktif, tf/type).
- Bukti: 103 screenshot di `shots/`, log suite `e2e-*.log` di folder ini.
- Keterbatasan: [BELUM TAHU] perilaku di HP asli (WebView) untuk hal yang
  hanya bisa dibuktikan di perangkat — ditandai per item. WS live dari
  komputer ini gagal lewat proxy, jadi tick live tidak terverifikasi di sini.

## Hasil suite tes yang ada [SUDAH DICEK]

| Suite | Perintah | Hasil |
|---|---|---|
| Penuh (default) | `node test/e2e.mjs` | **1064 ok, 0 gagal** (`e2e-full.log`) |
| F13 indikator generik | `TEST_ONLY=f13` | 13 ok, 0 gagal |
| F14 replay/zoom/soak | `TEST_ONLY=f14` | 27 ok, 0 gagal |
| F15 Binance + gestur HP | `TEST_ONLY=f15` | 36 ok, 0 gagal |
| F16 audit rilis 0.7.0 | `TEST_ONLY=f16` | 15 ok, 0 gagal |

Catatan: suite default **tidak** menjalankan F13–F16 (hanya via `TEST_ONLY`),
dan semua suite hijau padahal masalah di bawah ketemu sebagai pemakai —
suite menguji lewat jalur internal/mock, bukan pengalaman HP live.
Itu sendiri temuan #48.

## Yang terbukti jalan (ringkas)

Ganti simbol (OKX/Bitget live, ETH di mock), timeframe 15m/10m, 8 jenis chart
(Line/Area/Heikin Ashi/Bars/Hollow/Baseline/Columns/Candles), tambah
RSI/MACD/EMA/BB + dialog pengaturan indikator, **57 dari 75 alat gambar**
menghasilkan gambar + teks/note/table/sticker/brush setelah retest,
toolbar objek + dialog pengaturan gambar, magnet, menu gambar, watchlist
tambah simbol, backup unduh JSON + pratinjau restore + JSON rusak ditolak
(di web), offline menampilkan pesan + data lama dipertahankan, 7 tab
pengaturan semua terbuka, Teknikal, Multi-grafik (setelah loading),
Jelajahi (setelah ±6 dtk), tema terang, undo/redo gambar biasa.

---

# Daftar masalah (bernomor, tingkat parah)

Parah: **KRITIS** = data hilang / app tidak bisa dipakai ·
**TINGGI** = fitur utama rusak/menyesatkan · **SEDANG** = mengganggu ·
**RENDAH** = poles/konsistensi.

## KRITIS

### 1. [KRITIS] Boot default = chart hitam total, tanpa error/retry/fallback
Repro: buka app segar (default BTCUSDT.P Bybit). Di permukaan review Bybit
403 → chart **hitam kosong**, tidak ada banner error untuk simbol utama,
tidak ada tombol coba lagi, tidak ada fallback otomatis ke OKX/Bitget yang
hidup. Satu-satunya pesan: toast mentah Inggris
`BINANCE symbol list unavailable: HTTP 451 {"code":0,"msg":...}`.
Pemakai awam mengira app rusak total. Bukti: `shots/30-live-boot.png`.
Di HP Leo, bursa mana pun yang gagal (geo/jaringan) akan memberi layar sama.

### 2. [KRITIS] "Hapus semua gambar" sekali tap langsung menghapus semua, tanpa konfirmasi, dan TIDAK bisa di-undo
Repro: gambar 57 objek → scroll rail ke bawah → tap ikon "Hapus semua
gambar". Semua hilang seketika. Tap Undo: tetap 0 (terukur 57→0, undo 0→0).
Satu salah tap = seluruh analisa hilang permanen. Ikonnya berdampingan
dengan alat lain di rail scroll. Bukti: log audit4, `shots/41-all-drawings.png`
(sudah kosong), `shots/56-draw-menu.png` ("Hapus all drawings (7)").

### 3. [KRITIS] Di APK asli: unduh file, pilih file, fullscreen, unduh screenshot/backup berpotensi mati (tanpa WebChromeClient)
[SUDAH DICEK kode] `MainActivity.java` hanya memasang `WebViewClient`,
tidak ada `WebChromeClient`/`setDownloadListener`/`onShowFileChooser`.
Akibat standar Android WebView: input file backup tidak membuka pemilih,
unduhan blob (JSON backup, gambar chart) tidak tersimpan,
`requestFullscreen` tidak bekerja. UI backup sendiri mengakui:
"Bila pemilih file tidak terbuka di app Android, tempel isi JSON-nya"
(`shots/64-backup.png`). Di web review semua ini jalan — jadi hijau di
review ≠ jalan di HP. [BELUM TAHU] perlu konfirmasi HP Leo, tapi secara
kode jalurnya memang tidak ada.

### 4. [KRITIS] Mode Laptop di HP menjebak pemakai di UI mungil tak terbaca
Repro: Lainnya → Tata letak → Laptop (di layar 412px). Viewport jadi
1280×2843, semua teks ±3px, sheet Lainnya tetap menutupi, tidak ada
peringatan dan jalan pulang sulit ditemukan dalam keadaan sekecil itu.
Bukti: `shots/108-laptop-phone.png`.

## TINGGI

### 5. [TINGGI] Chip filter pencarian simbol bertumpuk total, tidak terbaca/tidak bisa di-tap akurat
Repro: tap simbol. Baris filter: "Semua Bybit Bitget Binance OKX Any Spot
Perp Semua quote USDT..." teks saling menimpa (Bybit/Bitget/Binance/OKX
menyatu), chip quote terpotong di tepi. Tap "OKX" tidak memfilter
(hasil Bitget tetap di atas). Bukti: `shots/03-symbol-search.png`,
`shots/31-live-search-okx.png`.

### 6. [TINGGI] Watchlist bawaan mayoritas "Gagal dimuat" tanpa retry/fallback
Repro: Daftar Pantau segar: BTC/ETH/SOL Bybit + BTC spot Bybit semua
"– Gagal dimuat", hanya Bitget yang hidup. Banner "Sebagian harga gagal
dimuat" tanpa tombol coba lagi / ganti bursa. Daftar bawaan didominasi
bursa yang sedang gagal. Bukti: `shots/60-watchlist.png`.

### 7. [TINGGI] Legend/status line praktis tidak ada: hanya badge angka misterius "0"/"4"
Repro: buka chart; kiri atas hanya tombol chevron + angka (jumlah
indikator?). Tap toggle legend: hanya chevron berbalik, **tidak muncul
OHLC, nama simbol, perubahan %, volume**. Padahal tab Status line punya
semua opsi itu dan pref `ohlc` bawaan true. Bukti:
`shots/01-boot.png`, `shots/02-legend-on.png`, `shots/22-ind-multi.png`
(badge "4"). [DUGAAN] legend tertutup/tergeser rail atau render di luar layar.

### 8. [TINGGI] Header simbol selalu terpotong dua-duanya
"BTCUSDT… · BTC Kontrak Perpetual…" (mock) / "BTCUSD… · BTC Kontrak
Perpetual…" (tema terang). Nama bursa hanya badge 2 huruf (BY/OK/BG)
tanpa label. Pemakai tidak bisa memastikan simbol+bursa yang aktif.
Bukti: `shots/01-boot.png`, `shots/107-light.png`.

### 9. [TINGGI] Rail alat gambar menutupi chart + sumbu harga + panel lain secara permanen
Rail 44px di kanan menimpa candle terakhir, pill harga, label pane
indikator, panel mulai Replay ("Tanggal p…wal" tertutup), dan tombol
"Selesai" Path/Polyline. 75 alat dalam satu kolom scroll tanpa label —
mencari alat = scroll buta. Bukti: `shots/32-live-okx.png`,
`shots/100-replay.png`, `shots/50-polyline-done.png`.

### 10. [TINGGI] Indikator: tidak bisa dimatikan dari sheet, tidak ada tanda aktif
Repro: Indikator → cari RSI → tap (aktif, sheet tetap terbuka, tanpa
centang/tanda apa pun di baris) → tap RSI lagi: tetap aktif, tidak toggle
off, tidak duplikat, tidak ada umpan balik. Satu-satunya jalan hapus:
kontrol legend yang tidak kelihatan (lihat #7) — di audit hanya ketemu
lewat DOM (`Settings EMA`). Bukti: `shots/11-indicators.png`,
`shots/12-ind-rsi-search.png`, `shots/20-rsi-added-sheet.png`.

### 11. [TINGGI] Alert hanya berbunyi saat app terbuka — dan formnya sulit diselesaikan
Sheet alert sendiri menulis "Alert hanya berbunyi saat app terbuka"
(tidak ada notifikasi latar di Android). Form "Alert baru" panjang,
tombol "Pasang alert" di bawah lipatan tanpa footer lengket; di otomasi
tap tidak mencapainya, pemakai harus scroll sheet yang juga bisa tertutup
geseran. [BELUM TAHU] pembuatan alert sampai tersimpan belum terverifikasi
ujung-ke-ujung di audit ini. Bukti: `shots/90-alert-new.png`,
`shots/104-alert-created.png`.

### 12. [TINGGI] Replay: alur mulai membingungkan, panel tertutup rail
Repro: Lainnya → Putar Ulang Bar → panel "Mulai dari: Pilih candle /
Pilih tanggal… / Tanggal paling awal / Candle acak" (tombol ke-3 tertutup
rail). Tap candle langsung: tidak terjadi apa-apa (harus tap "Pilih
candle" dulu, tanpa petunjuk). Bar bawah + nav tetap tampil, rail tetap
menimpa. Bukti: `shots/100-replay.png`, `shots/101-replay-picked.png`.

### 13. [TINGGI] Multi-grafik: overlay tidak bisa ditutup dengan Back/Escape, awalnya hitam
Repro: Lainnya → Multi-grafik: dua panel hitam kosong beberapa detik
(tanpa spinner), lalu chart muncul dengan warna candle berbeda dari chart
utama (hijau/merah vs putih/pink) dan pill harga terpotong tepi.
Escape/tutup sheet tidak menutup overlay (hanya tombol "Tutup" kecil) —
di Android ini berarti tombol Back HP harus diuji khusus.
Bukti: `shots/94-more-Multi-grafik.png`, `shots/94-more-Bandingkan.png`
(overlay masih menutupi sesudahnya).

### 14. [TINGGI] Bahasa campur aduk di mana-mana walau Bahasa=Indonesia
Contoh terukur: hint alat sebagian Indonesia sebagian Inggris acak
("Garis tren…" vs "Triangle: tap 3 corners"), menu gambar "Lock all
drawings (7) / Hapus all drawings", 7 tab pengaturan hampir semua Inggris
("Status line, Scales and lines, CANDLES, DATA MODIFICATION…"), toast
error Inggris mentah, pesan offline separuh Inggris, "Chart" di nav tidak
diterjemahkan, dialog gambar "Trend settings … Batal Ok".
Bukti: `shots/56-draw-menu.png`, `shots/92-settings.png`,
`shots/54-draw-settings.png`, `shots/75-offline.png`.

### 15. [TINGGI] Angka indikator presisi berlebihan & label pane bertumpuk
MACD: sumbu "400.00000000", label "-748.49303818 / -1089.95462174".
Label pane (RSI 14 / MACD 12 26 9) bertabrakan dengan logo TV dan label
tanggal. Bukti: `shots/22-ind-multi.png`.

### 16. [TINGGI] Label sumbu waktu & harga saling menimpa, label crosshair basi
Label tanggal kiri bawah selalu "Kam 24 Des '26 14:00" walau tidak ada
sentuhan (sisa crosshair), menimpa label sumbu lain ("25 Dec, 16:4…").
Pill harga terpotong tepi kanan; dua label harga berdekatan bertumpuk
(49348,9 di atas 49332,2). Bukti: `shots/32-live-okx.png`,
`shots/50-polyline-done.png`, `shots/53-trend-selected.png`.

### 17. [TINGGI] Pencarian simbol: hasil tidak relevan & tanpa harga
Cari "BTCUSDT": muncul WBTCUSDT, BGBTCUSDT, RFBTCUSDT, RGBTCUSDT;
baris hasil tidak menampilkan harga/perubahan sama sekali, jadi memilih
bursa hanya dari badge. Cari omong kosong: tidak ada pesan "tidak
ditemukan" yang jelas terverifikasi. Bukti: `shots/31-live-search-okx.png`,
`shots/06-symbol-none.png`.

### 18. [TINGGI] Jelajahi lama kosong ("Memuat…") tanpa skeleton/error
Tap Jelajahi: "Memuat…" saja; isi baru muncul ±6 detik kemudian
(kenaikan teratas Bitget/OKX). Kalau semua bursa gagal, tidak jelas
apakah akan error atau memuat selamanya. Bukti: log audit7/audit9,
`shots/106-explore.png`.

## SEDANG

### 19. [SEDANG] Toolbar objek (selbar) raksasa 2 baris menutupi chart, ikon tanpa label
290×101px di bawah chart, 13 tombol ikon saja (termasuk "Level take
profit" untuk garis tren biasa — tidak relevan). Sesudah hapus-semua,
selbar basi masih ada di DOM untuk objek yang sudah hilang.
Bukti: `shots/53-trend-selected.png`.

### 20. [SEDANG] Toast hint alat menutupi chart dan lama hilang
Setiap memilih alat, toast besar di tengah atas ("Garis tren: ketuk dua
titik, atau seret", "Magnet aktif…") menimpa candle dan sheet.
Bukti: `shots/53-trend-selected.png`, `shots/56-draw-menu.png`.

### 21. [SEDANG] Sheet Lainnya sangat panjang, item bawah sulit dicapai
±25 baris; item seperti Kalkulator/Jurnal/Cari alat di bawah lipatan —
scroll sheet rawan tertutup. Di audit, tap item bawah berulang kali
gagal mencapai sasaran. Bukti: `shots/80-more-id.png`.

### 22. [SEDANG] Pengaturan 7 tab: ikon tab tanpa label teks yang jelas, isi Inggris
Tab hanya ikon + judul Inggris; pemakai Indonesia harus menebak.
Kontrol banyak (12–32 per tab) tanpa pencarian. Tab Events/Trading
isinya sebagian penjelasan "tidak tersedia / simulasi lokal" — terasa
seperti fitur kosong. Bukti: `shots/92-settings.png`, `shots/93-set-*.png`.

### 23. [SEDANG] Timeframe: bintang favorit bawaan banyak & titik oranye tak dijelaskan
5m/15m/1h/4h/12h/1D/2D sudah berbintang emas + titik oranye kecil tanpa
legenda; teks bantuan di bawah terpotong tepi sheet. TF tak didukung
bursa (10m di Bybit mock) tetap bisa dipilih tanpa peringatan.
Bukti: `shots/07-tf-sheet.png`, `shots/08-tf-10m.png`.

### 24. [SEDANG] Komunitas = jurnal lokal, Profil = menu pengaturan (label menyesatkan)
"Komunitas: Catatan lokal di perangkat ini. Tanpa akun atau feed publik."
"Profil" membuka "Menu" tema/bahasa — tidak ada profil. Nav meniru
TradingView tapi isinya beda, membingungkan. Bukti: log audit7,
`shots/89-nav-Profil.png`.

### 25. [SEDANG] Profil/Menu: "Zona waktu" muncul dua kali, kontrol duplikat dengan Lainnya
Zoom, Volume, Tata letak, Zona waktu ada di Profil dan Lainnya dengan
label sama. Aksen warna: 6 kotak tanpa nama, satu terpotong baris.
Bukti: `shots/89-nav-Profil.png`.

### 26. [SEDANG] Offline: pesan separuh Inggris, kontras rendah, tertutup rail
"Masalah koneksi: offline — no internet connection. Showing previous
data. Retrying automatically." teks abu di atas candle, ujungnya tertutup
rail. Data lama memang dipertahankan (bagus), tapi tidak ada penanda
"data basi sejak jam…" yang jelas. Bukti: `shots/75-offline.png`.

### 27. [SEDANG] Ukur (Measure) menjadi gambar permanen
Alat Ukur menghasilkan objek tersimpan (draws 36→37) yang ikut ter-backup
dan harus dihapus manual — di acuan, ukur bersifat sementara.
Bukti: log audit4.

### 28. [SEDANG] Path/Polyline: tombol "Selesai" bertabrakan dengan rail
Pill "✓ Selesai" di kanan bawah sebagian di zona rail; tap di titik itu
mengenai rail. Polyline tidak selesai dalam 2 percobaan audit
[DUGAAN kuat penyebabnya tumpang-tindih ini; Path berhasil via tap titik
terakhir]. Bukti: `shots/50-polyline-done.png`.

### 29. [SEDANG] Sticker: tap alat tidak mengaktifkan alat, membuka picker tanpa petunjuk lanjutan
Sesudah memilih emoji harus tap chart — berhasil, tapi alurnya beda dari
semua alat lain dan tidak ada hint. Bukti: `shots/51-sticker-picker.png`.

### 30. [SEDANG] Brush tidak bekerja dengan seret mouse, hanya sentuh
Seret mouse: tidak ada gambar (tool tetap aktif); seret sentuh (CDP):
berhasil. Highlighter bekerja dua-duanya. Di mode Laptop/mouse ini rusak.
Bukti: log audit4 vs audit5, `shots/52-brush.png`.

### 31. [SEDANG] Flyout grup alat (tekan lama rail) tidak terverifikasi muncul
Tekan lama 900ms pada tombol rail: tidak ada flyout terdeteksi di DOM/
screenshot. 7 grup alat (TOOL_GROUPS) mungkin tidak terjangkau di HP,
padahal itu jalan pintas utama menemukan alat. [BELUM TAHU] perlu uji
jari asli. Bukti: `shots/57-rail-longpress.png`.

### 32. [SEDANG] Dialog teks anotasi: tombol "Selesai", tapi hint toast tetap menutupi
Dialog Teks/Note/Table berfungsi, namun toast hint alat tetap tampil di
atas dialog dan chart ter-blur berat. Tabel menuntut format
`sel|sel;baris` tanpa contoh visual. Bukti: `shots/40-dialog-Teks.png`.

### 33. [SEDANG] Backup tersembunyi jauh & istilah teknis
Backup hanya di Daftar Pantau → Menu daftar → Backup & restore; tidak ada
di Profil/Lainnya. Teks panjang teknis (webhook, snapshot pra-restore)
untuk pemakai awam; "Choose File / No file chosen" Inggris bawaan browser.
Bukti: `shots/64-backup.png`.

### 34. [SEDANG] Watchlist: tambah simbol alurnya dua lapis & harga gagal tidak bisa di-refresh per baris
"Tambah Simbol" membuka pencarian yang sama dengan chip bertumpuk (#5);
baris gagal tidak punya tombol muat ulang. Bukti: `shots/95-watch-add.png`,
`shots/60-watchlist.png`.

### 35. [SEDANG] Teknikal: label campur & angka mentah
"Oscillators Neutral / Summary Beli / Moving averages Beli", nilai
"RSI 14 50.38719". Bukti: log audit8, `shots/94-more-Teknikal.png`.

### 36. [SEDANG] Tema terang: header makin terpotong, bar bawah gradasi abu tak konsisten
Bukti: `shots/107-light.png`.

### 37. [SEDANG] Logo atribusi "TV" besar di pojok chart menimpa label
Logo TradingView ±35px di kiri bawah, bertabrakan dengan label tanggal/
pane. (Atribusi wajib lisensi, tapi ukuran/posisi mengganggu.)
Bukti: hampir semua screenshot chart.

### 38. [SEDANG] Tombol unduh & fullscreen di header tanpa label, fungsi meragukan di APK
Dua ikon kanan atas (unduh, fullscreen) + duplikatnya di toolbar bawah;
di WebView keduanya berpotensi mati (#3) — tombol mati = keluhan klasik.
Bukti: `shots/01-boot.png`.

### 39. [SEDANG] Undo/redo toolbar bawah selalu tampak aktif
Ikon undo/redo tidak pernah terlihat nonaktif walau tidak ada riwayat
(termasuk sesudah hapus-semua yang memang tidak bisa di-undo, #2).
Bukti: `shots/41-all-drawings.png`.

### 40. [SEDANG] Zoom hanya lewat Lainnya, tanpa petunjuk gestur/menu zoom di chart
Baris Zoom −/100%/+ di Lainnya; tidak ada menu zoom saat tap sumbu/
long-press yang terverifikasi. [BELUM TAHU] gestur cubit tidak diuji
di audit ini (suite F14 hijau untuk zoom). Bukti: `shots/80-more-id.png`.

## RENDAH

### 41. [RENDAH] Badge bursa 2 huruf (BY/OK/BG) tanpa nama penuh di header.
### 42. [RENDAH] Avatar koin hanya huruf pertama (B/E/S) — semua BTC/Bitget/Binance sama "B".
### 43. [RENDAH] Ikon magnet di rail tidak menyerupai magnet; sudut segitiga kecil tiap alat tak dijelaskan.
### 44. [RENDAH] Sheet indikator: sidebar kategori memakan 1/3 lebar, deskripsi terpotong ("Average true range, Wilder smoot…").
### 45. [RENDAH] "Putar Ulang Bar", "Tipe grafik", "Daftar objek" — terjemahan kaku/tidak lazim.
### 46. [RENDAH] Harga watchlist format Indonesia (49.328,7) vs sumbu chart format Inggris (49328.0) tidak konsisten.
### 47. [RENDAH] Toast "Added to chart: Bollinger Bands" Inggris walau UI Indonesia (mock); di live perlu cek ulang.
### 48. [RENDAH→proses] Suite hijau 1064+91 cek tapi melewatkan hampir semua masalah di atas: tidak ada tes boot-bursa-gagal, hapus-semua-undo, chip filter, legend tampil, WebChromeClient, dan F13–F16 tidak jalan di suite default.

---

## Belum terverifikasi (jangan dianggap lulus)

- Tick live WebSocket (proxy komputer ini memblokir), alert sampai
  tersimpan & berbunyi, cubit-zoom & pan inersia jari asli, flyout
  tekan-lama, tombol Back Android di tiap overlay/sheet, unduh/pilih
  file & fullscreen di APK asli, performa setelah pemakaian lama,
  landscape, layar kecil (<360px).
- Item More di bawah lipatan (Bandingkan, Daftar objek, Kalkulator,
  Jurnal, Cari alat) belum terverifikasi satu-satu karena overlay
  Multi-grafik menghalangi otomasi — bukan bukti rusak, tapi juga
  bukan bukti jalan.

## Kesimpulan audit

Mesinnya (chart, gambar 57+ alat, indikator, backup web, 7 tab) pada
dasarnya jalan. Yang membuat Leo merasa "banyak masalah fitur" [DUGAAN]
adalah lapisan pengalaman: boot bisa hitam total tanpa penjelasan,
filter pencarian bertumpuk, legend hilang, header terpotong, rail
menutupi chart, hapus-semua tanpa ampun, bahasa campur, dan beberapa
tombol yang di APK asli jalurnya tidak ada. Perbaiki #1–#10 dulu sebelum
menambah fitur apa pun.
