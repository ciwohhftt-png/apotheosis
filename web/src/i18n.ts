// F12: i18n EN/ID. Sumber tetap bahasa Inggris; mode id menerjemahkan DOM lewat kamus (ganti bahasa = muat ulang).
export type Lang = 'en' | 'id';

const ID: Record<string, string> = {};
`How to use=Cara pakai|Circle=Lingkaran|Zoom box=Zoom kotak|Zoom box is too narrow=Kotak zoom terlalu sempit|Brush: drag to draw freehand=Kuas: seret untuk menggambar bebas|Circle: tap the center then the edge, or drag=Lingkaran: ketuk pusat lalu tepi, atau seret|Zoom: drag a box over the bars to enlarge=Zoom: seret kotak di atas bar yang mau diperbesar|Color by previous close=Warna ikut close sebelumnya|Body=Badan|Border=Tepi|Wick=Sumbu|Legend=Legenda|Scale=Skala|Canvas=Kanvas|Title=Judul|OHLC values=Nilai OHLC|Legend background=Latar legenda|Last price label=Label harga terakhir|Price line=Garis harga|No overlapping labels=Label tidak bertumpuk|Background=Latar|Vertical lines=Garis vertikal|Horizontal lines=Garis horizontal|Crosshair=Garis kursor|Scale text=Teks skala|Watermark=Tanda air|Top margin %=Margin atas %|Bottom margin %=Margin bawah %|Right margin (bars)=Margin kanan (bar)|Reset=Reset|Zoom in=Perbesar|Zoom out=Perkecil|Reset zoom=Atur ulang zoom|Keep=Pakai|Revert=Kembalikan|Bar Replay=Putar Ulang Bar|Follow price=Ikuti harga|Record video=Rekam video|Stop recording=Hentikan rekaman|Saving video…=Menyimpan video…|Recording failed=Rekaman gagal|Video recording is not supported on this device=Perangkat ini tidak bisa merekam video|Recording stopped at the 3 minute limit=Rekaman berhenti di batas 3 menit|Replay=Replay|Play=Putar|Pause=Jeda|Step back=Mundur 1 bar|Step forward=Maju 1 bar|Choose start bar=Pilih bar awal|Exit replay=Keluar replay|Replay speed=Kecepatan replay|Tap a candle to start replay=Ketuk candle untuk mulai replay|No data to replay yet=Belum ada data untuk replay|Replay reached the latest closed bar=Replay sampai di bar tertutup terakhir|Add Symbol=Tambah Simbol|Add symbol=Tambah simbol|Add list=Tambah daftar|Add to watchlist=Tambah ke daftar pantau|All=Semua|All data=Semua data|All drawings removed=Semua gambar dihapus|All lists=Semua daftar|All timeframes=Semua interval|Annotation=Anotasi|App settings=Setelan aplikasi|Area=Area|Bar countdown=Hitung mundur bar|Bars=Batang|Baseline=Garis dasar|Blue=Biru|Body down=Badan turun|Body up=Badan naik|Border down=Tepi turun|Border up=Tepi naik|Cancel=Batal|Candle preset=Preset candle|Candles=Candle|Channel=Kanal|Chart=Grafik|Chart settings=Setelan grafik|Chart time=Waktu grafik|Chart toolbar=Toolbar grafik|Chart type=Tipe grafik|Chg%=Ubah%|Clear=Bersihkan|Clear all drawings=Hapus semua gambar|Clone=Gandakan|Clone drawing=Gandakan gambar|Close=Tutup|Close menu=Tutup menu|Color=Warna|Connection problem=Masalah koneksi|Couldn't load all older data. Showing what's loaded.=Tidak semua data lama termuat. Menampilkan yang ada.|Create=Buat|Cursor=Kursor|Cursor (Esc)=Kursor (Esc)|Cyan=Sian|Dark=Gelap|Dashed=Putus-putus|Date range=Rentang tanggal|Delete drawing=Hapus gambar|Delete list=Hapus daftar|Delete selected drawing=Hapus gambar terpilih|Device=Perangkat|Done=Selesai|Done editing=Selesai mengedit|Dotted=Titik-titik|Drag to resize (double-click to reset)=Seret untuk ubah lebar (klik ganda untuk reset)|Drawing tools=Alat gambar|Drawings=Gambar|Drawings hidden=Gambar disembunyikan|Drawings locked: they can no longer be selected or moved=Gambar dikunci: tidak bisa dipilih atau digeser|Drawings unlocked=Kunci gambar dibuka|Drawings visible=Gambar ditampilkan|EMA lengths=Panjang EMA|Edit symbols=Edit simbol|Edit text=Edit teks|Entry=Entri|Exit fullscreen=Keluar layar penuh|Fib extension=Fib extension|Fill=Isi|Flag symbol=Tandai simbol|Flagged symbols=Simbol ditandai|Fullscreen=Layar penuh|Go to latest bar=Ke bar terbaru|Gray=Abu-abu|Green=Hijau|Grid=Kisi|Grid lines=Garis kisi|H-line=Garis H|Hide=Sembunyikan|Hide all drawings=Sembunyikan semua gambar|Hollow candles=Candle kosong|Horizontal line=Garis horizontal|Indicators=Indikator|Landscape=Lanskap|Last=Terakhir|Layout=Tata letak|Light=Terang|Line=Garis|Line style=Jenis garis|Line width=Tebal garis|List=Daftar|List menu=Menu daftar|List name=Nama daftar|Lists=Daftar|Loading…=Memuat…|Lock=Kunci|Lock all drawings=Kunci semua gambar|Lock drawing=Kunci gambar|Long position=Posisi Long|Magnet off=Magnet mati|Magnet on: points snap to open, high, low, close=Magnet aktif: titik menempel ke open, high, low, close|Measure=Ukur|More=Lainnya|Move toolbar=Pindahkan toolbar|My lists=Daftar saya|New list=Daftar baru|No drawings on this symbol=Belum ada gambar di simbol ini|No indicators=Tidak ada indikator|No symbols found.=Simbol tidak ditemukan.|Not financial advice. Market data may be delayed or incomplete.=Bukan nasihat keuangan. Data pasar bisa tertunda atau tidak lengkap.|Number format=Format angka|Object tree=Daftar objek|Off=Mati|On=Aktif|Open chart=Buka grafik|Orange=Oranye|Orientation=Orientasi|Parallel channel=Kanal paralel|Phone=HP|Positions=Posisi|Price scale=Skala harga|Purple=Ungu|RSI length=Panjang RSI|Ray=Sinar|Rect=Kotak|Rectangle=Persegi panjang|Red=Merah|Redo=Ulangi|Redo (Ctrl+Y)=Ulangi (Ctrl+Y)|Redo last change=Ulangi perubahan|Remove=Hapus|Remove all drawings=Hapus semua gambar|Remove drawings=Hapus gambar|Remove flag=Lepas tanda|Remove from list=Keluarkan dari daftar|Remove selected=Hapus yang dipilih|Rename list=Ganti nama daftar|Reset chart view=Reset tampilan grafik|Resize panel=Ubah lebar panel|Save=Simpan|Screenshot=Tangkapan layar|Screenshot failed=Gagal mengambil tangkapan layar|Search symbol=Cari simbol|Search symbol, e.g. BTC or ETHUSDT=Cari simbol, mis. BTC atau ETHUSDT|Shapes=Bentuk|Share=Bagikan|Share chart=Bagikan grafik|Short position=Posisi Short|Show=Tampilkan|Show all drawings=Tampilkan semua gambar|Side panels=Panel samping|Solid=Penuh|Switch list=Ganti daftar|Symbol=Simbol|Symbol list is not loaded yet. Check your connection and reopen this panel.=Daftar simbol belum termuat. Cek koneksi lalu buka lagi panel ini.|Take profit levels=Level take profit|Tap a timeframe to open it. Press and hold (or right-click) to add or remove it from the quick bar.=Ketuk interval untuk membuka. Tekan lama (atau klik kanan) untuk menambah/menghapus dari bar cepat.|Text=Teks|Theme=Tema|This list is empty.=Daftar ini kosong.|Time zone=Zona waktu|Timeframe=Interval|Toggle fullscreen=Layar penuh|Toggle legend=Tampilkan/sembunyikan legenda|Trend=Tren|Trend line=Garis tren|Trend lines=Garis tren|Type text=Ketik teks|Undo=Urungkan|Undo (Ctrl+Z)=Urungkan (Ctrl+Z)|Undo last change=Urungkan perubahan|Unlock=Buka kunci|Unlock all drawings=Buka kunci semua gambar|Unlock drawing=Buka kunci gambar|V-line=Garis V|Vertical line=Garis vertikal|Watchlist=Daftar Pantau|White=Putih|Wick down=Sumbu turun|Wick up=Sumbu naik|Year to date=Sejak awal tahun|Language=Bahasa|Download=Unduh|Download chart=Unduh grafik|Technical-analysis charts for Bybit and Bitget (spot and perpetual). Market data comes from the public APIs of both exchanges. No account, no API key, no trading.=Grafik analisis teknikal untuk Bybit dan Bitget (spot dan perpetual). Data pasar dari API publik kedua exchange. Tanpa akun, tanpa API key, tanpa trading.|Charts powered by TradingView Lightweight Charts™ (Apache-2.0), © TradingView, Inc. Apotheosis is an independent app and is not affiliated with TradingView, Bybit or Bitget.=Grafik memakai TradingView Lightweight Charts™ (Apache-2.0), © TradingView, Inc. Apotheosis aplikasi independen dan tidak terafiliasi dengan TradingView, Bybit, atau Bitget.|Settings=Setelan|Indicator=Indikator|Trend line: tap two points, or drag=Garis tren: ketuk dua titik, atau seret|Ray: tap two points, or drag=Sinar: ketuk dua titik, atau seret|Horizontal line: tap or drag, release to place=Garis horizontal: ketuk atau seret, lepas untuk menaruh|Vertical line: tap or drag, release to place=Garis vertikal: ketuk atau seret, lepas untuk menaruh|Rectangle: tap two corners, or drag=Persegi: ketuk dua sudut, atau seret|Parallel channel: tap 3 points (2 for the base line, 1 for the width)=Kanal paralel: ketuk 3 titik (2 garis dasar, 1 lebar)|Fib retracement: tap two points, or drag=Fib retracement: ketuk dua titik, atau seret|Fib extension: tap 3 points (start, end of the move, end of the pullback)=Fib extension: ketuk 3 titik (awal, ujung gerak, ujung pullback)|Measure: tap two points, or drag=Ukur: ketuk dua titik, atau seret|Text: tap where it goes, then type. Tap the selected text again to edit it=Teks: ketuk posisinya lalu ketik. Ketuk lagi teks terpilih untuk mengedit|Long position: tap entry then stop loss, or drag from entry to stop. TP levels are 1R apart=Posisi Long: ketuk entri lalu stop loss, atau seret. Jarak antar TP 1R|Short position: tap entry then stop loss, or drag from entry to stop. TP levels are 1R apart=Posisi Short: ketuk entri lalu stop loss, atau seret. Jarak antar TP 1R`
  .split('|').forEach(p => {
    const i = p.indexOf('=');
    ID[p.slice(0, i)] = p.slice(i + 1);
  });

