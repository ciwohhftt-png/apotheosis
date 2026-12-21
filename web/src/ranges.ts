/**
 * Rentang cepat bar bawah (F7): 1D 5D 1M 3M 6M YTD 1Y 5Y All. Fungsi murni (tanpa DOM/chart) supaya bisa diuji sendiri.
 * Rentang = jendela waktu yang berakhir di UJUNG bar terakhir (bar yang sedang berjalan ikut terhitung).
 * TF TIDAK diganti otomatis: rentang hanya mengatur pandangan + memuat data lama sampai menutup (feed.loadUntil).
 */
export type RangeId = '1D' | '5D' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | '5Y' | 'All';

export const RANGES: ReadonlyArray<{ id: RangeId; title: string }> = [
  { id: '1D', title: '1 day' },
  { id: '5D', title: '5 days' },
  { id: '1M', title: '1 month' },
  { id: '3M', title: '3 months' },
  { id: '6M', title: '6 months' },
  { id: 'YTD', title: 'Year to date' },
  { id: '1Y', title: '1 year' },
  { id: '5Y', title: '5 years' },
  { id: 'All', title: 'All data' },
];

/** Batas jumlah bar yang dimuat oleh tombol rentang (setara batas chart berbayar TradingView); lewat batas = berhenti + pemberitahuan. */
export const RANGE_MAX_BARS = 20000;
/** Chart memuat halaman lama saat bar terlihat paling kiri < NEAR_EDGE bar dari ujung data (chart.ts). */
export const NEAR_EDGE = 40;
/** Cadangan bar di kiri rentang: > NEAR_EDGE supaya menerapkan rentang tidak memicu muat-lama tambahan. */
export const EDGE_BARS = NEAR_EDGE + 5;
/** Rentang yang lebih sempit dari ini (mis. 1D di TF 1D = 1 bar) tetap menampilkan sekian bar supaya chart tidak jadi satu candle raksasa. */
export const MIN_VISIBLE = 10;

/** Mundur k bulan kalender (UTC), hari dijepit ke akhir bulan tujuan (31 Mar - 1 bln = 28/29 Feb); jam tetap. */
function monthsBack(ms: number, k: number): number {
  const d = new Date(ms);
  const m = d.getUTCMonth() - k;
  const last = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate(); // hari terakhir bulan tujuan (Date.UTC menormalkan bulan < 0)
  return Date.UTC(d.getUTCFullYear(), m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
}

/**
 * Awal rentang (ms) untuk jendela yang berakhir di endMs; null = All (semua data). 1D/5D = 24/120 jam persis, bulan/tahun = kalender UTC,
 * YTD = 1 Januari 00:00 pada zona waktu chart (tz) tahun endMs.
 */
export function rangeStart(id: RangeId, endMs: number, tz: 'local' | 'utc'): number | null {
  switch (id) {
    case '1D':
      return endMs - 864e5;
    case '5D':
      return endMs - 5 * 864e5;
    case '1M':
      return monthsBack(endMs, 1);
    case '3M':
      return monthsBack(endMs, 3);
    case '6M':
      return monthsBack(endMs, 6);
    case '1Y':
      return monthsBack(endMs, 12);
    case '5Y':
      return monthsBack(endMs, 60);
    case 'YTD': {
      const d = new Date(endMs - 1); // ujung bar terakhir tepat 1 Januari = bar terakhir milik tahun lalu
      return tz === 'utc' ? Date.UTC(d.getUTCFullYear(), 0, 1) : new Date(d.getFullYear(), 0, 1).getTime();
    }
    default:
      return null;
  }
}

/** Indeks bar pertama dengan time >= ms (data urut naik); data.length bila tidak ada. */
export function lowerBound(data: ReadonlyArray<{ time: number }>, ms: number): number {
  let lo = 0;
  let hi = data.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (data[mid].time < ms) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
