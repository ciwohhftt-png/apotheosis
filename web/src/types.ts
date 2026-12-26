export type ExId = 'bybit' | 'bitget' | 'binance' | 'okx';
export type MType = 'spot' | 'perp';
export type ChartType = 'candles' | 'hollow' | 'bars' | 'volcandles' | 'line' | 'step' | 'markers' | 'area' | 'hlcarea' | 'baseline' | 'columns' | 'highlow' | 'ha';
/** Mode skala harga: auto | log | persen | terindeks ke 100. */
export type ScaleMode = 'auto' | 'log' | 'pct' | 'idx';

export interface Market {
  ex: ExId;
  type: MType;
  id: string; // contoh BTCUSDT
  base: string;
  quote: string;
  tick: number; // langkah harga terkecil
  inst?: string; // id instrumen asli bursa bila beda dari id internal (OKX 1000PEPE-USDT-SWAP)
  ctVal?: number; // nilai kontrak (OKX swap: sz WS dalam kontrak, volume candle dalam base)
}

/** time = ms, waktu buka bar (UTC) */
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Ticker {
  last: number;
  chg: number; // persen 24 jam
  high: number;
  low: number;
  vol: number; // notional 24j setara-USDT (≈, perkiraan); NaN bila tidak diketahui — lihat normalisasi di exchanges.ts
}

export interface Tick {
  price: number;
  size: number;
  time: number;
}

export interface TF {
  id: string;
  /** Perkiraan durasi bar (bulan = 30 hari); untuk penyelarasan pakai unit+n, bukan ms saja. */
  ms: number;
  n: number;
  unit: 'm' | 'h' | 'D' | 'W' | 'M'; // m kecil = menit, M besar = bulan
  custom?: boolean; // TF buatan pengguna (tersimpan lokal)
  bybit?: string;
  bgS?: string; // Bitget spot
  bgP?: string; // Bitget futures
  bn?: string; // Binance spot + USD-M futures (token sama)
  ok?: string; // OKX spot + swap (token sama)
}

export const EX_NAME: Record<ExId, string> = { bybit: 'BYBIT', bitget: 'BITGET', binance: 'BINANCE', okx: 'OKX' };

type KeyParts = Pick<Market, 'ex' | 'type' | 'id'>;

/** Format kunci mirip TradingView: BYBIT:BTCUSDT (spot), BYBIT:BTCUSDT.P (perpetual) */
export const keyOf = (m: KeyParts): string => `${EX_NAME[m.ex]}:${m.id}${m.type === 'perp' ? '.P' : ''}`;
export const nameOf = (m: KeyParts): string => `${m.id}${m.type === 'perp' ? '.P' : ''}`;

export function parseKey(k: string): KeyParts | null {
  const mm = /^(BYBIT|BITGET|BINANCE|OKX):([A-Z0-9_-]+?)(\.P)?$/.exec(k);
  if (!mm) return null;
  return { ex: mm[1].toLowerCase() as ExId, type: mm[3] ? 'perp' : 'spot', id: mm[2] };
}
