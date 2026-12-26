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

/* ---- normalisasi Ticker.vol: notional 24j setara-USDT (≈) ----
   Satuan mentah tiap bursa beda (quote / base / sudah-USDT), jadi diseragamkan di sini
   supaya kolom Vol + pilihan bursa di Explore bisa dibandingkan lintas bursa & spot/perp.
   Tidak diketahui -> NaN (tampil "–", sortir paling akhir), jangan 0. */
const STABLE_QUOTES = ['FDUSD', 'USDT', 'USDC'];
const CONV_QUOTES = ['BTC', 'ETH', 'BNB'];

/** Quote dari akhir id simbol (BTCUSDT -> USDT, ETHBTC -> BTC); null bila tidak dikenal. */
export function quoteOf(id: string): string | null {
  for (const q of [...STABLE_QUOTES, ...CONV_QUOTES]) if (id.length > q.length && id.endsWith(q)) return q;
  return null;
}

const okVol = (raw: number): boolean => isFinite(raw) && raw >= 0;

/** Volume dalam quote -> setara-USDT. Quote BTC/ETH/BNB dikonversi via harga <QUOTE>USDT
 *  dari peta ticker spot bursa yang sama; ticker konversi tidak ada -> NaN. */
export function volQuoteUsdt(id: string, raw: number, lasts: ReadonlyMap<string, number>): number {
  if (!okVol(raw)) return NaN;
  const q = quoteOf(id);
  if (!q) return NaN;
  if (STABLE_QUOTES.includes(q)) return raw;
  const p = lasts.get(q + 'USDT');
  return p !== undefined && isFinite(p) && p > 0 ? raw * p : NaN;
}

/** Volume dalam base -> setara-USDT via harga terakhir (perkiraan: harga rata-rata 24j tidak tersedia). */
export function volBaseUsdt(raw: number, last: number): number {
  return okVol(raw) && isFinite(last) && last > 0 ? raw * last : NaN;
}

/** Volume yang sudah setara-USDT dari bursanya (Bitget usdtVolume). */
export function volUsdtDirect(raw: number): number {
  return okVol(raw) ? raw : NaN;
}

const mk = (t: unknown, o: unknown, h: unknown, l: unknown, c: unknown, v: unknown): Candle => ({
  time: num(t),
  open: num(o),
  high: num(h),
  low: num(l),
  close: num(c),
  volume: isFinite(num(v)) && num(v) > 0 ? num(v) : 0,
});

const valid = (c: Candle): boolean =>
  isFinite(c.time) && c.time > 0 && c.open > 0 && c.close > 0 && c.high >= Math.max(c.open, c.close) && c.low > 0 && c.low <= Math.min(c.open, c.close);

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
  const histMax = m.ex === 'bitget' ? 200 : m.ex === 'okx' ? 300 : 1000; // batas limit kline per halaman tiap bursa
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
    const rows = r.list as any[];
    const lasts = new Map(rows.map(t => [String(t.symbol), num(t.lastPrice)] as const));
    const out = new Map<string, Ticker>();
    for (const t of rows) {
      out.set(t.symbol, {
        last: num(t.lastPrice),
        chg: num(t.price24hPcnt) * 100,
        high: num(t.highPrice24h),
        low: num(t.lowPrice24h),
        vol: volQuoteUsdt(String(t.symbol), num(t.turnover24h), lasts), // turnover24h dalam quote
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
          .filter(t => t.price > 0 && isFinite(t.size) && t.size >= 0 && isFinite(t.time));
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
      out.push({ ex: 'bitget', type: 'spot', id: r.symbol, base: r.baseCoin, quote: r.quoteCoin, tick: num(r.pricePrecision) > 0 ? Math.pow(10, -num(r.pricePrecision)) : 0.01 });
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
        vol: volUsdtDirect(num(t.usdtVolume)), // sudah setara-USDT dari Bitget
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
        // Hanya 'update' yang diteruskan: pesan snapshot (bila bursa mengirimnya) berisi trade lama, bukan trade baru.
        if (!j || j.action !== 'update' || !j.arg || j.arg.channel !== 'trade' || !Array.isArray(j.data)) return null;
        return (j.data as any[])
          .map(d => ({ price: num(d.price), size: num(d.size), time: num(d.ts) }))
          .filter(t => t.price > 0 && isFinite(t.size) && t.size >= 0 && isFinite(t.time));
      },
    };
  },
};

/* --------------------- Binance spot + USD-M futures --------------------- */
/* API publik resmi tanpa API key: spot api.binance.com/api/v3, futures fapi.binance.com/fapi/v1.
   Proxy Android: alias binance -> /api/v3/, binancef -> /fapi/v1/ (allowlist Gateway). */

const BN_QUOTES = ['USDT', 'USDC', 'FDUSD', 'BTC', 'ETH', 'BNB'];

