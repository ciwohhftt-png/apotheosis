# Desain Data: Kolom Vol + Backup/Restore JSON — 2026-12-26

Peran DATA/RISET internal Verllya. **Desain saja**: tidak ada kode/format data diubah, tidak push.
Dasar: `docs/data-audit-internal-20261226.md`, `web/src/{types,exchanges,store,lists,watchui,draw,alerts,util}.ts`.
Rekomendasi terbaik tiap topik ditandai ★ + alasan; keputusan Leo dikumpulkan di §4.

## 0. Ringkasan rekomendasi

| Topik | ★ Rekomendasi | Alasan singkat |
|---|---|---|
| Satuan Vol | Normalisasi ke **notional 24j setara-USDT (≈)** di `Ticker.vol` | Satu-satunya satuan yang bisa dibandingkan/sortir lintas exchange & spot/perp |
| Kolom Vol | Laptop saja, urutan `Simbol \| Terakhir \| Perub% \| Vol`, tampil bila panel ≥300px, bisa dimatikan di menu kolom | Urutan lama tidak digeser; panel 260px tetap terbaca |
| Backup | Satu file JSON berversi, **Ganti semua** (replace) + snapshot pra-restore otomatis; gabung (merge) tahap 2 | Replace bisa divalidasi atomik & di-rollback; merge penuh konflik semantik |
| Webhook alert | **Tidak** ikut backup secara bawaan | URL webhook bisa mengandung token = rahasia |
| Daftar bawaan/limit | Pertahankan apa adanya | Label sumber kini tampil; limit belum terbukti jadi masalah |

## 1. Kolom Vol watchlist + normalisasi satuan

### 1.1 Satuan saat ini (terbukti dari kode) — belum seragam

`types.ts:33` mengklaim `Ticker.vol` = "volume dalam quote", tapi isinya beda-beda:

| Exchange | Spot | Perpetual | Satuan nyata |
|---|---|---|---|
| Binance `quoteVolume` | ✓ | ✓ | Quote (USDT/USDC/FDUSD, tapi spot juga BTC/ETH/BNB) |
| Bybit `turnover24h` | ✓ | ✓ (linear) | Quote |
| Bitget `usdtVolume` | ✓ | ✓ | Sudah setara-USDT (bukan quote asli) |
| OKX `volCcy24h` | quote | **base** | Spot=quote, swap=base (mis. BTC, bukan USDT) |

Akibat nyata hari ini (Vol belum tampil, tapi sudah dipakai): Explore memilih "bursa volume
terbesar" per koin (`main.ts:1008`) — OKX perp selalu kalah karena nilainya lebih kecil
sebesar faktor harga (±100.000× untuk BTC). Pasangan quote non-stable (mis. `ETHBTC`)
juga tidak sebanding dengan pasangan USDT bila ditampilkan/disortir mentah.

### 1.2 ★ Normalisasi: `Ticker.vol` = notional 24j setara-USDT, perkiraan

Pertahankan nama field `vol` (hindari churn), ubah komentar semantiknya jadi kontrak tegas:
*"notional 24j setara-USDT (≈); `NaN` bila tidak diketahui"*. Rumus per sumber:

- **Binance/Bybit**: quote stable (USDT/USDC/FDUSD) → apa adanya. Quote BTC/ETH/BNB →
  `vol × harga <QUOTE>USDT` dari peta ticker spot exchange yang sama (sudah terunduh,
  tanpa request baru); ticker konversi tidak ada → `NaN` (tampil `–`, sortir paling akhir),
  **jangan** 0 (0 terlihat seperti "tidak ada perdagangan").
- **Bitget**: `usdtVolume` apa adanya.
- **OKX spot**: seperti Binance/Bybit. **OKX perp**: `volCcy24h (base) × last`.
  Ini perkiraan (harga rata-rata 24j tidak tersedia), galatnya seorde gerak harga harian —
  cukup untuk urutan besaran & sortir, makanya label satuan pakai "≈" (lihat 1.3).
