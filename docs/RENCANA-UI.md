# RENCANA UI "Tahap F" — Apotheosis mirip TradingView (mode HP + mode Laptop)
Status: RENCANA SAJA (belum ada kode). Kode dikerjakan di akun/sesi berikutnya, satu item (F0..F12) = satu zip. Jangan ubah rencana awal/teknologi (TS + esbuild + Lightweight Charts 5.4 + WebView). Fitur Tahap A–D tetap, hanya ditata ulang tampilannya.

## 1. Foto referensi (`docs/referensi/`)
| File | Isi |
|---|---|
| 01-tv-laptop-mode-di-hp.jpg | TradingView web "mode laptop" dibuka di HP, landscape 1600x720. Dasar desain MODE LAPTOP. |
| 02-tv-hp-chart-posisi-long.jpg | App TradingView HP, chart EDENUSDT.P 45m + posisi long (TP1-TP3, SL). Dasar MODE HP (chart). |
| 03-tv-hp-watchlist.jpg | App TradingView HP, layar watchlist. Dasar MODE HP (watchlist). |
| 04-apotheosis-sekarang.png | Apotheosis SEKARANG di HP (BTRUSDT.P 1D Bybit, 2 rectangle zona). Bukti Tahap D jalan; titik awal perbandingan. |

## 2. Hasil bedah foto (spek yang harus ditiru; ditulis ulang sendiri, tanpa menyalin aset/kode TradingView)
### Foto 01 — laptop
- Top toolbar 1 baris: menu(hamburger) | tombol simbol | compare | TF cepat `5m 15m 1h 4h 12h D 2D` (aktif = latar abu) + dropdown | tipe chart | "Indikator" + dropdown | template/layout | "Peringatan" | "Putar ulang" | undo/redo (redup bila kosong) | ... kanan: nama layout "Utama" | cari | setelan | fullscreen | kamera(screenshot) | simpan/bagikan.
- Rail kiri vertikal (~40 px): kursor, trend line, fib, pola, teks, bentuk, emoji, penggaris(measure), zoom, magnet (menyala), lock, hide(mata), hapus. Tiap ikon = flyout kategori.
- Toolbar melayang di atas chart (ada pegangan seret ⋮⋮, ~17 ikon alat gambar).
- Legend kiri-atas: `SIMBOL · deskripsi · TF · Exchange` + tombol collapse.
- Sumbu harga: garis gambar punya TAG harga (pil hitam, teks putih, sudut membulat); harga terakhir = pil + hitung mundur tutup bar (`03:20`), garis titik-titik horizontal; SL = pil abu.
- Alat posisi long: kotak biru transparan (profit) + abu (loss), garis TP1/TP2/TP3 dengan label kiri, tag selisih biru `0,00462 (10,82%) 462` + panah.
- Format angka mengikuti locale Indonesia (koma desimal).
- Panel kanan: header "Watchlist ▾ + ···", kolom `Simbol | Terakhir | Perub%`, baris terpilih disorot, penanda bendera merah; rail ikon kanan (watchlist, alert, object tree, dst).
- Bar bawah: `1H 5H 1B 3B 6B YTD 1T 5T Semua` (= 1D 5D 1M 3M 6M YTD 1Y 5Y All), ikon "go to", jam `12:39:11 UTC+8` di kanan, gear.
### Foto 02 — HP chart
- Header: logo+simbol, pil status, tombol bagikan, tombol fullscreen; legend ciut (`v 2`).
- Toolbar gambar melayang (horizontal, bisa digeser). Posisi long: kotak biru tua + abu; tag harga putih di sumbu untuk TP1/TP2/TP3/SL; tag harga terakhir + countdown.
- Warna candle bisa kustom (naik putih-berongga, turun magenta) → butuh setelan warna candle.
- Toolbar bawah: strip pindah-simbol (simbol + TF, geser) | pensil (gambar) | ikon indikator | `•••` more | undo | redo | fullscreen | bagikan.
- Nav bawah 5 tab: Watchlist, Chart, Explore, Community, Profile.
### Foto 03 — HP watchlist
- Atas: `•••` menu, pil "Upgrade" (tengah), cari. Baris tab daftar: ikon daftar-daftar, chip daftar aktif (bendera), nama "Daftar Pantau", "+ Add list".
- Baris: avatar koin | `SIMBOL` + deskripsi | harga | selisih abs + % (hijau/merah) | tanda bendera kecil di tepi kiri. Tombol "+ Add Symbol" di bawah daftar.
### Foto 04 — Apotheosis sekarang (celah vs target)
Sudah ada: header simbol+harga, TF, tray gambar (H-line, V-line, Rect, Channel, Fib, Fib ext, Magnet, Undo, Redo, Delete, Clear), nav 3 tab. Belum ada: toolbar melayang, tag harga di sumbu + countdown, style gambar (warna/tebal/lock/clone), alat posisi long/short, bar range, mode laptop (rail kiri/panel kanan), toolbar bawah chart, daftar-daftar watchlist, setelan warna candle.

