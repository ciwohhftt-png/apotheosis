import { IND_DEFAULTS } from './indicators';
import type { IndCfg } from './indicators';
import type { ChartType } from './types';

export interface State {
  symbol: string;
  tf: string;
  type: ChartType;
  scale: 'auto' | 'log' | 'pct';
  theme: 'dark' | 'light';
  tz: 'local' | 'utc';
  vol: boolean;
  grid: boolean;
  watch: string[];
  favTf: string[];
  ind: IndCfg;
  /** Magnet alat gambar: titik menempel ke O/H/L/C bar terdekat. */
  magnet: boolean;
  /** Tata letak: auto (lebar >= 900) | phone | laptop (HP bisa pakai laptop). */
  layout: 'auto' | 'phone' | 'laptop';
  /** Paksa layar landscape (hanya di app Android). */
  landscape: boolean;
  /** Format angka/tanggal: en (1,234.56) | id (1.234,56). */
  numfmt: 'en' | 'id';
  /** Hitung mundur tutup bar di bawah label harga terakhir. */
  cd: boolean;
  /** Posisi toolbar gambar melayang (mode HP), pecahan 0..1 dari area chart; null = bawaan. */
  dbar: { x: number; y: number } | null;
  /** Legend OHLC dilipat (mode HP). */
  lgOff: boolean;
}

export const DEFAULTS: State = {
  symbol: 'BYBIT:BTCUSDT.P',
  tf: '1h',
  type: 'candles',
  scale: 'auto',
  theme: 'dark',
  tz: 'local',
  vol: true,
  grid: true,
  watch: ['BYBIT:BTCUSDT.P', 'BYBIT:ETHUSDT.P', 'BYBIT:SOLUSDT.P', 'BITGET:BTCUSDT.P', 'BITGET:ETHUSDT.P', 'BYBIT:BTCUSDT'],
  favTf: ['1m', '5m', '15m', '1h', '4h', '1D', '1W'],
  ind: IND_DEFAULTS,
  magnet: false,
  layout: 'auto',
  landscape: false,
  numfmt: 'en',
  cd: true,
  dbar: null,
  lgOff: false,
};

const KEY = 'apo.state.v1';

export function loadState(): State {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || '{}');
    const o: State = { ...DEFAULTS, ...j };
    if (!['auto', 'phone', 'laptop'].includes(o.layout)) o.layout = 'auto';
    o.landscape = o.landscape === true;
    if (!['en', 'id'].includes(o.numfmt)) o.numfmt = 'en';
    o.cd = o.cd !== false;
    o.lgOff = o.lgOff === true;
    const d = o.dbar as { x?: unknown; y?: unknown } | null;
    o.dbar = d && typeof d.x === 'number' && typeof d.y === 'number' && isFinite(d.x) && isFinite(d.y) ? { x: Math.min(1, Math.max(0, d.x)), y: Math.min(1, Math.max(0, d.y)) } : null;
    return o;
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveState(s: State): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* penyimpanan penuh / diblok: abaikan */
  }
}

export function cacheGet<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

export function cacheSet(k: string, v: unknown): void {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* abaikan */
  }
}
