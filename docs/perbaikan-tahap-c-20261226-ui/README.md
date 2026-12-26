# Perbaikan Tahap C Desain/UI — 2026-12-26 malam

CSS saja di `web/static/reverse-ui.css` (+ mirror
`app/src/main/assets/www/reverse-ui.css` identik md5
`86510a631c87ef11cb49f2aa29bd3745`). JS tidak disentuh (agen coding
paralel), tidak push, secrets tidak disentuh. Bukti mock deterministik
EMA 20/50/200 + RSI 14 bahasa Indonesia: `before/` dan `after/`
(HP 412x915, HP 360x740, laptop 1440x900 + dialog indikator,
landscape 915x412) + `metrics.json` tiap fase; probe bisa diulang:
`node docs/perbaikan-tahap-c-20261226-ui/probe.mjs after`.
Bukan bukti HP asli Leo. Catatan: di tengah pengerjaan agen JS paralel
menyalakan OHLC/Vol legend, jadi legend after lebih tinggi dari
before — itu bukan perubahan CSS ini.

Token satu bahasa: radius kontrol 8 / kartu-legend-popover 12 /
rail-menu-dialog-laptop 16 / sheet HP 24 atas saja; font judul
15,5 HP–14 laptop, isi 14, toolbar laptop 13, sekunder 13,
keterangan 11–12. Warna tetap fleksibel user; permukaan mengikuti
tema chart aktif.

## Yang diperbaiki [SUDAH DICEK render + probe DOM]

| Audit | Sebelum | Sesudah |
|---|---|---|
| No.66 tema laptop tidak koheren | Chart putih, chrome hitam pekat `rgb(0,0,0)`, panel kanan hitam, dialog putih radius24 | Chart terang (ref landscape/light) = chrome+panel+rail+dialog terang satu bahasa (`lt-top`/`lt-right` `rgb(255,255,255)`, teks #131722, dialog radius16); chart gelap tetap gelap semua |
| No.68 toolbar laptop meluber | Isi 1490px di 1440, Tangkapan layar+Bagikan di luar layar | Isi tepat 1440/1440, semua kontrol di dalam layar (padding/jarak dimampatkan ≤1500px, fitur tidak disembunyikan) |
| No.75 landscape dipaksa laptop | Toolbar 1340>1280 virtual, panel kanan 325, Perub% terpotong tombol hapus | Toolbar 1280/1280 (label sekunder jadi ikon, aria-label tetap), panel 260=RP_MIN, grid watchlist 3 kolom + cadangan tombol hapus: Perub% utuh `+1,23%`, chart lebih lebar |
| No.11 target sentuh HP | Toolbar bawah 38x44 (412) / 36x44 (360), simbol header efektif 294x32, lipat legend 36x40, grip rail 44x20, aksi legend 22x22 efektif 24x34 | Alat bawah 44x44 asli, simbol header efektif tinggi 44, lipat legend efektif 44x44, grip visual 44x28 efektif 44x44, aksi legend 26x26 efektif 28x44 (batas jujur, lihat sisa). Sisa tombol kecil permukaan utama HP: hanya 8 aksi legend itu |
| No.39/40 HP 360 + nav | Strip simbol `BTCUS` terpotong, `1h` mepet pensil, label Daftar Pantau terpotong tepi, Profil aktif ikon hilang tersisa pill label | Strip `BTCUSDT` utuh, label nav utuh, avatar Profil tampil + cincin aktif (akar: avatar `::before` tertimpa pill aktif), di ≤400 tombol Layar penuh toolbar disembunyikan karena duplikat persis header (no.38) agar 6 alat ×44 muat |
| No.6 radius/font campur | Dialog laptop radius24 vs pengaturan 16, sheet/menu/selbar beda-beda | Skala token di atas diterapkan header/legend/rail/toolbar/nav/sheet/menu/selbar/dialog |
| Legend OHLC meluber | OHLC nowrap 274px di legend 244px (360) | OHLC/Vol membungkus, tidak ada nilai hilang |

## Tes [SUDAH DICEK]

- Probe before/after 4 viewport: 0 error console, 0 elemen melampaui
  tepi layar di semua viewport after.
- `TEST_ONLY=f5`: **126 ok, 0 gagal** (pohon final CSS ini).
- `TEST_ONLY=base`: **131 ok, 1 gagal** — B9 legend memuat close
  (legend menampilkan harga simbol lain dari perubahan JS agen coding
  paralel; A/B tanpa blok Tahap C juga gagal B9+K2). N2 geser chart
  sempat gagal deterministik saat aksi legend 30x30 (legend memanjang
  menelan seret), pulih di 26x26 — terverifikasi di run terakhir.
- Suite wajib diulang di pohon final sesudah agen coding selesai;
  belum terbukti HP asli/live.

## Sisa / wilayah JS

- Aksi legend HP efektif 28x44, belum 44x44: 4 aksi ×44 tidak muat di
  legend 296px tanpa wrap 3 baris. Akar: kurangi aksi tampil (acuan
  mata saja) di JS.
- Target laptop mouse 26–38px dipertahankan (kepadatan spec desktop);
  sentuh kasar/landscape target layout 36–40, tetapi skala viewport
  virtual 1280 dari JS membuat target fisik ~0,72× layout — akar di JS.
- Simbol watchlist landscape tetap ellipsis (`BTCUSDT... BY...`) di
  panel 260; nilai harga/Perub% utuh diprioritaskan.
- Bahasa campur di teks (no.9) tidak bisa diperbaiki CSS — wilayah JS.