## 3. Arsitektur layout (keputusan, jangan dipikir ulang)
1. Satu codebase, dua tata letak: `html[data-layout="phone"|"laptop"]`. Modul baru `web/src/layout.ts` (resolve + terapkan + simpan `st.layout`: `'auto'|'phone'|'laptop'`, default `auto`). Komponen (ChartView, DrawController, feed, watchlist, indikator) DIPAKAI ULANG, hanya dipasang ke slot yang beda. Jangan duplikasi logika.
2. `auto`: lebar layar >= 900 CSS px -> laptop, selain itu phone. Menu > Setelan > "Layout: Auto / Phone / Laptop". Pilihan paksa "Laptop" tersedia di HP (syarat user).
3. Laptop di HP: layout dibuat lebar virtual 1280 CSS px (tinggi = 1280 x tinggi/lebar layar, contoh 1600x720 -> 1280x576) lalu diskalakan muat layar. Cara utama (A): `<meta viewport content="width=1280,user-scalable=no">` diganti dinamis oleh `layout.ts` + 1 baris Java `setUseWideViewPort(true)` di `MainActivity.createWebView()` (belakang: mode phone tetap pakai `width=device-width`, tidak berubah). Cadangan (B) kalau A bermasalah: CSS `zoom` pada `#app`. JANGAN `transform:scale` (koordinat sentuh LWC + DrawController bergeser). Spike F0 harus dites di HP asli; Playwright tidak bisa menguji WebView.
4. Orientasi: di mode laptop-di-HP tawarkan landscape lewat bridge baru `ApoAndroid.setLandscape(boolean)` (Java kecil; `Gateway` tidak disentuh). Tidak dipaksa.
5. Tema: token CSS (bagian 7) dipakai kedua mode; gelap dan terang tetap.
6. Fitur yang BELUM ada (Replay, Alerts, Compare, Community, Explore) TIDAK digambar sebagai tombol palsu. Slot disiapkan tapi disembunyikan sampai fiturnya nyata (aturan: implementasi nyata, bukan mockup).

