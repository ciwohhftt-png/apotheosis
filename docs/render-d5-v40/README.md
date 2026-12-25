# Render D5 v40 dari file asli Kontol (lingkungan Verllya)

Playwright Chromium 2026-12-25, fixture BYBIT:BTCUSDT.P 1h mock
(bukan live/HP) + simbol panjang 1000000PEPEUSDT.P. Basis www v39,
app.js/style.css/dock.css diganti file persis ZIP Kontol
`apotheosis-v40-bukti.zip` (route override, dock.css disuntik setelah
style.css). `patch_d4_d1.py` TIDAK dijalankan.
Viewport portrait 412x915, landscape 915x412 (inner 1280x577),
desktop 1440x900, font normal + 1,3x simulasi inline.
48 screenshot, JSON fixture/probe/probe-ctx/toggle/d2d6/d5/
d5-functions/redesign/auto-check x3, MANIFEST-SHA256.txt.
Tidak push, keystore tidak dibuka, kode app tidak diubah.

## Hash — cocok semua klaim Kontol
- ZIP `facbd8058dab3a1c4a60e82b163d9b93972e40817e1516f20a5677003d3462c6`
- app.js `241d1f0694b45f6ebd6f95f047933ba553e705c65a774915bbdedf05a48f9cef`
- style.css `08e6bcaf8d7d47edd31b729c365accabf62d42e2913d2942bea570ec5195b03f`
- dock.css `338bd7627fecc13ab667157afa1237c85d175e04083159998c68be6c50c993c3`

## Hasil
- D1 regresi **34/38** (naik dari v39 31/38).
- D2+D6 **41/41 PASS**.
- D5 **45/51** (sama v39).
- Console/page error 0 di probe utama.

## Lolos / kemajuan v40
- **Toggle Gambar kini bekerja** 3 orientasi: klik buka
  `sheet tall dock-sheet`, klik lagi tertutup, klik lagi buka.
- **Pill simbol portrait h32** tepat (56,10 171x32; font13 h32),
  logo/avatar portrait tile40 radius12 glass rgba(41,98,255,.9)
  blur22 saturate1.6.
- Strip terbuka (klik gear): h56 radius28 glass, lingkaran A/L/%
  40x40 font14, portrait 176,664 162x56 gap sumbu canvas 8;
  landscape 1012,513 bottom569; desktop 1172,836 bottom892 ≤892.
  Irisan strip/sumbu(db-last)/legend 0.
- Fungsi utuh: L log, % pct, A auto, drag sumbu manual A mati lalu
  klik A hidup, reload log persisten, seed idx tanpa tombol on,
  seed `ngawur` perilaku auto, compare log→ETHUSDT.P `Compare %`
  stored pct, klik chip pulih log.
- Menu desktop 18 item36 pointer / 48 coarse, landscape 18 item48,
  portrait long-press 13 item (36+48x12) bottom915, Tab fokus
  idx16 bottom892 outline solid2px, Esc menutup.
- D2 95/95 nama utuh, baris min52, chip sticky cat48, filter
  Tren 95→34→95; dialog maks720 footer sticky; pengaturan
  MODIFIKASI/Presisi terjangkau 3 orientasi.

## Gagal v40
- **Toggle Lainnya/More tetap gagal 3 orientasi**: klik 3x sheet
  tetap `sheet tall`, tidak pernah tertutup. (Gambar sudah beres.)
- **Title/legend scroll>client 6 kasus** (sama v39): portrait
  font13 title scrollH33>28; laptop dua font title scrollW161>160
  (246>245 font13), scrollH30>28, legend scrollH35>28; simbol
  panjang font13 title scrollW363>330 scrollH33>28.
- **Logo belum utuh**: `.lg-logo` display:none 0x0 semua orientasi;
  portrait avatar glass yang terlihat, laptop tidak ada logo header.
- **Pill laptop h38** (bukan 32): landscape/desktop 125,6x38,
  font13 lebar176,4 h38.
- Strip laptop scrollW155>clientW146 (isi lebih lebar dari strip).

## Batas
Fixture mock, bukan HP asli, bukan data live, bukan build APK asli.
Harness render ditulis ulang dari kriteria v39 (skrip lama tidak
tersimpan); reduced-motion tidak diuji ulang. Hash file identik
klaim Kontol, kegagalan bukan artefak rekonstruksi.