function bnTick(filters: any[]): number {
  const f = (filters || []).find((x: any) => x && x.filterType === 'PRICE_FILTER');
  const t = num(f && f.tickSize);
  return t > 0 ? t : 0.01;
}

function bnCheck(j: any): any {
  if (!j || (typeof j === 'object' && !Array.isArray(j) && 'code' in j && 'msg' in j)) throw new Error('Binance: ' + ((j && j.msg) || 'respons tidak valid'));
  return j;
}

const binanceRaw: RawCandles = async (m, tf, o) => {
  const spot = m.type === 'spot';
  const q = new URLSearchParams({ symbol: m.id, interval: tf.bn!, limit: String(Math.min(o.limit, 1000)) });
  if (o.before != null) q.set('endTime', String(o.before - 1)); // endTime inklusif
  const rows = bnCheck(await getJSON(`${spot ? '/x/binance/api/v3/klines' : '/x/binancef/fapi/v1/klines'}?${q.toString()}`)) as any[][];
  if (!Array.isArray(rows)) throw new Error('Binance: respons kline tidak valid');
  // Baris: [openTime, open, high, low, close, volume, closeTime, quoteVolume, ...]; urut naik.
  const cs = rows.map(a => mk(a[0], a[1], a[2], a[3], a[4], a[5])).filter(valid);
  cs.sort((a, b) => a.time - b.time);
  return o.before != null ? cs.filter(c => c.time < o.before!) : cs;
};

const binance: Exchange = {
  id: 'binance',

  async markets() {
    const out: Market[] = [];
    const spot = bnCheck(await getJSON('/x/binance/api/v3/exchangeInfo'));
    for (const r of (spot.symbols || []) as any[]) {
      if (r.status !== 'TRADING' || r.isSpotTradingAllowed === false || !BN_QUOTES.includes(r.quoteAsset)) continue;
      out.push({ ex: 'binance', type: 'spot', id: r.symbol, base: r.baseAsset, quote: r.quoteAsset, tick: bnTick(r.filters) });
    }
    const fut = bnCheck(await getJSON('/x/binancef/fapi/v1/exchangeInfo'));
    for (const r of (fut.symbols || []) as any[]) {
      if (r.status !== 'TRADING' || r.contractType !== 'PERPETUAL' || !['USDT', 'USDC'].includes(r.quoteAsset)) continue;
      out.push({ ex: 'binance', type: 'perp', id: r.symbol, base: r.baseAsset, quote: r.quoteAsset, tick: bnTick(r.filters) });
    }
    return out;
  },

  async tickers(type) {
    const rows = (bnCheck(await getJSON(type === 'spot' ? '/x/binance/api/v3/ticker/24hr' : '/x/binancef/fapi/v1/ticker/24hr')) as any[]) || [];
    const lasts = new Map(rows.map(t => [String(t.symbol), num(t.lastPrice)] as const));
    const out = new Map<string, Ticker>();
    for (const t of rows) {
      out.set(t.symbol, {
        last: num(t.lastPrice),
        chg: num(t.priceChangePercent), // Binance sudah persen (-7.29 = -7.29%)
        high: num(t.highPrice),
        low: num(t.lowPrice),
        vol: volQuoteUsdt(String(t.symbol), num(t.quoteVolume), lasts), // quoteVolume dalam quote (spot bisa BTC/ETH/BNB)
      });
    }
    return out;
  },

  supports: (m, tf) => supportsTf(tf, m.ex, m.type),

  candles: (m, tf, o) => candlesWith(binanceRaw, m, tf, o),

  ws(m) {
    const s = m.id.toLowerCase();
    return {
      url: m.type === 'spot' ? `wss://stream.binance.com:9443/ws/${s}@trade` : `wss://fstream.binance.com/ws/${s}@aggTrade`,
      sub: null, // stream dipilih lewat URL
      ping: '', // Binance yang mengirim ping; browser membalas pong otomatis
      pingMs: 60000,
      parse(j) {
        if (!j || (j.e !== 'trade' && j.e !== 'aggTrade')) return null;
        const t = { price: num(j.p), size: num(j.q), time: num(j.T) };
        return isFinite(t.price) && t.price > 0 && isFinite(t.time) ? [t] : null;
      },
    };
  },
};

/* --------------------------- OKX spot + swap --------------------------- */
/* API publik v5 tanpa API key: www.okx.com/api/v5 (alias Gateway okx).
   instId OKX memakai tanda hubung (BTC-USDT / BTC-USDT-SWAP); id internal tetap BTCUSDT
   supaya kunci simbol OKX:BTCUSDT.P sejajar provider lain. */

const okxInst = (m: Market): string => m.inst || `${m.base}-${m.quote}${m.type === 'perp' ? '-SWAP' : ''}`;

function okxData(j: any): any {
  if (!j || j.code !== '0') throw new Error('OKX: ' + ((j && j.msg) || 'respons tidak valid'));
  return j.data;
}