- **Jebakan 1000×**: simbol OKX seperti `1000PEPE-USDT-SWAP` — apakah `volCcy24h` dalam
  PEPE atau 1000PEPE belum terbukti. Wajib fixture pembanding besaran vs Binance/Bybit
  untuk simbol ini sebelum rilis; jangan menebak faktor koreksi.
- Volume candle chart (`Candle.volume`, base) **tidak** disentuh — beda konsep, di luar lingkup.

Gerbang verifikasi implementasi nanti: fixture 8 kategori (4 exchange × spot/perp) untuk
BTCUSDT(.P) harus seorde besaran yang sama; satu pasangan quote-BTC; satu simbol 1000× OKX;
tes unit rumus konversi + `NaN`. Tanpa probe live, jangan klaim angka live benar.

### 1.3 ★ Tampilan

- **Laptop saja** (tabel panel kanan). HP tidak ditambah kolom/baris Vol di v1: baris HP sudah
  padat (nama+sumber+harga+Perub%); Vol HP = keputusan terpisah bila Leo minta.
- Urutan `Simbol | Terakhir | Perub% | Vol` — Vol paling kanan, kolom lama tidak bergeser.
  Header `Vol` + tooltip/aria "Volume 24 jam, setara USDT (perkiraan)"; tanpa simbol `$`
  (USDC/FDUSD ikut terhitung, `$` akan berbohong halus).
- Format ringkas pakai `fmtCompact` yang sudah ada (locale id: `12,4B`, `850,12M`, `1,23K`),
  tabular-nums, rata kanan. Lebar trek usulan: Vol 56px, Perub% 60px, Terakhir 68px,
  Simbol sisa (flex, ellipsis seperti sekarang).
- **Panel sempit**: Vol tampil bila lebar panel ≥300px (bawaan 325 & spec 305 tampil),
  di bawah itu disembunyikan otomatis dan trek kembali persis 3 kolom yang sudah lolos tes
  (260px terbukti aman). Berdasarkan lebar panel (`rpw`/container), bukan lebar jendela.
- **Menu kolom**: tambah toggle `Vol` di `WatchPrefs` (`vol: boolean`, bawaan `true`) sejajar
  toggle Terakhir/Perub% yang ada. Toggle mati = sembunyi di semua lebar; toggle nyala tetap
  kalah dari aturan <300px (tulis keterangan itu di menu, jangan diam-diam beda).
- **Sortir**: tambah kolom sortir `vol` (`rps: "vol+"/"vol-"`, klik pertama = terbesar dulu,
  tanpa ticker/`NaN` selalu akhir, seri stabil — pola `sortKeys` yang ada). Nilai `rps` baru
  aman untuk downgrade: versi lama `cleanSort` menolaknya → urutan daftar.
- **Basi/gagal**: ikut penanda yang sudah ada — baris basi diredupkan, belum-muat/gagal/
  tidak-ada-data tampil `–` dibedakan banner, Vol tidak pernah tampil seolah live.
- ChgAbs (perubahan absolut): **jangan** ditambah sekarang — panel sudah 4 kolom; bila Leo
  mau, itu pengganti salah satu kolom, bukan kolom kelima.

## 2. Backup/restore JSON resmi

### 2.1 ★ Skema file (versi 1)

Satu file `apotheosis-backup-YYYYMMDD-HHmm.json`, amplop berversi, isi per seksi = bentuk
data yang sudah ada (bukan format baru per seksi), supaya validator lama bisa dipakai ulang:

```json
{
  "app": "apotheosis",
  "schema": 1,
  "exportedAt": "2026-12-26T14:40:00+07:00",
  "appVersion": "x.y.z",
  "sections": {
    "state":   { "...": "isi apo.state.v1 (watchlist, flags, pengaturan, indikator, candle, prefs)" },
    "watchui": { "...": "isi apo.watchui.v1 (toggle kolom, grup, lipatan)" },
    "draw":    { "BYBIT:BTCUSDT.P": ["...gambar per kunci simbol (apo.draw.v2)"] },
    "alerts":  { "alerts": ["...tanpa webhook"], "log": ["..."] }
  }
}
```

