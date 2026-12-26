# Rencana Apotheosis Bertahap — perintah Leo 2026-12-26 18:12 WIB

Aturan Leo: jangan buru-buru langsung dibuat. Rencana rapi tahap 1, 2, 3, dst, dilaksanakan satu-satu sesuai rencana. Jangan lompat tahap. Kalau belum sama, jangan kasih ke Leo; Leo yang menilai di HP asli. Tema iPhone/iOS estetik, kode/aset sendiri (jangan salin aset/kode Apple/TradingView/Pravex). Warna candle fleksibel. Tanpa data/tombol palsu, tanpa order/API key pribadi. Secrets/keystore tidak disentuh/dibagikan.

## Tahap 1 — Spec acuan lengkap
- Tujuan: sumber kebenaran tertulis rasa/tampilan/cara pakai acuan.
- Pekerjaan: inspeksi TradingView/Pravex publik + screenshot Leo; catat ukuran, tipografi, radius, gestur, alat gambar, dialog.
- Bukti selesai: `docs/spec-rasa-tradingview-iphone-20261226.md`, `docs/spec-tradingview-mendalam-20261226.md`, `docs/ui-spec-hp-acuan.md`, `docs/ui-spec-pravex.md`, `docs/ui-spec-iphone-20261226.md`.
- Gerbang lanjut: spec cukup untuk menilai tiap potongan UI; yang BLOCKED dicatat jujur.
- Status: SELESAI putaran ini (inspeksi 18:02–18:10 WIB; BLOCKED: alert offline, compare overlay, tiap alat belum digambar satu-satu, pinch/sentuh HP acuan belum teruji).

## Tahap 2 — Perbandingan potongan sandingan + daftar diff terukur
- Tujuan: tahu persis beda Apotheosis vs acuan per detail, bukan kesan umum.
- Pekerjaan (Desain/QA): screenshot HP portrait per bagian — header, legend, rail gambar, toolbar bawah, nav, sumbu harga/pil, dialog pengaturan, dialog indikator, toolbar objek terpilih, menu timeframe — potong per detail, sandingkan berdampingan dengan screenshot acuan Leo + spec tahap 1, nilai jujur sama/belum + beda terukur (px/radius/warna/tipografi/spacing).
- Bukti selesai: `docs/perbandingan-visual-20261226/` gambar sandingan + README tabel per potongan.
- Gerbang lanjut: semua 10 bagian tersanding dan terukur; diff diurutkan terbesar.
- Status: SEDANG JALAN (agen perbandingan visual mulai 18:10 WIB).

## Tahap 3 — Tema iPhone permukaan utama
- Tujuan: suasana iOS estetik di permukaan yang selalu terlihat.
- Pekerjaan (Desain/UI, CSS modular `reverse-ui.css` www+web/static identik): material kaca translusen blur radius 16–24, bayangan difus, tipografi tabular, spring 150–300ms, target sentuh ≥44, sheet berlapis + grabber, pill interval melayang safe area; perbaiki diff terbesar tahap 2 di permukaan utama.
- Bukti selesai: screenshot before/after + sandingan ulang potongan terkait; tes base HP + f5 hijau.
- Gerbang lanjut: sandingan ulang menunjukkan diff permukaan utama menyusut terukur; sisa diff tercatat.
- Status: PUTARAN PERTAMA SELESAI 18:06 WIB (rail/toolbar/nav/header/sheet/menu kaca; base 132/0, f5 125/0); penyempurnaan menunggu hasil tahap 2, tidak lompat.

## Tahap 4 — Gestur rasa pakai
- Tujuan: rasa sentuh sedekat acuan.
- Pekerjaan (Coding `web/src`): pan inersia sampai area masa depan, pinch kontinu berpusat titik jari, long-press crosshair melekat + legend/pil real-time, seret garis/handle toleransi sentuh, magnet, toolbar/menu respons + animasi; redraw chart instan.
- Bukti selesai: pengukuran before/after (jarak inersia, drift pusat zoom, latensi crosshair) di `docs/gesture-iphone-20261226.md`; typecheck bersih.
- Gerbang lanjut: pengukuran membaik tanpa regresi draw/magnet (dibuktikan tahap 7).
- Status: SEDANG JALAN (agen coding gestur mulai 18:02 WIB).

## Tahap 5 — Alat gambar + pengaturan objek
- Tujuan: alat gambar, toolbar objek terpilih, dialog objek sedekat spec mendalam.
- Pekerjaan (Coding+Desain): kelompok alat + flyout, pratinjau gambar, handle, toolbar objek (warna/ketebalan/gaya/Templates/Settings/alert/lock/remove/more), dialog objek Style/Text/Coordinates/Visibility, magnet weak/strong, keep drawing, lock/hide/remove terhitung + undo.
- Bukti selesai: sandingan potongan rail/flyout/toolbar objek/dialog objek; tes draw + magnet hijau.
- Gerbang lanjut: diff tahap 2 untuk bagian ini tertutup atau sisa tercatat dengan alasan.
- Status: BELUM MULAI (menunggu tahap 2–4).

## Tahap 6 — Pengaturan chart + indikator
- Tujuan: dialog pengaturan chart 7 tab + dialog indikator sedekat spec, gaya sheet iPhone di HP.
- Pekerjaan (Coding+Desain): Symbol/Status line/Scales/Canvas/Trading/Alerts/Events pratinjau langsung Cancel/Ok; indikator pencarian/kategori, Inputs/Style/Visibility, legend mata/gear/hapus.
- Bukti selesai: sandingan potongan dialog; tes terkait hijau.
- Gerbang lanjut: sama seperti tahap 5.
- Status: BELUM MULAI.

## Tahap 7 — QA regresi penuh
- Tujuan: tidak ada yang rusak oleh tahap 3–6.
- Pekerjaan (QA independen, tidak mengubah kode): draw, base HP, laptop f4–f7/f11/f14, magnet satu sesi, vol-backup, typecheck, sinkron www↔web/static; rebuild www dari sumber dengan backup dulu.
- Bukti selesai: angka PASS/FAIL/BLOCKED per suite di PROGRESS-LEO.md.
- Gerbang lanjut: semua hijau atau FAIL diperbaiki root cause lalu QA ulang.
- Status: BELUM MULAI putaran ini.

## Tahap 8 — Build + uji HP Leo, ulangi diff
- Tujuan: bukti HP asli, satu-satunya penilaian "sama".
- Pekerjaan: naik versi, push GitHub atas persetujuan Leo, build rilis di tab Tindakan (secrets/workflow milik Leo), Leo pasang + uji UI/gestur/live; catat sisa beda dari Leo.
- Bukti selesai: APK terpasang + laporan Leo per bagian.
- Gerbang lanjut: bila Leo bilang masih jauh → kembali tahap 2 dengan diff baru; bila cukup sama → selesai.
- Status: BELUM (APK 1.6.0 sudah diuji Leo 18:02 WIB: masih jauh, itulah awal rencana ini).

## Pemetaan pekerjaan yang sudah jalan
- Inspeksi + spec tertulis → Tahap 1 selesai.
- Agen perbandingan visual potongan sandingan → Tahap 2 jalan.
- Desain kaca iPhone 18:06 WIB → Tahap 3 putaran pertama selesai, menunggu tahap 2.
- Agen coding gestur → Tahap 4 jalan.
- Tidak ada pekerjaan tahap 5–8 yang dimulai sebelum gerbangnya.
