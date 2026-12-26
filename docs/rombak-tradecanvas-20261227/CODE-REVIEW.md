# Code review sendiri — Tahap 4.4–4.6 (2026-12-27)
Reviewer: agen internal Verllya (requesting/receiving-code-review, fresh-eyes
atas diff sesi ini). Temuan & tindak lanjut:

1. [DIPERBAIKI] Alert tidak tampil di daftar: syncAlertsWindow mengembalikan
   alert mentah tanpa flag enabled lalu difilter habis. Root cause ditemukan
   lewat reproduksi UI, bukan tebakan.
2. [DIPERBAIKI] Watermark simbol dobel (koreksi Leo 01:45): setWatermark('')
   saja tidak cukup karena widget menerapkannya lagi sesudah data termuat;
   ditambah chartOptions features.watermark=false + watermark:{text:''} +
   penegasan sesudah ganti simbol/timeframe. Bukti screenshot 01 bersih.
3. [DIPERBAIKI] Pengaturan dari berkas cadangan masuk DOM tanpa saring:
   sanitizeSettings (enum tema/skala/crosshair, hex warna, boolean) sebelum
   applySettings. Validasi cadangan menolak kunci rahasia rekursif.
4. [DIPERBAIKI] Alert "di atas/di bawah" yang ambang sudah terlewati saat
   dibuat tidak dipicu native: evaluasi sendiri 1 detik + tanda terpicu
   persisten; kondisi memotong tetap native.
5. [DITERIMA, dicatat] Pratinjau dialog gambar mengubah gaya langsung;
   Batal mengembalikan gaya persis (terbukti tes), tetapi langkah pratinjau
   masuk riwayat undo TradeCanvas. Risiko rendah, perilaku undo tetap benar.
6. [DITERIMA, dicatat] firedKeys alert memakai condition:price; alert sama
   persis yang dibuat ulang sesudah terpicu akan langsung bertanda terpicu.
   Sesuai makna "di atas ambang" saat harga masih di atas.
7. [BELUM TAHU] WebView HP asli: chunk module lewat Gateway https lokal,
   REST /x/<alias>, WS langsung, bridge saveDownload — belum terbukti di HP.
8. [BELUM TAHU] Binance/Bybit live dari jaringan Leo (geo-block di sini).
Tidak ada order/API key/secrets; workflow/keystore tidak disentuh; tidak push.
