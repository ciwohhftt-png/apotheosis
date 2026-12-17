// Mock server untuk tes: melayani folder www + API publik Bybit/Bitget palsu (format sama dengan aslinya).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WWW = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app/src/main/assets/www');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

const M = 60e3, H = 60 * M, D = 24 * H, W = 7 * D;
export const LISTED = Date.UTC(2025, 6, 1); // tidak ada bar sebelum ini (menguji ujung histori)

const BYBIT_IV = { 1: M, 3: 3 * M, 5: 5 * M, 15: 15 * M, 30: 30 * M, 60: H, 120: 2 * H, 240: 4 * H, 360: 6 * H, 720: 12 * H, D: D, W: W, M: 'M' };
const BITGET_G = { '1min': M, '1m': M, '3m': 3 * M, '5min': 5 * M, '5m': 5 * M, '15min': 15 * M, '15m': 15 * M, '30min': 30 * M, '30m': 30 * M, '1h': H, '1H': H, '2H': 2 * H, '4h': 4 * H, '4H': 4 * H, '6Hutc': 6 * H, '12Hutc': 12 * H, '1Dutc': D, '3Dutc': 3 * D, '1Wutc': W, '1Mutc': 'M' };

const SYMS = {
  BTCUSDT: { base: 'BTC', px: 90000, dec: 1, tick: '0.1', chg: 0.0123 },
  ETHUSDT: { base: 'ETH', px: 3100, dec: 2, tick: '0.01', chg: -0.0234 },
  SOLUSDT: { base: 'SOL', px: 140, dec: 3, tick: '0.001', chg: 0.0345 },
  XRPUSDT: { base: 'XRP', px: 2.1, dec: 4, tick: '0.0001', chg: -0.0111 },
  DOGEUSDT: { base: 'DOGE', px: 0.15, dec: 5, tick: '0.00001', chg: 0.0222 },
};

/** Implementasi acuan (independen dari kode app): awal bar yang memuat t. */
export function startOf(t, tf) {
  if (tf === 'M') {
    const d = new Date(t);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  }
  if (tf === W) return Math.floor((t - 4 * D) / W) * W + 4 * D; // Senin 00:00 UTC
  return Math.floor(t / tf) * tf;
}
export function nextStart(s, tf) {
  if (tf === 'M') {
    const d = new Date(s);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  }
  return s + tf;
}
export function prevStart(s, tf) {
  if (tf === 'M') {
    const d = new Date(s - 1);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  }
  return s - tf;
}

const hash = n => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
const px = (sym, t) => SYMS[sym].px * (1 + 0.05 * Math.sin(t / (40 * H)) + 0.02 * Math.sin(t / (7 * H) + 1) + 0.008 * Math.sin(t / (50 * M)));

export const ctl = { px: {}, mixHistMax: 200, failKline: false, delay: 0 };
export const requests = [];

function bar(sym, tf, s) {
  const S = SYMS[sym];
  const r = x => +x.toFixed(S.dec);
  const e = nextStart(s, tf);
  const k = Math.floor(s / 1000);
  const o = r(px(sym, s));
  let c = r(px(sym, e) * (1 + (hash(k) - 0.5) * 0.002));
  let hi = r(Math.max(o, c) * (1 + hash(k + 1) * 0.002));
  let lo = r(Math.min(o, c) * (1 - hash(k + 2) * 0.002));
  const now = Date.now();
  if (ctl.px[sym] != null && s <= now && now < e) c = ctl.px[sym];
  hi = Math.max(hi, o, c);
  lo = Math.min(lo, o, c);
  const v = +(10 + hash(k + 3) * 90).toFixed(3);
  return [s, o, hi, lo, c, v];
}

/** n bar, terbaru dulu, dimulai dari bar yang mulai di lastStart. */
function newestFirst(sym, tf, lastStart, n) {
  const out = [];
  for (let s = lastStart; out.length < n && s >= LISTED; s = prevStart(s, tf)) out.push(bar(sym, tf, s));
  return out;
}

const bad = (code, msg) => ({ retCode: code, retMsg: msg, result: {}, retExtInfo: {}, time: Date.now() });
const bgBad = (code, msg) => ({ code, msg, requestTime: Date.now(), data: null });

