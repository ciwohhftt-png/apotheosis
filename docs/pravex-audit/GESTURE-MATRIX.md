# Matriks Gestur

| Gestur | Perilaku | Status |
|---|---|---|
| Seret 1 jari | pan chart; di atas gambar = seret gambar/handle | Implemented (tes draw/f14) |
| Cubit 2 jari | zoom masuk/keluar | Implemented (f14) |
| Ketuk | pilih gambar / lepas pilihan; crosshair mengikuti | Implemented |
| Ketuk dua kali | 0.5.0: zoom masuk ~1,8x berpusat titik ketuk (tanpa alat aktif) | Implemented (f15) |
| Tekan-tahan | 0.5.0: menu konteks chart/gambar HP + getar 12ms; seret>12px membatalkan (pan tetap) | Implemented (f15) |
| Seret sumbu harga | skala harga manual (axisPressedMouseMove LWC) | Implemented (LWC) |
| Seret sumbu waktu | zoom waktu | Implemented (LWC) |
| Double-click sumbu | reset skala (axisDoubleClickReset LWC) | Implemented (LWC) |
| Roda mouse / Ctrl+roda | zoom | Implemented (LWC) |
| Space+seret (laptop) | pan walau alat aktif | Implemented (F8) |
| Shift+seret garis | kunci 45 derajat | Implemented |
| Modal terbuka | sentuhan tidak bocor ke chart; Escape/Back menutup sheet teratas | Implemented (f14 soak) |
| Rotasi HP | layout portrait/landscape, toolbar tetap bisa diketuk | Implemented (f14) |
Belum dites di HP fisik Gehe sesudah 0.4.0/0.5.0; semua angka dari Chromium sentuh tiruan.