- **Inti v1** = 4 seksi di atas (watchlist+pengaturan di `state`, gambar, alert — sesuai tugas).
  Seksi opsional tahap berikut (skema sudah mengizinkan, importer mengabaikan yang tak dikenal):
  `layouts` (`apo.layouts.v1`), `indtpl`/`indfav`, `tfCustom` (`apo.tf.custom.v1`),
  `multi` (`apo.multi.v1`), `journal` (`apo.journal.v1`), `paper` (`apo.paper.v1`).
- **Tidak pernah ikut**: cache pasar `apo.markets.v1` (bisa diunduh ulang), karantina
  `apo.state.corrupt.*`, snapshot pra-restore, dan rahasia apa pun. App memang tanpa API key;
  satu-satunya rahasia potensial adalah **URL webhook alert** (bisa berisi token) →
  ★ dibuang saat export, dengan catatan di layar export; opsi "sertakan webhook" hanya bila
  Leo eksplisit minta, bawaan mati + peringatan. Jurnal (bila nanti ikut) = teks pribadi →
  peringatan "file ini berisi catatan & pengaturanmu, simpan baik-baik" di layar export.
- Export murni baca-saja dari localStorage; tapi begitu file beredar, skemanya jadi janji
  kompatibilitas — karena itu skema perlu persetujuan Leo **sebelum** implementasi, bukan sesudah.
- Mekanisme simpan/bagi file di WebView Android (unduh blob vs share sheet vs bridge native)
  belum terbukti — audit jalur file itu bagian implementasi, jangan diasumsikan jalan.

### 2.2 Validasi & migrasi (import = jalur paling berisiko, perlakukan begitu)

1. Batas ukuran file 10 MB; JSON harus objek, `app` cocok, `schema` bilangan bulat.
   `schema` lebih baru dari yang didukung → **tolak utuh** dengan pesan "backup dari versi
   lebih baru, perbarui aplikasi" (jangan restore sebagian diam-diam).
2. `schema` lebih lama → rantai migrasi murni `migrate1to2(...)` per versi, dites fixture;
   seksi hilang = seksi itu tidak diubah (restore parsial hanya per seksi utuh, bukan per field).
3. Setiap seksi melewati **pembersih yang sama dengan load normal** — `normLists`/`tidy`
   (limit 30/300, dedupe kunci penuh), `cleanInd`/`cleanPrefs`/`cleanCandle`,
   `sanitizeDrawings` (maks 200/simbol), `migrateAlerts` (maks 50) — tidak pernah menulis
   mentah ke localStorage. Field tak dikenal dibuang.
4. **Laporan sebelum menulis**: layar pratinjau berisi tanggal export, jumlah daftar/simbol/
   gambar/alert yang akan masuk, dan yang dibuang/dipotong karena limit/invalid (angka persis,
   bukan diam-diam seperti celah audit D3-4). Batal = tidak ada yang berubah.
5. Alert hasil restore: `expiresAt` lewat → `expired`; `armed`/`side` dihitung ulang dari
   harga saat restore supaya tidak langsung bunyi karena keadaan lama; `done` tetap `done`.

### 2.3 ★ Konflik restore: Ganti semua dulu, gabung nanti

- **v1: Ganti semua (replace)** untuk seksi yang ada di file, sesudah pratinjau + konfirmasi.
  Sebelum menulis, simpan snapshot keadaan sekarang ke satu slot internal
  `apo.backup.prerestore` (+ tawarkan unduh file-nya) → ada jalan pulang satu ketuk
  "Pulihkan keadaan sebelum restore terakhir" selama slot itu ada.