## 4. Spek MODE HP (target = foto 02/03)
- Header chart: avatar+simbol (ketuk = cari simbol), harga + perubahan, tombol fullscreen. Legend ciut/bisa dibuka.
- Toolbar bawah chart (menggantikan tray atas): strip simbol-watchlist (geser) | pensil = buka/tutup toolbar gambar | Indikator | More | Undo | Redo | Fullscreen.
- Toolbar gambar = melayang, bisa diseret (posisi disimpan), isi = alat yang sudah ada (+ Tahap E), undo/redo/magnet/hapus. Tray `.drawbar` lama TIDAK dihapus fungsinya, hanya tampil sebagai pil melayang (DrawController tetap).
- Nav bawah: Watchlist | Chart | Menu (Explore/Community tidak dibuat; Menu menggantikan Profile).
- Watchlist HP: multi daftar (tab, "+ Add list", rename/hapus), baris seperti foto 03, avatar = huruf+warna dari hash simbol (tanpa unduh logo), bendera per baris, "+ Add Symbol". Migrasi `st.watch` lama -> daftar "Watchlist".
## 5. Spek MODE LAPTOP (target = foto 01)
CSS grid: `top` (toolbar) / `left` (rail gambar 40-46 px) / `chart` / `right` (panel 280-340 px, bisa disembunyikan + diseret lebarnya) / `rail-r` (ikon kanan) / `bottom` (range + jam + skala). Chart tetap satu ChartView.
- Top toolbar: tombol menu, simbol, TF cepat (+dropdown semua TF, interval kustom nanti), tipe chart, Indikator, undo/redo, setelan, fullscreen, screenshot, layout. Tombol yang fiturnya belum ada tidak ditampilkan.
- Rail kiri: kursor, kategori alat dengan flyout (Trend, Fib, Shapes, Annotation, Measure), magnet, lock all, hide all, hapus. Susunan kategori mengikuti NOTES.md "Referensi TradingView".
- Panel kanan: Watchlist (tabel Simbol/Terakhir/Perub%, sort, baris terpilih, klik = buka), tab lain muncul saat ada (Object Tree = daftar gambar+indikator, F10).
- Bar bawah: range `1D 5D 1M 3M 6M YTD 1Y 5Y All`, jam UTC+offset (ikut zona waktu setelan), tombol Auto/Log/% (pindah dari overlay chart).
- Mouse/keyboard: hover tooltip, kursor sesuai alat, klik kanan = menu konteks gambar (hapus/clone/lock/properti), roda = zoom (LWC), Esc, Delete, Ctrl+Z / Ctrl+Y, pintasan alat (mis. Alt+T trend, Alt+H hline, Alt+V vline, Alt+F fib), Space+seret = pan.
## 6. Komponen bersama (dipakai dua mode)
- Tag harga di sumbu untuk gambar (pil gelap/teks putih) + garis harga terakhir titik-titik + countdown tutup bar di pil harga terakhir (hitung dari `tf.ms`, tick 1 dtk).
- Style gambar: model `Drawing.style {color, width, dash, fill}` (default = warna sekarang; migrasi `apo.draw.v1`->`v2` tanpa kehilangan gambar), toolbar melayang untuk gambar terpilih (warna, tebal, garis, lock, clone, hapus). Rect zona dengan warna bebas (foto 01/02/04).
- Alat Posisi Long/Short (tanpa order): entry, SL, TP1..TP4 (jumlah TP bisa diatur, default 3), kotak profit/loss, tag harga, selisih + % + R:R, pegangan seret tiap level. Ini fitur paling terlihat di foto 01/02, jadi prioritas tinggi.
- Format angka & tanggal via `Intl` ikut locale setelan (koma desimal untuk Indonesia).
- Setelan warna candle (naik/turun, border, wick) + hollow.
- i18n EN/ID: default EN, istilah Indonesia seperti TradingView di foto (Indikator, Peringatan, Putar ulang, Daftar Pantau, Utama, 1H/5H/1B/3B/6B/1T/5T/Semua).
## 7. Token desain & pustaka
- Token CSS (`:root` + `[data-theme=light]`): bg #131722, panel #1e222d, border #2a2e39, teks #d1d4dc, redup #787b86, aksen #2962ff, naik #089981, turun #f23645, tag harga #000/#fff; radius 4/6/8; tinggi kontrol 28 (laptop) / 40 (HP); font system-ui/Roboto (bukan font TradingView).
- Ikon: Lucide (ISC, open-source) di-bundle lewat esbuild (hanya ikon dipakai) + file lisensi di `www/licenses/`; ikon lama di `ui.ts` tetap bila sudah cocok. Tidak ada ikon/aset TradingView yang disalin.
- Tanpa library UI besar (tetap TS murni). Splitter/drag ditulis sendiri (kecil).

