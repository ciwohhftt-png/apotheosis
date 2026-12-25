# Render D5 v37 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h id mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis: www render
v36 (docs/render-d5-v36/work/www), style.css dan dock.css diganti file
persis dari ZIP Kontol `apotheosis-v37-bukti.zip`.
`patch_d4_d1.py` TIDAK dijalankan. Viewport portrait 412x915,
landscape 915x412 (inner 1280x577 layout laptop), desktop 1440x900,
font normal + 1,3x simulasi inline sama v26. Data:
fixture-results-v37.json, d2d6-results-v37.json, d5-results-v37.json,
d5-functions-v37.json, redesign-results-v37.json, probe-v37.json,
probe-ctx-v37.json, auto-check-v37.json (D1),
auto-check-d2d6-v37.json, auto-check-d5-v37.json,
toggle-results-v37.json, 59 screenshot. Tidak push, keystore tidak
dibuka, kode app tidak diubah.

## Hash
- ZIP `6bea894e9817168fe675c3f6b83a12cc94faa70f05d0ea205b93a289dfb0f712`
  cocok persis tugas. Isi: README.md
  `75804e628b81b97434f83ee2036a396d21ab59ee643124acc1b0bbd514d5a4cc`,
  hasil.json
  `40965c2ebf1fe12572fe6d06fbf500e2100a238e048c679a8bd3458f62dc1b75`,
  dock.css
  `e3d389200a04cb0483eae44a1814fa06e3fe8a8f3ae98c9bb9efce4c87a4a79b`,
  patch_d4_d1.py
  `9d459b92859799f8d408a729ddf13d2570fc78bf4730d9a517e4cbf7da3d250f`,
  style.css
  `90163402172a2cd4442c8414461e899bbbfcbe9894f85beabe1844a028ce0a5d`.
- Render: app.js
  `55bc9f303d6d7aae4d2660512bd248516532e05b2258bf91f6708670d0f7c2a5`,
  style.css `90163402…0a5d`, dock.css `e3d38920…a79b` —
  **ketiganya cocok persis klaim Kontol**.
- Klaim cek model Kontol (layout 9/9, d4d1 52/52, tools 14/14,
  sheet 5/5) tidak dijalankan ulang — berkasnya tidak ada di
  ZIP/lingkungan Verllya. Klaim sheet 5/5 TIDAK terbukti render:
  toggle sheet gagal semua orientasi (lihat bawah).

## Cek otomatis Verllya
- Regresi D1 **30/38** (v36: 32/38) — toggle sheet tetap gagal,
  ditambah legend portrait kini memuat logo.
- D2+D6 kriteria final **41/41 PASS** (sama v36).
- D5 **43/51 PASS** cek ketat check-d5-v37.py (sama v36 43/51).
- Console/page error 0 semua probe.

## Lolos v37
- Lingkaran A/L/% 40x40 target ::after 48, strip h56 radius28
  blur(22px) saturate(1.6), font tombol 14px semua orientasi dua
  font. Portrait + simbol panjang: gap sumbu tepat 8, irisan
  sumbu/legend/ff/sel/USDT 0, strip scroll=client (162=162 normal,
  170=170 font13).
- Landscape strip bottom570 di dalam inner577 (v36: 578 keluar),
  irisan sumbu/USDT 0 — tapi gap ke sumbu 190, bukan 8, dan strip
  scrollW155>clientW146.
- Menu desktop pointer 18 item36 bbox 256,6x630, Tab terakhir idx17
  bottom893<894 outline solid 2px, Esc menutup; coarse/touch item48
  desktop/landscape/portrait, Esc semua.
- Title 17px semibold (600) semua orientasi dua font (v36: 13/15).
  Portrait normal title+legend scroll=client 330=330, scrollH28=
  clientH28; legend h28 semua orientasi.
- Logo laptop `.lg-logo` kini display:flex 40x40 radius12 bg
  rgb(41,98,255) blur22 saturate1.6 (v36 display:none) — tapi
  terpotong legend, lihat gagal.
- Fungsi nyata utuh: L log, % pct, A auto; drag sumbu manual A
  hilang lalu klik A hidup; reload log persisten; seed idx tanpa
  tombol on tetap idx; seed invalid `ngawur` auto A on; compare
  desktop log→ETHUSDT.P `Compare %` stored pct, hapus chip pulih log.
- D2 95/95 nama utuh tiga orientasi dua font; dialog/footer/chip/
  pengaturan D6 utuh (41/41).

## Gagal v37
- **Toggle sheet Lainnya/Gambar tetap gagal 6 kasus 3 orientasi**
  (sama v36): klik 3x masing-masing sheet tetap `sheet dock-more`,
  tidak pernah tertutup/berganti satu sheet; backdrop tidak
  menutup. Screenshot `*-closed.png` masih sheet terbuka.
- **Desktop strip tetap keluar viewport dua font**: strip
  990,847 146x56 bottom903 > 900 dan syarat ≤892; tombol bottom895
  terpotong bawah screenshot, menimpa label waktu (irisan db-pill
  892,8px² pada probe open). Gap ke sumbu 190 bukan 8; strip
  scrollW155>clientW146. Irisan sumbu/USDT/dock/rail terukur 0
  hanya karena strip di bawah plot.
- **Title/legend laptop scroll>client dua font**: title bbox
  70,47 206,7x28 normal / 243,7x28 font13, scrollW208>clientW207
  (245>244 font13), scrollH40>clientH28; legend scrollH35>
  clientH28. Portrait font13 + simbol panjang font13 title
  scrollH31>clientH28.
- **Logo tidak utuh**: portrait `.lg-logo` display:none 0x0, yang
  terlihat avatar `.pt-ava` A 36x36 radius50% (spec tile40 target48
  radius12). Laptop logo 40x40 tapi di dalam legend h28
  overflow hidden: terlihat gepeng terpotong di screenshot,
  teks title jadi `A BTCUSDT.P · 1h` dan dot ikut tampil —
  menyebabkan gagal D1 legend portrait (logo/dot+OHLC/vol harus
  sembunyi) dan scrollH title 40.
- **Pill belum h32**: pill h38,2 portrait normal / h46,6 font13,
  h38 laptop, radius999, font 16/14.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Hash style/dock/app identik klaim Kontol, jadi hasil menilai file
aslinya; kegagalan bukan artefak rekonstruksi.
