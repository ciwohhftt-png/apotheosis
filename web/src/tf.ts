import type { TF } from './types';

const M = 60e3;
const H = 60 * M;
const D = 24 * H;

/**
 * Peta timeframe -> token tiap exchange (terverifikasi dari dokumen/CCXT/respons live).
 * Bitget >= 6 jam memakai varian "utc" supaya selaras 00:00 UTC seperti TradingView
 * (varian tanpa "utc" selaras UTC+8). Token yang tidak ada = timeframe tidak didukung di pasar itu.
 */
export const TFS: TF[] = [
  { id: '1m', ms: M, bybit: '1', bgS: '1min', bgP: '1m' },
  { id: '3m', ms: 3 * M, bybit: '3', bgP: '3m' },
  { id: '5m', ms: 5 * M, bybit: '5', bgS: '5min', bgP: '5m' },
  { id: '15m', ms: 15 * M, bybit: '15', bgS: '15min', bgP: '15m' },
  { id: '30m', ms: 30 * M, bybit: '30', bgS: '30min', bgP: '30m' },
  { id: '1h', ms: H, bybit: '60', bgS: '1h', bgP: '1H' },
  { id: '2h', ms: 2 * H, bybit: '120', bgP: '2H' },
  { id: '4h', ms: 4 * H, bybit: '240', bgS: '4h', bgP: '4H' },
  { id: '6h', ms: 6 * H, bybit: '360', bgS: '6Hutc', bgP: '6Hutc' },
  { id: '12h', ms: 12 * H, bybit: '720', bgS: '12Hutc', bgP: '12Hutc' },
  { id: '1D', ms: D, bybit: 'D', bgS: '1Dutc', bgP: '1Dutc' },
  { id: '3D', ms: 3 * D, bgS: '3Dutc', bgP: '3Dutc' },
  { id: '1W', ms: 7 * D, bybit: 'W', bgS: '1Wutc', bgP: '1Wutc' },
  { id: '1M', ms: 30 * D, bybit: 'M', bgS: '1Mutc', bgP: '1Mutc' },
];

export const tfById = (id: string): TF | undefined => TFS.find(t => t.id === id);

/** Awal bar berikutnya setelah bar yang mulai di prevStart (bulan = kalender UTC). */
export function nextStart(prevStart: number, tf: TF): number {
  if (tf.id === '1M') {
    const d = new Date(prevStart);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  }
  return prevStart + tf.ms;
}

/** Awal bar yang memuat waktu ts, diturunkan dari awal bar terakhir yang diketahui (lastStart <= ts). */
export function barStartFor(ts: number, lastStart: number, tf: TF): number {
  if (tf.id === '1M') {
    const d = new Date(ts);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  }
  return lastStart + Math.floor((ts - lastStart) / tf.ms) * tf.ms;
}
