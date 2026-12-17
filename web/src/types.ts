export type ExId = 'bybit' | 'bitget';
export type MType = 'spot' | 'perp';
export type ChartType = 'candles' | 'hollow' | 'bars' | 'line' | 'area' | 'baseline' | 'ha';

export interface Market {
  ex: ExId;
  type: MType;
  id: string; // contoh BTCUSDT
  base: string;
  quote: string;
  tick: number; // langkah harga terkecil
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
  vol: number; // volume dalam quote
}

export interface Tick {
  price: number;
  size: number;
  time: number;
}

export interface TF {
  id: string;
  ms: number;
  bybit?: string;
  bgS?: string; // Bitget spot
  bgP?: string; // Bitget futures
}

export const EX_NAME: Record<ExId, string> = { bybit: 'BYBIT', bitget: 'BITGET' };

type KeyParts = Pick<Market, 'ex' | 'type' | 'id'>;

/** Format kunci mirip TradingView: BYBIT:BTCUSDT (spot), BYBIT:BTCUSDT.P (perpetual) */
export const keyOf = (m: KeyParts): string => `${EX_NAME[m.ex]}:${m.id}${m.type === 'perp' ? '.P' : ''}`;
export const nameOf = (m: KeyParts): string => `${m.id}${m.type === 'perp' ? '.P' : ''}`;

export function parseKey(k: string): KeyParts | null {
  const mm = /^(BYBIT|BITGET):([A-Z0-9_-]+?)(\.P)?$/.exec(k);
  if (!mm) return null;
  return { ex: mm[1].toLowerCase() as ExId, type: mm[3] ? 'perp' : 'spot', id: mm[2] };
}