const okxRaw: RawCandles = async (m, tf, o) => {
  // history-candles menutup data terbaru + lama (candles biasa kosong untuk data lama);
  // batas 300/halaman, jadi paging sendiri sampai limit terpenuhi. after = lebih lama dari ts.
  const byTime = new Map<number, Candle>();
  let after = o.before;
  for (let page = 0; page < 8 && byTime.size < o.limit; page++) {
    const q = new URLSearchParams({ instId: okxInst(m), bar: tf.ok!, limit: String(Math.min(300, o.limit - byTime.size)) });
    if (after != null) q.set('after', String(after));
    const rows = okxData(await getJSON('/x/okx/api/v5/market/history-candles?' + q.toString(), 1)) as string[][];
    if (!rows.length) break;
    let fresh = 0;
    let oldest = Infinity;
    for (const a of rows) {
      const c = mk(a[0], a[1], a[2], a[3], a[4], m.type === 'perp' ? a[6] : a[5]); // swap: volCcy (base), spot: vol (base)
      if (!valid(c) || (o.before != null && c.time >= o.before)) continue;
      if (!byTime.has(c.time)) fresh++;
      byTime.set(c.time, c);
      if (c.time < oldest) oldest = c.time;
    }
    if (!fresh || oldest === Infinity) break;
    after = oldest;
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time).slice(-o.limit);
};

const okx: Exchange = {
  id: 'okx',

  async markets() {
    const out: Market[] = [];
    const spot = okxData(await getJSON('/x/okx/api/v5/public/instruments?instType=SPOT')) as any[];
    for (const r of spot) {
      if (r.state !== 'live' || !BN_QUOTES.includes(r.quoteCcy)) continue;
      out.push({ ex: 'okx', type: 'spot', id: r.baseCcy + r.quoteCcy, base: r.baseCcy, quote: r.quoteCcy, tick: num(r.tickSz) || 0.01, inst: r.instId });
    }
    const swap = okxData(await getJSON('/x/okx/api/v5/public/instruments?instType=SWAP')) as any[];
    for (const r of swap) {
      if (r.state !== 'live' || !['USDT', 'USDC'].includes(r.settleCcy) || !r.instId) continue;
      const base = String(r.instId).split('-')[0]; // 1000PEPE-USDT-SWAP -> base 1000PEPE (bukan ctValCcy PEPE)
      out.push({ ex: 'okx', type: 'perp', id: base + r.settleCcy, base, quote: r.settleCcy, tick: num(r.tickSz) || 0.01, inst: r.instId, ctVal: num(r.ctVal) > 0 ? num(r.ctVal) : 1 });
    }
    return out;
  },

  async tickers(type) {
    const rows = okxData(await getJSON(`/x/okx/api/v5/market/tickers?instType=${type === 'spot' ? 'SPOT' : 'SWAP'}`)) as any[];
    const idOf = (t: any): string => String(t.instId).replace(/-/g, '').replace(/SWAP$/, '');
    const lasts = new Map(rows.map(t => [idOf(t), num(t.last)] as const));
    const out = new Map<string, Ticker>();
    for (const t of rows) {
      const id = idOf(t);
      const last = num(t.last);
      const open = num(t.open24h);
      out.set(id, {
        last,
        chg: open > 0 ? (last / open - 1) * 100 : 0,
        high: num(t.high24h),
        low: num(t.low24h),
        // volCcy24h: spot dalam quote, swap dalam base -> swap dikali harga terakhir.
        // Simbol 1000x (mis. 1000PEPE-USDT-SWAP): satuan volCcy24h (PEPE vs 1000PEPE)
        // belum terbukti live; faktor koreksi TIDAK ditebak di sini.
        vol: type === 'spot' ? volQuoteUsdt(id, num(t.volCcy24h), lasts) : volBaseUsdt(num(t.volCcy24h), last),
      });
    }
    return out;
  },

  supports: (m, tf) => supportsTf(tf, m.ex, m.type),

  candles: (m, tf, o) => candlesWith(okxRaw, m, tf, o),

  ws(m) {
    return {
      url: 'wss://ws.okx.com/ws/v5/public',
      sub: { op: 'subscribe', args: [{ channel: 'trades', instId: okxInst(m) }] },
      ping: 'ping',
      pingMs: 25000,
      parse(j) {
        if (!j || !j.arg || j.arg.channel !== 'trades' || !Array.isArray(j.data)) return null;
        return (j.data as any[])
          .map(d => ({ price: num(d.px), size: num(d.sz) * (m.type === 'perp' ? (m.ctVal || 1) : 1), time: num(d.ts) }))
          .filter(t => isFinite(t.price) && t.price > 0 && isFinite(t.time));
      },
    };
  },
};

export const EXCHANGES: Record<ExId, Exchange> = { bybit, bitget, binance, okx };