- Atomik semampunya: validasi semua seksi dulu, baru tulis; tulis gagal di tengah (kuota)
  → pulihkan dari snapshot pra-restore dan laporkan jujur, jangan setengah jadi.
  Sesudah restore berhasil: muat ulang app supaya semua modul membaca keadaan baru konsisten.
- **Gabung (merge) ditunda**: semantiknya belum jelas (daftar nama sama isi beda, id gambar
  tabrakan, alert duplikat bunyi dobel, pengaturan siapa yang menang). Bila Leo mau merge,
  aturan usulan: watchlist gabung per nama daftar (simbol union, dedupe kunci penuh, limit
  tetap), gambar union per simbol per `id` (tabrakan id = file menang), alert union dedupe
  `key+conds+trigger`, pengaturan tetap milik perangkat. Itu keputusan produk tersendiri.

## 3. Daftar bawaan & limit

- ★ **Daftar bawaan dipertahankan** (`DEFAULT_WATCH`: BTC/ETH/SOL perp Bybit, BTC/ETH perp
  Bitget, BTC spot Bybit). Alasan lama untuk menghapus duplikat Bitget sudah gugur: label
  sumber kini tampil di tabel, jadi duplikat itu justru menunjukkan kemampuan multi-exchange.
  Hanya berpengaruh ke instalasi baru; mengubahnya = selera produk Leo.
- ★ **Limit dipertahankan**: 30 daftar / 300 simbol per daftar / nama 30 karakter.
  Refresh ticker memang per kategori (bukan per simbol), tapi render 300 baris di HP sudah
  beban DOM nyata; menaikkan limit tanpa bukti Leo mentok = risiko performa tanpa manfaat.
  Yang perlu diperbaiki bukan angkanya, tapi kejujurannya: pemotongan saat load/import
  dilaporkan (sudah masuk desain 2.2.4; untuk load normal = perbaikan aman terpisah).
- Daftar kosong yang "bangkit lagi" jadi bawaan (`lists: []` → default): biarkan. Satu daftar
  kosong yang valid sudah bisa dipertahankan pengguna; membedakan "sengaja kosong total"
  butuh penanda format baru demi kasus pinggiran.

## 4. Aman dikerjakan vs menunggu Leo

**Aman tanpa keputusan Leo** (tidak mengubah format data/tampilan yang dijanjikan):

1. Perbaiki normalisasi `Ticker.vol` (§1.2) + komentar kontrak + tes fixture 8 kategori —
   ini koreksi data yang sudah salah hari ini (Explore), bukan fitur baru. *(Catatan: hasil
   Explore bisa berubah urutan bursanya — itu perbaikan, tapi koordinator/Leo perlu tahu.)*
2. Tes unit pembersih yang akan dipakai import (`normLists`, `sanitizeDrawings`,
   `migrateAlerts`) dengan fixture rusak/kelebihan limit.
3. Audit jalur simpan/bagi file di WebView Android (baca-saja) supaya desain export realistis.

**Menunggu keputusan Leo** (jangan implementasi sepihak):

1. Kolom Vol tampil atau tidak; bawaan nyala/mati; ambang sembunyi 300px; Vol di HP atau tidak.
2. Skema backup §2.1 disetujui; cakupan inti saja vs +jurnal/layout/template/TF kustom/multi/paper.
3. Restore Ganti-semua saja (★) vs sekalian Gabung; webhook ikut (bawaan: tidak) atau tidak.
4. Ubah daftar bawaan / naikkan limit — ★ rekomendasi: tidak dua-duanya.

## 5. Urutan implementasi bila Leo menyetujui (untuk koordinator)

A. Normalisasi Vol + fixture → QA Explore & sortir. B. Kolom Vol laptop + toggle + breakpoint
260/300/305/325/560px screenshot. C. Export JSON (baca-saja) → D. Import replace + pratinjau +
snapshot pra-restore + tes file rusak/versi baru/kelebihan limit. Setiap langkah suite lama
tetap hijau; bukti HP asli tetap BLOCKED terpisah, tidak diklaim dari mock.