function bybit(p, q) {
  if (p === '/v5/market/instruments-info') {
    const cat = q.get('category');
    const mk = (sym, extra = {}) => ({ symbol: sym, baseCoin: SYMS[sym].base, quoteCoin: 'USDT', status: 'Trading', priceFilter: { tickSize: SYMS[sym].tick }, ...extra });
    if (cat === 'spot') return { retCode: 0, retMsg: 'OK', result: { category: 'spot', list: Object.keys(SYMS).map(s => mk(s)) }, time: Date.now() };
    const perp = s => mk(s, { contractType: 'LinearPerpetual' });
    if (!q.get('cursor'))
      return { retCode: 0, retMsg: 'OK', result: { category: 'linear', list: [perp('BTCUSDT'), perp('ETHUSDT'), { ...mk('BTCUSDT'), symbol: 'BTCUSDT-26MAR27', contractType: 'LinearFutures' }], nextPageCursor: 'c2' }, time: Date.now() };
    return { retCode: 0, retMsg: 'OK', result: { category: 'linear', list: [perp('SOLUSDT'), perp('XRPUSDT'), perp('DOGEUSDT'), { ...perp('SOLUSDT'), symbol: 'LUNAUSDT', status: 'Closed' }], nextPageCursor: '' }, time: Date.now() };
  }
  if (p === '/v5/market/tickers') {
    const now = Date.now();
    const list = Object.entries(SYMS).map(([s, S]) => ({
      symbol: s,
      lastPrice: px(s, now).toFixed(S.dec),
      price24hPcnt: String(S.chg),
      highPrice24h: (px(s, now) * 1.02).toFixed(S.dec),
      lowPrice24h: (px(s, now) * 0.98).toFixed(S.dec),
      turnover24h: String(Math.round(S.px * 12345)),
    }));
    return { retCode: 0, retMsg: 'OK', result: { category: q.get('category'), list }, time: now };
  }
  if (p === '/v5/market/kline') {
    if (ctl.failKline) return null; // -> HTTP 500
    const sym = q.get('symbol');
    const tf = BYBIT_IV[q.get('interval')];
    if (!SYMS[sym]) return bad(10001, 'params error: symbol invalid');
    if (tf == null) return bad(10001, 'params error: interval invalid');
    const limit = Math.min(+q.get('limit') || 200, 1000);
    const now = Date.now();
    const end = q.get('end') != null ? Math.min(+q.get('end'), now) : now;
    const list = newestFirst(sym, tf, startOf(end, tf), limit).map(b => [...b.map(String), String(b[5] * b[4])]);
    return { retCode: 0, retMsg: 'OK', result: { category: q.get('category'), symbol: sym, list }, retExtInfo: {}, time: now };
  }
  return bad(404, 'not found: ' + p);
}

function bitget(p, q) {
  const now = Date.now();
  if (p === '/api/v2/spot/public/symbols') {
    const list = Object.entries(SYMS).map(([s, S]) => ({ symbol: s, baseCoin: S.base, quoteCoin: 'USDT', status: 'online', pricePrecision: String(S.dec) }));
    list.push({ symbol: 'OLDUSDT', baseCoin: 'OLD', quoteCoin: 'USDT', status: 'offline', pricePrecision: '2' });
    return { code: '00000', msg: 'success', requestTime: now, data: list };
  }
  if (p === '/api/v2/mix/market/contracts') {
    const list = Object.entries(SYMS).map(([s, S]) => ({ symbol: s, baseCoin: S.base, quoteCoin: 'USDT', symbolType: 'perpetual', symbolStatus: 'normal', pricePlace: String(S.dec), priceEndStep: '1' }));
    list.push({ symbol: 'BTCUSDT_UMCBL', baseCoin: 'BTC', quoteCoin: 'USDT', symbolType: 'delivery', symbolStatus: 'normal', pricePlace: '1', priceEndStep: '1' });
    return { code: '00000', msg: 'success', requestTime: now, data: list };
  }
  if (p === '/api/v2/spot/market/tickers' || p === '/api/v2/mix/market/tickers') {
    const data = Object.entries(SYMS).map(([s, S]) => ({
      symbol: s,
      lastPr: px(s, now).toFixed(S.dec),
      high24h: (px(s, now) * 1.02).toFixed(S.dec),
      low24h: (px(s, now) * 0.98).toFixed(S.dec),
      change24h: String((S.chg * 0.9).toFixed(4)),
      usdtVolume: String(Math.round(S.px * 54321)),
      ts: String(now),
    }));
    return { code: '00000', msg: 'success', requestTime: now, data };
  }
  const m = /^\/api\/v2\/(spot|mix)\/market\/(candles|history-candles)$/.exec(p);
  if (m) {
    const mix = m[1] === 'mix';
    const hist = m[2] === 'history-candles';
    const sym = q.get('symbol');
    const tf = BITGET_G[q.get('granularity')];
    if (!SYMS[sym]) return bgBad('40309', 'The symbol has been removed');
    if (tf == null) return bgBad('40017', 'Parameter granularity error');
    if (mix && q.get('productType') !== 'USDT-FUTURES') return bgBad('40019', 'Parameter productType cannot be empty');
    const limit = +q.get('limit') || 100;
    const max = hist ? (mix ? ctl.mixHistMax : 200) : 1000;
    if (limit > max) return bgBad('40017', 'Parameter limit error');
    // candles: terbaru. history-candles: bar yang SELESAI <= endTime.
    const last = hist ? prevStart(startOf(+q.get('endTime') || now, tf), tf) : startOf(now, tf);
    const rows = newestFirst(sym, tf, last, limit)
      .reverse()
      .map(b => {
        const r = [...b.map(String), String(+(b[5] * b[4]).toFixed(2))];
        if (!mix) r.push(r[6]);
        return r;
      });
    return { code: '00000', msg: 'success', requestTime: now, data: rows };
  }
  return bgBad('404', 'not found: ' + p);
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  requests.push(req.url);
  if (ctl.delay) await new Promise(r => setTimeout(r, ctl.delay));
  const json = (o, status = 200) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(o));
  };
  if (u.pathname.startsWith('/x/bybit/')) {
    const o = bybit(u.pathname.slice('/x/bybit'.length), u.searchParams);
    return o ? json(o) : json({ error: 'boom' }, 500);
  }
  if (u.pathname.startsWith('/x/bitget/')) {
    const o = bitget(u.pathname.slice('/x/bitget'.length), u.searchParams);
    return o ? json(o) : json({ error: 'boom' }, 500);
  }
  if (u.pathname === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }
  const rel = u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname.slice(1));
  const file = path.resolve(WWW, rel);
  if (!file.startsWith(WWW + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    return res.end('not found');
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

export function startMock() {
  return new Promise(resolve =>
    server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, ctl, requests, close: () => server.close() })),
  );
}
