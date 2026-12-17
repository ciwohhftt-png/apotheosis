import { getJSON } from './net';
import type { Candle, ExId, Market, MType, Ticker, TF } from './types';
import type { WsSpec } from './ws';

export interface CandleOpts {
  /** Ambil candle yang lebih lama dari bar dengan waktu buka ini (ms). Tanpa ini = halaman terbaru. */
  before?: number;
  /** Jumlah candle untuk halaman terbaru (dipakai polling). */
  limit?: number;
}

export interface Exchange {
  id: ExId;
  markets(): Promise<Market[]>;
  tickers(type: MType): Promise<Map<string, Ticker>>;
  supports(m: Market, tf: TF): boolean;
  /** Hasil selalu urut naik (terlama dulu). */
  candles(m: Market, tf: TF, o: CandleOpts): Promise<Candle[]>;
  ws(m: Market): WsSpec;
}

const num = (x: unknown): number => Number(x);

const mk = (t: unknown, o: unknown, h: unknown, l: unknown, c: unknown, v: unknown): Candle => ({
  time: num(t),
  open: num(o),
  high: num(h),
  low: num(l),
  close: num(c),
  volume: num(v) || 0,
});

const valid = (c: Candle): boolean =>
  isFinite(c.time) && isFinite(c.open) && isFinite(c.high) && isFinite(c.low) && isFinite(c.close);

function bybitResult(j: any): any {
  if (!j || j.retCode !== 0) throw new Error('Bybit: ' + ((j && j.retMsg) || 'respons tidak valid'));
  return j.result;
}

function bitgetData(j: any): any {
  if (!j || j.code !== '00000') throw new Error('Bitget: ' + ((j && j.msg) || 'respons tidak valid'));
  return j.data;
}

/* ------------------------------ Bybit v5 ------------------------------ */

const bybit: Exchange = {
  id: 'bybit',

  async markets() {
    const out: Market[] = [];
    const spot = bybitResult(await getJSON('/x/bybit/v5/market/instruments-info?category=spot'));
    for (const r of spot.list as any[]) {
      if (r.status !== 'Trading') continue;
      out.push({ ex: 'bybit', type: 'spot', id: r.symbol, base: r.baseCoin, quote: r.quoteCoin, tick: num(r.priceFilter?.tickSize) || 0.01 });
    }
    let cursor = '';
    for (let page = 0; page < 10; page++) {
      const q = 'category=linear&limit=1000' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
      const lin = bybitResult(await getJSON('/x/bybit/v5/market/instruments-info?' + q));
      for (const r of lin.list as any[]) {
        if (r.status !== 'Trading' || r.contractType !== 'LinearPerpetual') continue;
        out.push({ ex: 'bybit', type: 'perp', id: r.symbol, base: r.baseCoin, quote: r.quoteCoin, tick: num(r.priceFilter?.tickSize) || 0.01 });
      }
      cursor = lin.nextPageCursor || '';
      if (!cursor) break;
    }
    return out;
  },

  async tickers(type) {
    const r = bybitResult(await getJSON(`/x/bybit/v5/market/tickers?category=${type === 'spot' ? 'spot' : 'linear'}`));
    const out = new Map<string, Ticker>();
    for (const t of r.list as any[]) {
      out.set(t.symbol, {
        last: num(t.lastPrice),
        chg: num(t.price24hPcnt) * 100,
        high: num(t.highPrice24h),
        low: num(t.lowPrice24h),
        vol: num(t.turnover24h),
      });
    }
    return out;
  },

  supports: (_m, tf) => !!tf.bybit,

  async candles(m, tf, o) {
    const q = new URLSearchParams({
      category: m.type === 'spot' ? 'spot' : 'linear',
      symbol: m.id,
      interval: tf.bybit!,
      limit: String(o.limit ?? 1000),
    });
    if (o.before != null) q.set('end', String(o.before - 1)); // end inklusif
    const r = bybitResult(await getJSON('/x/bybit/v5/market/kline?' + q.toString()));
    // Bybit: terbaru dulu -> balik jadi urut naik
    const cs = (r.list as string[][]).map(a => mk(a[0], a[1], a[2], a[3], a[4], a[5])).filter(valid).reverse();
    return o.before != null ? cs.filter(c => c.time < o.before!) : cs;
  },

  ws(m) {
    return {
      url: `wss://stream.bybit.com/v5/public/${m.type === 'spot' ? 'spot' : 'linear'}`,
      sub: { op: 'subscribe', args: ['publicTrade.' + m.id] },
      ping: '{"op":"ping"}',
      pingMs: 20000,
      parse(j) {
        if (!j || typeof j.topic !== 'string' || !j.topic.startsWith('publicTrade.') || !Array.isArray(j.data)) return null;
        return (j.data as any[])
          .map(d => ({ price: num(d.p), size: num(d.v), time: num(d.T) }))
          .filter(t => isFinite(t.price) && isFinite(t.time));
      },
    };
  },
};

