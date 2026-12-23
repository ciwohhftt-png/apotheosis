import { getJSON } from './net';
import { aggregateCandles, baseFor, supportsTf, tokenFor } from './tf';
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

/* --------------------------- agregasi TF --------------------------- */

type RawCandles = (m: Market, tf: TF, o: { before?: number; limit: number }) => Promise<Candle[]>;

const MAX_PAGES = 32; // batas permintaan base per panggilan candles() agregasi

/**
 * Ambil `want` candle base (terbaru, atau yang lebih lama dari `before`), paging melewati batas
 * limit bursa (Bybit 1000, Bitget riwayat 200). Halaman lama diambil paralel per 4 dengan batas
 * waktu hasil hitungan (aman: langkah = ukuran halaman nyata x interval base, jadi tidak ada bar
 * yang terlewati; duplikat dibuang). truncated=true bila berhenti karena want/batas halaman dan
 * riwayat lebih lama mungkin masih ada (grup kiri bisa parsial). Halaman kosong = riwayat habis.
 */
async function fetchBase(raw: RawCandles, m: Market, base: TF, want: number, before?: number): Promise<{ bars: Candle[]; truncated: boolean }> {
  const histMax = m.ex === 'bybit' ? 1000 : 200;
  const stepMs = base.unit === 'M' ? 28 * 864e5 : base.ms; // bulan terpendek, supaya langkah paralel tidak melompati bar
  const byTime = new Map<number, Candle>();
  let pages = 0;
  let oldest = Infinity;
  const add = (cs: Candle[]): number => {
    let fresh = 0;
    for (const c of cs) {
      if (before != null && c.time >= before) continue;
      if (!byTime.has(c.time)) fresh++;
      byTime.set(c.time, c);
      if (c.time < oldest) oldest = c.time;
    }
    return fresh;
  };

  const first = await raw(m, base, { before, limit: Math.min(want, before != null ? histMax : 1000) });
  pages++;
  add(first);
  if (!first.length) return { bars: [], truncated: false };
  if (byTime.size >= want) return { bars: sorted(byTime), truncated: true };

  // Satu halaman lama sekuensial dulu: ukuran halamannya nyata (bisa di bawah limit bila server membatasi)
  let pageSize = 0;
  while (byTime.size < want && pages < MAX_PAGES) {
    if (!pageSize) {
      let cs: Candle[];
      try {
        cs = await raw(m, base, { before: oldest, limit: histMax });
      } catch (e) {
        if (!byTime.size) throw e;
        return { bars: sorted(byTime), truncated: true };
      }
      pages++;
      if (!cs.length || !add(cs)) return { bars: sorted(byTime), truncated: false }; // riwayat habis
      pageSize = cs.length;
      continue;
    }
    const need = Math.ceil((want - byTime.size) / pageSize);
    const batch = Math.min(4, need, MAX_PAGES - pages);
    const bounds = Array.from({ length: batch }, (_, k) => oldest - k * pageSize * stepMs);
    const res = await Promise.allSettled(bounds.map(b => raw(m, base, { before: b, limit: histMax })));
    pages += batch;
    let fresh = 0;
    let exhausted = false;
    let ok = 0;
    for (const r of res) {
      if (r.status !== 'fulfilled') continue;
      ok++;
      fresh += add(r.value);
      if (r.value.length < pageSize) exhausted = true; // halaman pendek/kosong: tidak ada lagi yang lebih lama dari batasnya
    }
    if (!ok) return { bars: sorted(byTime), truncated: true }; // semua gagal: pakai yang sudah ada
    if (exhausted || !fresh) return { bars: sorted(byTime), truncated: false };
  }
  return { bars: sorted(byTime), truncated: byTime.size >= want || pages >= MAX_PAGES };
}

const sorted = (byTime: Map<number, Candle>): Candle[] => [...byTime.values()].sort((a, b) => a.time - b.time);

/**
 * Candle TF apa pun: native langsung dari bursa, selain itu agregasi base native terbesar.
 * Muat awal ~1000 bar hasil, loadOlder ~200 bar hasil, limit N = N bar hasil (base diambil
 * rasio*(N+1) supaya N bar terakhir grupnya utuh di tepi kiri).
 */
async function candlesWith(raw: RawCandles, m: Market, tf: TF, o: CandleOpts): Promise<Candle[]> {
  if (tokenFor(tf, m.ex, m.type)) return raw(m, tf, { before: o.before, limit: o.limit ?? 1000 });
  const plan = baseFor(tf, m.ex, m.type);
  if (!plan) throw new Error(`Timeframe ${tf.id} not supported for this symbol`);
  const want = o.limit != null ? plan.ratio * (o.limit + 1) : o.before != null ? Math.min(plan.ratio * 200, 4000) : Math.min(plan.ratio * 1001, 10000);
  const { bars, truncated } = await fetchBase(raw, m, plan.base, want, o.before);
  let agg = aggregateCandles(bars, tf, truncated);
  if (o.before != null) agg = agg.filter(c => c.time < o.before!);
  if (o.limit != null) agg = agg.slice(-o.limit);
  else if (o.before == null) agg = agg.slice(-1000);
  return agg;
}

const bybitRaw: RawCandles = async (m, tf, o) => {
  const q = new URLSearchParams({
    category: m.type === 'spot' ? 'spot' : 'linear',
    symbol: m.id,
    interval: tf.bybit!,
    limit: String(o.limit),
  });
  if (o.before != null) q.set('end', String(o.before - 1)); // end inklusif
  const r = bybitResult(await getJSON('/x/bybit/v5/market/kline?' + q.toString()));
  // Bybit: terbaru dulu -> balik jadi urut naik
  const cs = (r.list as string[][]).map(a => mk(a[0], a[1], a[2], a[3], a[4], a[5])).filter(valid).reverse();
  return o.before != null ? cs.filter(c => c.time < o.before!) : cs;
};

const bitgetRaw: RawCandles = async (m, tf, o) => {
  const spot = m.type === 'spot';
  const g = (spot ? tf.bgS : tf.bgP)!;
  const base = spot ? '/x/bitget/api/v2/spot/market/' : '/x/bitget/api/v2/mix/market/';
  const common = `symbol=${encodeURIComponent(m.id)}&granularity=${g}` + (spot ? '' : '&productType=USDT-FUTURES');
  // Tangga batas jumlah: kalau server menolak, coba lebih kecil.
  const ladder = [...new Set(o.before != null ? [Math.min(o.limit, 200), 100] : [o.limit, 500, 200])].filter(x => x <= o.limit);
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
};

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

  supports: (m, tf) => supportsTf(tf, m.ex, m.type),

  candles: (m, tf, o) => candlesWith(bybitRaw, m, tf, o),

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

  supports: (m, tf) => supportsTf(tf, m.ex, m.type),

  candles: (m, tf, o) => candlesWith(bitgetRaw, m, tf, o),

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