// Label rentang (hanya tombol .rg, supaya label interval 1D/1M tidak ikut berubah)
const RG: Record<string, string> = { '1D': '1H', '5D': '5H', '1M': '1B', '3M': '3B', '6M': '6B', '1Y': '1T', '5Y': '5T', All: 'Semua' };

const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Replay · (.*)$/, m => `Replay · ${m[1]}`],
  [/^Range: (.*)$/, m => `Rentang: ${tr(m[1])}`],
  [/^Line style: (.*)$/, m => `Jenis garis: ${tr(m[1])}`],
  [/^Connection problem: (.*)$/, m => `Masalah koneksi: ${m[1]}`],
  [/^Screenshot saved: (.*)$/, m => `Tangkapan layar disimpan: ${m[1]}`],
  [/^Remove (.+)$/, m => `Hapus ${m[1]}`],
  [/^Sort by (.+)$/, m => `Urutkan: ${tr(m[1])}`],
  [/^Add to (.+)$/, m => `Tambah ke ${m[1]}`],
  [/^Delete "(.*)" and its (\d+) symbols?\?$/, m => `Hapus "${m[1]}" beserta ${m[2]} simbolnya?`],
];

function tr(s: string): string {
  if (Object.prototype.hasOwnProperty.call(ID, s)) return ID[s];
  for (const [re, f] of RULES) {
    const m = s.match(re);
    if (m) return f(m);
  }
  return s;
}

const ATTRS = ['aria-label', 'title', 'placeholder'];

function text(n: Text): void {
  const raw = n.data;
  const key = raw.trim();
  const p = n.parentElement;
  if (!key || !p || p.closest('script,style,textarea,[data-noi18n]')) return;
  const out = p.classList.contains('rg') ? RG[key] ?? key : tr(key);
  if (out !== key) n.data = raw.replace(key, () => out);
}

function attrs(el: Element): void {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v === null) continue;
    const out = tr(v);
    if (out !== v) el.setAttribute(a, out);
  }
}

function walk(n: Node): void {
  if (n.nodeType === Node.TEXT_NODE) return text(n as Text);
  if (!(n instanceof Element)) return;
  attrs(n);
  n.childNodes.forEach(walk);
}

export function initI18n(lang: Lang): void {
  document.documentElement.lang = lang;
  if (lang !== 'id') return;
  walk(document.body);
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') text(m.target as Text);
      else attrs(m.target as Element);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