/* ------------------------------ Bitget v2 ------------------------------ */

const bitget: Exchange = {
  id: 'bitget',

  async markets() {
    const out: Market[] = [];
    const spot = bitgetData(await getJSON('/x/bitget/api/v2/spot/public/symbols'));
    for (const r of spot as any[]) {
      if (r.status !== 'online') continue;
      out.push({ ex: 'bitget', type: 'spot', id: r.symbol, base: r.baseCoin, quote: r.quoteCoin, tick: Math.pow(10, -num(r.pricePrecision)) });
    }
    const mix = bitgetData(await getJSON('/x/bitget/api/v2/mix/market/contracts?productType=USDT-FUTURES'));
    for (const r of mix as any[]) {
      if (r.symbolType !== 'perpetual' || r.symbolStatus !== 'normal') continue;
      const tick = num(r.priceEndStep) * Math.pow(10, -num(r.pricePlace));
      out.push({ ex: 'bitget', type: 'perp', id: r.symbol, base: r.baseCoin, quote: r.quoteCoin, tick: tick > 0 ? tick : 0.01 });
    }
    return out;
  },

  async tickers(type) {
    const url =
      type === 'spot'
        ? '/x/bitget/api/v2/spot/market/tickers'
        : '/x/bitget/api/v2/mix/market/tickers?productType=USDT-FUTURES';
    const rows = bitgetData(await getJSON(url)) as any[];
    const out = new Map<string, Ticker>();
    for (const t of rows) {
      out.set(t.symbol, {
        last: num(t.lastPr),
        chg: num(t.change24h) * 100, // Bitget mengirim rasio (-0.0729 = -7.29%)
        high: num(t.high24h),
        low: num(t.low24h),
        vol: num(t.usdtVolume),
      });
    }
    return out;
  },

  supports: (m, tf) => !!(m.type === 'spot' ? tf.bgS : tf.bgP),

  async candles(m, tf, o) {
    const spot = m.type === 'spot';
    const g = (spot ? tf.bgS : tf.bgP)!;
    const base = spot ? '/x/bitget/api/v2/spot/market/' : '/x/bitget/api/v2/mix/market/';
    const common = `symbol=${encodeURIComponent(m.id)}&granularity=${g}` + (spot ? '' : '&productType=USDT-FUTURES');
    // Tangga batas jumlah: kalau server menolak, coba lebih kecil.
    const ladder = o.before != null ? [200, 100] : o.limit != null ? [o.limit] : [1000, 500, 200];
    let lastErr: unknown;
    for (const lim of ladder) {
      const url =
        o.before != null
          ? `${base}history-candles?${common}&endTime=${o.before}&limit=${lim}`
          : `${base}candles?${common}&limit=${lim}`;
      try {
        const rows = bitgetData(await getJSON(url, 1)) as string[][];
        const cs = rows.map(a => mk(a[0], a[1], a[2], a[3], a[4], a[5])).filter(valid);
        cs.sort((a, b) => a.time - b.time); // Bitget: urut naik
        return o.before != null ? cs.filter(c => c.time < o.before!) : cs;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr;
  },

  ws(m) {
    return {
      url: 'wss://ws.bitget.com/v2/ws/public',
      sub: { op: 'subscribe', args: [{ instType: m.type === 'spot' ? 'SPOT' : 'USDT-FUTURES', channel: 'trade', instId: m.id }] },
      ping: 'ping',
      pingMs: 25000,
      parse(j) {
        // snapshot pertama berisi trade lama: diabaikan (hanya 'update')
        if (!j || j.action !== 'update' || !j.arg || j.arg.channel !== 'trade' || !Array.isArray(j.data)) return null;
        return (j.data as any[])
          .map(d => ({ price: num(d.price), size: num(d.size), time: num(d.ts) }))
          .filter(t => isFinite(t.price) && isFinite(t.time));
      },
    };
  },
};

export const EXCHANGES: Record<ExId, Exchange> = { bybit, bitget };
