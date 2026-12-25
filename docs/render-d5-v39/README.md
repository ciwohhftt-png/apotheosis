# Render D5 v39 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h id mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis: www render
v38, style.css dan dock.css diganti file persis dari ZIP Kontol
`apotheosis-v39-bukti.zip`. `patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577 layout
laptop), desktop 1440x900, font normal + 1,3x simulasi inline sama v26.
Data: fixture-results-v39.json, d2d6-results-v39.json,
d5-results-v39.json, d5-functions-v39.json, redesign-results-v39.json,
probe-v39.json, probe-ctx-v39.json, auto-check-v39.json (D1),
auto-check-d2d6-v39.json, auto-check-d5-v39.json,
toggle-results-v39.json, MANIFEST-SHA256.txt, 59 screenshot.
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash
- ZIP `4b65c46752ee49a8178a61afdf73a186ad23e0e533c5e6a9011d79099e222c6f`
  cocok persis tugas. Isi: README.md
  `990b5e5aa3a4a7a6b9fbcd971c2cd2bdad77edcfb011c0891afca5a61cb29b8e`,
  hasil.json
  `cf281272f43eafbf3d2ff5218bbaa0280ff93065621488d6575711af910040a8`,
  dock.css
  `228d7762b5204ec52e5a75ed4617fcdb4fe76a243003c5e447e18c123bca68a9`,
  patch_d4_d1.py
  `9d459b92859799f8d408a729ddf13d2570fc78bf4730d9a517e4cbf7da3d250f`,
  style.css
  `c18987afc5b635de702a38e8668801e7e7447d4114008ff8de40b7869cfbba0c`.
- Render: app.js
  `55bc9f303d6d7aae4d2660512bd248516532e05b2258bf91f6708670d0f7c2a5`,
  style.css `c18987af…ba0c`, dock.css `228d7762…68a9` —
  **ketiganya cocok persis klaim Kontol**.

## Cek otomatis Verllya
- Regresi D1 **31/38** (sama v38).
- D2+D6 kriteria final **41/41 PASS**.
- D5 **45/51 PASS** (naik dari v38 41/51).
- Console/page error 0 semua probe.

## Lolos v39
- Strip laptop kini gap sumbu tepat 8, irisan sumbu/db-pill 0, dua
  font: landscape 1012,513 146x56 bottom569; desktop 1172,836
  bottom892 tepat syarat ≤892, tombol bottom884. Portrait + simbol
  panjang gap8 irisan0.
- Lingkaran A/L/% 40x40 target48, strip h56 radius28 glass blur22
  saturate1.6, font tombol14.
- Portrait avatar `.pt-ava` tile40 radius12 kini glass:
  background rgba(41,98,255,.9), backdrop blur22 saturate1.6.
  Title 17px semibold.
- Menu desktop pointer 18 item36, Tab idx17 bottom893<894 outline
  solid2px Esc; coarse/touch item48 Esc.
- Fungsi nyata utuh: L log, % pct, A auto; drag sumbu manual A hilang
  lalu klik A hidup; reload log persisten; seed idx tanpa tombol on
  tetap idx; seed invalid `ngawur` auto A on; compare log→ETHUSDT.P
  `Compare %` stored pct, hapus chip pulih log.
- D2 95/95 nama utuh tiga orientasi dua font; D6 dialog/footer/chip utuh.

## Gagal v39
- **Toggle sheet Lainnya/Gambar tetap gagal 6 kasus 3 orientasi**
  (blocker diakui): klik 3x sheet tetap `sheet dock-more`, tidak
  pernah tertutup.
- **Title/legend scroll>client**: portrait font13 + simbol panjang
  font13 title scrollH31>clientH28; laptop dua font title
  scrollW208>207 (245>244 font13), scrollH40>28, legend scrollH35>28.
  Ini 6 kegagalan D5 tersisa.
- **Logo belum utuh**: portrait `.lg-logo` display:none 0x0 (avatar
  glass yang terlihat); laptop logo 40x40 radius12 glass tapi di
  dalam legend h28 terpotong, title `A BTCUSDT.P · 1h` + dot tampil
  (gagal D1 legend, 1 kasus).
- **Pill simbol belum h32**: `.sym` h38,2 portrait / h46,6 font13 /
  h38 laptop. Aturan `.db-pill` h32 tidak mengenai pill simbol.

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Hash style/dock/app identik klaim Kontol, jadi hasil menilai file
aslinya; kegagalan bukan artefak rekonstruksi.