## 8. Checklist Tahap F (1 item = satu zip; urut; centang di sini dan di HANDOFF.md)
- [x] (kode selesai sesi #25; tes HP: user sesi #32 "Ok aman lanjutkan" = dianggap lolos tanpa laporan rinci; cadangan CSS zoom dibuang karena sentuh meleset) F0 `layout.ts` + `st.layout` + setelan Layout + spike laptop-di-HP (viewport A, cadangan B) + `setUseWideViewPort(true)`. Selesai bila: HP asli bisa pindah Auto/Phone/Laptop tanpa reload rusak; sentuh gambar tetap akurat di mode laptop. Butuh build APK + tes HP sebelum lanjut F5.
- [x] F1 Token CSS + ikon Lucide + refactor `style.css` ke token (tanpa ubah perilaku).
- [x] F2 Tag harga sumbu, garis harga terakhir, countdown, format locale.
- [x] F3 Mode HP: header baru, toolbar bawah, toolbar gambar melayang (seret), nav. (F3b sesi #28: header & toolbar bawah disamakan dgn foto TV asli.)
- [x] F3d Sesi #29: ukuran header/toolbar bawah/nav/font sumbu = foto TV (1 CSS px = 1 dp), lebar fleksibel, ikon menu digambar ulang mirip TV.
- [x] F4 Watchlist HP: multi daftar, baris TV-like, avatar huruf, bendera, Add Symbol. (Sesi #30: `lists.ts` + `watchui.ts`; menu ••• = Edit symbols / Rename list / Delete list; ≡ = sheet My lists; bendera lewat tekan-tahan/klik kanan atau mode edit; tab bendera = daftar turunan.)
- [x] F5 Mode Laptop: grid, top toolbar, rail kiri + flyout, bar bawah (jam, skala). (Sesi #31: `laptop.ts`; TANPA tombol palsu = screenshot/range/Replay/Alert/Compare/gear TIDAK digambar (datang di F11/F7/Phase 2), ☰ Menu = dialog setelan tunggal; panel kanan SEMENTARA = watchlist HP dipakai ulang, F6 menggantinya; kunci semua / sembunyikan semua / magnet / hapus-flyout nyata; tes HP asli menunggu.)
- [x] F6 Panel kanan laptop: watchlist tabel, splitter, rail kanan. (Sesi #32: `watchui.ts` `setTable` = tabel Symbol/Last/Chg% + sort, header "Watchlist ▾ + ···"; splitter seret lebar `st.rpw` bawaan 320, 260-560; rail kanan hanya tombol Watchlist (Object Tree = F10, Alert = Phase 2: tanpa ikon palsu).)
- [x] F7 Range 1D..All (set rentang + `loadOlder` sampai menutup). (Sesi #33: `ranges.ts` murni + `rangectl.ts` + `feed.loadUntil` + `chart.showFrom`; 9 tombol di bar bawah laptop; batas 20000 bar -> berhenti + toast; TF tidak diganti otomatis; sorotan padam bila digeser/di-zoom.)
- [x] F8 Mouse/keyboard laptop: pintasan, menu konteks, tooltip, Space-pan. (Sesi #34: Alt+T/H/V/F pilih alat; Space+seret = geser; kursor per keadaan (`cur-*` pada `.chart`); klik kanan: di gambar = Clone/Delete, di area kosong = Reset chart view/Remove/Lock/Hide all; `DrawController.clone()`; tooltip Undo/Redo/Cursor; semua hanya mode laptop. Lock + Properties PER GAMBAR ikut F9 (tanpa item palsu).)
- [x] F9 Style gambar (model v2, toolbar melayang gambar terpilih, warna rect zona).
- [x] F10 Alat Posisi Long/Short TP1..TP4 + Object Tree.
- [ ] F11 Setelan warna candle + More (fullscreen, screenshot lewat bridge share, chart settings).
- [ ] F12 i18n EN/ID + e2e tiap mode (Pixel 7 portrait, Pixel 7 landscape paksa laptop, desktop 1440x900) + screenshot dibandingkan foto 01-03 + build APK + tes HP.
Setelah F: lanjut Tahap E (alat gambar tambahan, interval kustom, Renko/Kagi) dan Phase 2 (Replay, Alerts, Compare).

## 9. Aturan tes & risiko
- Tiap item: `tsc --noEmit` + `npm run build`; tes baru ditambah di `web/test/e2e.mjs` (suite per mode, label berawalan `F `); `npm test` penuh sekali di akhir F12 (suite lama 376 cek harus tetap lolos).
- Risiko utama: (1) laptop-di-HP lewat viewport belum terbukti di WebView → F0 wajib dites di HP; (2) pointer/sentuh pada layout skala → cek DrawController (tes sentuh D); (3) tinggi layar landscape kecil (≈360 CSS px asli) → panel kanan dan bar bawah harus bisa disembunyikan; (4) `setUseWideViewPort` harus dites tidak mengubah mode HP.
- Tidak ada API key/rahasia; tidak ada order; tidak ada unduhan aset eksternal (CSP/gateway tetap).

## 10. Perintah awal untuk akun berikutnya
"Lanjutkan Apotheosis dari zip ini. Baca HANDOFF.md lalu docs/RENCANA-UI.md. Kerjakan Tahap F mulai F0, satu item = satu zip bernama tetap, MODE EFISIENSI, laporan maks 3 baris."
