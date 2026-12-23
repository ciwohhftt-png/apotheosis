# Prompt (salin ke chat baru, lampirkan zip proyek)

```text
Pakai skill lean-builder. Kalau soal chart, pakai lightweight-charts. Kalau bug masih gagal setelah 1x perbaikan, pakai systematic-debugging.

Ekstrak zip, lalu baca MULAI.md dan TUGAS.md saja dulu. Itu proyek APK Apotheosis gw; targetnya sedekat mungkin dengan TradingView (tampilan, fitur, cara pakai) dengan kode sendiri.

Kerjakan:
1. Kalau gw tulis LAPORAN HP di bawah, itu didahulukan. Masukkan ke TUGAS.md.
2. Kalau tidak, ambil tugas paling atas yang belum dicentang. Satu per satu, maksimal 3 per chat.
3. Tiap tugas: cari akar masalah, perbaiki seperlunya, cek tsc + build + tes terkait + screenshot kalau soal tampilan.
4. Selesai satu tugas: centang di TUGAS.md, tambah catatan 3 baris di HANDOFF.md, naikkan versi, jalankan tools/build-apk.sh dan tools/pack.sh, kirim APK + zip SEBELUM lanjut (jaga-jaga kena limit).
5. Jawab singkat, Bahasa Indonesia santai. Tanya cuma kalau benar-benar mentok (1 pertanyaan + usulan lo). Sebut apa yang belum dites di HP.

LAPORAN HP (kosongkan kalau tidak ada; lampirkan screenshot):
-
```

Minta audit ulang (sesekali saja, lebih boros):

```text
Pakai lean-builder. Baca MULAI.md. Periksa app lewat screenshot HP dan laptop, bandingkan dengan docs/referensi, jalankan semua tes. Jangan perbaiki dulu; tambahkan temuan ke TUGAS.md urut dari paling penting, lalu kirim zip.
```
