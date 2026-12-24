# Apotheosis chart integration

Apotheosis remains the primary Android/WebView application. The chart is opened from the Apotheosis interface at `/chart.html`, with its static runtime assets isolated under `/chart/`. Visible page labels, PWA name, exported-image watermark, and PWA icons have been rebranded to Apotheosis. The supplied external analytics tracker was removed.

## Runtime dependencies retained

- The chart runtime still calls the supplied `pravex.app` API endpoints for certain reference/feed services. Do not remove or rewrite those URLs until an authorized replacement backend is configured and tested.
- Vendor-specific compiled engine modules and provider identifiers remain unchanged where they are part of runtime loading or market-symbol compatibility.
- Embedded WASM binaries were not edited. Their embedded legal notice is retained.

## Authorization and notices

The project maintainer states that separate permission to integrate the supplied chart distribution has been obtained. The permission instrument was not included in this archive. Keep the written authorization with the release records and confirm that it covers embedding/rehosting in the APK, redistribution, and UI rebranding.

The supplied WASM includes this notice: `Copyright (c) 2026 Pravex, pravex.app. All rights reserved. Copying, rehosting or reverse engineering is not allowed`. This notice has deliberately not been removed or altered. This integration note is not itself a license grant.

## Validation still required

Run the Android build and test on a real WebView device. Verify chart load, WebAssembly and worker startup, API/feed connectivity, service-worker behavior, notifications, clipboard, export, and Android back navigation. The archive has not been certified by a device test.

## 2026-12-23
- Entry point: More (HP) / tombol toolbar (laptop) "Chart Pro" -> panel iframe `/chart.html`.
- `Gateway.CHART_HOSTS`: host HTTPS yang boleh dipanggil chart (tetap tunduk CORS). Analitik (posthog) tidak diizinkan.
- `web/build.mjs` mempertahankan `chart/` dan `chart.html`.
- Tautan Terms/Privacy, menu dukungan/donasi (Razorpay), pemberitahuan hak cipta, dan nama teknis `pravex*` sengaja dipertahankan.

## Arah integrasi (keputusan user)
- Chart Apotheosis tetap utama; fitur Pravex dibuat ulang satu per satu di web/src. Chart Pro (/chart.html) hanya acuan sementara.

## 2026-12-24 — Chart Pro dicabut (keputusan Gehe, D1 selesai)
Gehe: "Chart pro itu jadi kan satu SMA proyek gw aja tapi nanti cuma ada satu chart ya"
— hanya ada SATU chart: chart Apotheosis sendiri. Komponen pihak ketiga di
`app/src/main/assets/www/chart/` + `chart.html` (870 file, 33.464.667 byte) dihapus dari
proyek, menu/tombol "Chart Pro", panel iframe di index.html, `Gateway.CHART_HOSTS`, dan
pengecualian KEEP di web/build.mjs dicabut. Aset www menyusut 35 MB -> 680 KB.
Catatan di atas tinggal riwayat; tidak ada lagi kode/aset pihak ketiga tak jelas izinnya
di APK. Penghapusan dari repo GitHub perlu ditangani terpisah (snapshot push tidak
mendukung deletion) — daftar path ada di laporan siklus 0.7.0.
