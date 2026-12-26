# Gestur rasa iPhone/TV — Tahap 4 (2026-12-26)

Konteks: Leo uji APK 1.6.0 di HP asli 18:02 WIB, masih jauh dari TradingView.
Spec gestur inspeksi TradingView langsung publik 18:02–18:04 WIB (koordinator):
crosshair melekat tanpa jeda, legend/pil update real-time ikut crosshair, pan bebas
sampai area masa depan, zoom diskret skala auto, reset candle terakhir kanan margin,
menu konteks radius 12 baris 36, menu timeframe popover chip grid 4 kolom terpilih
hitam. Animasi hemat fade+scale 100–150ms, chart redraw instan ikut jari. Prioritas
tema iPhone: gestur inersia, pinch kontinu, long-press crosshair, spring 150–300ms
tapi redraw chart instan, target sentuh min 44.

Lingkup agen ini: gestur/interaksi saja (Tahap 4 rencana bertahap), kode sendiri,
hanya `web/src/*.ts` (+ 1 ekspektasi tes f15 basi, lihat bawah). CSS tidak disentuh
(agen desain paralel), `www` tidak di-rebuild (koordinator build+QA), tidak push.
Pengukuran: Playwright/CDP touch, viewport HP 412x915, mock data, build /tmp dari
sumber (bukan HP asli/live — rasa akhir tetap penilaian Leo di HP).

## Temuan audit (before, www 1.6.0)

| Gestur | Before terukur | Sebab |
|---|---|---|
| Pan 1 jari | jari 120px → chart 85,5px; lambat 60px → 36,6px (sebagian artefak coalescing CDP, tapi dead zone nyata) | LWC mulai scroll dari event gerak pertama, bukan titik sentuh |
| Inersia flick | 84,9px, tapi flick pelan (<0,2px/ms) berhenti mendadak | kinetik LWC: ambang 0,2px/ms, redaman 0,997/ms |
| Pinch keluar | rasio jari 2,0x → zoom 1,647x | pinch LWC teredam: `zoomScale=(scale-prev)*5` inkremental |
| Pinch masuk | rasio jari 0,5x → zoom 0,77x | sama |
| Pusat pinch | drift 0,6px (sudah bagus) | anchor titik tengah LWC |
| Crosshair sentuh | tidak ada mode inspeksi; seret = pan, crosshair di (0,0); tekan-tahan 500ms = menu sheet | long-press menu era lama |
| Handle gambar | seret mulai offset 18px dari titik = gagal (tidak bergerak) | GRAB_PT 18 < radius target 44/2=22 |
| Badan garis terpilih | offset 14px gagal | GRAB_BODY 12 |
| Double-tap zoom | lompat instan 6,18→11,23 px/bar | setVisibleLogicalRange langsung |
| Sheet | swipe-down dari header tidak menutup | belum ada |
| Pan masa depan | (belum diukur before) | — |

## Perbaikan (web/src saja)

- `drawui.ts` — mesin gestur sentuh sendiri di pane harga:
  - Pan 1:1 dari titik sentuh awal (rentang absolut), direction-lock vertikal
    (rasio 1,4) untuk pan harga, inersia sendiri: ambang lepas 0,08px/ms,
    redaman eksponensial tau 380ms, cap 3,5px/ms, berhenti <0,02px/ms,
    sentuhan baru menghentikan glide seketika.
  - Pinch kontinu 1:1: rentang menyusut persis rasio jarak jari, titik logical di
    titik tengah jari tetap di bawah titik tengah (titik tengah bergeser = pan),
    span dijepit barSpacing 0,3–50. Sisa jari sesudah pinch ditelan sampai semua
    terangkat (anti lompat).
  - Long-press 380ms (dari 500): area kosong = crosshair inspeksi (haptic 12ms,
    seret memeriksa bar, chart tidak pan, lepas hilang); di atas gambar = menu
    gambar seperti sebelumnya. Menu chart lama diganti: Reset tampilan pindah ke
    sheet Lainnya (`main.ts`), item lain sudah ada di toolbar/Lainnya.
  - Double-tap zoom dianimasikan 220ms ease-out (spring hemat); pan/pinch instan.
  - Toleransi sentuh: pegangan 24px, badan terpilih 16px, pilih ketuk 16px,
    badan belum-terpilih tetap 10px (pan dekat garis tetap pan). Seret titik
    mempertahankan offset pegangan (titik tidak lompat ke jari).
  - Event sentuh pan/pinch/inspect TIDAK ditelan: LWC tetap memproses (state
    sentuh + klik berikutnya bersih), rentang absolut kita menimpa hasil LWC di
    rAF sebelum paint. Menelan touchmove/touchend terbukti membuat klik ketukan
    berikutnya hilang (handler akhir-sentuh LWC di document) — direproduksi,
    root-cause, dan diperbaiki; ketuk toolbar sesudah pinch hidup lagi.
