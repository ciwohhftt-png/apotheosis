# MULAI DI SINI (baca file ini + TUGAS.md, itu cukup)

## Aturan hemat token
- HANDOFF.md: baca blok paling atas saja. NOTES.md / docs: `grep` bagian yang perlu.
- JANGAN buka utuh: `app/src/main/assets/`, `web/test/e2e.mjs` (260 KB), `web/src/main.ts`, `drawui.ts`, `static/style.css`. Cari dulu pakai `grep -n`, baca per rentang.
- Satu tugas sampai beres, baru tugas berikutnya. Edit seperlunya, jangan tulis ulang file.

## Aturan kerja
- Jangan bilang "beres" sebelum tsc + tes terkait dijalankan; sebut hasil angkanya.
- 2 kali perbaikan gagal: berhenti, tulis 2-3 dugaan penyebab, cek yang paling murah dulu (skill systematic-debugging).
- Buntu atau ada pilihan desain: beri 3 opsi (untung, rugi, usaha), pilih satu, lanjut.
- Tampilan/perilaku mirip TradingView (acuan `docs/referensi/`), tapi kode, ikon, nama, logo sendiri. Atribusi Lightweight Charts tetap tampil.
- Tanpa order, tanpa API key. `app/debug.keystore` JANGAN diganti.
- Java TANPA lambda (`->`) dan `::` supaya `tools/build-apk.sh` jalan.
- Jangan ubah atau bongkar file di `assets/www/chart/` (kode pihak ketiga).

## Peta (web/src)
- Inti: `main.ts` (header, nav, menu More), `chart.ts` (ChartView), `store.ts` (setelan, `applyLook`), `types.ts`, `tf.ts`
- Data: `exchanges.ts` (Bybit, Bitget), `feed.ts`, `ws.ts`, `market.ts` (daftar simbol), `net.ts`
- Indikator: `indicators.ts` (rumus), `indview.ts` (tampil + legend), `technicals.ts`
- Gambar: `draw.ts` (model), `drawview.ts` (render, sentuh), `drawui.ts` (tray/flyout), `selbar.ts`, `position.ts`, `zoom.ts`, `objtree.ts`
- Layar: `watchui.ts`, `lists.ts`, `layout.ts` (HP/laptop), `laptop.ts`, `chartset.ts`, `candle.ts`, `ui.ts`, `icons.ts`, `i18n.ts`, `guide.ts`
- Fitur: `compare.ts`, `multi.ts`, `alerts.ts`, `replay.ts` + `camera.ts`, `recorder.ts`, `shot.ts`, `rangectl.ts` + `ranges.ts`
- Gaya/HTML: `web/static/style.css`, `web/static/index.html`
- Android: `app/src/main/java/id/apotheosis/app/` (`MainActivity`, `Gateway`, `ShotProvider`)

## Perintah
```bash
cd web && npm ci && npx tsc --noEmit && npm run build     # hasil build masuk ke assets, ikut dikirim
export NODE_PATH=$(npm root -g)                           # Playwright global
TEST_ONLY=draw node test/e2e.mjs     # pilih: base, draw, f, f5..f12 (base ~1 mnt, draw ~2, f ~3)
node test/shot.mjs /tmp/shots phone  # screenshot (opsi: phone | landscape | desktop)
cd .. && bash tools/build-apk.sh     # APK jadi di /home/claude (naikkan versionCode dulu)
OUT=/home/claude/apotheosis-proyek.zip bash tools/pack.sh # zip serah-terima
```
Rilis baru: naikkan `versionCode` + `versionName` (app/build.gradle) dan `VERSION` (web/src/main.ts).
