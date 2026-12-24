// Panduan singkat di dalam app (More > How to use). Teks dua bahasa, dilewati penerjemah DOM.
import { openSheet } from './ui';
import { h } from './util';

type Row = [id: string, en: string];
const GUIDE: Array<[Row, Row[]]> = [
  [['Grafik', 'Chart'], [
    ['Geser 1 jari; cubit 2 jari untuk zoom.', 'Drag to pan; pinch to zoom.'],
    ['Ganti simbol dan interval lewat tombol di atas.', 'Change symbol and timeframe with the buttons on top.'],
    ['Indicators: tambah MA, EMA, BB, RSI, MACD, dan lainnya.', 'Indicators: add MA, EMA, BB, RSI, MACD and more.'],
  ]],
  [['Menggambar', 'Drawing'], [
    ['Buka toolbar gambar, pilih alat, lalu ketuk titik atau seret.', 'Open the drawing toolbar, pick a tool, then tap points or drag.'],
    ['Ketuk gambar untuk memilih: ganti warna, tebal, kunci, gandakan, hapus.', 'Tap a drawing to select it: color, width, lock, clone, delete.'],
    ['Brush: seret bebas. Circle: pusat lalu tepi.', 'Brush: drag freehand. Circle: center, then edge.'],
    ['Zoom: seret kotak untuk memperbesar rentang waktu itu.', 'Zoom: drag a box to enlarge that time span.'],
    ['Long/Short: entri lalu stop loss; jarak antar TP 1R.', 'Long/Short: entry, then stop loss; TP levels are 1R apart.'],
  ]],
  [['Menu More', 'More menu'], [
    ['Multi-chart: 1–16 panel tersinkron. Compare: garis pembanding %, rasio, atau spread.', 'Multi-chart: 1–16 synced panels. Compare: %, ratio or spread overlay line.'],
    ['Price alert hanya berbunyi saat app terbuka.', 'Price alerts only fire while the app is open.'],
    ['Bar Replay: ketuk candle awal, lalu play.', 'Bar Replay: tap a start candle, then play.'],
    ['Technicals, Object tree, Chart settings, Screenshot.', 'Technicals, Object tree, Chart settings, Screenshot.'],
  ]],
  [['Mode laptop', 'Laptop mode'], [
    ['Alt+T/H/V/F pilih alat; Space+seret geser; Shift kunci 45°.', 'Alt+T/H/V/F pick tools; Space+drag pans; Shift locks to 45°.'],
    ['Esc batal, Del hapus, Ctrl+Z / Ctrl+Y urung dan ulang.', 'Esc cancels, Del deletes, Ctrl+Z / Ctrl+Y undo and redo.'],
  ]],
];

export function showGuide(): void {
  const i = document.documentElement.lang === 'id' ? 0 : 1;
  const body = h(
    'div',
    { class: 'settings guide', 'data-noi18n': '' },
    ...GUIDE.map(([title, rows]) => h('section', null, h('h4', null, title[i]), h('ul', null, ...rows.map(r => h('li', null, r[i]))))),
  );
  openSheet('How to use', body, { tall: true });
}
