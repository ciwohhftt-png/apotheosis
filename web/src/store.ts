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
};

const KEY = 'apo.state.v1';

export function loadState(): State {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...j };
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