- `chart.ts` — `crossAt(tSec, price)` (vertikal menempel bar terdekat, horizontal
  + pil persis harga jari, legend OHLC seketika), `crossClear()`,
  `beginPricePan()` (geser rentang harga 1:1, log multiplikatif, autoskala mati).
- `main.ts` — wiring crosshair/pan harga, Reset chart view di Lainnya, haptic
  8ms di nav bawah.
- `ui.ts` — sheet swipe-down dismiss dari header mengikuti jari; lepas >90px atau
  flick >40px & >0,5px/ms = tutup (transisi 180ms), selain itu snap-back.

## After terukur (build /tmp dari sumber, probe sama)

| Gestur | After |
|---|---|
| Pan flick 120px | chart 120,0px persis (1:1), inersia lanjut 85,7px, berhenti ~700ms |
| Pan lambat 60px | chart 60,0px persis, lepas diam (tanpa inersia palsu) |
| Pinch keluar 2,0x | zoom 2,000x, drift pusat 0,0px (cx 170 dan 90) |
| Pinch masuk 0,5x | zoom 0,500x, drift 0,0px |
| Long-press | crosshair di jari (150,450), tanpa sheet; seret ke (250,400): crosshair (251,400), legend OHLC berubah ikut bar, pan drift 0 bar |
| Handle | offset 0/12/18px bergerak; 24px tidak (batas radius ~22) |
| Badan terpilih | offset 0/8/14px bergerak; 20px tidak |
| Double-tap | barSpacing 6,18→11,23 bertahap (sampel rentang 880/937 → 885,8/925,6 → 888,6/920) |
| Sheet | swipe-down header menutup (terbukti) |
| Pan masa depan | seret kiri dari ujung: tepi kanan to=1022,9 saat seret, 1039,7 sesudah inersia (n=1000, bebas ke masa depan) |
| Pan vertikal | rentang harga bergeser, span ratio 1,000 (skala tidak berubah), autoskala mati |

## Tes (terhadap build /tmp, www tidak disentuh)

- `npx tsc --noEmit` bersih.
- f15 gestur HP 36/0, f14 replay/zoom/soak 27/0, draw 275/0, magnet-session PASS.
- Ekspektasi f15 "tekan-tahan membuka menu konteks" diperbarui ke spec tertulis
  di atas (long-press crosshair; Reset di Lainnya) — substansi dipertahankan:
  crosshair di jari tanpa menu, Reset bekerja, sheet tertutup. File tes lain
  tidak diubah. Dua kegagalan selama pengerjaan diperbaiki di implementasi,
  bukan tes: pan dekat garis belum-terpilih, dan klik tertelan sesudah pinch.

## Sisa rasa yang belum sama / belum terbukti

- Belum dites di HP asli/WebView Android (BLOCKED di lingkungan ini): latensi
  sentuh nyata, haptic, dan rasa inersia tau 380ms perlu penilaian Leo.
- Crosshair inspeksi: garis vertikal melangkah per bar (seperti TV), horizontal
  kontinu; label waktu/harga pil dari LWC. Belum ada mode crosshair yang tetap
  tampil sesudah lepas (TV: hilang saat lepas juga).
- Pan di pane indikator (RSI dll.) masih pan LWC lama; pinch di sumbu harga/waktu
  masih skala sumbu LWC. Mouse/laptop tidak diubah.
- Magnet weak tetap SNAP_PX 14 (tidak dinaikkan agar sesi magnet tidak berubah).
- Menu konteks radius 12 baris 36 + popover timeframe chip (spec 18:04) adalah
  wilayah desain/dialog, bukan gestur — tidak dikerjakan di Tahap 4 ini.
- Animasi sheet buka/tutup dasar milik CSS (agen desain); swipe-dismiss memakai
  transisi inline 180ms.

## Risiko regresi untuk QA koordinator

1. Pan/pinch menimpa rentang LWC di rAF: cek flick cepat lalu langsung pinch,
   pinch lalu lepas satu jari lalu pan, pan saat data lama termuat (needOlder),
   pan ke masa depan jauh lalu tick live (shiftVisibleRangeOnNewBar).
2. Long-press di atas gambar tetap menu; long-press saat replay pick (klik
   susulan ditahan preventDefault); double-tap sesudah inspect.
3. Seret handle dari offset jauh + magnet ON (offset dipertahankan, snap tetap).
4. Sheet swipe dari header vs scroll isi sheet panjang; sheet bertumpuk.
5. Suite penuh gambar/HP/laptop/magnet sesudah rebuild www (di sini hanya
   f14/f15/draw/magnet terhadap build /tmp).
