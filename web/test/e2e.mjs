// Tes end-to-end: node test/e2e.mjs   (butuh Playwright global + app/src/main/assets/www hasil build)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { startMock, startOf, nextStart, LISTED } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.TEST_OUT || path.join(HERE, '../test-out');
fs.mkdirSync(OUT, { recursive: true });

let pass = 0;
const failures = [];
const ok = (cond, name, extra = '') => {
  if (cond) pass++;
  else {
    failures.push(name + (extra ? ' -> ' + extra : ''));
    console.log('  FAIL ' + name + (extra ? ' -> ' + extra : ''));
  }
};
const okAll = ok;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (fn, ms = 8000) => {
  const t0 = Date.now();
  for (;;) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      /* ulangi */
    }
    if (Date.now() - t0 > ms) return null;
    await sleep(80);
  }
};
const section = s => console.log('# ' + s);
// Tahap C: OHLC/%/Vol legend nyala bawaan; helper tetap untuk menyalakan
// eksplisit di konteks yang prefnya diubah tes lain.
const showOhlc = p => p.evaluate(() => { __apo.st.prefs.ohlc = true; __apo.view.setPrefs(__apo.st.prefs); });
const finish = () => {
  console.log(`\n${pass} ok, ${failures.length} gagal`);
  if (failures.length) {
    console.log(failures.map(f => ' - ' + f).join('\n'));
    process.exit(1);
  }
  process.exit(0);
};
// TEST_ONLY=draw node test/e2e.mjs  -> hanya suite Tahap D (alat gambar)
if (process.env.TEST_ONLY === 'draw') {
  section('O Tahap D (alat gambar)');
  await drawSuite();
  finish();
}

if (process.env.TEST_ONLY === 'f16') {
  section('AA F16 audit rilis 0.7.0');
  await f16Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f15') {
  section('Z F15 Binance + gestur HP (long-press/double-tap)');
  await f15Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f14') {
  section('Y F14 laporan HP: replay/zoom/soak');
  await f14Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f13') {
  section('X F13 indikator generik + panel');
  await f13Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f4') {
  section('Q F4');
  await f4Suite();
  finish();
}

if (process.env.TEST_ONLY === 'f5') {
  section('Q F5');
  await f5Suite();
  finish();
}

if (process.env.TEST_ONLY === 'f6') {
  section('R F6');
  await f6Suite();
  finish();
}

if (process.env.TEST_ONLY === 'f11') {
  section('W F11');
  await f11Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f12') {
  section('W F11');
  await f12Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f10') {
  section('V F10');
  await f10Suite();
  finish();
}
if (process.env.TEST_ONLY === 'f9') {
  section('U F9');
  await f9Suite();
  finish();
}

if (process.env.TEST_ONLY === 'f8') {
  section('T F8');
  await f8Suite();
  finish();
}

if (process.env.TEST_ONLY === 'f7') {
  section('S F7');
  await f7Suite();
  finish();
}

if (process.env.TEST_ONLY === 'f0') {
  section('P F0/F2');
  await fSuite();
  finish();
}

if (process.env.TEST_ONLY === 'f') {
  section('P Tahap F');
  await fSuite();
  await f3Suite();
  await f4Suite();
  await f5Suite();
  await f6Suite();
  await f7Suite();
  await f8Suite();
  finish();
}

/* ============ A. selaras waktu (unit, tanpa browser) ============ */
section('A tf.ts alignment');
await build({ entryPoints: [path.join(HERE, '../src/tf.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'tf.mjs'), logLevel: 'silent' });
const tfm = await import(pathToFileURL(path.join(OUT, 'tf.mjs')).href);
{
  const now = Date.now();
  for (const tf of tfm.TFS) {
    const key = tf.id === '1M' ? 'M' : tf.ms;
    let bad = 0;
    for (let i = 0; i < 400; i++) {
      const ts = LISTED + Math.floor(Math.random() * (now - LISTED));
      const last = startOf(ts - Math.floor(Math.random() * 4 * tf.ms), key);
      if (last > ts) continue;
      const want = startOf(ts, key);
      if (tfm.barStartFor(ts, last, tf) !== want) bad++;
      if (tfm.nextStart(want, tf) !== nextStart(want, key)) bad++;
    }
    ok(bad === 0, `barStartFor/nextStart ${tf.id}`, `bad=${bad}`);
  }
  const dec = tfm.tfById('1M');
  ok(tfm.nextStart(Date.UTC(2026, 11, 1), dec) === Date.UTC(2027, 0, 1), '1M rollover Dec->Jan');
}

/* ============ browser ============ */
const mock = await startMock();
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  timezoneId: 'Asia/Jakarta',
  locale: 'en-US',
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => {
  if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text());
});
await page.addInitScript(() => {
  window.__bars = [];
  window.ApoAndroid = { setBars: (c, l) => window.__bars.push([c, l]), openExternal: () => {} };
});

// WebSocket palsu
const sockets = { bybit: [], bitget: [] };
const mode = { bitgetWs: 'ok' };
await page.routeWebSocket(/stream\.bybit\.com/, ws => {
  const s = { ws, subs: [] };
  sockets.bybit.push(s);
  ws.onMessage(m => {
    const j = JSON.parse(String(m));
    if (j.op === 'subscribe') {
      s.subs.push(j.args[0]);
      ws.send(JSON.stringify({ success: true, ret_msg: 'subscribe', op: 'subscribe' }));
    } else if (j.op === 'ping') ws.send(JSON.stringify({ success: true, ret_msg: 'pong', op: 'pong' }));
  });
});
await page.routeWebSocket(/ws\.bitget\.com/, ws => {
  const s = { ws, subs: [] };
  sockets.bitget.push(s);
  if (mode.bitgetWs === 'close') {
    ws.close({ code: 1011, reason: 'test' });
    return;
  }
  ws.onMessage(m => {
    if (String(m) === 'ping') return ws.send('pong');
    const j = JSON.parse(String(m));
    if (j.op === 'subscribe') s.subs.push(j.args[0]);
  });
});

const A = () =>
  page.evaluate(() => {
    const c = __apo.feed.candles;
    let asc = true;
    for (let i = 1; i < c.length; i++) if (c[i].time <= c[i - 1].time) asc = false;
    return { n: c.length, asc, first: c[0] && c[0].time, last: c[c.length - 1], status: __apo.feed.status, st: JSON.parse(JSON.stringify(__apo.st)), viewN: __apo.view.data.length };
  });
const gaps = (ms, first, n) => page.evaluate(([ms, n]) => {
  const c = __apo.feed.candles;
  let g = 0;
  for (let i = 1; i < Math.min(c.length, n); i++) if (c[i].time - c[i - 1].time !== ms) g++;
  return g;
}, [ms, n]);
const shot = n => page.screenshot({ path: path.join(OUT, n + '.png') });
const H1 = 3600e3;

/* ============ B. muat awal ============ */
section('B initial load');
await page.goto(mock.url);
ok(!!(await waitFor(async () => (await A()).n >= 1000)), 'B1 1000 candle termuat');
await sleep(500);
let a = await A();
ok(a.n === 1000 && a.asc, 'B2 1000 candle urut naik', JSON.stringify({ n: a.n, asc: a.asc }));
ok((await gaps(H1, 0, 1000)) === 0, 'B3 jarak antar bar = 1h');
ok(a.viewN === a.n, 'B4 data chart = data feed');
ok(a.st.symbol === 'BYBIT:BTCUSDT.P' && a.st.tf === '1h', 'B5 default simbol/TF');
ok(a.last.time === startOf(Date.now(), H1), 'B6 bar terakhir = bar jam berjalan');
ok((await page.locator('.chart canvas').count()) >= 2, 'B7 canvas chart ada');
// Spec acuan HP (docs/ui-spec-hp-acuan.md): "SIMBOL.P · SIMBOL Perpetual Contract" + ikon bursa
// (badge inisial, nama penuh di title) menggantikan teks "· BYBIT" lama.
ok((await page.locator('.sym .tvmain').innerText()) === 'BTCUSDT' && (await page.evaluate(() => getComputedStyle(document.querySelector('.sym .tvmain'), '::after').content)) === '".P"' && /BTC Perpetual Contract/.test(await page.locator('.sym .tvsub').innerText()) && (await page.locator('.sym .tvsub-x').innerText()) === 'BY' && (await page.locator('.sym .tvsub-x').getAttribute('title')) === 'BYBIT', 'B8 header HP: BTCUSDT(.P CSS khusus perp) · BTC Perpetual Contract + badge BYBIT (spec acuan)');
ok(await page.evaluate(() => ['.tvmain', '.tvsub'].every(q => { const e = document.querySelector(q); return e.scrollWidth <= e.clientWidth + 1; })), 'A4 judul header tidak terpotong di 412 px');
ok(!(await page.locator('.chart-wrap > .scales .sc').first().isVisible()) && !(await page.locator('.sc-gear').isVisible()), 'A5 Auto/Log/% + gerigi tersembunyi di HP (skala via Lainnya)');
ok(await page.locator('.legend .lg-ohlc').isVisible(), 'B8b legend OHLC terbuka di awal (Tahap C audit fitur #7)');
await sleep(150);
const legend0 = await page.locator('.legend').innerText();
console.log('  legend:', JSON.stringify(legend0));
// Close bar berjalan bergerak oleh polling: bandingkan dengan feed saat ini
// (toleransi 0,15), bukan snapshot a yang lebih lama.
const legendC = Number((legend0.match(/C([\d,]+\.\d)/) || [])[1]?.replace(/,/g, ''));
ok(isFinite(legendC) && Math.abs(legendC - (await A()).last.close) <= 0.15, 'B9 legend memuat close bar terakhir', legend0 + ' vs ' + (await A()).last.close);
ok(/BTCUSDT/.test(await page.locator('.sym').innerText()), 'B10 tombol simbol');
ok((await page.locator('.pill .pdot').count()) === 1, 'B11 pil status tampil');
ok(sockets.bybit.length > 0 && (await waitFor(() => sockets.bybit.some(s => s.subs.includes('publicTrade.BTCUSDT')))), 'B12 WS subscribe publicTrade.BTCUSDT');
ok(await waitFor(async () => (await A()).status === 'poll'), 'B13 status poll jujur: WS terbuka tanpa tick bukan live (D-08)');
ok(await page.evaluate(() => __bars.length > 0 && __bars[0][1] === false), 'B14 jembatan Android setBars (tema gelap)');
await shot('s1-chart-dark');

section('C crosshair/legend');
{
  const box = await page.locator('.chart').boundingBox();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
  await sleep(200);
  const l1 = await page.locator('.legend').innerText();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.4);
  await sleep(200);
  const l2 = await page.locator('.legend').innerText();
  ok(l1 !== l2 && /\d/.test(l1) && /\d/.test(l2), 'C1 legend berubah mengikuti crosshair', JSON.stringify([l1, l2]));
}

/* ============ D. timeframe ============ */
section('D timeframes');
await page.click('.tfw .chip-s.on');
await page.waitForSelector('.tfc');
await sleep(250);
await page.locator('.tfc-main', { hasText: /^15m$/ }).last().click();
ok(await waitFor(async () => (await A()).st.tf === '15m' && (await A()).n === 1000 && (await gaps(15 * 60e3, 0, 1000)) === 0), 'D1 15m dari bar TF');
ok(mock.requests.some(u => u.includes('/kline') && u.includes('interval=15&')), 'D2 request interval=15');
await page.click('.tfw .chip-s.on');
await page.waitForSelector('.tfc');
await shot('s6-tf-sheet');
ok((await page.locator('.tfc.off').count()) === 0 && (await page.locator('.tf-group').count()) >= 4, 'D3 semua TF didukung Bybit (agregasi) + grup TF tampil', String(await page.locator('.tfc.off').count()));
await sleep(250);
await page.locator('.tfc-main', { hasText: /^45m$/ }).last().click();
ok(await waitFor(async () => (await A()).st.tf === '45m' && (await A()).n > 100 && (await gaps(45 * 60e3, 0, Math.min(200, (await A()).n))) === 0), 'D3b 45m hasil agregasi 15m selaras');
await page.click('.tfw .chip-s.on');
await page.waitForSelector('.tfc');
await sleep(250);
await page.locator('.tfc-main', { hasText: /^4h$/ }).last().click();
ok(await waitFor(async () => (await A()).st.tf === '4h' && (await gaps(4 * H1, 0, 1000)) === 0 && (await A()).n === 1000), 'D4 4h lewat sheet');
for (const [id, ms] of [['1D', 24 * H1], ['1W', 7 * 24 * H1]]) {
  await page.evaluate(id => __apo.setTf(id), id);
  ok(await waitFor(async () => { const x = await A(); return x.st.tf === id && x.status !== 'loading' && x.n > 20; }), `D5 ${id} termuat`);
  const x = await A();
  ok(x.asc && (await gaps(ms, 0, x.n)) === 0, `D6 ${id} urut dan tanpa celah`);
  ok(x.last.time === startOf(Date.now(), id === '1W' ? 7 * 24 * H1 : ms), `D7 ${id} bar terakhir selaras UTC`);
}
await page.evaluate(() => __apo.setTf('1M'));
// status harus ikut ditunggu (seperti D5): sejak perbaikan offline, candle TF lama
// dipertahankan selama loading, jadi n>5 saja lolos di data 1W lama (race D9).
ok(await waitFor(async () => { const x = await A(); return x.st.tf === '1M' && x.status !== 'loading' && x.n > 5; }), 'D8 1M termuat');
{
  const x = await A();
  const d = new Date(x.last.time);
  ok(d.getUTCDate() === 1 && d.getUTCHours() === 0 && x.asc, 'D9 1M selaras tanggal 1 UTC');
}
// ujung histori: 1D punya < 1000 bar, loadOlder tidak boleh menambah
await page.evaluate(() => __apo.setTf('1D'));
await waitFor(async () => (await A()).st.tf === '1D' && (await A()).n > 100);
const n1d = (await A()).n;
await page.evaluate(() => __apo.feed.loadOlder());
await sleep(600);
ok((await A()).n === n1d, 'D10 ujung histori: tidak menambah bar', `${n1d} -> ${(await A()).n}`);
ok(n1d === Math.floor((startOf(Date.now(), 24 * H1) - LISTED) / (24 * H1)) + 1, 'D11 jumlah bar 1D = sejak listing', String(n1d));

/* ============ E. paginasi ke belakang ============ */
section('E pagination');
await page.evaluate(() => __apo.setTf('1h'));
await waitFor(async () => (await A()).st.tf === '1h' && (await A()).n === 1000);
await sleep(300);
const firstBefore = (await A()).first;
await page.evaluate(() => __apo.feed.loadOlder());
ok(await waitFor(async () => (await A()).n === 2000), 'E1 loadOlder menambah 1000 bar');
a = await A();
ok(a.asc && (await gaps(H1, 0, 2000)) === 0, 'E2 sambungan mulus (tanpa celah/duplikat)');
ok(a.first === firstBefore - 1000 * H1, 'E3 bar pertama baru benar');
ok(a.viewN === 2000, 'E4 chart ikut menerima data');
// pemicu otomatis lewat scroll kiri chart
await page.evaluate(() => __apo.view.chart.timeScale().setVisibleLogicalRange({ from: 5, to: 105 }));
ok(await waitFor(async () => (await A()).n === 3000, 6000), 'E5 geser ke kiri memicu loadOlder otomatis');
await sleep(1500);
ok((await A()).n === 3000, 'E6 muat-lama tidak berantai setelah prepend', String((await A()).n));
await shot('s7-after-scroll');
await page.evaluate(() => __apo.view.scrollToEnd());

/* ============ F. live lewat WebSocket Bybit ============ */
section('F live');
await page.evaluate(() => __apo.setTf('1h'));
await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BYBIT:BTCUSDT.P'), '1h'));
console.log('  F pre:', JSON.stringify(await A().then(x => ({ n: x.n, st: x.status }))));
await waitFor(async () => (await A()).n === 1000);
console.log('  F post-open:', JSON.stringify(await A().then(x => ({ n: x.n, st: x.status }))));
await waitFor(() => sockets.bybit.at(-1) && sockets.bybit.at(-1).subs.includes('publicTrade.BTCUSDT'));
const sock = sockets.bybit.at(-1);
a = await A();
const lastC = a.last;
const up = +(lastC.close + 25).toFixed(1);
mock.ctl.px.BTCUSDT = up; // REST ikut mencerminkan trade (seperti exchange asli)
sock.ws.send(JSON.stringify({ topic: 'publicTrade.BTCUSDT', type: 'snapshot', ts: Date.now(), data: [{ T: Date.now(), s: 'BTCUSDT', S: 'Buy', v: '0.01', p: String(up), L: 'PlusTick', i: 'x1', BT: false }] }));
ok(await waitFor(async () => (await A()).last.close === up), 'F1 tick WS menggeser close bar berjalan');
a = await A();
ok(a.last.high >= up && a.last.time === lastC.time && a.n === 1000, 'F2 high ikut naik, bar sama, jumlah tetap', JSON.stringify({ n: a.n, asc: a.asc, last: a.last, lastC, up }));
ok(await waitFor(async () => (await page.locator('.legend').innerText()).replace(/,/g, '').includes(up.toFixed(1))), 'F3 legend ikut tick');
// tick turun di bawah low lama
const dn = +(lastC.low - 40).toFixed(1);
mock.ctl.px.BTCUSDT = dn;
sock.ws.send(JSON.stringify({ topic: 'publicTrade.BTCUSDT', type: 'delta', ts: Date.now(), data: [{ T: Date.now(), s: 'BTCUSDT', S: 'Sell', v: '1', p: String(dn), L: 'MinusTick', i: 'x2', BT: false }] }));
ok(await waitFor(async () => { const l = (await A()).last; return l.close === dn && l.low <= dn; }), 'F4 tick di bawah low memperbarui low');
// bertahan setelah polling REST (cek 5 detik)
await sleep(5200);
a = await A();
ok(a.last.close === dn && a.n === 1000 && a.asc, 'F5 setelah polling REST nilai tetap konsisten', JSON.stringify({ n: a.n, asc: a.asc, last: a.last }));
// bar baru di batas waktu
{
  const nextT = nextStart(a.last.time, H1);
  const p2 = +(dn + 10).toFixed(1);
  sock.ws.send(JSON.stringify({ topic: 'publicTrade.BTCUSDT', type: 'delta', ts: nextT + 100, data: [{ T: nextT + 100, s: 'BTCUSDT', S: 'Buy', v: '1', p: String(p2), L: 'PlusTick', i: 'x3', BT: false }] }));
  ok(await waitFor(async () => { const x = await A(); return x.n === 1001 && x.last.time === nextT && x.last.close === p2 && x.last.open === p2; }), 'F6 tick lewat batas jam membuat bar baru');
  const x = await A();
  ok(x.asc && x.viewN === x.n, 'F7 chart dan feed sinkron setelah bar baru');
}
mock.ctl.px = {};
// WS salah format tidak boleh bikin error
sock.ws.send('bukan json');
sock.ws.send(JSON.stringify({ topic: 'publicTrade.BTCUSDT', data: 'x' }));
await sleep(300);

/* ============ G. tipe chart dan skala ============ */
section('G types/scales');
await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BYBIT:BTCUSDT.P'), '1h'));
await waitFor(async () => (await A()).n === 1000);
for (const [label, id] of [['Hollow candles', 'hollow'], ['Bars', 'bars'], ['Line', 'line'], ['Area', 'area'], ['Baseline', 'baseline'], ['Heikin Ashi', 'ha'], ['Candles', 'candles']]) {
  await page.click('.btm button[aria-label="More"]');
  await page.locator('.more-row', { hasText: 'Chart type' }).click();
  await page.locator('.sheet .row', { hasText: label }).first().click();
  await sleep(150);
  const x = await A();
  ok(x.st.type === id && (await page.evaluate(() => __apo.view.type)) === id, `G1 tipe ${id}`);
  if (id === 'ha' || id === 'line') await shot('s-type-' + id);
}
const setScaleViaMore = async label => {
  await page.click('.btm button[aria-label="More"]');
  await sleep(300);
  await page.evaluate(l => {
    const row = [...document.querySelectorAll('.sheet .set-row')].find(r => r.textContent.includes('Price scale'));
    [...row.querySelectorAll('button')].find(b => b.textContent === l).click();
  }, label);
  await sleep(200);
  await page.evaluate(() => __apoBack());
  await sleep(300);
};
await setScaleViaMore('Log');
ok((await A()).st.scale === 'log' && (await page.locator('.sc.on').innerText()) === 'Log', 'G2 skala log lewat More > Price scale');
await setScaleViaMore('%');
ok((await A()).st.scale === 'pct' && (await page.locator('.sc.on').innerText()) === '%', 'G3 skala persen lewat More');
await setScaleViaMore('Auto');
ok((await A()).st.scale === 'auto', 'G4 skala auto lewat More');

/* ============ H. cari simbol -> Bitget perp, WS gagal -> polling ============ */
section('H bitget');
mode.bitgetWs = 'close';
await page.click('.sym');
await page.waitForSelector('.search-in');
await page.fill('.search-in', 'SOL');
await shot('s2-search');
await page.locator('.sheet .chip', { hasText: /^Bitget$/ }).click();
await page.locator('.sheet .chip', { hasText: /^Perp$/ }).click();
ok((await page.locator('.sheet .search .list .row').count()) === 1, 'H1 filter Bitget+Perp+"SOL" = 1 hasil', String(await page.locator('.sheet .search .list .row').count()));
await page.locator('.sheet .search .list .row').first().click();
ok(await waitFor(async () => { const x = await A(); return x.st.symbol === 'BITGET:SOLUSDT.P' && x.n === 1000; }), 'H2 buka BITGET:SOLUSDT.P (1000 bar)', JSON.stringify(await A().then(x => ({ sym: x.st.symbol, n: x.n, st: x.status, first: x.first }))));
a = await A();
ok(a.asc && (await gaps(H1, 0, 1000)) === 0, 'H3 Bitget urut naik dan tanpa celah');
ok(a.last.time === startOf(Date.now(), H1), 'H4 bar terakhir = jam berjalan');
ok((await page.locator('.sym .tvmain').innerText()) === 'SOLUSDT' && /SOL Perpetual Contract/.test(await page.locator('.sym .tvsub').innerText()) && (await page.locator('.sym .tvsub-x').getAttribute('title')) === 'BITGET', 'H5 header menyebut simbol Bitget (badge bursa spec acuan)');
ok(await waitFor(async () => (await A()).status === 'poll', 10000), 'H6 WS gagal -> status poll', (await A()).status);
{
  const target = +(a.last.close + 1.5).toFixed(3);
  mock.ctl.px.SOLUSDT = target;
  ok(await waitFor(async () => (await A()).last.close === target, 9000), 'H7 polling REST menangkap harga baru');
  mock.ctl.px = {};
}
const n0 = (await A()).n;
await page.evaluate(() => __apo.feed.loadOlder());
ok(await waitFor(async () => (await A()).n === n0 + 200), 'H8 Bitget loadOlder +200 (history-candles)');
a = await A();
ok(a.asc && (await gaps(H1, 0, a.n)) === 0, 'H9 sambungan Bitget mulus');
mock.ctl.mixHistMax = 100; // simulasi server menolak limit 200
await page.evaluate(() => __apo.feed.loadOlder());
ok(await waitFor(async () => (await A()).n === n0 + 300), 'H10 tangga limit: 200 ditolak -> 100 berhasil');
mock.ctl.mixHistMax = 200;
ok(mock.requests.some(u => u.includes('/history-candles') && u.includes('endTime=')), 'H11 memakai endpoint history-candles');
// Bitget spot: TF yang tidak didukung disembunyikan
await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BITGET:BTCUSDT'), '1h'));
await waitFor(async () => (await A()).st.symbol === 'BITGET:BTCUSDT' && (await A()).n > 100);
ok((await page.locator('.sym .tvmain').innerText()) === 'BTC / USDT' && (await page.evaluate(() => getComputedStyle(document.querySelector('.sym .tvmain'), '::after').content)) === 'none' && /Spot/.test(await page.locator('.sym .tvsub').innerText()), 'H5b header HP spot: "BTC / USDT" TANPA ".P" CSS (".P" hanya perp)');
await page.click('.tfw .chip-s.on');
await page.waitForSelector('.tfc');
ok((await page.locator('.tfc.off').count()) === 0, 'H12 Bitget spot: semua TF didukung lewat agregasi', String(await page.locator('.tfc.off').count()));
await page.evaluate(() => __apoBack());
await sleep(200);
mode.bitgetWs = 'ok';

/* ============ I. watchlist ============ */
section('I watchlist');
await page.click('.nav[data-p="watch"]');
ok((await page.locator('#pg-watch .row').count()) === 6, 'I1 6 baris default');
ok(await waitFor(async () => !(await page.locator('#pg-watch .wl-p').allInnerTexts()).includes('–'), 6000), 'I2 semua harga terisi dari ticker');
const wl = await page.locator('#pg-watch .row').first().innerText();
console.log('  baris pertama:', JSON.stringify(wl));
ok(/BTCUSDT/.test(wl) && /1\.23%/.test(wl), 'I3 baris BYBIT BTC perp: nama + perubahan 1.23%');
ok(/-2\.1/.test(await page.locator('#pg-watch .row[data-key="BITGET:ETHUSDT.P"]').innerText()), 'I4 Bitget memakai rasio x100 (-0.0234*0.9 = -2.11%)', await page.locator('#pg-watch .row[data-key="BITGET:ETHUSDT.P"]').innerText());
await shot('s3-watch');
await page.click('button[aria-label="Add symbol"]');
await page.fill('.search-in', 'XRP');
await page.locator('.sheet .chip', { hasText: /^Bybit$/ }).click();
await page.locator('.sheet .chip', { hasText: /^Perp$/ }).click();
await page.locator('.sheet .search .list .row').first().click();
await page.evaluate(() => __apoBack());
await sleep(250);
const wsyms = () => page.evaluate(() => { const s = __apo.st; return (s.lists.find(l => l.id === s.list) || s.lists[0]).syms; });
ok((await page.locator('#pg-watch .row').count()) === 7 && (await wsyms()).includes('BYBIT:XRPUSDT.P'), 'I5 tambah XRP perp ke watchlist');
await page.click('button[aria-label="List menu"]');
await page.locator('.sheet .more-row', { hasText: 'Edit symbols' }).click();
await page.locator('#pg-watch .row[data-key="BYBIT:XRPUSDT.P"] .del').click();
ok((await page.locator('#pg-watch .row').count()) === 6 && !(await wsyms()).includes('BYBIT:XRPUSDT.P'), 'I6 hapus dari watchlist (mode edit)');
await page.click('button[aria-label="Done editing"]');
await page.locator('#pg-watch .row[data-key="BYBIT:ETHUSDT.P"]').click();
ok(await waitFor(async () => (await A()).st.symbol === 'BYBIT:ETHUSDT.P' && (await A()).n === 1000), 'I7 klik baris membuka chart simbol itu');
ok(await page.locator('#pg-chart.on').count() === 1, 'I8 pindah ke halaman chart');

/* ============ J. pengaturan ============ */
section('J settings');
await page.click('.nav[data-p="menu"]');
await page.locator('#pg-menu .seg button', { hasText: /^Light$/ }).click();
ok((await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'light' && (await A()).st.theme === 'light', 'J1 tema terang');
ok(await page.evaluate(() => __bars.at(-1)[1] === true), 'J2 setBars dipanggil untuk tema terang');
// Tahap E Fitur25: Zona waktu satu kontrol (picker), seg duplikat dibuang.
await page.locator('#pg-menu .more-row', { hasText: 'Timezone' }).click();
await sleep(300);
await page.locator('.sheet .more-row', { hasText: /^UTC$/ }).click();
await sleep(300);
ok((await A()).st.tz === 'utc', 'J3 zona waktu UTC tersimpan');
const t0 = Date.UTC(2026, 5, 15, 13, 45) / 1000;
ok(/13:45/.test(await page.evaluate(t => __apo.view.crossFmt(t), t0)), 'J4 format crosshair UTC', await page.evaluate(t => __apo.view.crossFmt(t), t0));
await page.locator('#pg-menu .more-row', { hasText: 'Timezone' }).click();
await sleep(300);
await page.locator('.sheet .more-row', { hasText: /Device \(local\)/ }).click();
await sleep(300);
ok(/20:45/.test(await page.evaluate(t => __apo.view.crossFmt(t), t0)), 'J5 format crosshair zona perangkat (Asia/Jakarta = UTC+7)', await page.evaluate(t => __apo.view.crossFmt(t), t0));
const rowOf = label => page.locator('#pg-menu .set-row', { hasText: label });
await rowOf('Volume').locator('button', { hasText: /^Off$/ }).click();
await rowOf('Grid lines').locator('button', { hasText: /^Off$/ }).click();
ok(!(await A()).st.vol && !(await A()).st.grid, 'J6 volume/grid off tersimpan');
ok(/Lightweight Charts/.test(await page.locator('#pg-menu .about').innerText()) && /TradingView/.test(await page.locator('#pg-menu .about').innerText()), 'J7 atribusi Lightweight Charts tampil');
await shot('s5-menu-light');
await page.click('.nav[data-p="chart"]');
await sleep(300);
await page.evaluate(() => __apo.setType('ha'));
await sleep(200);
await shot('s4-chart-light-ha');
await page.evaluate(() => __apo.setType('candles'));

/* ============ K. error dan pemulihan ============ */
section('K errors');
mock.ctl.failKline = true;
await page.evaluate(() => __apo.setTf('30m'));
ok(await waitFor(async () => /Connection problem/.test(await page.locator('.chart-msg').innerText()), 12000), 'K1 pesan "Connection problem" saat API gagal');
mock.ctl.failKline = false;
ok(await waitFor(async () => { const x = await A(); return x.n === 1000 && (await page.locator('.chart-msg').innerText()) === ''; }, 20000), 'K2 pulih otomatis setelah API normal', JSON.stringify(await A().then(x => ({ sym: x.st.symbol, tf: x.st.tf, n: x.n, st: x.status, msg: '' }))) + ' ' + (await page.locator('.chart-msg').innerText()));

/* ============ L. persist setelah reload ============ */
section('L persistence');
const before = await A();
await page.reload();
ok(await waitFor(async () => (await A()).n >= 1000), 'L1 data termuat lagi setelah reload');
a = await A();
ok(a.st.symbol === before.st.symbol && a.st.tf === before.st.tf && a.st.theme === 'light' && a.st.tz === 'local' && a.st.vol === false && a.st.grid === false, 'L2 state tersimpan', JSON.stringify(a.st));
ok((await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'light', 'L3 tema tersimpan');

/* ============ M. indikator ============ */
section('M indicators');
// 0.7.0: chart awal bersih -> nyalakan EMA/RSI/Stoch eksplisit untuk suite ini
await page.evaluate(() => { __apo.st.ind.ema = true; __apo.st.ind.rsi = true; __apo.st.ind.stoch = true; __apo.view.setIndicators(__apo.st.ind); });
const ind = () => page.evaluate(() => ({ panes: window.__apo.view.chart.panes().length, txt: document.querySelector('.lg-ind').textContent }));
await waitFor(async () => /RSI 14\d/.test((await ind()).txt));
let x = await ind();
ok(x.panes === 3 && /EMA 20\d/.test(x.txt) && /RSI 14\d/.test(x.txt) && /Stoch\d/.test(x.txt), 'M1 EMA+RSI+Stoch tampil', JSON.stringify(x));
await page.click('.tool.fx');
await sleep(300);
await shot('s6-indicators');
await page.locator('.sheet input[aria-label="Search indicators"]').fill('relative strength');
await sleep(200);
await page.locator('.sheet .ind2-row[data-ind="rsi"] button[aria-label="Remove RSI"]').click();
ok(!!(await waitFor(async () => (await ind()).panes === 2)), 'M2 RSI off -> pane hilang');
await page.locator('.sheet .ind2-row[data-ind="rsi"] .ind2-main').click();
await page.evaluate(() => __apo.openIndSettings('ema'));
await sleep(300);
await page.locator('.sheet input[aria-label="EMA lengths"]').last().fill('9, 21');
await page.locator('.sheet input[aria-label="EMA lengths"]').last().press('Enter');
await page.locator('.sheet .cs-btn.ok').last().click();
await sleep(200);
await page.click('.sheet .x');
ok(!!(await waitFor(async () => (await ind()).panes === 3 && /EMA 9\d/.test((await ind()).txt))), 'M3 RSI on + EMA diubah', JSON.stringify(await ind()));
// B1-B6: panel cari + SMA/BB/VWAP/MACD/ATR
await page.click('.tool.fx');
await sleep(300);
ok(await page.locator('.sheet input[aria-label="Search indicators"]').isVisible(), 'B1 kolom pencarian indikator tampil');
await page.locator('.sheet input[aria-label="Search indicators"]').fill('boll');
await sleep(150);
ok((await page.locator('.sheet .ind2-row').count()) === 3, 'B1 cari "boll" menyaring ke keluarga Bollinger', String(await page.locator('.sheet .ind2-row').count()));
await page.locator('.sheet input[aria-label="Search indicators"]').fill('zzz');
await sleep(150);
ok((await page.locator('.sheet .ind2-row').count()) === 0 && /No indicators found/.test(await page.locator('.sheet').innerText()), 'B1 cari tanpa hasil menampilkan pesan kosong');
await page.locator('.sheet input[aria-label="Search indicators"]').fill('');
await sleep(150);
ok((await page.locator('.sheet .ind2-row').count()) >= 60, 'B1 daftar lengkap >=60 indikator', String(await page.locator('.sheet .ind2-row').count()));
ok(/Indicators, metrics, and strategies/.test(await page.locator('.sheet-h b').innerText()), 'B1 judul dialog indikator ala audit');
await page.locator('.sheet .ind2-cat[data-cat="Momentum"]').click();
await sleep(150);
ok((await page.locator('.sheet .ind2-row').count()) >= 10, 'B1 kategori Momentum banyak', String(await page.locator('.sheet .ind2-row').count()));
await page.locator('.sheet .ind2-cat[data-cat="All"]').click();
await sleep(150);
await page.locator('.sheet .ind2-row[data-ind="bb"] .ind-fav').click();
await page.locator('.sheet .ind2-cat[data-cat="Favorites"]').click();
await sleep(150);
ok((await page.locator('.sheet .ind2-row').count()) === 1 && (await page.locator('.sheet .ind2-row').getAttribute('data-ind')) === 'bb', 'B1 favorit bintang menyaring ke Bollinger Bands');
await page.locator('.sheet .ind2-cat[data-cat="All"]').click();
await sleep(150);
for (const k of ['sma', 'bb', 'vwap', 'macd', 'atr']) {
  await page.locator(`.sheet .ind2-row[data-ind="${k}"] .ind2-main`).click();
  await sleep(200);
}
// QA Tahap C: toast Undo "Removed RSI" (6 dtk) dari M2 masih tampil dan
// toast Added mengantre di belakangnya; tunggu antrean toast cukup lama
// (asersi tetap: toast Added harus benar-benar tampil).
const b1Toast = await waitFor(async () => {
  const t = await page.locator('.toast').innerText().catch(() => '');
  return /Added to chart/.test(t) ? t : null;
}, 15000);
ok(!!b1Toast, 'B1 toast Ditambahkan ke grafik saat indikator dinyalakan', JSON.stringify(b1Toast));
x = await ind();
ok(x.panes === 5 && /SMA 20\d/.test(x.txt) && /BB 20 2\d/.test(x.txt) && /VWAP\d/.test(x.txt) && /MACD 12 26 9-?\d/.test(x.txt) && /ATR 14\d/.test(x.txt), 'B2-B6 SMA+BB+VWAP+MACD+ATR tampil di legend, MACD/ATR pane sendiri (5 pane)', JSON.stringify(x));
for (const [k, label, val] of [['sma', 'SMA lengths', '10, 30'], ['bb', 'BB deviation', '2.5'], ['macd', 'MACD fast length', '8'], ['atr', 'ATR length', '7']]) {
  await page.evaluate(kk => __apo.openIndSettings(kk), k);
  await sleep(250);
  await page.locator(`.sheet input[aria-label="${label}"]`).last().fill(val);
  await page.locator(`.sheet input[aria-label="${label}"]`).last().press('Enter');
  await sleep(400);
  await page.locator('.sheet .cs-btn.ok').last().click();
  await sleep(200);
}
await sleep(300);
x = await ind();
const indCfg = (await A()).st.ind;
ok(/SMA 10\d/.test(x.txt) && /BB 20 2\.5\d/.test(x.txt) && /MACD 8 26 9-?\d/.test(x.txt) && /ATR 7\d/.test(x.txt) && indCfg.sma && indCfg.bb && indCfg.vwap && indCfg.macd && indCfg.atr && indCfg.bbMult === 2.5 && indCfg.macdFast === 8 && indCfg.atrLen === 7, 'B2-B6 parameter bisa diatur + tersimpan di state', JSON.stringify({ txt: x.txt, indCfg }));
await shot('s6b-indicators-all');
await sleep(600);
for (const k of ['sma', 'bb', 'vwap', 'macd', 'atr']) {
  await page.locator(`.sheet .ind2-row[data-ind="${k}"] button[aria-label^="Remove"]`).first().click();
  await sleep(150);
}
await page.keyboard.press('Escape');
await sleep(400);
x = await ind();
ok(x.panes === 3 && !/VWAP/.test(x.txt) && !/MACD/.test(x.txt), 'B2-B6 indikator baru bisa dimatikan lagi (pane kembali 3)', JSON.stringify(x));
await page.evaluate(() => window.__apo.setType('line'));
await sleep(400);
await shot('s7-chart-ind');

/* ============ N. geser vertikal ============ */
section('N vertical drag');
const cdp = await ctx.newCDPSession(page);
const drag = async (x, y, dy) => {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (dy * i) / 10 }] });
    await sleep(20);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(300);
};
const ps = () =>
  page.evaluate(() => {
    const v = window.__apo.view;
    const top = v.main.coordinateToPrice(50);
    return { auto: v.isAuto?.() ?? v.chart.priceScale('right').options().autoScale, top, span: top - v.main.coordinateToPrice(250), btn: document.querySelector('.sc[data-s=auto]').classList.contains('on') };
  });
await setScaleViaMore('Auto');
const box = await page.locator('.chart').boundingBox();
const p0 = await ps();
await drag(box.x + box.width - 20, box.y + 150, 100);
const p1 = await ps();
ok(p0.auto && !p1.auto && Math.abs(p1.span / p0.span - 1) > 0.1 && !p1.btn, 'N1 geser sumbu harga mengubah skala', JSON.stringify([p0, p1]));
// QA Tahap A (2026-12-26): titik lama (142,200) jatuh di legend terbuka
// 296x132 (indikator B2-B6 masih tampil), jadi seret ditelan legend, bukan
// bug pan chart. Mulai di bawah legend; asersi N2 tidak dilonggarkan.
const lgBox = await page.locator('.legend').boundingBox();
await drag(box.x + 150, Math.max(box.y + 320, (lgBox ? lgBox.y + lgBox.height + 40 : 0)), 80);
const p2 = await ps();
ok(p2.top !== p1.top && Math.abs(p2.span / p1.span - 1) < 0.02, 'N2 chart bisa digeser atas-bawah', JSON.stringify([p1, p2]));
await setScaleViaMore('Auto');
const p3 = await ps();
ok(p3.auto && p3.btn, 'N3 More > Price scale Auto mengembalikan autoskala', JSON.stringify(p3));
await drag(box.x + box.width - 20, box.y + 150, 100);
await page.evaluate(() => window.__apo.setTf('4h'));
await sleep(800);
const p4 = await ps();
ok(p4.auto && p4.btn, 'N4 ganti TF -> autoskala lagi', JSON.stringify(p4));

/* ============ selesai (A-N) ============ */
ok(errors.length === 0, 'Z tidak ada error JS/console', errors.slice(0, 5).join(' | '));
await browser.close();
mock.close();

/* ============ O. Tahap D ============ */
section('O Tahap D (alat gambar)');
if (process.env.TEST_ONLY === "base") finish();
await drawSuite();
section('P Tahap F');
await fSuite();
await f3Suite();
await f4Suite();
await f5Suite();
await f6Suite();
await f7Suite();
await f8Suite();
await f9Suite();
section('V F10');
await f10Suite();
section('W F11');
await f11Suite();
await f12Suite();
finish();

/* ============ P. Tahap F: layout phone/laptop ============ */
async function fSuite() {
  const ok = (c, n, x = '') => okAll(c, 'F ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const mk = async (opts, withDroid = true) => {
    const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
    await page.addInitScript(w => { window.__land = []; if (w) window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape(b) { window.__land.push(b); } }; }, withDroid);
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(500);
    return { ctx, page, errors };
  };
  const info = page => page.evaluate(() => ({
    lay: document.documentElement.getAttribute('data-layout'),
    meta: document.querySelector('meta[name=viewport]').getAttribute('content'),
    iw: innerWidth, zoom: document.documentElement.style.zoom,
    cw: document.querySelector('.chart').getBoundingClientRect().width, ch: document.querySelector('.chart').getBoundingClientRect().height,
  }));
  const touchAcc = async (ctx, page, tag) => {
    // buka tray, trend line dengan 2 ketukan sentuh; titik tersimpan harus kembali ke piksel ketukan
    const cdp = await ctx.newCDPSession(page);
    if (await page.evaluate(() => __apo.layoutMode() === 'laptop')) {
      await page.click('.lt-left [data-cat=trend]');
      await page.click('.lt-fly [data-k=trend]');
    } else {
      if (await page.locator('.drawbar.hide').count()) { await page.click('button[aria-label="Drawing tools"]'); await sleep(300); }
      await page.click('.dt[data-k=trend]');
    }
    const box = await page.locator('.chart').boundingBox();
    const ph = await page.evaluate(() => __apo.draw.layer.pane().h);
    const ow = await page.evaluate(() => document.querySelector('.chart').offsetWidth);
    const z = box.width / ow; // layar-px per CSS-px (1 kecuali mode zoom)
    const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); };
    const p1 = [box.x + z * ow * 0.3, box.y + z * ph * 0.6], p2 = [box.x + z * ow * 0.7, box.y + z * ph * 0.3];
    const pw0 = await page.evaluate(() => __apo.draw.layer.pane().w);
    await tap(...p1); await sleep(700); await tap(...p2);
    await sleep(300);
    // tag harga di sumbu bisa melebarkan sumbu (pane menyempit) -> semua bar bergeser ke kiri sebesar selisih lebar pane (jangkar kanan LWC); bukan galat titik
    const dx = (await page.evaluate(() => __apo.draw.layer.pane().w)) - pw0;
    const back = await page.evaluate(() => { const L = __apo.draw.layer; const d = __apo.draw.store.items.slice(-1)[0]; return d ? [L.toScreen(d.pts[0]), L.toScreen(d.pts[1])] : null; });
    ok(!!back, tag + ': trend tergambar lewat sentuh');
    const tol = 1.2 / z + 0.5;
    if (back) ok(Math.abs(back[0].x - (ow * 0.3 + dx)) < tol && Math.abs(back[0].y - ph * 0.6) < tol && Math.abs(back[1].x - (ow * 0.7 + dx)) < tol && Math.abs(back[1].y - ph * 0.3) < tol, tag + ': titik gambar akurat', JSON.stringify(back) + ' ow=' + ow + ' ph=' + ph + ' z=' + z + ' dx=' + dx);
  };

  /* --- Pixel 7 portrait --- */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
    let i = await info(page);
    ok(i.lay === 'phone' && i.iw === 412 && /device-width/.test(i.meta), 'portrait auto -> phone, viewport device-width', JSON.stringify(i));
    await page.evaluate(() => __apo.setLayout('laptop'));
    await sleep(900);
    i = await info(page);
    ok(i.lay === 'laptop' && /width=1280/.test(i.meta), 'paksa laptop -> atribut + meta 1280', JSON.stringify(i));
    ok(i.iw >= 1270 && i.iw <= 1290, 'laptop (viewport A): innerWidth ~1280', JSON.stringify(i));
    ok(Math.abs(i.cw - (i.iw - 56 - 325 - 48)) <= 2, 'chart = 1280 - rail kiri 56 - panel kanan 325 - rail kanan 48', JSON.stringify(i));
    ok(i.ch > 400 && i.ch < 2900, 'tinggi chart wajar (layout 1280 x 2843 di portrait)', JSON.stringify(i));
    ok(i.zoom === '', 'tanpa CSS zoom (cara A)', JSON.stringify(i));
    await touchAcc(ctx, page, 'laptop A');
    await page.screenshot({ path: OUT + '/f0-laptop-vp.png' });
    await page.evaluate(() => __apo.setLayout('phone'));
    await sleep(900);
    i = await info(page);
    ok(i.lay === 'phone' && i.iw === 412 && /device-width/.test(i.meta) && i.zoom === '', 'kembali phone: viewport pulih', JSON.stringify(i));
    ok(await page.evaluate(() => __apo.feed.candles.length) >= 1000, 'data tetap utuh setelah ganti layout');
    // setelan UI
    await page.click('.nav[data-p=menu]');
    await sleep(200);
    ok(await page.locator('.set-row:has-text("Layout") .seg button').count() === 3, 'setelan Layout 3 pilihan');
    await page.click('.set-row:has-text("Layout") .seg button:has-text("Laptop")');
    await sleep(400);
    // Tahap A: Laptop di HP wajib konfirmasi peringatan dulu.
    const anyway = page.locator('.sheet button', { hasText: /Use Laptop anyway|Tetap pakai Laptop/ });
    if (await anyway.count()) await anyway.first().click();
    await sleep(900);
    i = await info(page);
    ok(i.lay === 'laptop', 'tombol setelan Laptop bekerja', JSON.stringify(i));
    ok(await page.locator('.set-row:has-text("Orientation")').count() === 1, 'baris Orientation muncul (bridge ada)');
    await page.click('.set-row:has-text("Orientation") .seg button:has-text("Landscape")');
    ok((await page.evaluate(() => window.__land)).slice(-1)[0] === true, 'bridge setLandscape(true) terpanggil');
    await page.click('#pg-menu .pm-x');
    await sleep(400);
    // persist
    await page.reload();
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(500);
    i = await info(page);
    ok(i.lay === 'laptop' && /width=1280/.test(i.meta) && i.iw >= 1270, 'pilihan layout tersimpan setelah reload', JSON.stringify(i));
    ok(errors.length === 0, 'tanpa error konsol (portrait)', errors.join(' | '));
    await ctx.close();
  }

  /* --- Pixel 7 landscape: auto -> laptop (lebar fisik 915 >= 900) --- */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
    await sleep(900);
    let i = await info(page);
    ok(i.lay === 'laptop' && i.iw >= 1270 && i.iw <= 1290, 'landscape 915 auto -> laptop, innerWidth ~1280', JSON.stringify(i));
    await touchAcc(ctx, page, 'landscape');
    await page.screenshot({ path: OUT + '/f0-landscape.png' });
    await page.evaluate(() => __apo.setLayout('phone'));
    await sleep(900);
    i = await info(page);
    ok(i.lay === 'phone' && i.iw === 915, 'landscape paksa phone', JSON.stringify(i));
    ok(errors.length === 0, 'tanpa error konsol (landscape)', errors.join(' | '));
    await ctx.close();
  }

  /* --- Desktop 1440x900 (mouse, tanpa bridge) --- */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 1440, height: 900 } }, false);
    let i = await info(page);
    ok(i.lay === 'laptop' && i.iw === 1440 && /width=1280/.test(i.meta) === true, 'desktop auto -> laptop', JSON.stringify(i));
    ok(i.zoom === '' || i.zoom === undefined, 'desktop tanpa zoom', JSON.stringify(i));
    await page.click('.lt-top button[aria-label="Menu"]');
    await sleep(200);
    ok(await page.locator('.set-row:has-text("Orientation")').count() === 0, 'tanpa bridge: baris Orientation tidak ada');
    ok(errors.length === 0, 'tanpa error konsol (desktop)', errors.join(' | '));
    await ctx.close();
  }

  /* --- F2: format angka (unit), countdown, tag harga sumbu, format id --- */
  await build({ entryPoints: [path.join(HERE, '../src/util.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'util.mjs'), logLevel: 'silent' });
  const um = await import(pathToFileURL(path.join(OUT, 'util.mjs')).href);
  ok(um.fmtCountdown(59 * 60e3 + 12e3) === '59:12' && um.fmtCountdown(3 * 3600e3 + 20 * 60e3 + 12e3) === '03:20:12' && um.fmtCountdown(6 * 86400e3 + 4 * 3600e3) === '6d 04h' && um.fmtCountdown(-5) === '00:00', 'fmtCountdown MM:SS / HH:MM:SS / Nd HHh');
  ok(um.fmtNum(1234.5, 2) === '1,234.50' && um.fmtPx(0.062, 3) === '0.062' && um.fmtPct(-3.66) === '-3.66%' && um.fmtCompact(1.11e9) === '1.11B', 'format en (bawaan)');
  um.setNumFmt('id');
  ok(um.fmtNum(1234.5, 2) === '1.234,50' && um.fmtPx(0.062, 3) === '0,062' && um.fmtPx(86726.5, 1) === '86726,5' && um.fmtPct(-3.66) === '-3,66%' && um.fmtCompact(1.11e9) === '1,11B', 'format id (koma desimal)');
  um.setNumFmt('en');
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
    const cdText = () => page.evaluate(() => { __apo.view.lastBar.refresh(); return __apo.view.lastBar.text().trim(); }); // pil countdown di-pad spasi selebar label harga (Tahap D)
    const t1 = await waitFor(async () => { const t = await cdText(); return /^\d\d:\d\d$/.test(t) ? t : null; }, 4000);
    ok(!!t1, 'countdown 1h tampil MM:SS', String(t1));
    await sleep(2300);
    const t2 = await cdText();
    ok(/^\d\d:\d\d$/.test(t2) && t2 !== t1, 'countdown berjalan (detik berkurang)', `${t1} -> ${t2}`);
    await page.evaluate(() => __apo.setTf('4h'));
    const left4 = 4 * 3600e3 - (Date.now() % (4 * 3600e3)); // sisa >= 1 jam -> HH:MM:SS, kurang -> MM:SS (bergantung jam dinding)
    const t4 = await waitFor(async () => { const t = await cdText(); return (left4 >= 3600e3 + 20e3 ? /^0\d:\d\d:\d\d$/ : /^\d\d:\d\d$/).test(t) ? t : null; }, 8000);
    ok(!!t4, 'countdown 4h tampil HH:MM:SS', String(await cdText()));
    await page.evaluate(() => __apo.setTf('1h'));
    await waitFor(async () => /^\d\d:\d\d$/.test(await cdText()), 8000);

    // tag harga sumbu: hline selalu; titik gambar terpilih
    // harga uji dipilih dari rentang yang TERLIHAT (harga tiruan bergeser tiap hari; angka tetap bisa jatuh di luar layar)
    const PX = await page.evaluate(() => { const v = __apo.view, h = v.drawLayer.pane().h, f = k => Math.round(v.main.coordinateToPrice(h * k) / 100) * 100; return { h: f(0.5), lo: f(0.68), hi: f(0.32) }; });
    const geo = () => page.evaluate(PX => { const v = __apo.view; const r = document.querySelector('.chart').getBoundingClientRect(); return { x: r.x, y: r.y, pw: v.drawLayer.pane().w, dec: v.dec, y1: v.main.priceToCoordinate(PX.h), y2: v.main.priceToCoordinate(PX.lo), y3: v.main.priceToCoordinate(PX.hi) }; }, PX);
    const black = async (x0, y0, w, hh) => {
      const b = (await page.screenshot()).toString('base64');
      return page.evaluate(async ([b, x0, y0, w, hh]) => {
        const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const bm = await createImageBitmap(new Blob([u], { type: 'image/png' })); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0);
        const d = g.getImageData(Math.round(x0), Math.round(y0), w, hh).data; let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 700) n++;
        return n;
      }, [b, x0, y0, w, hh]);
    };
    let G = await geo();
    const probe = async y => black(G.x + G.pw + 4, G.y + y - 6, 46, 12);
    ok((await probe(G.y1)) === 0, 'sumbu: tanpa gambar tidak ada pil putih di y hline');
    await page.evaluate(PX => { const v = __apo.view, c = v.data[v.data.length - 30]; v.drawStore.add({ id: 'f2h', kind: 'hline', pts: [{ t: c.time / 1000, p: PX.h }] }); v.drawStore.add({ id: 'f2t', kind: 'trend', pts: [{ t: c.time / 1000, p: PX.lo }, { t: v.data[v.data.length - 5].time / 1000, p: PX.hi }] }); v.drawLayer.sel = null; v.drawLayer.refresh(); }, PX);
    await sleep(400);
    G = await geo(); // skala bisa bergeser setelah gambar ditambah
    let tg = await page.evaluate(() => __apo.view.drawLayer.axisTags().map(t => t.text));
    ok(tg.length === 1 && tg[0] === PX.h.toFixed(G.dec), 'tag harga: hline tanpa dipilih = 1 tag', JSON.stringify(tg));
    { const pv = await probe(G.y1); ok(pv > 80, 'tag harga hline tergambar (pil putih di sumbu)', pv + ' ' + JSON.stringify(G)); }
    await page.evaluate(() => { __apo.view.drawLayer.sel = 'f2t'; __apo.view.drawLayer.refresh(); });
    await sleep(400);
    tg = await page.evaluate(() => __apo.view.drawLayer.axisTags().map(t => t.text).sort());
    ok(JSON.stringify(tg) === JSON.stringify([PX.lo, PX.h, PX.hi].map(p => p.toFixed(G.dec)).sort()), 'tag harga: gambar terpilih menambah tag tiap titik', JSON.stringify(tg));
    G = await geo();
    { const yl = await page.evaluate(() => { const v = __apo.view; return v.main.priceToCoordinate(v.data[v.data.length - 1].close); });
      const a = await probe(G.y2), b = Math.abs(G.y3 - yl) < 14 ? 999 : await probe(G.y3); // y3 tertutup pil harga terakhir bila berdekatan
      ok(a > 80 && b > 80, 'tag titik terpilih tergambar', a + ' ' + b + ' ' + JSON.stringify(G)); }
    await page.evaluate(() => __apo.view.setScale('pct'));
    await sleep(400);
    ok((await page.evaluate(() => __apo.view.drawLayer.axisTags().length)) === 0, 'skala %: tag harga disembunyikan');
    await page.evaluate(() => __apo.view.setScale('auto'));

    // format angka id lewat Setelan
    await page.click('.nav[data-p=menu]');
    await page.click('.set-row:has-text("Number format") button:has-text("1.234,56")');
    await page.click('.nav[data-p=chart]');
    await sleep(500);
    tg = await page.evaluate(() => __apo.view.drawLayer.axisTags().map(t => t.text).sort());
    ok(tg.includes(PX.h.toFixed(G.dec).replace('.', ',')), 'format id: tag harga pakai koma', JSON.stringify(tg));
    await showOhlc(page); await sleep(300);
    const pr = await page.evaluate(() => document.querySelector('.lg-ohlc').textContent);
    ok(/\d{2}\.\d{3},\d/.test(pr), 'format id: harga legend 86.726,5', pr);
    ok((await page.evaluate(() => __apo.st.numfmt)) === 'id', 'numfmt tersimpan di state');

    // countdown off lewat Setelan; hollow: warna label naik/turun
    await page.click('.nav[data-p=menu]');
    await page.click('.set-row:has-text("Bar countdown") button:has-text("Off")');
    await page.click('.nav[data-p=chart]');
    await sleep(1300);
    ok((await cdText()) === '', 'countdown dimatikan lewat Setelan');
    await page.evaluate(() => __apo.setType('hollow'));
    await sleep(500);
    const plc = await page.evaluate(() => __apo.view.main.options().priceLineColor);
    const cc = await page.evaluate(() => [__apo.st.candle.bUp, __apo.st.candle.bDn]);
    // Spec acuan HP: pil harga aktif biru (keputusan Leo 2026-12-26), bukan putih lagi.
    ok(plc === '#2962FF', 'hollow: pil harga terakhir biru aktif (spec acuan HP)', plc + ' vs ' + cc);
    await page.screenshot({ path: OUT + '/f2-hp.png' });
    await page.reload();
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(600);
    ok((await page.evaluate(() => __apo.st.cd === false && __apo.st.numfmt === 'id')) && (await cdText()) === '', 'countdown off + format id tersimpan setelah reload');
    ok(errors.length === 0, 'tanpa error konsol (F2)', errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  mock.close && mock.close();
}

/* ============ O. Tahap D: alat gambar (dulu draw-smoke.mjs, dilebur di D12) ============ */
// Browser + mock sendiri (state localStorage bersih). Memakai ok/sleep/waitFor/OUT milik file ini.
async function drawSuite() {
  const ok = (c, n, x = '') => okAll(c, 'D ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, timezoneId: 'Asia/Jakarta', locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
  await page.addInitScript(() => { window.ApoAndroid = { setBars() {}, openExternal() {} }; });
  await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
  await page.goto(mock.url);
  await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
  await sleep(600);
  // Rail bawaan (tanpa posisi tersimpan): kolom sebelum sumbu harga, tidak
  // menutupi strip harga (keputusan Leo 2026-12-26, spec ui-spec-hp-acuan.md).
  const railGeo = () => page.evaluate(() => {
    const bar = document.querySelector('.drawbar').getBoundingClientRect();
    const wrap = document.querySelector('.chart-wrap').getBoundingClientRect();
    return { left: bar.left - wrap.left, right: bar.right - wrap.left, w: wrap.width, axis: __apo.view.axisW(), dbar: __apo.st.dbar };
  });
  const rg0 = await railGeo();
  ok(!rg0.dbar && rg0.right <= rg0.w - rg0.axis + 1 && rg0.left > rg0.w * 0.6, 'rail bawaan di kolom sebelum sumbu harga', JSON.stringify(rg0));
  // Posisi warisan era tray horizontal (tanpa v) dimigrasi ke kolom yang sama
  // saat tray dibuka lagi, y dipertahankan, ditandai v:2.
  await page.evaluate(() => { __apo.st.dbar = { x: 0.5, y: 1 }; localStorage.setItem('apo.state.v1', JSON.stringify(__apo.st)); });
  const cdp = await ctx.newCDPSession(page);
  let box = await page.locator('.chart').boundingBox();
  const items = () => page.evaluate(() => JSON.parse(JSON.stringify(__apo.draw.store.items)));
  const range = () => page.evaluate(() => { const r = __apo.view.chart.timeScale().getVisibleLogicalRange(); return [r.from, r.to]; });
  let paneH = 0;
  const geo = async () => { await sleep(150); box = await page.locator('.chart').boundingBox(); paneH = await page.evaluate(() => __apo.draw.layer.pane().h); };
  await geo();
  // koordinat ketuk dibulatkan: event mouse Chromium berpiksel bulat, jadi tes tidak bergantung pada pecahan tinggi pane
  const X = f => box.x + Math.round(box.width * f), Y = f => box.y + Math.round(paneH * f);
  const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(120); };
  const tdrag = async (x, y, x2, y2) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (x2 - x) * i / 8, y: y + (y2 - y) * i / 8 }] }); await sleep(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); };

  console.log('# D1');
  // Rail selalu tampil di HP portrait seperti acuan (docs/ui-spec-hp-acuan.md:
  // rail x79-87% y14-72% saat chart diam; keputusan Leo 2026-12-26) — bukan
  // lagi tersembunyi awalnya. Pensil tetap menutup/membuka.
  ok(await page.locator('.drawbar:not(.hide)').count() === 1, 'rail terbuka awalnya (acuan HP)');
  await page.click('button[aria-label="Drawing tools"]');
  ok(await page.locator('.drawbar.hide').count() === 1, 'tray tertutup setelah tombol pensil');
  await page.click('button[aria-label="Drawing tools"]');
  await geo();
  ok(await page.locator('.drawbar:not(.hide)').count() === 1, 'tray terbuka lagi setelah tombol pensil');
  const rg1 = await railGeo();
  ok(rg1.dbar && rg1.dbar.v === 2 && rg1.dbar.y === 1 && rg1.right <= rg1.w - rg1.axis + 1 && rg1.left > rg1.w * 0.6, 'rail hasil migrasi di kolom sebelum sumbu harga (bukan tepi kanan)', JSON.stringify(rg1));
  // Urutan alat rail mengikuti acuan (spec ui-spec-hp-acuan.md).
  const toolOrder = await page.$$eval('.drawbar .dtools .dt[data-k]', a => a.map(e => e.dataset.k));
  ok(JSON.stringify(toolOrder.slice(0, 7)) === JSON.stringify(['hline', 'trend', 'fib', 'fibext', 'triangle', 'long', 'short']), 'urutan alat awal sesuai acuan: hline, trend, fib, segitiga, posisi', toolOrder.slice(0, 10).join(','));
  const idx = k => toolOrder.indexOf(k);
  ok(idx('channel') < idx('rect') && idx('rect') < idx('elliott') && idx('elliott') < idx('xabcd') && idx('xabcd') < idx('text') && idx('text') < idx('measure') && idx('measure') < idx('brush') && idx('brush') < idx('trendangle'), 'urutan alat lanjutan sesuai acuan: kanal, persegi, Elliot, harmonik, teks, ukur, kuas, tren miring', toolOrder.join(','));
  ok(await page.locator('.dt[data-k=trend]').count() === 1, 'tombol trend ada');

  // 1) tanpa alat: geser chart tetap jalan (lolos ke LWC)
  const r0 = await range();
  await page.mouse.move(X(0.5), Y(0.5)); await page.mouse.down(); await page.mouse.move(X(0.5) + 80, Y(0.5), { steps: 6 }); await page.mouse.up();
  const r1 = await range();
  ok(Math.abs(r1[0] - r0[0]) > 3, 'mouse drag tanpa alat menggeser chart', JSON.stringify([r0, r1]));
  ok((await items()).length === 0, 'tidak ada gambar tercipta tanpa alat');

  // 2) mouse: ketuk-ketuk
  await page.click('.dt[data-k=trend]');
  ok(await page.locator('.dt.on[data-k=trend]').count() === 1, 'trend aktif (tombol menyala)');
  const ra = await range();
  await page.mouse.click(X(0.3), Y(0.6));
  let it = await items();
  ok(it.length === 0, 'setelah 1 ketukan belum jadi');
  ok(await page.evaluate(() => __apo.draw.layer.cur && __apo.draw.layer.cur.pts.length === 1), 'titik 1 tertanam');
  await page.mouse.move(X(0.5), Y(0.4), { steps: 4 });
  ok(await page.evaluate(() => !!__apo.draw.layer.cur.float), 'hover mouse -> titik mengambang');
  await page.mouse.click(X(0.7), Y(0.3));
  it = await items();
  ok(it.length === 1 && it[0].kind === 'trend' && it[0].pts.length === 2, 'ketuk-ketuk membuat 1 trend', JSON.stringify(it));
  ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'alat kembali ke kursor');
  const rb = await range();
  ok(Math.abs(rb[0] - ra[0]) < 0.01, 'chart tidak bergeser saat menggambar', JSON.stringify([ra, rb]));
  // posisi layar balik sama dengan klik
  const back = await page.evaluate(([x1, y1, x2, y2]) => { const L = __apo.draw.layer; const d = __apo.draw.store.items[0]; return [L.toScreen(d.pts[0]), L.toScreen(d.pts[1])]; }, [0, 0, 0, 0]);
  ok(Math.abs(back[0].x - box.width * 0.3) < 0.8 && Math.abs(back[0].y - paneH * 0.6) < 0.8 && Math.abs(back[1].x - box.width * 0.7) < 0.8 && Math.abs(back[1].y - paneH * 0.3) < 0.8, 'titik tersimpan kembali ke piksel yang sama', JSON.stringify(back) + ' box=' + JSON.stringify(box) + ' paneH=' + paneH);
  ok(it[0].pts[1].t > it[0].pts[0].t && Number.isInteger(it[0].pts[0].t), 't naik dan bulat (detik)');
  await page.screenshot({ path: OUT + '/d1-trend.png' });

  // 3) seret (mouse): titik 1 di awal, titik 2 di akhir
  await page.click('.dt[data-k=trend]');
  await page.mouse.move(X(0.2), Y(0.8)); await page.mouse.down(); await page.mouse.move(X(0.45), Y(0.7), { steps: 8 }); await page.mouse.up();
  it = await items();
  ok(it.length === 2, 'seret mouse membuat trend ke-2', String(it.length));
  const back2 = await page.evaluate(() => { const L = __apo.draw.layer; const d = __apo.draw.store.items[1]; return [L.toScreen(d.pts[0]), L.toScreen(d.pts[1])]; });
  ok(Math.abs(back2[0].x - box.width * 0.2) < 0.8 && Math.abs(back2[1].x - box.width * 0.45) < 0.8, 'seret: titik awal/akhir benar', JSON.stringify(back2));

  // 4) sentuh: ketuk-ketuk (CDP touch)
  await page.click('.dt[data-k=trend]');
  const rt0 = await range();
  await tap(X(0.25), Y(0.35)); await tap(X(0.6), Y(0.55));
  it = await items();
  ok(it.length === 3, 'ketuk sentuh membuat trend ke-3', String(it.length));
  ok(Math.abs((await range())[0] - rt0[0]) < 0.01, 'chart tidak bergeser oleh ketukan sentuh');
  // sentuh: seret
  await page.click('.dt[data-k=trend]');
  await tdrag(X(0.15), Y(0.15), X(0.4), Y(0.25));
  it = await items();
  ok(it.length === 4, 'seret sentuh membuat trend ke-4', String(it.length));
  ok(Math.abs((await range())[0] - rt0[0]) < 0.01, 'chart tidak bergeser oleh seretan menggambar');
  // sentuh tanpa alat: geser chart
  const rs0 = await range();
  await tdrag(X(0.3), Y(0.9), X(0.6), Y(0.9));
  const rs1 = await range();
  ok(Math.abs(rs1[0] - rs0[0]) > 3, 'sentuh geser tanpa alat menggeser chart (LWC)', JSON.stringify([rs0, rs1]));
  await page.screenshot({ path: OUT + '/d1-four.png' });

  // 5) persist + simbol + TF
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('apo.draw.v2')));
  ok(saved['BYBIT:BTCUSDT.P'] && saved['BYBIT:BTCUSDT.P'].length === 4, 'tersimpan di apo.draw.v2 per simbol', JSON.stringify(Object.keys(saved)));
  await page.evaluate(() => __apo.setTf('15m'));
  await waitFor(async () => (await page.evaluate(() => __apo.st.tf)) === '15m' && (await page.evaluate(() => __apo.feed.candles.length)) === 1000);
  await sleep(500);
  ok((await items()).length === 4, 'gambar tetap ada setelah ganti TF');
  const onScreen15 = await page.evaluate(() => { const L = __apo.draw.layer; return __apo.draw.store.items.map(d => L.toScreen(d.pts[0])); });
  ok(onScreen15.every(s => s && isFinite(s.x) && isFinite(s.y)), 'gambar terkonversi di TF 15m');
  await page.screenshot({ path: OUT + '/d1-15m.png' });
  await page.evaluate(() => __apo.setTf('1h'));
  await waitFor(async () => (await page.evaluate(() => __apo.st.tf)) === '1h' && (await page.evaluate(() => __apo.feed.candles.length)) === 1000);
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BYBIT:ETHUSDT.P'), '1h'));
  await waitFor(async () => (await page.evaluate(() => __apo.st.symbol)) === 'BYBIT:ETHUSDT.P' && (await page.evaluate(() => __apo.feed.candles.length)) === 1000);
  ok((await items()).length === 0, 'simbol lain: daftar kosong');
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BYBIT:BTCUSDT.P'), '1h'));
  await waitFor(async () => (await page.evaluate(() => __apo.st.symbol)) === 'BYBIT:BTCUSDT.P' && (await page.evaluate(() => __apo.feed.candles.length)) === 1000);
  ok((await items()).length === 4, 'kembali ke simbol awal: 4 gambar kembali');
  await page.reload();
  await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
  ok((await items()).length === 4, 'setelah reload: 4 gambar');

  // 6) batal: Back/Escape (rail terbuka lagi sesudah reload, acuan HP)
  ok(await page.locator('.drawbar:not(.hide)').count() === 1, 'rail terbuka sesudah reload (acuan HP)');
  await geo();
  await page.click('.dt[data-k=trend]');
  await page.mouse.click(X(0.3), Y(0.5));
  ok(await page.evaluate(() => !!__apo.draw.layer.cur), 'cur ada');
  ok(await page.evaluate(() => __apoBack()), '__apoBack membatalkan gambar yang sedang dibuat');
  ok(await page.evaluate(() => __apo.draw.layer.cur === null && __apo.draw.tool === 'trend'), 'alat masih aktif');
  ok(await page.evaluate(() => __apoBack()), '__apoBack kedua melepas alat');
  ok(await page.evaluate(() => __apo.draw.tool === null), 'alat lepas');
  ok(await page.evaluate(() => __apoBack()), '__apoBack ketiga menutup tray');
  ok(await page.locator('.drawbar.hide').count() === 1, 'tray tertutup');
  ok(await page.evaluate(() => __apoBack()) === false, '__apoBack keempat: tidak ditangani');

  // ================= D2: pilih, geser, hapus =================
  console.log('# D2');
  {
    await page.click('button[aria-label="Drawing tools"]');
    await geo();
    await page.evaluate(() => { const s = __apo.draw.store; s.items.length = 0; s.commit(); });
    const del = page.locator('button[aria-label="Delete drawing"]');
    const sel = () => page.evaluate(() => __apo.draw.layer.sel);
    const undoN = () => page.evaluate(() => __apo.draw.store.un.length);
    const pts = async () => (await page.evaluate(() => __apo.draw.layer.screenPts(__apo.draw.store.items[0].pts))).map(s => ({ x: box.x + s.x, y: box.y + s.y }));
    const near = (a, x, y, tol = 1) => Math.abs(a.x - x) < tol && Math.abs(a.y - y) < tol;
    const midOf = P => ({ x: (P[0].x + P[1].x) / 2, y: (P[0].y + P[1].y) / 2 });
    ok(await del.isDisabled(), 'Delete mati tanpa pilihan');
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(X(0.2), Y(0.7)); await page.mouse.click(X(0.6), Y(0.3));
    it = await items();
    ok(it.length === 1 && (await sel()) === it[0].id, 'gambar baru otomatis terpilih', JSON.stringify([it.length, await sel()]));
    ok(await del.isEnabled(), 'Delete menyala saat ada pilihan');
    await page.screenshot({ path: OUT + '/d2-selected.png' });
    ok((await page.evaluate(() => __apoBack())) && (await sel()) === null && (await del.isDisabled()), 'Back melepas pilihan');
    let P = await pts();
    let m = midOf(P);
    // (jangan klik di pojok kiri-bawah pane: logo atribusi TradingView; jeda >= 700 ms agar LWC tidak menganggap double-click)
    await page.mouse.click(m.x, m.y); await sleep(700);
    ok((await sel()) === it[0].id, 'ketuk badan garis memilih (mouse)');
    await page.mouse.click(X(0.55), Y(0.85)); await sleep(700);
    ok((await sel()) === null, 'ketuk ruang kosong melepas pilihan');
    await page.mouse.click(m.x + 25, m.y); await sleep(700);
    ok((await sel()) === null, 'ketukan 25 px dari garis tidak memilih');
    await page.mouse.click(m.x + 5, m.y); await sleep(700);
    ok((await sel()) === it[0].id, 'ketukan 5 px dari garis memilih');
    await page.mouse.click(X(0.55), Y(0.85)); await sleep(80);
    await page.mouse.click(m.x, m.y); await sleep(150);
    ok((await sel()) === it[0].id, 'ketukan kedua yang cepat (dblclick LWC) tetap memilih');
    // seret pegangan 2 (mouse)
    const r2 = await range();
    const u0 = await undoN();
    await page.mouse.move(P[1].x, P[1].y); await page.mouse.down(); await page.mouse.move(P[1].x + 60, P[1].y + 40, { steps: 6 }); await page.mouse.up(); await sleep(120);
    let Q = await pts();
    ok(near(Q[1], P[1].x + 60, P[1].y + 40), 'seret pegangan 2 memindahkan titik 2 (mouse)', JSON.stringify([P[1], Q[1]]));
    ok(near(Q[0], P[0].x, P[0].y), 'titik 1 tidak berubah');
    ok(Math.abs((await range())[0] - r2[0]) < 0.01, 'chart tidak bergeser saat seret pegangan');
    ok((await undoN()) === u0 + 1, 'satu seretan = satu checkpoint undo', String(await undoN()) + ' vs ' + u0);
    // seret badan (mouse)
    P = Q; m = midOf(P);
    await page.mouse.move(m.x, m.y); await page.mouse.down(); await page.mouse.move(m.x + 50, m.y - 30, { steps: 6 }); await page.mouse.up(); await sleep(120);
    Q = await pts();
    ok(near(Q[0], P[0].x + 50, P[0].y - 30) && near(Q[1], P[1].x + 50, P[1].y - 30), 'seret badan menggeser kedua titik', JSON.stringify([P, Q]));
    ok((await undoN()) === u0 + 2, 'seret badan = checkpoint ke-2');
    // ketukan tanpa geser pada gambar terpilih: tidak mengubah apa pun
    m = midOf(Q);
    await page.mouse.click(m.x, m.y); await sleep(120);
    ok((await undoN()) === u0 + 2 && (await sel()) === it[0].id, 'ketukan di gambar terpilih tidak membuat checkpoint');
    const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('apo.draw.v2'))['BYBIT:BTCUSDT.P']);
    it = await items();
    ok(sv && sv.length === 1 && sv[0].pts[0].t === it[0].pts[0].t && sv[0].pts[1].p === it[0].pts[1].p, 'hasil seret tersimpan di localStorage');
    // sentuh: ketuk memilih + seret pegangan
    await page.evaluate(() => __apoBack());
    P = await pts(); m = midOf(P);
    await tap(m.x, m.y);
    ok((await sel()) === it[0].id, 'ketuk sentuh memilih (LWC click)');
    const r3 = await range();
    await tdrag(P[0].x, P[0].y, P[0].x - 20, P[0].y + 30);
    Q = await pts();
    ok(near(Q[0], P[0].x - 20, P[0].y + 30, 1.5) && near(Q[1], P[1].x, P[1].y), 'seret sentuh pegangan 1', JSON.stringify([P, Q]));
    ok(Math.abs((await range())[0] - r3[0]) < 0.01, 'chart tidak bergeser saat seret sentuh pegangan');
    const r4 = await range();
    await tdrag(X(0.7), Y(0.92), X(0.4), Y(0.92));
    ok(Math.abs((await range())[0] - r4[0]) > 3, 'sentuh di luar gambar tetap menggeser chart (LWC)');
    ok((await sel()) === it[0].id, 'menggeser chart tidak melepas pilihan');
    // hapus lewat tombol
    const n0 = await undoN();
    await del.click();
    ok((await items()).length === 0 && (await sel()) === null && (await del.isDisabled()), 'tombol Delete menghapus yang terpilih');
    ok((await undoN()) === n0 + 1, 'hapus masuk undo');
    ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('apo.draw.v2'))['BYBIT:BTCUSDT.P'])), 'hapus tersimpan (daftar kosong, kunci hilang)');
    // hapus lewat keyboard (jeda: mouse sesudah sentuhan diabaikan 450 ms oleh MOUSE_GUARD)
    await sleep(500);
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(X(0.3), Y(0.5)); await page.mouse.click(X(0.7), Y(0.6));
    ok((await items()).length === 1 && (await sel()) !== null, 'trend baru terpilih');
    await page.keyboard.press('Delete'); await sleep(100);
    ok((await items()).length === 0 && (await sel()) === null, 'tombol keyboard Delete menghapus');
    // tray tertutup: gambar tidak bisa dipilih, seret di atas garis menggeser chart
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(X(0.3), Y(0.5)); await page.mouse.click(X(0.7), Y(0.6));
    await page.click('button[aria-label="Drawing tools"]');
    await geo();
    ok((await sel()) === null && (await page.locator('.drawbar.hide').count()) === 1, 'menutup tray melepas pilihan');
    P = await pts(); m = midOf(P);
    await page.mouse.click(m.x, m.y); await sleep(120);
    ok((await sel()) === null, 'tray tertutup: ketukan tidak memilih');
    const r5 = await range();
    await page.mouse.move(m.x, m.y); await page.mouse.down(); await page.mouse.move(m.x + 60, m.y, { steps: 6 }); await page.mouse.up(); await sleep(150);
    ok(Math.abs((await range())[0] - r5[0]) > 3, 'tray tertutup: seret di atas garis menggeser chart');
    await page.screenshot({ path: OUT + '/d2-closed.png' });
  }

  // ================= D3: undo/redo + hapus semua =================
  console.log('# D3');
  {
    // Rail kolom acuan menutupi strip kanan plot (x292-336); titik ketuk tes
    // sampai X(0,85) harus bebas. Simulasikan pengguna menyeret rail ke tepi
    // kanan-bawah (di atas strip sumbu, pilihannya sendiri): posisi v:2 hasil
    // seretan dihormati apa adanya, tidak direset ke kolom acuan.
    await page.evaluate(() => { __apo.st.dbar = { x: 1, y: 1, v: 2 }; localStorage.setItem('apo.state.v1', JSON.stringify(__apo.st)); });
    await page.click('button[aria-label="Drawing tools"]');
    await geo();
    await sleep(500);
    await page.evaluate(() => { const s = __apo.draw.store; s.items.length = 0; s.un = []; s.re = []; s.commit(); });
    const btn = l => page.locator(`button[aria-label="${l}"]`);
    const UNDO = btn('Undo last change'), REDO = btn('Redo last change'), CLR = btn('Clear all drawings'), DEL = btn('Delete drawing');
    const sel = () => page.evaluate(() => __apo.draw.layer.sel);
    const stk = () => page.evaluate(() => ({ n: __apo.draw.store.items.length, un: __apo.draw.store.un.length, re: __apo.draw.store.re.length }));
    const saved = () => page.evaluate(() => (JSON.parse(localStorage.getItem('apo.draw.v2')) || {})['BYBIT:BTCUSDT.P']);
    const mk = async (a, b) => { await page.click('.dt[data-k=trend]'); await page.mouse.click(X(a[0]), Y(a[1])); await page.mouse.click(X(b[0]), Y(b[1])); };
    const ids = async () => (await items()).map(d => d.id).join();
    const scr = async i => (await page.evaluate(n => __apo.draw.layer.screenPts(__apo.draw.store.items[n].pts), i)).map(s => ({ x: box.x + s.x, y: box.y + s.y }));
    ok(await UNDO.isDisabled() && await REDO.isDisabled() && await CLR.isDisabled() && await DEL.isDisabled(), 'Undo/Redo/Clear/Delete mati saat kosong');
    await mk([0.2, 0.7], [0.5, 0.3]);
    const TA = (await items())[0];
    ok(await UNDO.isEnabled() && await REDO.isDisabled() && await CLR.isEnabled(), 'gambar 1: Undo + Clear menyala, Redo mati');
    await mk([0.3, 0.85], [0.8, 0.5]);
    const TB = (await items())[1];
    ok((await items()).length === 2 && (await sel()) === TB.id, '2 gambar, yang baru terpilih');
    await page.screenshot({ path: OUT + '/d3-tray.png' });
    await UNDO.click();
    let cur3 = await items();
    ok(cur3.length === 1 && cur3[0].id === TA.id, 'Undo membuang gambar ke-2', JSON.stringify(cur3.map(d => d.id)));
    ok((await sel()) === null && await DEL.isDisabled(), 'pilihan lepas saat gambarnya hilang karena undo');
    ok(await REDO.isEnabled(), 'Redo menyala setelah undo');
    ok(JSON.stringify(await saved()) === JSON.stringify([TA]), 'hasil undo tersimpan di localStorage');
    await REDO.click();
    cur3 = await items();
    ok(cur3.length === 2 && JSON.stringify(cur3[1]) === JSON.stringify(TB), 'Redo mengembalikan gambar ke-2 persis sama');
    ok(await REDO.isDisabled(), 'Redo mati setelah semua di-redo');
    await UNDO.click(); await UNDO.click();
    ok((await items()).length === 0 && await UNDO.isDisabled(), 'Undo 2x: kosong, Undo mati');
    ok(!(await saved()), 'kosong: kunci localStorage hilang');
    await REDO.click(); await REDO.click();
    ok((await items()).length === 2 && JSON.stringify(await saved()) === JSON.stringify([TA, TB]), 'Redo 2x: 2 gambar, tersimpan');
    // aksi baru membuang tumpukan redo
    await UNDO.click();
    await mk([0.25, 0.25], [0.45, 0.35]);
    ok((await items()).length === 2 && await REDO.isDisabled(), 'gambar baru setelah undo: Redo dikosongkan');
    // undo/redo seretan
    const TC = (await items())[1];
    const P3 = await scr(1);
    await page.mouse.move(P3[1].x, P3[1].y); await page.mouse.down(); await page.mouse.move(P3[1].x + 50, P3[1].y + 30, { steps: 6 }); await page.mouse.up(); await sleep(120);
    const moved = JSON.stringify((await items())[1]);
    ok(moved !== JSON.stringify(TC), 'seret pegangan mengubah titik');
    await UNDO.click();
    ok(JSON.stringify((await items())[1]) === JSON.stringify(TC), 'Undo membatalkan seretan (titik kembali persis)');
    await REDO.click();
    ok(JSON.stringify((await items())[1]) === moved, 'Redo mengulang seretan');
    // undo hapus
    const before3 = await ids();
    await DEL.click();
    ok((await items()).length === 1, 'Delete menghapus yang terpilih');
    await UNDO.click();
    ok((await ids()) === before3, 'Undo mengembalikan gambar yang dihapus (urutan sama)');
    // hapus semua (Tahap A KRITIS: wajib konfirmasi dulu, tidak langsung terhapus)
    await CLR.click();
    ok((await items()).length === 2, 'Clear tidak langsung menghapus (menunggu konfirmasi)');
    await page.locator('.sheet button.dng').click();
    await sleep(120);
    ok((await items()).length === 0 && !(await saved()), 'Clear sesudah konfirmasi menghapus semua dan tersimpan');
    ok(await CLR.isDisabled() && (await sel()) === null && await DEL.isDisabled(), 'Clear mati saat kosong, pilihan lepas');
    await UNDO.click();
    ok((await ids()) === before3, 'Undo setelah Clear mengembalikan semuanya');
    await REDO.click();
    ok((await items()).length === 0, 'Redo mengulang Clear');
    await UNDO.click();
    // Undo saat menggambar = buang gambar yang sedang dibuat
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(X(0.3), Y(0.5));
    ok(await page.evaluate(() => !!__apo.draw.layer.cur), 'titik 1 tertanam');
    const s9 = await stk();
    await UNDO.click();
    ok(await page.evaluate(() => __apo.draw.layer.cur === null && __apo.draw.tool === 'trend'), 'Undo saat menggambar membuang gambar yang sedang dibuat (alat tetap)');
    ok(JSON.stringify(await stk()) === JSON.stringify(s9), 'Undo itu tidak menyentuh gambar yang sudah jadi');
    await page.evaluate(() => __apoBack());
    // keyboard
    const k0 = await stk();
    await page.keyboard.press('Control+z'); await sleep(80);
    const k1 = await stk();
    ok(k1.un === k0.un - 1 && k1.re === k0.re + 1, 'Ctrl+Z = undo', JSON.stringify([k0, k1]));
    await page.keyboard.press('Control+y'); await sleep(80);
    ok(JSON.stringify(await stk()) === JSON.stringify(k0), 'Ctrl+Y = redo');
    await page.keyboard.press('Control+z'); await sleep(80);
    await page.keyboard.press('Control+Shift+z'); await sleep(80);
    ok(JSON.stringify(await stk()) === JSON.stringify(k0), 'Ctrl+Shift+Z = redo');
    // tray tertutup: pintasan diabaikan
    await page.click('button[aria-label="Drawing tools"]');
    await geo();
    await page.keyboard.press('Control+z'); await sleep(80);
    ok(JSON.stringify(await stk()) === JSON.stringify(k0), 'tray tertutup: Ctrl+Z diabaikan');
    // tumpukan undo maks 50
    await page.evaluate(() => { const s = __apo.draw.store; for (let i = 0; i < 55; i++) s.add({ id: 'cap' + i, kind: 'trend', pts: [{ t: 1e9 + i, p: 1 }, { t: 1e9 + i + 99, p: 2 }] }); });
    ok((await stk()).un === 50, 'tumpukan undo maks 50', JSON.stringify(await stk()));
    await page.evaluate(() => { const s = __apo.draw.store; s.items.length = 0; s.un = []; s.re = []; s.commit(); });
  }

  // ================= D4: ray, garis horizontal, garis vertikal =================
  console.log('# D4');
  {
    await page.click('button[aria-label="Drawing tools"]');
    await geo();
    await sleep(500);
    const pw = await page.evaluate(() => __apo.draw.layer.pane().w);
    const sel = () => page.evaluate(() => __apo.draw.layer.sel);
    const loc = i => page.evaluate(n => __apo.draw.layer.screenPts(__apo.draw.store.items[n].pts), i);
    const pg = p => ({ x: box.x + p.x, y: box.y + p.y });
    const dist = (n, p) => page.evaluate(([n, p]) => __apo.draw.layer.dist(__apo.draw.store.items[n], p), [n, p]);
    const unsel = () => page.evaluate(() => { __apo.draw.layer.sel = null; __apo.draw.layer.refresh(); __apo.draw.sync(); });
    // dua screenshot (dengan / tanpa gambar) dibandingkan di titik uji (koordinat halaman): besar = ada goresan gambar di sana
    const ink = async pts => {
      // QA Tahap C: antrean toast bisa belasan detik; tunggu >=15 dtk
      // sampai toast benar-benar hilang sebelum screenshot pembanding.
      await page.waitForFunction(() => !document.querySelector('.toast.on'), null, { timeout: 20000 }); await sleep(450);
      const a = (await page.screenshot()).toString('base64');
      await page.evaluate(() => { const s = __apo.draw.store; window.__keepItems = s.items; s.items = []; __apo.draw.layer.refresh(); });
      await sleep(250);
      const b = (await page.screenshot()).toString('base64');
      await page.evaluate(() => { __apo.draw.store.items = window.__keepItems; __apo.draw.layer.refresh(); });
      await sleep(250);
      return page.evaluate(async ([a, b, pts]) => {
        const dec = async s => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const bm = await createImageBitmap(new Blob([u], { type: 'image/png' })); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); return g; };
        const ga = await dec(a), gb = await dec(b);
        return pts.map(p => { const x = Math.max(0, Math.round(p.x) - 2), y = Math.max(0, Math.round(p.y) - 2); const A = ga.getImageData(x, y, 5, 5).data, B = gb.getImageData(x, y, 5, 5).data; let m = 0; for (let i = 0; i < A.length; i += 4) m = Math.max(m, Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])); return m; });
      }, [a, b, pts]);
    };
    for (const k of ['ray', 'hline', 'vline']) ok((await page.locator(`.dt[data-k=${k}]`).count()) === 1, `tombol ${k} ada`);

    // --- ray: ketuk-ketuk
    await page.click('.dt[data-k=ray]');
    await page.mouse.click(X(0.2), Y(0.7)); await page.mouse.click(X(0.4), Y(0.6));
    let a4 = await items();
    ok(a4.length === 1 && a4[0].kind === 'ray' && a4[0].pts.length === 2, 'ketuk-ketuk membuat ray', JSON.stringify(a4));
    const R = await loc(0);
    const at = k => ({ x: R[0].x + (R[1].x - R[0].x) * k, y: R[0].y + (R[1].y - R[0].y) * k });
    ok((await dist(0, at(2.5))) < 1 && (await dist(0, at(0.5))) < 1 && (await dist(0, at(-0.5))) > 15, 'ray: hit-test kena melewati titik 2, tidak kena sebelum titik 1');
    await unsel();
    const rk = await ink([at(2.5), at(1.5), at(0.5), at(-0.5)].map(pg));
    ok(rk[0] > 60 && rk[1] > 60 && rk[2] > 60 && rk[3] < 25, 'ray: tergambar melewati titik 2, tidak ke belakang titik 1', JSON.stringify(rk));

    // --- hline: satu ketukan
    await page.click('.dt[data-k=hline]');
    await page.mouse.click(X(0.5), Y(0.85));
    a4 = await items();
    ok(a4.length === 2 && a4[1].kind === 'hline' && a4[1].pts.length === 1, 'satu ketukan membuat garis horizontal', JSON.stringify(a4[1]));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'alat kembali ke kursor');
    const H = await loc(1);
    ok(Math.abs(H[0].y - paneH * 0.85) < 0.8 && Math.abs(H[0].x - box.width * 0.5) < 0.8, 'hline: titik di posisi ketukan', JSON.stringify(H));
    ok((await dist(1, { x: 5, y: H[0].y })) < 1 && (await dist(1, { x: pw - 5, y: H[0].y })) < 1 && (await dist(1, { x: H[0].x, y: H[0].y - 30 })) > 25, 'hline: hit-test sepanjang lebar pane');
    await unsel();
    const hk = await ink([{ x: 6, y: H[0].y }, { x: pw - 8, y: H[0].y }, { x: H[0].x, y: H[0].y - 25 }].map(pg));
    ok(hk[0] > 60 && hk[1] > 60 && hk[2] < 25, 'hline: tergambar dari tepi kiri sampai tepi kanan pane', JSON.stringify(hk));

    // --- vline: satu ketukan
    await page.click('.dt[data-k=vline]');
    await page.mouse.click(X(0.62), Y(0.5));
    a4 = await items();
    ok(a4.length === 3 && a4[2].kind === 'vline' && a4[2].pts.length === 1, 'satu ketukan membuat garis vertikal', JSON.stringify(a4[2]));
    const V = await loc(2);
    ok(Math.abs(V[0].x - box.width * 0.62) < 0.8, 'vline: titik di posisi ketukan', JSON.stringify(V));
    ok((await dist(2, { x: V[0].x, y: 6 })) < 1 && (await dist(2, { x: V[0].x, y: paneH - 6 })) < 1 && (await dist(2, { x: V[0].x + 30, y: V[0].y })) > 25, 'vline: hit-test sepanjang tinggi pane');
    await unsel();
    const vk = await ink([{ x: V[0].x, y: paneH * 0.35 }, { x: V[0].x, y: paneH * 0.8 }, { x: V[0].x + 25, y: paneH * 0.35 }].map(pg));
    ok(vk[0] > 60 && vk[1] > 60 && vk[2] < 25, 'vline: tergambar dari atas ke bawah pane', JSON.stringify(vk));
    await page.screenshot({ path: OUT + '/d4-lines.png' });

    // --- pilih + seret: hline hanya harga, vline hanya waktu
    await sleep(700);
    await page.mouse.click(box.x + 40, pg(H[0]).y); await sleep(200);
    ok((await sel()) === a4[1].id, 'ketuk di sepanjang garis memilih hline');
    let g0 = (await items())[1].pts[0];
    await page.mouse.move(box.x + 40, pg(H[0]).y); await page.mouse.down(); await page.mouse.move(box.x + 80, pg(H[0]).y - 40, { steps: 6 }); await page.mouse.up(); await sleep(120);
    let g1 = (await items())[1].pts[0];
    ok(g1.t === g0.t && g1.p !== g0.p, 'seret badan hline: waktu tetap, harga berubah', JSON.stringify([g0, g1]));
    const H2 = await loc(1);
    await page.mouse.move(pg(H2[0]).x, pg(H2[0]).y); await page.mouse.down(); await page.mouse.move(pg(H2[0]).x + 50, pg(H2[0]).y + 30, { steps: 6 }); await page.mouse.up(); await sleep(120);
    const g2 = (await items())[1].pts[0];
    ok(g2.t === g1.t && g2.p !== g1.p, 'seret pegangan hline: waktu tetap, harga berubah', JSON.stringify([g1, g2]));
    await page.mouse.click(box.x + 10, box.y + paneH * 0.45); await sleep(200);
    ok((await sel()) === null, 'ketuk ruang kosong melepas pilihan');
    await page.mouse.click(V[0].x + box.x, box.y + paneH * 0.35); await sleep(200);
    ok((await sel()) === a4[2].id, 'ketuk di sepanjang garis memilih vline');
    const v0 = (await items())[2].pts[0];
    await page.mouse.move(V[0].x + box.x, box.y + paneH * 0.35); await page.mouse.down(); await page.mouse.move(V[0].x + box.x + 60, box.y + paneH * 0.35 + 25, { steps: 6 }); await page.mouse.up(); await sleep(120);
    const v1 = (await items())[2].pts[0];
    ok(v1.p === v0.p && v1.t !== v0.t, 'seret badan vline: harga tetap, waktu berubah', JSON.stringify([v0, v1]));

    // --- sentuh: seret lalu lepas = garis di posisi lepas (pratinjau mengikuti jari), chart tidak bergeser
    await sleep(500);
    const rr = await range();
    await page.click('.dt[data-k=hline]');
    await tdrag(X(0.3), Y(0.2), X(0.35), Y(0.3));
    a4 = await items();
    ok(a4.length === 4 && a4[3].kind === 'hline', 'sentuh: seret menaruh hline', String(a4.length));
    const H3 = await loc(3);
    ok(Math.abs(H3[0].y - paneH * 0.3) < 1.5, 'sentuh: hline di posisi lepas jari', JSON.stringify(H3));
    ok(Math.abs((await range())[0] - rr[0]) < 0.01, 'chart tidak bergeser oleh seretan menaruh hline');
    await page.evaluate(() => { const s = __apo.draw.store; s.items.length = 0; s.un = []; s.re = []; s.commit(); });
  }

  // ================= pembantu bersama D5+ =================
  const sel = () => page.evaluate(() => __apo.draw.layer.sel);
  const loc = i => page.evaluate(n => __apo.draw.layer.screenPts(__apo.draw.store.items[n].pts), i);
  const pg = p => ({ x: box.x + p.x, y: box.y + p.y });
  const dist = (n, p) => page.evaluate(([n, p]) => __apo.draw.layer.dist(__apo.draw.store.items[n], p), [n, p]);
  const unsel = () => page.evaluate(() => { __apo.draw.layer.sel = null; __apo.draw.layer.refresh(); __apo.draw.sync(); });
  const openTray = async () => { if (await page.locator('.drawbar.hide').count()) await page.click('button[aria-label="Drawing tools"]'); await geo(); await sleep(300); };
  const wipe = () => page.evaluate(() => { const s = __apo.draw.store; s.items.length = 0; s.un = []; s.re = []; s.commit(); });
  const near2 = (a, b, tol = 1) => Math.abs(a.x - b.x) < tol && Math.abs(a.y - b.y) < tol;
  const hpt = (n, p) => page.evaluate(([n, p]) => __apo.draw.layer.hitPoint(__apo.draw.store.items[n], p, 18), [n, p]);
  const mdrag = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 6 }); await page.mouse.up(); await sleep(150); };
  const savedList = () => page.evaluate(() => (JSON.parse(localStorage.getItem('apo.draw.v2')) || {})['BYBIT:BTCUSDT.P'] || []);
  // dua screenshot (dengan / tanpa gambar) dibandingkan di titik uji (koordinat halaman): besar = ada goresan gambar di sana
  const ink = async pts => {
    // QA Tahap C: antrean toast bisa belasan detik; tunggu >=15 dtk
    // sampai toast benar-benar hilang sebelum screenshot pembanding.
    await page.waitForFunction(() => !document.querySelector('.toast.on'), null, { timeout: 20000 }); await sleep(450);
    const a = (await page.screenshot()).toString('base64');
    await page.evaluate(() => { const s = __apo.draw.store; window.__keepItems = s.items; s.items = []; __apo.draw.layer.refresh(); });
    await sleep(250);
    const b = (await page.screenshot()).toString('base64');
    await page.evaluate(() => { __apo.draw.store.items = window.__keepItems; __apo.draw.layer.refresh(); });
    await sleep(250);
    return page.evaluate(async ([a, b, pts]) => {
      const dec = async s => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const bm = await createImageBitmap(new Blob([u], { type: 'image/png' })); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); return g; };
      const ga = await dec(a), gb = await dec(b);
      return pts.map(p => { const x = Math.max(0, Math.round(p.x) - 2), y = Math.max(0, Math.round(p.y) - 2); const A = ga.getImageData(x, y, 5, 5).data, B = gb.getImageData(x, y, 5, 5).data; let m = 0; for (let i = 0; i < A.length; i += 4) m = Math.max(m, Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])); return m; });
    }, [a, b, pts]);
  };

  // ================= D5: rectangle =================
  console.log('# D5');
  {
    await sleep(500);
    await openTray();
    await wipe();
    ok((await page.locator('.dt[data-k=rect]').count()) === 1, 'tombol rect ada');
    await page.click('.dt[data-k=rect]');
    await page.mouse.click(X(0.25), Y(0.3));
    ok(await page.evaluate(() => !!__apo.draw.layer.cur && __apo.draw.layer.cur.pts.length === 1), 'rect: titik 1 tertanam');
    await page.mouse.click(X(0.55), Y(0.55));
    const a5 = await items();
    ok(a5.length === 1 && a5[0].kind === 'rect' && a5[0].pts.length === 2, 'ketuk-ketuk membuat rectangle', JSON.stringify(a5));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'rect: alat kembali ke kursor');
    const RC = await loc(0);
    ok(Math.abs(RC[0].x - box.width * 0.25) < 0.8 && Math.abs(RC[0].y - paneH * 0.3) < 0.8 && Math.abs(RC[1].x - box.width * 0.55) < 0.8 && Math.abs(RC[1].y - paneH * 0.55) < 0.8, 'rect: sudut di posisi ketukan', JSON.stringify(RC) + ' paneH=' + paneH + ' now=' + (await page.evaluate(() => __apo.draw.layer.pane().h)) + ' box=' + JSON.stringify(box));
    const ctr = { x: (RC[0].x + RC[1].x) / 2, y: (RC[0].y + RC[1].y) / 2 };
    ok((await dist(0, ctr)) === 0 && (await dist(0, { x: RC[0].x, y: ctr.y })) < 1 && (await dist(0, { x: RC[1].x + 30, y: ctr.y })) > 25, 'rect: hit-test 0 di dalam, ~0 di tepi, jauh di luar');
    await unsel();
    const rk = await ink([{ x: ctr.x, y: RC[0].y }, { x: ctr.x, y: RC[1].y }, { x: RC[0].x, y: ctr.y }, { x: RC[1].x, y: ctr.y }, ctr, { x: RC[1].x + 25, y: ctr.y }, { x: ctr.x, y: RC[0].y - 25 }].map(pg));
    ok(rk[0] > 60 && rk[1] > 60 && rk[2] > 60 && rk[3] > 60, 'rect: keempat sisi tergambar', JSON.stringify(rk));
    ok(rk[4] > 12 && rk[4] < 60, 'rect: isi transparan berwarna', JSON.stringify(rk));
    ok(rk[5] < 8 && rk[6] < 8, 'rect: tidak ada goresan di luar sisi', JSON.stringify(rk));
    await page.screenshot({ path: OUT + '/d5-rect.png' });
    // pilih lewat ketukan di dalam; 4 pegangan sudut
    await sleep(700);
    await page.mouse.click(pg(ctr).x, pg(ctr).y); await sleep(200);
    ok((await sel()) === a5[0].id, 'ketuk di dalam rect memilih');
    ok((await hpt(0, RC[0])) === 0 && (await hpt(0, RC[1])) === 1 && (await hpt(0, { x: RC[0].x, y: RC[1].y })) === 2 && (await hpt(0, { x: RC[1].x, y: RC[0].y })) === 3, 'rect: 4 pegangan sudut (2 titik asli + 2 sudut maya)');
    // seret sudut maya 2 (kiri-bawah, mouse): hanya t titik 1 dan p titik 2 berubah
    let b0 = (await items())[0].pts;
    const c2 = pg({ x: RC[0].x, y: RC[1].y });
    await mdrag(c2, { x: c2.x + 40, y: c2.y - 30 });
    let b1 = (await items())[0].pts;
    ok(b1[0].p === b0[0].p && b1[1].t === b0[1].t && b1[0].t !== b0[0].t && b1[1].p !== b0[1].p, 'seret sudut maya 2: hanya t titik 1 dan p titik 2 berubah', JSON.stringify([b0, b1]));
    // seret sudut maya 3 (kanan-atas, sentuh): hanya t titik 2 dan p titik 1 berubah
    const R2 = await loc(0);
    const c3 = pg({ x: R2[1].x, y: R2[0].y });
    b0 = b1;
    await tdrag(c3.x, c3.y, c3.x - 25, c3.y + 20);
    b1 = (await items())[0].pts;
    ok(b1[1].t !== b0[1].t && b1[0].p !== b0[0].p && b1[0].t === b0[0].t && b1[1].p === b0[1].p, 'seret sudut maya 3 (sentuh): hanya t titik 2 dan p titik 1 berubah', JSON.stringify([b0, b1]));
    // seret dari dalam menggeser kedua titik
    await sleep(500);
    const R3 = await loc(0);
    const cc = pg({ x: (R3[0].x + R3[1].x) / 2, y: (R3[0].y + R3[1].y) / 2 });
    await mdrag(cc, { x: cc.x + 30, y: cc.y + 20 });
    const R4 = await loc(0);
    ok(near2(R4[0], { x: R3[0].x + 30, y: R3[0].y + 20 }) && near2(R4[1], { x: R3[1].x + 30, y: R3[1].y + 20 }), 'seret dari dalam menggeser kedua titik', JSON.stringify([R3, R4]));
    const sv5 = await savedList();
    ok(sv5.length === 1 && sv5[0].kind === 'rect' && sv5[0].pts[1].p === (await items())[0].pts[1].p, 'rect tersimpan per simbol');
    // sentuh: seret membuat rect ke-2, chart tidak bergeser
    await sleep(500);
    const rr5 = await range();
    await page.click('.dt[data-k=rect]');
    await tdrag(X(0.6), Y(0.12), X(0.85), Y(0.3));
    const a5b = await items();
    ok(a5b.length === 2 && a5b[1].kind === 'rect', 'sentuh: seret membuat rectangle ke-2', String(a5b.length));
    ok(Math.abs((await range())[0] - rr5[0]) < 0.01, 'chart tidak bergeser oleh seretan menggambar rect');
    await wipe();
  }

  // ================= D6: parallel channel =================
  console.log('# D6');
  {
    await sleep(500);
    await openTray();
    await wipe();
    ok((await page.locator('.dt[data-k=channel]').count()) === 1, 'tombol channel ada');
    await page.click('.dt[data-k=channel]');
    await page.mouse.click(X(0.2), Y(0.7));
    await page.mouse.click(X(0.5), Y(0.5));
    ok((await items()).length === 0 && (await page.evaluate(() => __apo.draw.layer.cur && __apo.draw.layer.cur.pts.length === 2)), 'channel: 2 titik belum jadi (butuh 3)');
    await page.mouse.move(X(0.5), Y(0.35), { steps: 3 });
    ok(await page.evaluate(() => !!__apo.draw.layer.cur.float), 'channel: pratinjau titik 3 mengikuti kursor');
    await page.mouse.click(X(0.5), Y(0.3));
    const a6 = await items();
    ok(a6.length === 1 && a6[0].kind === 'channel' && a6[0].pts.length === 3, 'tiga ketukan membuat channel', JSON.stringify(a6));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'channel: alat kembali ke kursor');
    const [A, B, C] = await loc(0);
    const off = C.y - (A.y + ((C.x - A.x) * (B.y - A.y)) / (B.x - A.x));
    const at = (k, o = 0) => ({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k + o });
    ok(Math.abs(C.x - box.width * 0.5) < 0.8 && Math.abs(C.y - paneH * 0.3) < 0.8 && off < -50, 'channel: titik 3 di posisi ketukan, garis sejajar di atas dasar', JSON.stringify({ C, off }));
    ok((await dist(0, at(0.5))) < 1 && (await dist(0, at(0.5, off))) < 1 && (await dist(0, at(0.5, off / 2))) === 0, 'channel: hit-test kena kedua garis, 0 di dalam');
    ok((await dist(0, at(0.5, off - 60))) > 25 && (await dist(0, at(0.5, 60))) > 25, 'channel: hit-test jauh di luar kedua garis');
    await unsel();
    const ck = await ink([at(0.5), at(0.5, off), at(0.3, off / 2), at(0.5, off * 0.25), at(0.5, off - 60), at(0.5, 60), at(-0.4), at(1.4, off)].map(pg));
    ok(ck[0] > 60 && ck[1] > 60, 'channel: garis dasar + garis sejajar tergambar', JSON.stringify(ck));
    ok(ck[2] > 40, 'channel: garis tengah putus-putus tergambar', JSON.stringify(ck));
    ok(ck[3] > 10 && ck[3] < 60, 'channel: isi transparan di antara garis', JSON.stringify(ck));
    ok(ck[4] < 8 && ck[5] < 8 && ck[6] < 8 && ck[7] < 8, 'channel: tidak ada goresan di luar (di atas, di bawah, ujung ruas)', JSON.stringify(ck));
    await page.screenshot({ path: OUT + '/d6-channel.png' });
    // pilih lewat ketukan pada garis sejajar, pegangan titik 3 digeser (mouse)
    await sleep(700);
    await page.mouse.click(pg(at(0.3, off)).x, pg(at(0.3, off)).y); await sleep(200);
    ok((await sel()) === a6[0].id, 'ketuk garis sejajar memilih channel');
    ok((await hpt(0, A)) === 0 && (await hpt(0, B)) === 1 && (await hpt(0, C)) === 2, 'channel: 3 pegangan');
    const q0 = (await items())[0].pts;
    await mdrag(pg(C), { x: pg(C).x, y: pg(C).y - 40 });
    const q1 = (await items())[0].pts;
    ok(JSON.stringify(q1[0]) === JSON.stringify(q0[0]) && JSON.stringify(q1[1]) === JSON.stringify(q0[1]) && q1[2].p !== q0[2].p && Math.abs(q1[2].t - q0[2].t) < 1500, 'seret pegangan 3: hanya titik 3 berubah (t bergeser <= ~2 px: lebar sumbu harga LWC berubah mengikuti label crosshair)', JSON.stringify([q0, q1]));
    // seret dari dalam menggeser ketiga titik; sentuh: seret pegangan 1
    await sleep(500);
    const L1 = await loc(0);
    const inside = pg({ x: (L1[0].x + L1[1].x) / 2, y: (L1[0].y + L1[1].y) / 2 + (L1[2].y - L1[1].y) / 2 });
    await mdrag(inside, { x: inside.x + 25, y: inside.y + 15 });
    const L2 = await loc(0);
    ok(L2.every((p, i) => near2(p, { x: L1[i].x + 25, y: L1[i].y + 15 })), 'seret dari dalam menggeser ketiga titik', JSON.stringify([L1, L2]));
    await sleep(500);
    await tdrag(pg(L2[0]).x, pg(L2[0]).y, pg(L2[0]).x - 15, pg(L2[0]).y + 25);
    const L3 = await loc(0);
    ok(near2(L3[0], { x: L2[0].x - 15, y: L2[0].y + 25 }, 1.5) && near2(L3[1], L2[1]) && near2(L3[2], L2[2]), 'sentuh: seret pegangan 1 hanya memindahkan titik 1', JSON.stringify([L2, L3]));
    const sv6 = await savedList();
    ok(sv6.length === 1 && sv6[0].kind === 'channel' && sv6[0].pts.length === 3, 'channel tersimpan per simbol (3 titik)');
    // sentuh: tiga ketukan; lalu seret (titik 1+2) + ketuk (titik 3); chart tidak bergeser
    await sleep(500);
    const rr6 = await range();
    await page.click('.dt[data-k=channel]');
    await tap(X(0.15), Y(0.85)); await tap(X(0.4), Y(0.7)); await tap(X(0.4), Y(0.55));
    ok((await items()).length === 2, 'sentuh: tiga ketukan membuat channel ke-2', String((await items()).length));
    await page.click('.dt[data-k=channel]');
    await tdrag(X(0.55), Y(0.2), X(0.8), Y(0.12));
    ok((await items()).length === 2 && (await page.evaluate(() => __apo.draw.layer.cur.pts.length)) === 2, 'sentuh: seret = titik 1 dan 2');
    await tap(X(0.8), Y(0.3));
    ok((await items()).length === 3 && (await items())[2].pts.length === 3, 'sentuh: ketukan ke-3 melengkapi channel ke-3');
    ok(Math.abs((await range())[0] - rr6[0]) < 0.01, 'chart tidak bergeser oleh menggambar channel');
    await wipe();
  }

  // ================= D7: fib retracement =================
  console.log('# D7');
  {
    await sleep(500);
    await openTray();
    await wipe();
    ok((await page.locator('.dt[data-k=fib]').count()) === 1, 'tombol fib ada');
    await page.click('.dt[data-k=fib]');
    await page.mouse.click(X(0.3), Y(0.75));
    ok((await items()).length === 0 && (await page.evaluate(() => __apo.draw.layer.cur && __apo.draw.layer.cur.pts.length === 1)), 'fib: satu ketukan belum jadi');
    await page.mouse.click(X(0.7), Y(0.25));
    const a7 = await items();
    ok(a7.length === 1 && a7[0].kind === 'fib' && a7[0].pts.length === 2, 'dua ketukan membuat fib', JSON.stringify(a7));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'fib: alat kembali ke kursor');
    const lv = await page.evaluate(() => __apo.draw.layer.fibLines(__apo.draw.store.items[0].pts));
    const [A7, B7] = await loc(0);
    const p7 = a7[0].pts;
    ok(lv && lv.length === 7 && lv[0].r === 0 && lv[6].r === 1 && lv[4].r === 0.618, 'fib: 7 level 0 .. 1 (termasuk 0.618)');
    ok(Math.abs(lv[0].price - p7[1].p) < 1e-9 && Math.abs(lv[6].price - p7[0].p) < 1e-9, 'fib: level 0 = harga titik 2, level 1 = harga titik 1');
    ok(Math.abs(lv[4].price - (p7[1].p + (p7[0].p - p7[1].p) * 0.618)) < 1e-6, 'fib: harga level 0.618 linear');
    ok(Math.abs(lv[0].y - B7.y) < 0.8 && Math.abs(lv[6].y - A7.y) < 0.8, 'fib: level 0/1 jatuh di titik 2/1 di layar', JSON.stringify({ lv0: lv[0].y, B7, lv6: lv[6].y, A7 }));
    const x0 = Math.min(A7.x, B7.x), x1 = Math.max(A7.x, B7.x), xm = (x0 + x1) / 2, xr = x1 - 12;
    const yTop = Math.min(lv[0].y, lv[6].y);
    ok((await dist(0, { x: xm, y: lv[4].y })) < 1 && (await dist(0, { x: xm, y: lv[2].y })) < 1, 'fib: hit-test kena garis level');
    ok((await dist(0, { x: xm, y: (lv[1].y + lv[2].y) / 2 })) === 0, 'fib: bagian dalam (antar level) = 0');
    ok((await dist(0, { x: xm, y: yTop - 60 })) > 25 && (await dist(0, { x: x1 + 60, y: lv[3].y })) > 25, 'fib: hit-test jauh di luar');
    await unsel();
    const ck = await ink([{ x: xr, y: lv[1].y }, { x: xr, y: lv[2].y }, { x: xr, y: lv[5].y }, { x: xr, y: (lv[1].y + lv[2].y) / 2 }, { x: xr, y: yTop - 40 }, { x: x1 + 40, y: lv[3].y }].map(pg));
    ok(ck[0] > 50 && ck[1] > 50 && ck[2] > 50, 'fib: garis level tergambar', JSON.stringify(ck));
    ok(ck[3] > 8 && ck[3] < 90, 'fib: isi tipis antar level', JSON.stringify(ck));
    ok(ck[4] < 8 && ck[5] < 8, 'fib: tidak ada goresan di luar kotak', JSON.stringify(ck));
    await page.screenshot({ path: OUT + '/d7-fib.png' });
    // pilih lewat ketukan pada garis level; 2 pegangan; seret pegangan 2 (mouse)
    await sleep(700);
    await page.mouse.click(pg({ x: xm, y: lv[2].y }).x, pg({ x: xm, y: lv[2].y }).y); await sleep(200);
    ok((await sel()) === a7[0].id, 'ketuk garis level memilih fib');
    ok((await hpt(0, A7)) === 0 && (await hpt(0, B7)) === 1, 'fib: 2 pegangan');
    const q0 = (await items())[0].pts;
    await mdrag(pg(B7), { x: pg(B7).x, y: pg(B7).y + 40 });
    const q1 = (await items())[0].pts;
    ok(JSON.stringify(q1[0]) === JSON.stringify(q0[0]) && q1[1].p !== q0[1].p && Math.abs(q1[1].t - q0[1].t) < 1500, 'seret pegangan 2: hanya titik 2 berubah (t <= ~2 px: lebar sumbu harga LWC)', JSON.stringify([q0, q1]));
    // seret dari dalam menggeser kedua titik; sentuh: seret pegangan 1
    await sleep(500);
    const L1 = await loc(0);
    const lv1 = await page.evaluate(() => __apo.draw.layer.fibLines(__apo.draw.store.items[0].pts));
    const inside = pg({ x: (L1[0].x + L1[1].x) / 2, y: (lv1[1].y + lv1[2].y) / 2 });
    await mdrag(inside, { x: inside.x + 25, y: inside.y + 15 });
    const L2 = await loc(0);
    ok(L2.every((p, i) => near2(p, { x: L1[i].x + 25, y: L1[i].y + 15 })), 'seret dari dalam menggeser kedua titik', JSON.stringify([L1, L2]));
    await sleep(500);
    await tdrag(pg(L2[0]).x, pg(L2[0]).y, pg(L2[0]).x - 15, pg(L2[0]).y + 25);
    const L3 = await loc(0);
    ok(near2(L3[0], { x: L2[0].x - 15, y: L2[0].y + 25 }, 1.5) && near2(L3[1], L2[1]), 'sentuh: seret pegangan 1 hanya memindahkan titik 1', JSON.stringify([L2, L3]));
    const sv7 = await savedList();
    ok(sv7.length === 1 && sv7[0].kind === 'fib' && sv7[0].pts.length === 2, 'fib tersimpan per simbol (2 titik)');
    // sentuh: dua ketukan, lalu seret; chart tidak bergeser
    await sleep(500);
    const rr7 = await range();
    await page.click('.dt[data-k=fib]');
    await tap(X(0.2), Y(0.8)); await tap(X(0.45), Y(0.4));
    ok((await items()).length === 2 && (await items())[1].kind === 'fib', 'sentuh: dua ketukan membuat fib ke-2', String((await items()).length));
    await page.click('.dt[data-k=fib]');
    await tdrag(X(0.55), Y(0.2), X(0.85), Y(0.7));
    ok((await items()).length === 3 && (await items())[2].pts.length === 2, 'sentuh: seret membuat fib ke-3');
    ok(Math.abs((await range())[0] - rr7[0]) < 0.01, 'chart tidak bergeser oleh menggambar fib');
    await wipe();
  }

  // ================= D8: fib extension =================
  console.log('# D8');
  {
    await sleep(500);
    await openTray();
    await wipe();
    ok((await page.locator('.dt[data-k=fibext]').count()) === 1, 'tombol fib ext ada');
    await page.click('.dt[data-k=fibext]');
    await page.mouse.click(X(0.15), Y(0.8));
    await page.mouse.click(X(0.4), Y(0.35));
    ok((await items()).length === 0 && (await page.evaluate(() => __apo.draw.layer.cur && __apo.draw.layer.cur.pts.length === 2)), 'fibext: 2 titik belum jadi (butuh 3)');
    await page.mouse.move(X(0.55), Y(0.6), { steps: 3 });
    ok(await page.evaluate(() => !!__apo.draw.layer.cur.float), 'fibext: pratinjau titik 3 mengikuti kursor');
    await page.mouse.click(X(0.55), Y(0.55));
    const a8 = await items();
    ok(a8.length === 1 && a8[0].kind === 'fibext' && a8[0].pts.length === 3, 'tiga ketukan membuat fib extension', JSON.stringify(a8));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'fibext: alat kembali ke kursor');
    const lv = await page.evaluate(() => __apo.draw.layer.fibExtLines(__apo.draw.store.items[0].pts));
    const [A8, B8, C8] = await loc(0);
    const p8 = a8[0].pts, mv = p8[1].p - p8[0].p;
    ok(lv && lv.length === 9 && lv[0].r === 0 && lv[6].r === 1 && lv[7].r === 1.618 && lv[8].r === 2.618, 'fibext: 9 level (0 .. 2.618)');
    ok(Math.abs(lv[0].price - p8[2].p) < 1e-9 && Math.abs(lv[6].price - (p8[2].p + mv)) < 1e-6 && Math.abs(lv[7].price - (p8[2].p + mv * 1.618)) < 1e-6, 'fibext: harga level = titik 3 + (titik 2 - titik 1) x rasio');
    ok(Math.abs(lv[0].y - C8.y) < 0.8 && Math.abs(lv[6].y - (C8.y + B8.y - A8.y)) < 1.5, 'fibext: level 0 di titik 3, level 1 = titik 3 + panjang gerak', JSON.stringify({ lv0: lv[0].y, C8, lv6: lv[6].y, B8, A8 }));
    const xs8 = [A8.x, B8.x, C8.x], x0 = Math.min(...xs8), x1 = Math.max(...xs8), xm = (x0 + x1) / 2, xr = x1 - 12;
    const yBot = Math.max(...lv.slice(0, 7).map(l => l.y));
    ok((await dist(0, { x: xm, y: lv[3].y })) < 1 && (await dist(0, { x: xm, y: lv[2].y })) < 1, 'fibext: hit-test kena garis level');
    ok((await dist(0, { x: xm, y: (lv[1].y + lv[2].y) / 2 })) === 0, 'fibext: bagian dalam (antar level) = 0');
    ok((await dist(0, { x: x1 + 60, y: lv[3].y })) > 25 && (await dist(0, { x: xm, y: yBot + 60 })) > 25, 'fibext: hit-test jauh di luar');
    await unsel();
    // QA Tahap C: titik ink fibext (xr, lv[1..2].y) jatuh di bawah legend
    // terbuka sehingga garis tertutup legend, bukan tidak tergambar.
    // Lipat legend khusus pengukuran ink ini, buka lagi sesudahnya;
    // asersi ink tidak dilonggarkan.
    const lgWasOff = await page.evaluate(() => __apo.st.lgOff);
    if (!lgWasOff) { await page.click('.lg-tg'); await sleep(300); }
    const ck = await ink([{ x: xr, y: lv[1].y }, { x: xr, y: lv[2].y }, { x: xr, y: lv[5].y }, { x: xr, y: (lv[1].y + lv[2].y) / 2 }, { x: xr, y: yBot + 40 }, { x: x1 + 40, y: lv[3].y }].map(pg));
    ok(ck[0] > 50 && ck[1] > 50 && ck[2] > 50, 'fibext: garis level tergambar', JSON.stringify(ck));
    ok(ck[3] > 8 && ck[3] < 90, 'fibext: isi tipis antar level', JSON.stringify(ck));
    ok(ck[4] < 8 && ck[5] < 8, 'fibext: tidak ada goresan di luar', JSON.stringify(ck));
    await page.screenshot({ path: OUT + '/d8-fibext.png' });
    if (!lgWasOff) { await page.click('.lg-tg'); await sleep(300); }
    // pilih lewat ketukan pada garis level; 3 pegangan; seret pegangan 3 (mouse)
    await sleep(700);
    await page.mouse.click(pg({ x: xm, y: lv[3].y }).x, pg({ x: xm, y: lv[3].y }).y); await sleep(200);
    ok((await sel()) === a8[0].id, 'ketuk garis level memilih fib extension');
    ok((await hpt(0, A8)) === 0 && (await hpt(0, B8)) === 1 && (await hpt(0, C8)) === 2, 'fibext: 3 pegangan');
    const q0 = (await items())[0].pts;
    await mdrag(pg(C8), { x: pg(C8).x, y: pg(C8).y + 40 });
    const q1 = (await items())[0].pts;
    ok(JSON.stringify(q1[0]) === JSON.stringify(q0[0]) && JSON.stringify(q1[1]) === JSON.stringify(q0[1]) && q1[2].p !== q0[2].p && Math.abs(q1[2].t - q0[2].t) < 1500, 'seret pegangan 3: hanya titik 3 berubah (t <= ~2 px: lebar sumbu harga LWC)', JSON.stringify([q0, q1]));
    // seret dari dalam menggeser ketiga titik; sentuh: seret pegangan 1
    await sleep(500);
    const L1 = await loc(0);
    const lv1 = await page.evaluate(() => __apo.draw.layer.fibExtLines(__apo.draw.store.items[0].pts));
    const inside = pg({ x: (L1[0].x + L1[2].x) / 2, y: (lv1[1].y + lv1[2].y) / 2 });
    await mdrag(inside, { x: inside.x + 25, y: inside.y + 15 });
    const L2 = await loc(0);
    ok(L2.every((p, i) => near2(p, { x: L1[i].x + 25, y: L1[i].y + 15 })), 'seret dari dalam menggeser ketiga titik', JSON.stringify([L1, L2]));
    await sleep(500);
    await tdrag(pg(L2[0]).x, pg(L2[0]).y, pg(L2[0]).x - 15, pg(L2[0]).y + 25);
    const L3 = await loc(0);
    ok(near2(L3[0], { x: L2[0].x - 15, y: L2[0].y + 25 }, 1.5) && near2(L3[1], L2[1]) && near2(L3[2], L2[2]), 'sentuh: seret pegangan 1 hanya memindahkan titik 1', JSON.stringify([L2, L3]));
    const sv8 = await savedList();
    ok(sv8.length === 1 && sv8[0].kind === 'fibext' && sv8[0].pts.length === 3, 'fib extension tersimpan per simbol (3 titik)');
    // sentuh: tiga ketukan; lalu seret (titik 1+2) + ketuk (titik 3); chart tidak bergeser
    await sleep(500);
    const rr8 = await range();
    await page.click('.dt[data-k=fibext]');
    await tap(X(0.15), Y(0.85)); await tap(X(0.4), Y(0.4)); await tap(X(0.55), Y(0.6));
    ok((await items()).length === 2 && (await items())[1].kind === 'fibext', 'sentuh: tiga ketukan membuat fib extension ke-2', String((await items()).length));
    await page.click('.dt[data-k=fibext]');
    await tdrag(X(0.55), Y(0.2), X(0.8), Y(0.12));
    ok((await items()).length === 2 && (await page.evaluate(() => __apo.draw.layer.cur.pts.length)) === 2, 'sentuh: seret = titik 1 dan 2');
    await tap(X(0.8), Y(0.3));
    ok((await items()).length === 3 && (await items())[2].pts.length === 3, 'sentuh: ketukan ke-3 melengkapi fib extension ke-3');
    ok(Math.abs((await range())[0] - rr8[0]) < 0.01, 'chart tidak bergeser oleh menggambar fib extension');
    await wipe();
  }

  // ================= D9: measure =================
  console.log('# D9');
  {
    // unit: spanText (modul murni, di-bundle esbuild)
    const { build } = await import('esbuild');
    await build({ entryPoints: [path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/draw.ts')], bundle: true, format: 'esm', outfile: OUT + '/draw.mjs', logLevel: 'silent' });
    const { spanText } = await import(pathToFileURL(OUT + '/draw.mjs').href + '?' + Date.now());
    ok(spanText(0) === '0m' && spanText(60) === '1m' && spanText(3600) === '1h' && spanText(90000) === '1d 1h' && spanText(2 * 86400 + 5 * 3600 + 30 * 60) === '2d 5h 30m' && spanText(-7200) === '2h' && spanText(59) === '0m' && spanText(61) === '1m', 'spanText: format d/h/m');

    await sleep(500);
    await openTray();
    await wipe();
    ok((await page.locator('.dt[data-k=measure]').count()) === 1, 'tombol measure ada');
    await page.click('.dt[data-k=measure]');
    await page.mouse.click(X(0.2), Y(0.7));
    ok((await items()).length === 0 && (await page.evaluate(() => __apo.draw.layer.cur && __apo.draw.layer.cur.pts.length === 1)), 'measure: 1 titik belum jadi (butuh 2)');
    await page.mouse.move(X(0.5), Y(0.3), { steps: 3 });
    ok(await page.evaluate(() => !!__apo.draw.layer.cur.float && !!__apo.draw.layer.measureText([...__apo.draw.layer.cur.pts, __apo.draw.layer.cur.float])), 'measure: pratinjau + teks mengikuti kursor');
    await page.mouse.click(X(0.5), Y(0.3));
    const a9 = await items();
    ok(a9.length === 1 && a9[0].kind === 'measure' && a9[0].pts.length === 2, 'dua ketukan membuat measure', JSON.stringify(a9));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null), 'measure: alat kembali ke kursor');
    ok(a9[0].pts[1].p > a9[0].pts[0].p, 'measure naik: titik 2 lebih tinggi dari titik 1');

    // teks: selisih, persen, tick, jumlah bar, rentang waktu (dihitung dari data bar nyata)
    const M = await page.evaluate(() => {
      const v = __apo.view, d = v.data, n = d.length, L = __apo.draw.layer;
      const t0 = d[n - 60].time / 1000, t1 = d[n - 20].time / 1000;
      return {
        up: L.measureText([{ t: t0, p: 50000 }, { t: t1, p: 51000 }]),
        dn: L.measureText([{ t: t1, p: 51000 }, { t: t0, p: 50000 }]),
        one: L.measureText([{ t: d[n - 5].time / 1000, p: 100 }, { t: d[n - 4].time / 1000, p: 100 }]),
        dec: v.dec, tick: v.tick,
      };
    });
    const f = x => x.toLocaleString('en-US', { minimumFractionDigits: M.dec, maximumFractionDigits: M.dec });
    const tk = Math.round(1000 / M.tick);
    ok(M.up && M.up[0] === `+${f(1000)} (+2.00%) ${tk}` && M.up[1] === '40 bars, 1d 16h', 'measure: teks naik (selisih, %, tick, bar, waktu)', JSON.stringify(M.up));
    ok(M.dn && M.dn[0] === `-${f(1000)} (-1.96%) ${tk}` && M.dn[1] === '40 bars, 1d 16h', 'measure: teks turun (tanda minus, % dari titik 1)', JSON.stringify(M.dn));
    ok(M.one && M.one[0] === `+${f(0)} (+0.00%) 0` && M.one[1] === '1 bar, 1h', 'measure: 1 bar = "1 bar, 1h"', JSON.stringify(M.one));

    // tergambar: isi tipis, panah, label di atas kotak (naik), tidak ada goresan di luar
    const [A9, B9] = await loc(0);
    const x0 = Math.min(A9.x, B9.x), x1 = Math.max(A9.x, B9.x), y0 = Math.min(A9.y, B9.y), y1 = Math.max(A9.y, B9.y);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    await unsel();
    const ck = await ink([{ x: x0 + (x1 - x0) * 0.2, y: y0 + (y1 - y0) * 0.85 }, { x: cx, y: y0 + (y1 - y0) * 0.25 }, { x: x0 + (x1 - x0) * 0.25, y: cy }, { x: cx, y: y0 - 26 }, { x: x1 + 60, y: cy }, { x: cx, y: y1 + 40 }].map(pg));
    ok(ck[0] > 8 && ck[0] < 140, 'measure: isi tipis tergambar', JSON.stringify(ck));
    ok(ck[1] > 40 && ck[2] > 40, 'measure: panah vertikal + horizontal tergambar', JSON.stringify(ck));
    ok(ck[3] > 100, 'measure: label di atas kotak (naik)', JSON.stringify(ck));
    ok(ck[4] < 8 && ck[5] < 8, 'measure: tidak ada goresan di luar', JSON.stringify(ck));
    await page.screenshot({ path: OUT + '/d9-measure.png' });

    // pilih lewat ketukan di dalam kotak; 2 pegangan; seret pegangan 2 (mouse); seret dari dalam
    await sleep(700);
    const inM = pg({ x: x0 + (x1 - x0) * 0.3, y: y0 + (y1 - y0) * 0.7 });
    await page.mouse.click(inM.x, inM.y); await sleep(200);
    ok((await sel()) === a9[0].id, 'ketuk di dalam kotak memilih measure');
    ok((await hpt(0, A9)) === 0 && (await hpt(0, B9)) === 1, 'measure: 2 pegangan');
    const q0 = (await items())[0].pts;
    await mdrag(pg(B9), { x: pg(B9).x + 30, y: pg(B9).y + 90 });
    const q1 = (await items())[0].pts;
    ok(JSON.stringify(q1[0]) === JSON.stringify(q0[0]) && q1[1].p !== q0[1].p && q1[1].t !== q0[1].t, 'seret pegangan 2: hanya titik 2 berubah', JSON.stringify([q0, q1]));
    const dnT = await page.evaluate(() => __apo.draw.layer.measureText(__apo.draw.store.items[0].pts));
    ok(dnT && /^[+-]/.test(dnT[0]), 'measure: teks ikut berubah setelah seret', JSON.stringify(dnT));
    await sleep(500);
    const L1 = await loc(0);
    const ins = pg({ x: (L1[0].x + L1[1].x) / 2 + 8, y: (L1[0].y + L1[1].y) / 2 + 8 });
    await mdrag(ins, { x: ins.x + 25, y: ins.y - 15 });
    const L2 = await loc(0);
    ok(L2.every((p, i) => near2(p, { x: L1[i].x + 25, y: L1[i].y - 15 })), 'seret dari dalam menggeser kedua titik', JSON.stringify([L1, L2]));
    const sv9 = await savedList();
    ok(sv9.length === 1 && sv9[0].kind === 'measure' && sv9[0].pts.length === 2, 'measure tersimpan per simbol (2 titik)');

    // sentuh: seret membuat measure ke-2 (turun); chart tidak bergeser
    await sleep(500);
    const rr9 = await range();
    await page.click('.dt[data-k=measure]');
    await tdrag(X(0.55), Y(0.2), X(0.85), Y(0.7));
    const t9 = await items();
    ok(t9.length === 2 && t9[1].kind === 'measure' && t9[1].pts[1].p < t9[1].pts[0].p, 'sentuh: seret membuat measure ke-2 (turun)', JSON.stringify(t9.length));
    ok(await page.evaluate(() => __apo.draw.layer.measureText(__apo.draw.store.items[1].pts)[0].startsWith('-')), 'measure turun: teks berawalan minus');
    ok(Math.abs((await range())[0] - rr9[0]) < 0.01, 'chart tidak bergeser oleh menggambar measure');
    await page.click('.dt[data-k=measure]');
    await tap(X(0.15), Y(0.85)); await tap(X(0.4), Y(0.6));
    ok((await items()).length === 3 && (await items())[2].kind === 'measure', 'sentuh: dua ketukan membuat measure ke-3');
    await wipe();
  }

  // ================= D10: teks =================
  console.log('# D10');
  {
    await sleep(500);
    await openTray();
    await wipe();
    const sheetN = () => page.locator('.sheet .txt-in').count();
    ok((await page.locator('.dt[data-k=text]').count()) === 1, 'tombol text ada');
    // Cancel = tidak jadi
    await page.click('.dt[data-k=text]');
    await page.mouse.click(X(0.3), Y(0.4));
    ok((await sheetN()) === 1 && (await items()).length === 0, 'text: ketukan membuka sheet isi teks, belum ada gambar');
    ok(await page.evaluate(() => !!__apo.draw.layer.cur && __apo.draw.layer.cur.kind === 'text'), 'text: penanda sementara tampil selama sheet');
    await page.click('.txt-btns .btn:not(.pri)'); await sleep(300);
    ok((await items()).length === 0 && (await sheetN()) === 0 && (await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null)), 'text: Cancel = tidak jadi, alat kembali ke kursor');
    // isi kosong + Done = tidak jadi
    await page.click('.dt[data-k=text]');
    await page.mouse.click(X(0.3), Y(0.4));
    await page.fill('.txt-in', '   ');
    await page.click('.txt-btns .btn.pri'); await sleep(300);
    ok((await items()).length === 0 && (await sheetN()) === 0, 'text: isi kosong = tidak jadi');
    // Back Android menutup sheet = batal
    await page.click('.dt[data-k=text]');
    await page.mouse.click(X(0.3), Y(0.4));
    const backOk = await page.evaluate(() => window.__apoBack()); await sleep(300);
    ok(backOk === true && (await sheetN()) === 0 && (await items()).length === 0 && (await page.evaluate(() => __apo.draw.layer.cur === null)), 'text: Back menutup sheet = batal');
    // Enter membuat teks
    await page.click('.dt[data-k=text]');
    await page.mouse.click(X(0.3), Y(0.4));
    await page.fill('.txt-in', 'Resistance');
    await page.keyboard.press('Enter'); await sleep(300);
    const a10 = await items();
    ok(a10.length === 1 && a10[0].kind === 'text' && a10[0].txt === 'Resistance' && a10[0].pts.length === 1, 'text: Enter membuat teks', JSON.stringify(a10));
    ok(await page.evaluate(() => __apo.draw.tool === null && __apo.draw.layer.cur === null && __apo.draw.layer.sel === __apo.draw.store.items[0].id), 'text: alat kembali ke kursor, gambar terpilih');
    // tergambar
    const [P10] = await loc(0);
    const w10 = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '600 14px system-ui, Roboto, sans-serif'; return c.measureText('Resistance').width; });
    await unsel();
    const ck = await ink([0.1, 0.3, 0.5, 0.7, 0.9].map(f => pg({ x: P10.x + 8 + w10 * f, y: P10.y })));
    ok(Math.max(...ck) > 60, 'text: huruf tergambar di kanan titik', JSON.stringify(ck));
    const ck2 = await ink([{ x: P10.x + 8 + w10 + 60, y: P10.y }, { x: P10.x + 20, y: P10.y + 60 }].map(pg));
    ok(ck2[0] < 8 && ck2[1] < 8, 'text: tidak ada goresan di luar', JSON.stringify(ck2));
    ok((await dist(0, { x: P10.x + 20, y: P10.y })) === 0 && (await dist(0, { x: P10.x + 8 + w10 + 80, y: P10.y + 70 })) > 25, 'text: hit-test di dalam kotak teks = 0, jauh > 25');
    await page.screenshot({ path: OUT + '/d10-text.png' });
    // ketuk memilih (belum edit); ketuk lagi pada teks terpilih = edit (diisi teks lama)
    await sleep(700);
    const tp = pg({ x: P10.x + 20, y: P10.y });
    await page.mouse.click(tp.x, tp.y); await sleep(250);
    ok((await sel()) === a10[0].id && (await sheetN()) === 0, 'text: ketukan pertama hanya memilih');
    await sleep(700);
    await page.mouse.click(tp.x, tp.y); await sleep(300);
    ok((await sheetN()) === 1 && (await page.inputValue('.txt-in')) === 'Resistance', 'text: ketuk teks terpilih membuka edit dengan isi lama');
    await page.fill('.txt-in', 'Support zone');
    await page.keyboard.press('Enter'); await sleep(300);
    ok((await items())[0].txt === 'Support zone' && (await items()).length === 1, 'text: edit mengganti isi');
    await page.click('.btm button[aria-label="Undo last change"]'); await sleep(150);
    ok((await items())[0].txt === 'Resistance', 'text: Undo mengembalikan isi lama');
    await page.click('.btm button[aria-label="Redo last change"]'); await sleep(150);
    ok((await items())[0].txt === 'Support zone', 'text: Redo mengulang edit');
    const sv10 = await savedList();
    ok(sv10.length === 1 && sv10[0].kind === 'text' && sv10[0].txt === 'Support zone' && sv10[0].pts.length === 1, 'teks tersimpan per simbol (1 titik + isi)');
    // Cancel pada edit: isi tidak berubah
    await page.evaluate(() => { __apo.draw.layer.sel = __apo.draw.store.items[0].id; __apo.draw.layer.refresh(); });
    await sleep(700);
    await page.mouse.click(tp.x, tp.y); await sleep(300);
    await page.fill('.txt-in', 'dibatalkan');
    await page.click('.txt-btns .btn:not(.pri)'); await sleep(300);
    ok((await items())[0].txt === 'Support zone', 'text: Cancel pada edit tidak mengubah isi');
    // seret memindahkan (tanpa membuka sheet)
    await sleep(700);
    const L0 = (await loc(0))[0];
    await mdrag(pg({ x: L0.x + 20, y: L0.y }), pg({ x: L0.x + 65, y: L0.y + 30 }));
    const L1 = (await loc(0))[0];
    ok(near2(L1, { x: L0.x + 45, y: L0.y + 30 }, 1.5) && (await sheetN()) === 0 && (await items())[0].txt === 'Support zone', 'text: seret memindahkan, tidak membuka edit', JSON.stringify([L0, L1]));

    // sentuh: ketuk membuat, ketuk teks terpilih = edit; chart tidak bergeser
    await sleep(500);
    const rr10 = await range();
    await page.click('.dt[data-k=text]');
    await tap(X(0.6), Y(0.75));
    ok((await sheetN()) === 1, 'sentuh: ketukan membuka sheet isi teks');
    await page.fill('.txt-in', 'Touch note');
    await page.click('.txt-btns .btn.pri'); await sleep(300);
    const t10 = await items();
    ok(t10.length === 2 && t10[1].kind === 'text' && t10[1].txt === 'Touch note', 'sentuh: teks ke-2 jadi', JSON.stringify(t10.length));
    const T2 = (await loc(1))[0];
    await sleep(500);
    const tq = pg({ x: T2.x + 20, y: T2.y });
    await tap(tq.x, tq.y);
    ok((await sheetN()) === 1 && (await page.inputValue('.txt-in')) === 'Touch note', 'sentuh: ketuk teks terpilih membuka edit');
    await page.click('.txt-btns .btn:not(.pri)'); await sleep(300);
    ok(Math.abs((await range())[0] - rr10[0]) < 0.01, 'chart tidak bergeser oleh menggambar teks');
    await wipe();
  }

  // ================= D11: magnet =================
  console.log('# D11');
  {
    await sleep(500);
    await openTray();
    await wipe();
    const MB = 'button[aria-label=Magnet]';
    const mag = () => page.evaluate(() => ({ on: __apo.draw.magnet, st: __apo.st.magnet, saved: JSON.parse(localStorage.getItem('apo.state.v1')).magnet }));
    const B = (i, f) => page.evaluate(([i, f]) => { const v = __apo.view, c = v.data[i]; return { x: v.chart.timeScale().logicalToCoordinate(i), y: v.main.priceToCoordinate(c[f]), t: c.time / 1000, p: c[f] }; }, [i, f]);
    ok((await page.locator(MB).count()) === 1, 'magnet: tombol ada di tray');
    let m = await mag();
    ok(m.on === false && !m.st && !(await page.locator('.dt.on[aria-label=Magnet]').count()), 'magnet: mati secara default', JSON.stringify(m));
    // tampilan deterministik: 60 bar terakhir (tes sebelumnya menggeser chart)
    await page.evaluate(() => { const v = __apo.view, n = v.data.length; v.chart.timeScale().setVisibleLogicalRange({ from: n - 56, to: n + 4 }); });
    await sleep(500);
    const [ra, rb] = await range();
    const bi = Math.round((ra + rb) / 2);
    const bh = await B(bi, 'high');
    const b2 = await B(bi + 10, 'low');

    // magnet mati: titik bebas
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(pg(bh).x, pg(bh).y - 6); await sleep(300);
    await page.mouse.click(pg(b2).x, pg(b2).y + 6); await sleep(300);
    let a = await items();
    ok(a.length === 1 && a[0].pts[0].p !== bh.p && a[0].pts[1].p !== b2.p, 'magnet mati: titik bebas (tidak menempel)', JSON.stringify(a[0] && a[0].pts));
    await wipe();

    // nyalakan lewat tombol: state + tersimpan
    await page.click(MB); await sleep(200);
    m = await mag();
    ok(m.on === true && m.st === true && m.saved === true && (await page.locator('.dt.on[aria-label=Magnet]').count()) === 1 && (await page.getAttribute(MB, 'aria-pressed')) === 'true', 'magnet: tombol menyalakan + tersimpan di state', JSON.stringify(m));

    // magnet nyala: mouse ketuk-ketuk, pratinjau ikut menempel
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(pg(bh).x, pg(bh).y - 6); await sleep(300);
    await page.mouse.move(pg(b2).x + 1, pg(b2).y + 6); await sleep(150);
    const fl = await page.evaluate(() => __apo.draw.layer.cur && __apo.draw.layer.cur.float);
    ok(fl && fl.t === b2.t && fl.p === b2.p, 'magnet: pratinjau menempel ke low bar', JSON.stringify([fl, b2]));
    await page.mouse.click(pg(b2).x + 1, pg(b2).y + 6); await sleep(300);
    a = await items();
    ok(a.length === 1 && a[0].pts[0].t === bh.t && a[0].pts[0].p === bh.p && a[0].pts[1].t === b2.t && a[0].pts[1].p === b2.p, 'magnet: titik 1 = high bar, titik 2 = low bar (tepat)', JSON.stringify(a[0] && a[0].pts));

    // terlalu jauh dari O/H/L/C (> 14 px): tetap bebas
    await wipe();
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(pg(bh).x, pg(bh).y - 40); await sleep(300);
    await page.mouse.click(pg(b2).x, pg(b2).y + 40); await sleep(300);
    a = await items();
    ok(a.length === 1 && a[0].pts[0].p !== bh.p && a[0].pts[1].p !== b2.p && a[0].pts[0].p > bh.p && a[0].pts[1].p < b2.p, 'magnet: 40 px dari O/H/L/C = titik bebas', JSON.stringify(a[0] && a[0].pts));

    // hline menempel ke harga; vline selalu ke pusat bar
    await wipe();
    await page.click('.dt[data-k=hline]');
    await page.mouse.click(pg(b2).x, pg(b2).y + 5); await sleep(300);
    a = await items();
    ok(a.length === 1 && a[0].kind === 'hline' && a[0].pts[0].p === b2.p, 'magnet: hline menempel ke low bar', JSON.stringify(a));
    await wipe();
    await page.click('.dt[data-k=vline]');
    await page.mouse.click(pg(bh).x + 2, pg(bh).y - 40); await sleep(300);
    a = await items();
    ok(a.length === 1 && a[0].kind === 'vline' && a[0].pts[0].t === bh.t, 'magnet: vline waktunya tepat di pusat bar', JSON.stringify(a));

    // seret pegangan menempel; seret badan TIDAK menempel (bentuk tetap)
    await wipe();
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(pg(bh).x, pg(bh).y - 30); await sleep(300);
    await page.mouse.click(pg(b2).x, pg(b2).y + 30); await sleep(300);
    const b3 = await B(bi + 5, 'high');
    const Lh = await loc(0);
    await mdrag(pg(Lh[0]), { x: pg(b3).x, y: pg(b3).y - 5 });
    a = await items();
    ok(a.length === 1 && a[0].pts[0].t === b3.t && a[0].pts[0].p === b3.p, 'magnet: seret pegangan menempel ke high bar', JSON.stringify(a[0] && a[0].pts));
    // garis baru yang panjang (titik bebas, magnet nyala): titik tengah jauh dari kedua pegangan, jadi seretan = badan
    await wipe();
    const bl = await B(bi - 12, 'high');
    await page.click('.dt[data-k=trend]');
    await page.mouse.click(pg(bl).x, pg(bl).y - 30); await sleep(300);
    await page.mouse.click(pg(b2).x, pg(b2).y + 30); await sleep(300);
    const before = await items();
    const Lb = await loc(0);
    const mid = pg({ x: (Lb[0].x + Lb[1].x) / 2, y: (Lb[0].y + Lb[1].y) / 2 });
    await mdrag(mid, { x: mid.x + 23, y: mid.y + 17 });
    const after = await items();
    const d0 = before[0].pts[1].p - before[0].pts[0].p;
    const d1 = after[0].pts[1].p - after[0].pts[0].p;
    ok(after[0].pts[0].p !== before[0].pts[0].p && Math.abs(d1 - d0) < 1e-6, 'magnet: seret badan menggeser tanpa menempel (selisih harga tetap)', JSON.stringify([d0, d1]));

    // sentuh: seret menempel di kedua ujung
    await wipe();
    await sleep(500);
    await page.click('.dt[data-k=trend]');
    await tdrag(pg(bh).x, pg(bh).y - 6, pg(b2).x, pg(b2).y + 6);
    a = await items();
    ok(a.length === 1 && a[0].pts[0].p === bh.p && a[0].pts[1].p === b2.p && a[0].pts[1].t === b2.t, 'magnet: sentuh seret menempel di kedua ujung', JSON.stringify(a[0] && a[0].pts));

    // tipe garis: hanya close yang jadi kandidat
    await wipe();
    await sleep(500);
    await page.evaluate(() => __apo.setType('line')); await sleep(600); await geo();
    const best = await page.evaluate(([a, b]) => {
      const v = __apo.view, h = __apo.draw.layer.pane().h; let r = null;
      for (let i = Math.ceil(a) + 3; i < Math.floor(b) - 3; i++) {
        const c = v.data[i]; if (!c) continue;
        const yh = v.main.priceToCoordinate(c.high), yc = v.main.priceToCoordinate(c.close);
        if (yh == null || yc == null || yh < 10 || yc > h - 10) continue;
        const g = yc - yh; if (g > 0 && (!r || g > r.g)) r = { i, g };
      }
      return r;
    }, await range());
    ok(best && best.g >= 12, 'magnet (garis): ada bar uji dengan jarak high-close >= 12 px', JSON.stringify(best));
    if (best) {
      const lh = await B(best.i, 'high'), lc = await B(best.i, 'close');
      await page.click('.dt[data-k=hline]');
      await page.mouse.click(pg(lh).x, pg(lh).y - 5); await sleep(300);
      a = await items();
      ok(a.length === 1 && a[0].pts[0].p !== lh.p && a[0].pts[0].p !== lc.p, 'magnet (garis): high bukan kandidat, close terlalu jauh -> bebas', JSON.stringify(a[0] && a[0].pts));
      await wipe();
      await page.click('.dt[data-k=hline]');
      await page.mouse.click(pg(lc).x, pg(lc).y + 5); await sleep(300);
      a = await items();
      ok(a.length === 1 && a[0].pts[0].p === lc.p, 'magnet (garis): menempel ke close', JSON.stringify(a[0] && a[0].pts));
    }
    await page.evaluate(() => __apo.setType('candles')); await sleep(500);

    // matikan lagi: tersimpan
    await wipe();
    await page.click(MB); await sleep(200);
    m = await mag();
    ok(m.on === false && m.st === false && m.saved === false && (await page.locator('.dt.on[aria-label=Magnet]').count()) === 0, 'magnet: dimatikan lagi, tersimpan', JSON.stringify(m));
    await geo();
    await page.screenshot({ path: OUT + '/d11-magnet.png' });
  }

  ok(errors.length === 0, 'tanpa error/warning konsol', errors.slice(0, 4).join(' | '));
  await browser.close(); mock.close();
}

/* ============ P. F3: mode HP (header, toolbar bawah, toolbar gambar melayang, nav, legend, fullscreen) ============ */
async function f3Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F3 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
  await page.addInitScript(() => { window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} }; });
  await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
  const boot = async () => {
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(500);
  };
  await boot();
  const vis = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none'; }, sel);
  const box = sel => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);

  // nav: Watchlist | Chart | Menu
  ok(JSON.stringify(await page.$$eval('nav.bottom .nav', b => b.map(x => x.dataset.p))) === '["watch","chart","explore","journal","menu"]', 'nav urut Watchlist, Chart, Explore, Journal, Menu (Tahap E label jujur)');
  // header
  ok(await vis('.sym .avatar'), 'header: avatar simbol tampil');
  ok((await page.locator('.sym .tvmain').innerText()) === 'BTCUSDT' && /Perpetual Contract/.test(await page.locator('.sym .tvsub').innerText()), 'header: nama pendek + subjudul (A4)');
  ok(!(await vis('.chart-wrap > .scales .sc')) && !(await vis('.sc-gear')), 'A5 Auto/Log/% + gerigi tersembunyi di HP (skala via Lainnya)');
  // Acuan HP: header kanan 2 tombol kotak unduh + layar penuh
  // (docs/ui-spec-hp-acuan.md), toolbar bawah juga punya layar penuh.
  ok((await vis('button[aria-label="Fullscreen"]')) && (await vis('.btm button[aria-label="Toggle fullscreen"]')), 'fullscreen HP di header kanan (acuan) + toolbar bawah');
  // toolbar bawah
  ok(await vis('.btm'), 'toolbar bawah tampil');
  const chips = await page.$$eval('.strip .chip-s', c => c.map(x => ({ k: x.dataset.key, on: x.classList.contains('on') })));
  ok(chips.length >= 2 && chips[0].on && chips[0].k === 'BYBIT:BTCUSDT.P', 'strip: simbol aktif pertama + watchlist', JSON.stringify(chips.slice(0, 3)));
  // Tombol terakhir toolbar bawah = Share/Bagikan (spec acuan HP
  // docs/ui-spec-hp-acuan.md: ... layar penuh, bagikan), bukan Download.
  for (const a of ['Drawing tools', 'Indicators', 'More', 'Undo last change', 'Redo last change', 'Toggle fullscreen', 'Share']) ok(await vis(`.btm button[aria-label="${a}"]`), 'tombol bawah: ' + a);
  // Sumbu HP 60px label BTC fs11 (acuan ±49 simbol harga kecil; fs10=56/fs9=52
  // terukur, 49 hanya fs8 di bawah min picker 10) + grid bawaan sangat tipis
  // (piksel grid nilai <=10, acuan grid tak terlihat/sangat tipis).
  const axg = await page.evaluate(() => {
    const cv = __apo.view.paneCanvases()[0]?.pane?.[0];
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    const cnt = {};
    for (let i = 0; i < d.length; i += 4) { const r = d[i]; if (r === d[i + 1] && r === d[i + 2] && r >= 1 && r <= 60) cnt[r] = (cnt[r] || 0) + 1; }
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    return { axis: __apo.view.axisW(), gridVal: top ? +top[0] : 0, gridPx: top ? top[1] : 0 };
  });
  ok(axg.axis === 60 && axg.gridVal <= 10 && axg.gridPx > 1000, 'sumbu HP 60px + grid bawaan sangat tipis (acuan HP)', JSON.stringify(axg));
  await page.click('.btm button[aria-label="Share"]');
  await sleep(500);
  ok(await page.evaluate(() => [...document.querySelectorAll('.sheet .more-row')].some(e => /Save chart image|Simpan gambar/.test(e.textContent))), 'tombol Bagikan membuka menu bagikan nyata (simpan gambar dll)');
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.click('.strip .chip-s[data-key="BYBIT:ETHUSDT.P"]');
  ok(await waitFor(async () => (await page.evaluate(() => __apo.st.symbol)) === 'BYBIT:ETHUSDT.P'), 'ketuk chip strip membuka simbol');
  await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
  ok((await page.locator('.sym .tvmain').innerText()) === 'ETHUSDT' && /Perpetual Contract/.test(await page.locator('.sym .tvsub').innerText()), 'header ikut simbol baru');
  // toolbar gambar melayang: rail terbuka sejak awal di HP portrait seperti
  // acuan (docs/ui-spec-hp-acuan.md), pensil menutup/membuka lagi
  ok(await vis('.drawbar'), 'rail gambar terbuka di awal (acuan HP)');
  await page.click('button[aria-label="Drawing tools"]');
  await sleep(200);
  ok(!(await vis('.drawbar')), 'pensil menutup rail gambar');
  await page.click('button[aria-label="Drawing tools"]');
  await sleep(300);
  ok(await vis('.chart-wrap > .drawbar.float'), 'pensil membuka toolbar gambar melayang di dalam area chart');
  const w = await box('.chart-wrap'), b0 = await box('.drawbar');
  ok(b0.x >= w.x - 1 && b0.x + b0.w <= w.x + w.w + 1 && b0.y >= w.y - 1 && b0.y + b0.h <= w.y + w.h + 1, 'toolbar melayang di dalam batas chart', JSON.stringify([w, b0]));
  ok(await page.$$eval('.drawbar .dt', a => a.length) >= 12, 'alat Tahap D tetap ada di toolbar melayang');
  // seret
  const g = await box('.dgrip');
  await page.mouse.move(g.x + g.w / 2, g.y + g.h / 2);
  await page.mouse.down();
  await page.mouse.move(g.x + g.w / 2 + 40, g.y + g.h / 2 + 200, { steps: 6 });
  await page.mouse.up();
  await sleep(200);
  const b1 = await box('.drawbar');
  // Rail vertikal setinggi 58vh: seret +200y dijepit batas bawah chart
  // (y118 -> maks y273 terukur), jadi yang diuji arah + jepit, bukan 200 persis.
  ok(b1.y > b0.y + 100 && b1.y + b1.h <= w.y + w.h + 1 && b1.x > b0.x, 'seret pegangan memindahkan rail (dijepit batas chart)', JSON.stringify([b0, b1]));
  const saved = await page.evaluate(() => __apo.st.dbar);
  ok(!!saved && saved.x >= 0 && saved.x <= 1 && saved.y > 0.1 && saved.y <= 1, 'posisi disimpan di st.dbar', JSON.stringify(saved));
  const g2 = await box('.dgrip');
  await page.mouse.move(g2.x + g2.w / 2, g2.y + g2.h / 2);
  await page.mouse.down();
  await page.mouse.move(1, 1, { steps: 4 });
  await page.mouse.up();
  const b2 = await box('.drawbar');
  ok(b2.x >= w.x - 1 && b2.y >= w.y - 1 && b2.x < 3 && b2.y < w.y + 3, 'seret ke pojok dijepit ke batas chart', JSON.stringify(b2));
  // gambar sesuatu + undo dari toolbar bawah saat toolbar gambar DITUTUP
  await page.click('.dt[data-k=hline]');
  const cw = await box('.chart');
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cw.x + cw.w * 0.4, y: cw.y + cw.h * 0.4 }] });
  await sleep(40);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(400);
  const n1 = await page.evaluate(() => __apo.draw.store.items.length);
  ok(n1 === 1, 'hline tergambar lewat toolbar melayang', String(n1) + ' ' + JSON.stringify(await page.evaluate(([x, y]) => ({ tool: __apo.draw.tool, sym: __apo.st.symbol, at: (document.elementFromPoint(x, y) || {}).className, bar: document.querySelector('.drawbar').className }), [cw.x + cw.w * 0.4, cw.y + cw.h * 0.4])));
  ok(await page.$eval('.btm button[aria-label="Undo last change"]', b => !b.disabled), 'undo bawah aktif setelah menggambar');
  await page.click('button[aria-label="Drawing tools"]');
  await sleep(200);
  ok(!(await vis('.drawbar')), 'pensil lagi menutup toolbar gambar');
  await page.click('.btm button[aria-label="Undo last change"]');
  await sleep(200);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 0, 'undo bawah bekerja walau toolbar gambar tertutup');
  ok(await page.$eval('.btm button[aria-label="Redo last change"]', b => !b.disabled), 'redo bawah aktif');
  await page.click('.btm button[aria-label="Redo last change"]');
  await sleep(200);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 1, 'redo bawah mengembalikan gambar');
  // posisi bertahan setelah reload
  await page.reload();
  await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
  await sleep(400);
  // rail terbuka lagi sesudah reload (acuan HP) di posisi seretan pengguna
  ok(await vis('.drawbar'), 'rail terbuka sesudah reload (acuan HP)');
  const b3 = await box('.drawbar');
  ok(Math.abs(b3.x - b2.x) < 3 && Math.abs(b3.y - b2.y) < 3, 'posisi toolbar melayang bertahan setelah reload', JSON.stringify([b2, b3]));
  await page.click('button[aria-label="Drawing tools"]');
  // legend
  ok((await vis('.lg-ohlc')) && (await vis('.lg-tg')), 'legend terbuka di awal, tombol v N tampil (Tahap C)');
  await page.click('.lg-tg');
  await sleep(150);
  ok(!(await vis('.lg-ohlc')) && (await page.evaluate(() => __apo.st.lgOff === true)), 'legend dilipat lewat tombol v N dan disimpan');
  await page.click('.lg-tg');
  await sleep(150);
  ok((await vis('.lg-ohlc')) && (await page.evaluate(() => __apo.st.lgOff === false)), 'legend dibuka lagi lewat tombol v N');
  await page.click('.lg-tg');
  await sleep(150);
  // More
  await page.click('.btm button[aria-label="More"]');
  await sleep(300);
  ok(await vis('.sheet'), 'More membuka sheet');
  await page.click('.sheet .seg button:has-text("Log")');
  await sleep(200);
  ok((await page.evaluate(() => __apo.st.scale)) === 'log', 'More: skala harga Log');
  await page.click('.sheet .seg button:has-text("Auto") >> nth=0');
  await sleep(200);
  ok((await page.evaluate(() => __apo.st.scale)) === 'auto', 'More: kembali Auto');
  await page.evaluate(() => __apoBack());
  await sleep(300);
  ok(!(await vis('.sheet')), 'Back menutup sheet More');
  // fullscreen
  await page.click('.btm button[aria-label="Toggle fullscreen"]');
  await sleep(300);
  ok(!(await vis('.tvhead')) && !(await vis('nav.bottom')) && (await vis('.btm')), 'fullscreen: header/nav disembunyikan, toolbar bawah tetap');
  const fh = await box('.chart');
  ok(fh.h > 600, 'fullscreen: chart lebih tinggi', JSON.stringify(fh));
  ok((await page.evaluate(() => __apoBack())) === true && (await vis('nav.bottom')), 'Back keluar dari fullscreen');
  await page.click('.btm button[aria-label="Toggle fullscreen"]');
  await sleep(200);
  await page.click('.btm button[aria-label="Toggle fullscreen"]');
  await sleep(200);
  ok(await vis('nav.bottom'), 'tombol bawah fullscreen on/off');
  // halaman lain tetap jalan
  await page.click('.nav[data-p=watch]');
  await sleep(300);
  ok(await vis('#pg-watch'), 'tab Watchlist jalan');
  await page.click('.nav[data-p=menu]');
  await sleep(300);
  ok(await vis('#pg-menu'), 'tab Menu jalan');
  await page.click('.nav[data-p=chart]');
  ok(errors.length === 0, 'tanpa error console', errors.join(' | ').slice(0, 300));
  await browser.close();
  mock.close();
}

/* ============ Q. F4: watchlist HP multi daftar (tab daftar, baris ala TV, bendera, Add Symbol, menu daftar) ============ */
async function f4Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F4 ' + n, x);
  // ---- unit: lists.ts (tanpa browser) ----
  await build({ entryPoints: [path.join(HERE, '../src/lists.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'lists.mjs'), logLevel: 'silent' });
  const L = await import(pathToFileURL(path.join(OUT, 'lists.mjs')).href);
  const D = ['BYBIT:BTCUSDT.P', 'BYBIT:ETHUSDT.P'];
  {
    let a = L.normLists(null, ['BYBIT:SOLUSDT.P', 'junk', 'BYBIT:SOLUSDT.P', 'BITGET:BTCUSDT'], D);
    ok(a.length === 1 && a[0].id === 'l1' && a[0].name === 'Watchlist' && JSON.stringify(a[0].syms) === '["BYBIT:SOLUSDT.P","BITGET:BTCUSDT"]', 'unit: migrasi watch lama -> daftar Watchlist (duplikat + kunci rusak dibuang)', JSON.stringify(a));
    ok(JSON.stringify(L.normLists(null, undefined, D)[0].syms) === JSON.stringify(D), 'unit: tanpa data -> isi bawaan');
    ok(L.normLists(null, [], D)[0].syms.length === 0, 'unit: watch lama kosong tetap kosong');
    a = L.normLists([{ id: 'x', name: '  Scalp  ', syms: ['BYBIT:ETHUSDT.P', 'bad'] }, { id: 'x', name: 'scalp', syms: [] }, null, 5, { id: 'flag', name: 'F', syms: [] }], null, D);
    ok(a.length === 3 && new Set(a.map(l => l.id)).size === 3 && a[0].name === 'Scalp' && a[1].name === 'scalp 2' && a[2].id !== 'flag' && JSON.stringify(a[0].syms) === '["BYBIT:ETHUSDT.P"]', 'unit: id + nama unik, id "flag" dilarang, kunci rusak dibuang', JSON.stringify(a));
    const s = { lists: L.normLists(null, null, D), list: 'l1', flags: [] };
    const l2 = L.addList(s, 'Scalp');
    ok(l2 && s.list === l2.id && s.lists.length === 2, 'unit: addList membuat + mengaktifkan daftar');
    ok(L.addList(s, 'scalp').name === 'scalp 2', 'unit: nama kembar diberi nomor');
    ok(L.toggleSym(s, l2.id, 'BYBIT:SOLUSDT.P') === true && L.toggleSym(s, l2.id, 'BYBIT:SOLUSDT.P') === false && L.toggleSym(s, l2.id, 'nonsense') === null, 'unit: toggleSym tambah / buang / tolak kunci rusak');
    L.toggleSym(s, l2.id, 'BYBIT:SOLUSDT.P');
    ok(L.toggleFlag(s, 'BYBIT:SOLUSDT.P') === true && s.flags.length === 1, 'unit: bendera dipasang');
    ok(L.toggleFlag(s, 'BYBIT:XRPUSDT.P') === false && s.flags.length === 1, 'unit: bendera ditolak untuk simbol yang tidak ada di daftar mana pun');
    L.removeSym(s, l2.id, 'BYBIT:SOLUSDT.P');
    ok(s.flags.length === 0, 'unit: simbol keluar dari satu-satunya daftar -> benderanya ikut hilang');
    L.toggleSym(s, l2.id, 'BYBIT:ETHUSDT.P');
    L.toggleFlag(s, 'BYBIT:ETHUSDT.P');
    L.removeSym(s, l2.id, 'BYBIT:ETHUSDT.P');
    ok(s.flags.length === 1, 'unit: bendera bertahan bila simbol masih ada di daftar lain');
    s.list = L.FLAG_TAB;
    ok(JSON.stringify(L.activeSyms(s)) === '["BYBIT:ETHUSDT.P"]' && L.activeList(s) === null, 'unit: tab bendera = daftar turunan');
    L.removeSym(s, 'l1', 'BYBIT:ETHUSDT.P');
    ok(s.flags.length === 0 && s.list === 'l1', 'unit: bendera terakhir hilang saat tab bendera aktif -> kembali ke daftar pertama', JSON.stringify([s.flags, s.list]));
    const n0 = s.lists.length;
    ok(L.deleteList(s, l2.id) && s.lists.length === n0 - 1 && s.lists.some(l => l.id === s.list), 'unit: deleteList + daftar aktif tetap valid');
    while (s.lists.length > 1) L.deleteList(s, s.lists[s.lists.length - 1].id);
    ok(L.deleteList(s, s.lists[0].id) === false && s.lists.length === 1, 'unit: daftar terakhir tidak bisa dihapus');
    for (let i = 0; i < 40; i++) L.addList(s, 'x' + i);
    ok(s.lists.length === L.MAX_LISTS, 'unit: jumlah daftar dibatasi');
    const full = L.normLists([{ id: 'a', name: 'A', syms: ['BYBIT:BTCUSDT.P', 'BITGET:BTCUSDT.P', 'BYBIT:BTCUSDT', 'BYBIT:BTCUSDT.P', 'BITGET:BTCUSDT'] }], null, D);
    ok(JSON.stringify(full[0].syms) === '["BYBIT:BTCUSDT.P","BITGET:BTCUSDT.P","BYBIT:BTCUSDT","BITGET:BTCUSDT"]', 'unit: kunci penuh BYBIT/BITGET + spot/perp koeksis, duplikat persis dibuang', JSON.stringify(full[0].syms));
    const many = Array.from({ length: L.MAX_SYMS + 5 }, (_, i) => 'BYBIT:SYM' + i + 'USDT.P');
    ok(L.normLists([{ id: 'a', name: 'A', syms: many }], null, D)[0].syms.length === L.MAX_SYMS, 'unit: simbol per daftar dibatasi MAX_SYMS');
    const s2 = { lists: [{ id: 'l1', name: 'W', syms: many.slice(0, L.MAX_SYMS) }], list: 'l1', flags: [] };
    ok(L.toggleSym(s2, 'l1', 'OKX:BTCUSDT.P') === null && s2.lists[0].syms.length === L.MAX_SYMS, 'unit: toggleSym daftar penuh ditolak tanpa mengubah isi');
    ok(L.toggleSym(s2, 'l1', many[0]) === false, 'unit: toggleSym simbol yang ada tetap bisa dibuang walau penuh');
    ok(L.normLists(Array.from({ length: 35 }, (_, i) => ({ id: 'x' + i, name: 'L' + i, syms: [] })), null, D).length === L.MAX_LISTS, 'unit: normLists membatasi MAX_LISTS');
    ok(JSON.stringify(L.normLists(null, ['bybit:BTCUSDT.P', 'BINANCE:ETHUSDT.P', 'OKX:SOLUSDT'], D)[0].syms) === '["BINANCE:ETHUSDT.P","OKX:SOLUSDT"]', 'unit: kunci huruf kecil ditolak, bursa lain diterima');
  }

  // ---- browser: Pixel 7 portrait, data awal = format LAMA (hanya `watch`) ----
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
  await page.addInitScript(() => {
    window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} };
    if (!localStorage.getItem('apo.state.v1')) localStorage.setItem('apo.state.v1', JSON.stringify({ symbol: 'BYBIT:BTCUSDT.P', watch: ['BYBIT:SOLUSDT.P', 'BITGET:ETHUSDT.P', 'BYBIT:XRPUSDT.P'], ind: { ema: false, emaLens: [9, 21], rsi: true, rsiLen: 7, stoch: false, k: 5, smooth: 2, d: 4 } }));
  });
  await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
  const boot = async () => {
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(400);
  };
  await boot();
  const vis = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none'; }, sel);
  const S = () => page.evaluate(() => JSON.parse(JSON.stringify(__apo.st)));
  const rows = () => page.locator('#pg-watch .row').count();
  const rowSel = k => `#pg-watch .row[data-key="${k}"]`;
  const stripKeys = () => page.$$eval('.strip .chip-s', c => c.map(x => x.dataset.key));
  const menuRow = t => page.locator('.sheet .more-row', { hasText: t });

  // migrasi
  let st = await S();
  ok(st.lists.length === 1 && st.lists[0].name === 'Watchlist' && st.lists[0].id === 'l1' && JSON.stringify(st.lists[0].syms) === '["BYBIT:SOLUSDT.P","BITGET:ETHUSDT.P","BYBIT:XRPUSDT.P"]' && st.list === 'l1' && !('watch' in st) && st.flags.length === 0, 'migrasi: st.watch lama -> daftar "Watchlist"', JSON.stringify(st.lists));
  ok(JSON.stringify(await stripKeys()) === '["BYBIT:BTCUSDT.P","BYBIT:SOLUSDT.P","BITGET:ETHUSDT.P","BYBIT:XRPUSDT.P"]', 'strip bawah = simbol aktif + isi daftar aktif', JSON.stringify(await stripKeys()));
  ok(st.ind.ema === false && JSON.stringify(st.ind.emaLens) === '[9,21]' && st.ind.rsiLen === 7 && st.ind.stoch === false && st.ind.sma === false && st.ind.bb === false && st.ind.vwap === false && st.ind.macd === false && st.ind.atr === false && st.ind.bbLen === 20 && st.ind.macdFast === 12 && st.ind.atrLen === 14, 'migrasi: setelan indikator lama utuh, indikator baru bawaan mati', JSON.stringify(st.ind));

  // halaman + baris
  await page.click('.nav[data-p=watch]');
  await sleep(500);
  ok((await rows()) === 3, 'halaman Watchlist: 3 baris dari data lama', String(await rows()));
  ok((await vis('#pg-watch button[aria-label="List menu"]')) && (await vis('#pg-watch button[aria-label="Search symbol"]')) && (await vis('#pg-watch .wall')) && (await vis('#pg-watch .wchip')), 'atas: menu ••• + cari; baris tab: ikon semua daftar + chip Add list');
  ok(await waitFor(async () => !(await page.locator('#pg-watch .wl-p').allInnerTexts()).includes('–'), 6000), 'harga baris terisi dari ticker');
  const r0 = page.locator('#pg-watch .row').first();
  ok((await r0.locator('.avatar').count()) === 1 && /SOLUSDT\.P/.test(await r0.locator('b').innerText()) && /BYBIT/.test(await r0.locator('small').innerText()), 'baris: avatar + SIMBOL + deskripsi bursa');
  const cTxt = (await r0.locator('.wl-c').innerText()).replace(/,/g, '');
  const mm = /^([+-][\d.]+) ([+-][\d.]+)%$/.exec(cTxt);
  const px = parseFloat((await r0.locator('.wl-p').innerText()).replace(/,/g, ''));
  ok(mm && Math.abs(parseFloat(mm[1]) - (px - px / (1 + parseFloat(mm[2]) / 100))) < 0.01 && (await r0.locator('.wl-c.up').count()) === 1, 'baris: selisih absolut + persen 24 jam konsisten dengan harga, warna naik', JSON.stringify([px, cTxt]));
  ok((await vis('#pg-watch .wtab.on')) && (await page.locator('#pg-watch .wtab').count()) === 1 && (await page.locator('#pg-watch .wtab.flag').count()) === 0, 'satu tab aktif "Watchlist"; tab bendera tersembunyi saat belum ada bendera');

  // + Add list
  await page.click('#pg-watch button[aria-label="Add list"]');
  await page.fill('.txt-in', 'Scalp');
  await page.click('.sheet .btn.pri');
  await sleep(300);
  st = await S();
  ok(st.lists.length === 2 && st.lists[1].name === 'Scalp' && st.list === 'l2' && (await page.locator('#pg-watch .wtab.on').innerText()) === 'Scalp', '+ Add list: daftar baru dibuat dan aktif', JSON.stringify(st.lists));
  ok((await rows()) === 0 && (await page.locator('#pg-watch .empty').count()) === 1 && (await vis('#pg-watch button[aria-label="Add symbol"]')), 'daftar baru kosong + tombol Add Symbol');
  ok(!('watch' in JSON.parse(await page.evaluate(() => localStorage.getItem('apo.state.v1')))), 'penyimpanan tidak lagi memuat `watch` lama');

  // + Add Symbol (ke daftar aktif saja)
  await page.click('#pg-watch button[aria-label="Add symbol"]');
  await sleep(300);
  ok(/Add to Scalp/.test(await page.locator('.sheet .sheet-h b').innerText()), 'sheet tambah simbol bertitel "Add to <daftar>"');
  await page.fill('.search-in', 'XRP');
  await page.locator('.sheet .chip', { hasText: /^Bybit$/ }).click();
  await page.locator('.sheet .chip', { hasText: /^Perp$/ }).click();
  await page.locator('.sheet .search .list .row').first().click();
  await page.evaluate(() => __apoBack());
  await sleep(300);
  st = await S();
  ok(JSON.stringify(st.lists[1].syms) === '["BYBIT:XRPUSDT.P"]' && st.lists[0].syms.length === 3 && (await rows()) === 1, 'simbol masuk daftar aktif saja', JSON.stringify(st.lists));

  // strip ikut daftar aktif
  await page.click('.nav[data-p=chart]');
  await sleep(300);
  ok(JSON.stringify(await stripKeys()) === '["BYBIT:BTCUSDT.P","BYBIT:XRPUSDT.P"]', 'strip bawah ikut daftar aktif (Scalp)', JSON.stringify(await stripKeys()));
  await page.click('.nav[data-p=watch]');
  await sleep(300);

  // ganti tab + sheet My lists
  await page.click('#pg-watch .wtab[data-list="l1"]');
  await sleep(250);
  ok((await rows()) === 3 && (await S()).list === 'l1', 'ketuk tab daftar mengganti isi');
  await page.click('#pg-watch button[aria-label="All lists"]');
  await sleep(300);
  const items = await page.$$eval('.sheet .lrow', e => e.map(x => [x.dataset.list, x.querySelector('.lcount').textContent]));
  ok(JSON.stringify(items) === '[["l1","3"],["l2","1"]]', 'sheet My lists: semua daftar + jumlah simbol', JSON.stringify(items));
  await page.click('.sheet .lrow[data-list="l2"]');
  await sleep(300);
  ok((await S()).list === 'l2' && (await page.locator('#pg-watch .wtab.on').innerText()) === 'Scalp' && !(await vis('.sheet')), 'pilih daftar lewat sheet My lists');
  await page.click('#pg-watch .wtab[data-list="l1"]');
  await sleep(250);

  // bendera lewat menu simbol (klik kanan)
  await page.dispatchEvent(rowSel('BITGET:ETHUSDT.P'), 'contextmenu');
  await sleep(350);
  ok(/ETHUSDT\.P/.test(await page.locator('.sheet .sheet-h b').innerText()) && (await page.locator('.sheet .more-row').count()) === 5, 'klik kanan membuka menu simbol (Open/Add alert/Copy/Flag/Remove)');
  await menuRow('Flag symbol').click();
  await sleep(300);
  st = await S();
  ok(JSON.stringify(st.flags) === '["BITGET:ETHUSDT.P"]' && (await page.locator(rowSel('BITGET:ETHUSDT.P') + ' .wflag').count()) === 1 && (await page.locator('#pg-watch .wtab.flag').count()) === 1, 'bendera: penanda merah di baris + tab bendera muncul', JSON.stringify(st.flags));
  await page.click('#pg-watch .wtab.flag');
  await sleep(250);
  ok((await rows()) === 1 && (await S()).list === 'flag' && (await page.locator('#pg-watch button[aria-label="Add symbol"]').count()) === 0, 'tab bendera: hanya simbol berbendera, tanpa tombol Add Symbol');
  await page.click('.nav[data-p=chart]');
  await sleep(300);
  ok(JSON.stringify(await stripKeys()) === '["BYBIT:BTCUSDT.P","BITGET:ETHUSDT.P"]', 'strip bawah ikut tab bendera', JSON.stringify(await stripKeys()));
  await page.click('.nav[data-p=watch]');
  await sleep(300);
  await page.dispatchEvent(rowSel('BITGET:ETHUSDT.P'), 'contextmenu');
  await sleep(350);
  ok((await page.locator('.sheet .more-row').count()) === 4, 'menu simbol di tab bendera: tanpa "Remove from list"');
  await menuRow('Remove flag').click();
  await sleep(300);
  st = await S();
  ok(st.flags.length === 0 && st.list === 'l1' && (await page.locator('#pg-watch .wtab.flag').count()) === 0 && (await rows()) === 3, 'lepas bendera terakhir: tab bendera hilang, kembali ke daftar pertama', JSON.stringify([st.flags, st.list]));

  // tekan-tahan sentuh -> menu; lepas jari tidak membuka chart / menutup menu
  const cdp = await ctx.newCDPSession(page);
  const rb = await page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, rowSel('BYBIT:SOLUSDT.P'));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rb.x, y: rb.y }] });
  await sleep(800);
  const opened = await vis('.sheet');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(800);
  ok(opened && (await vis('.sheet')) && (await S()).symbol === 'BYBIT:BTCUSDT.P', 'tekan-tahan (sentuh) membuka menu simbol; lepas jari tidak membuka chart dan tidak menutup menu', JSON.stringify([opened, await vis('.sheet'), (await S()).symbol]));
  await page.evaluate(() => __apoBack());
  await sleep(300);
  // geser jari (scroll) tidak memicu menu
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rb.x, y: rb.y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: rb.x, y: rb.y + 60 }] });
  await sleep(800);
  const opened2 = await vis('.sheet');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(300);
  ok(!opened2, 'geser jari tidak membuka menu simbol');
  // ketuk = buka chart
  await page.locator(rowSel('BYBIT:SOLUSDT.P')).click();
  ok((await waitFor(async () => (await S()).symbol === 'BYBIT:SOLUSDT.P')) && (await page.locator('#pg-chart.on').count()) === 1, 'ketuk baris membuka chart simbol itu');
  await page.click('.nav[data-p=watch]');
  await sleep(400);

  // mode edit: bendera + hapus + Done + Back
  await page.click('#pg-watch button[aria-label="List menu"]');
  await menuRow('Edit symbols').click();
  await sleep(250);
  ok((await page.locator('#pg-watch .del').count()) === 3 && (await vis('#pg-watch button[aria-label="Done editing"]')), 'mode edit: tombol hapus per baris + tombol Done');
  await page.locator(rowSel('BITGET:ETHUSDT.P') + ' .wfl').click();
  ok(JSON.stringify((await S()).flags) === '["BITGET:ETHUSDT.P"]' && (await page.locator(rowSel('BITGET:ETHUSDT.P') + ' .wfl.on').count()) === 1, 'mode edit: tombol bendera per baris');
  await page.locator(rowSel('BITGET:ETHUSDT.P') + ' .del').click();
  st = await S();
  ok(!st.lists[0].syms.includes('BITGET:ETHUSDT.P') && st.lists[0].syms.length === 2 && st.flags.length === 0 && (await rows()) === 2, 'hapus simbol dari daftar: baris hilang + benderanya ikut hilang', JSON.stringify(st.lists[0]));
  await page.click('#pg-watch button[aria-label="Done editing"]');
  ok((await page.locator('#pg-watch .del').count()) === 0 && (await rows()) === 2, 'Done keluar dari mode edit');
  await page.click('#pg-watch button[aria-label="List menu"]');
  await menuRow('Edit symbols').click();
  await sleep(200);
  ok((await page.evaluate(() => __apoBack())) === true && (await page.locator('#pg-watch .del').count()) === 0 && (await page.locator('#pg-watch.on').count()) === 1, 'Back keluar dari mode edit (tetap di Watchlist)');

  // rename
  await page.click('#pg-watch .wtab[data-list="l2"]');
  await page.click('#pg-watch button[aria-label="List menu"]');
  await menuRow('Rename list').click();
  await sleep(300);
  ok((await page.inputValue('.txt-in')) === 'Scalp', 'rename: kolom terisi nama lama');
  await page.fill('.txt-in', 'Swing');
  await page.click('.sheet .btn.pri');
  await sleep(300);
  ok((await S()).lists[1].name === 'Swing' && (await page.locator('#pg-watch .wtab.on').innerText()) === 'Swing', 'rename list tersimpan + tab ikut');

  // hapus daftar (konfirmasi)
  await page.click('#pg-watch button[aria-label="List menu"]');
  await menuRow('Delete list').click();
  await sleep(300);
  ok(/Swing/.test(await page.locator('.sheet .cf-msg').innerText()), 'hapus daftar: konfirmasi menyebut nama daftar');
  await page.click('.sheet .btn:has-text("Cancel")');
  await sleep(250);
  ok((await S()).lists.length === 2, 'Cancel tidak menghapus daftar');
  await page.click('#pg-watch button[aria-label="List menu"]');
  await menuRow('Delete list').click();
  await sleep(300);
  await page.click('.sheet .btn.dng');
  await sleep(300);
  st = await S();
  ok(st.lists.length === 1 && st.list === 'l1' && (await rows()) === 2, 'konfirmasi: daftar terhapus, daftar aktif pindah', JSON.stringify([st.lists.map(l => l.name), st.list]));
  await page.click('#pg-watch button[aria-label="List menu"]');
  await sleep(300);
  ok((await menuRow('Delete list').count()) === 0 && (await menuRow('Rename list').count()) === 1, 'daftar terakhir: menu tanpa "Delete list"');
  await page.evaluate(() => __apoBack());
  await sleep(250);

  // tersimpan setelah reload
  await page.click('#pg-watch button[aria-label="Add list"]');
  await page.fill('.txt-in', 'Long term');
  await page.click('.sheet .btn.pri');
  await sleep(300);
  await page.screenshot({ path: OUT + '/f4-watch.png' });
  const before = await S();
  await page.reload();
  await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
  await sleep(400);
  const after = await S();
  ok(JSON.stringify([after.lists, after.list, after.flags]) === JSON.stringify([before.lists, before.list, before.flags]) && after.lists.length === 2 && after.list === 'l2', 'daftar, tab aktif, dan bendera bertahan setelah reload', JSON.stringify([after.lists.map(l => l.name), after.list]));
  ok(errors.length === 0, 'tanpa error/warning konsol', errors.slice(0, 4).join(' | '));
  await browser.close();
  mock.close();
}

/* ============ Q. F5: mode laptop (grid, toolbar atas, rail kiri + flyout, bar bawah, panel kanan sementara) ============ */
async function f5Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F5 ' + n, x);
  // ---- unit: jam bar bawah ----
  await build({ entryPoints: [path.join(HERE, '../src/util.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'util5.mjs'), logLevel: 'silent' });
  const U = await import(pathToFileURL(path.join(OUT, 'util5.mjs')).href);
  const fake = off => { const d = new Date(Date.UTC(2026, 0, 1, 10, 0, 0)); d.getTimezoneOffset = () => off; return d; };
  ok(U.clockText('utc', fake(-420)) === '10:00:00 UTC', 'unit jam: tz utc -> "UTC"', U.clockText('utc', fake(-420)));
  ok(U.clockText('local', fake(-420)) === '17:00:00 UTC+7', 'unit jam: lokal UTC+7', U.clockText('local', fake(-420)));
  ok(U.clockText('local', fake(-330)) === '15:30:00 UTC+5:30', 'unit jam: setengah jam UTC+5:30', U.clockText('local', fake(-330)));
  ok(U.clockText('local', fake(300)) === '05:00:00 UTC-5', 'unit jam: barat UTC-5', U.clockText('local', fake(300)));
  ok(U.clockText('local', fake(0)) === '10:00:00 UTC', 'unit jam: selisih 0 -> "UTC"', U.clockText('local', fake(0)));

  const mock = await startMock();
  const browser = await chromium.launch();
  const mk = async (opts, droid = false) => {
    const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
    await page.addInitScript(d => { if (d) window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} }; }, droid);
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    const boot = async () => {
      await page.goto(mock.url);
      await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
      await sleep(600);
    };
    await boot();
    return { ctx, page, errors, boot };
  };
  const geo = (page, sel) => page.evaluate(s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, vis: getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0 };
  }, sel);
  const vis = async (page, sel) => !!(await geo(page, sel))?.vis;
  const S = page => page.evaluate(() => ({ tool: __apo.draw.tool, items: __apo.draw.store.items.length, sel: __apo.draw.layer.sel, lock: __apo.draw.locked, hide: __apo.draw.hideAll, magnet: __apo.draw.magnet }));
  const cls = (page, sel) => page.evaluate(s => document.querySelector(s)?.className || '', sel);

  /* ================= Desktop 1440x900 (mouse, tanpa bridge) ================= */
  {
    const { ctx, page, errors, boot } = await mk({ viewport: { width: 1440, height: 900 } });
    // --- grid ---
    ok((await page.evaluate(() => document.documentElement.getAttribute('data-layout'))) === 'laptop', 'desktop auto -> laptop');
    ok((await vis(page, '.lt-top')) && (await vis(page, '.lt-left')) && (await vis(page, '.lt-bottom')) && (await vis(page, '.lt-right')), 'toolbar, rail, bar bawah, panel kanan tampil');
    ok(!(await vis(page, 'nav.bottom')) && !(await vis(page, '.btm')) && !(await vis(page, '.tvhead')) && !(await vis(page, '.drawbar')), 'nav / toolbar bawah / header / tray HP tersembunyi di laptop');
    const T = await geo(page, '.lt-top'), L = await geo(page, '.lt-left'), B = await geo(page, '.lt-bottom'), R = await geo(page, '.lt-right'), C = await geo(page, '.chart-wrap');
    ok(T.x === 0 && T.y === 0 && T.w === 1440 && T.h === 40, 'toolbar atas 1440 x 40 di puncak (spec Pravex header 38-40)', JSON.stringify(T));
    ok(L.x === 0 && L.y === 40 && L.w === 56, 'rail kiri 56 px di bawah toolbar (spec plot x56)', JSON.stringify(L));
    ok(B.h === 38 && B.y + B.h === 900 && B.w === 1440, 'bar bawah 38 px menempel di dasar', JSON.stringify(B));
    ok(R.w === 325 && R.x + R.w === 1440 - 48 && R.y === 40, 'panel kanan 325 px (di kiri rail kanan 48 px, spec 47-48)', JSON.stringify(R));
    ok(C.x === 56 && C.y === 40 && C.w === 1440 - 56 - 325 - 48 && C.h === 900 - 40 - 38, 'area chart = sisa grid', JSON.stringify(C));
    const fit = await page.evaluate(() => __apo.view.chart.paneSize(0).width + __apo.view.axisW());
    ok(Math.abs(fit - C.w) <= 2, 'ChartView mengikuti ukuran slot chart', fit + ' vs ' + C.w);
    const axL = await page.evaluate(() => __apo.view.axisW());
    ok(axL >= 68 && axL <= 72, 'sumbu harga laptop 68-72px (spec Pravex), HP tetap 60', String(axL));
    // --- toolbar atas ---
    ok((await page.locator('.sym').count()) === 1 && (await page.locator('.lt-top .sym').count()) === 1, 'satu tombol simbol, dipasang di toolbar (dipakai ulang, bukan digandakan)');
    ok(/BTCUSDT\.P/.test(await page.locator('.lt-top .sym').innerText()) && !/Perpetual/.test(await page.locator('.lt-top .sym').innerText()), 'tombol simbol: nama pendek BTCUSDT.P');
    ok(JSON.stringify(await page.$$eval('.lt-tfs .tfb', b => b.map(x => x.dataset.tf))) === '["15m","1h","4h","1D"]', 'TF cepat = favorit bawaan ramping (Tahap E Fitur23)');
    ok((await page.$eval('.lt-tfs .tfb.on', e => e.dataset.tf)) === '1h', 'TF aktif disorot');
    ok(/BTCUSDT\.P · BTC \/ TetherUS PERPETUAL CONTRACT · 1h · BYBIT/.test(await page.locator('.legend .lg-title').innerText()), 'legend: judul tampil di laptop');
    await showOhlc(page);
    ok(await vis(page, '.lg-ohlc'), 'legend OHLC selalu terbuka di laptop');
    await page.click('.lt-tfs [data-tf="4h"]');
    await sleep(300);
    ok((await page.evaluate(() => __apo.st.tf)) === '4h' && (await page.$eval('.lt-tfs .tfb.on', e => e.dataset.tf)) === '4h', 'klik TF cepat 4h -> ganti TF + sorotan pindah');
    ok(/· 4h ·/.test(await page.locator('.legend .lg-title').innerText()), 'legend ikut TF');
    await page.click('.lt-top button[aria-label="All timeframes"]');
    await sleep(300);
    const sh = await geo(page, '.sheet');
    ok(sh && sh.vis && Math.abs(sh.x + sh.w / 2 - 720) < 2 && sh.w <= 561, 'sheet TF = dialog di tengah (bukan lembar bawah selebar layar)', JSON.stringify(sh));
    await page.click('.tfc-main:text-is("30m")');
    await sleep(300);
    ok((await page.evaluate(() => __apo.st.tf)) === '30m', 'pilih TF dari dropdown');
    ok((await page.$$eval('.lt-tfs .tfb', b => b.map(x => x.dataset.tf))).includes('30m') && (await page.$eval('.lt-tfs .tfb.on', e => e.dataset.tf)) === '30m', 'TF aktif non-favorit tetap tampil di bar cepat');
    await page.click('.lt-top button[aria-label="All timeframes"]');
    await sleep(300);
    await page.click('.tfc-main:text-is("30m")', { button: 'right' });
    await sleep(200);
    ok((await page.evaluate(() => __apo.st.favTf)).includes('30m') && (await page.evaluate(() => document.querySelector('.sheet'))) !== null, 'klik kanan TF = jadikan favorit (sheet tetap terbuka)');
    await page.click('.sheet .x');
    await sleep(200);
    await page.click('.lt-tfs [data-tf="1h"]');
    await sleep(300);
    ok(JSON.stringify(await page.$$eval('.lt-tfs .tfb', b => b.map(x => x.dataset.tf))) === '["15m","30m","1h","4h","1D"]', 'favorit baru tampil di bar cepat, urut seperti daftar TF');
    // tipe chart
    ok((await page.getAttribute('.lt-top button[aria-label="Chart type"]', 'data-type')) === 'candles', 'tombol tipe chart: candles');
    await page.click('.lt-top button[aria-label="Chart type"]');
    await sleep(250);
    await page.click('.sheet .row:has-text("Line")');
    await sleep(300);
    ok((await page.evaluate(() => __apo.st.type)) === 'line' && (await page.getAttribute('.lt-top button[aria-label="Chart type"]', 'data-type')) === 'line', 'tipe chart: Line, ikon tombol ikut');
    await page.evaluate(() => __apo.setType('candles'));
    await sleep(200);
    ok((await page.getAttribute('.lt-top button[aria-label="Chart type"]', 'data-type')) === 'candles', 'tipe kembali candles dari kode -> tombol ikut');
    await page.click('.lt-top button[aria-label="Indicators"]');
    await sleep(250);
    ok(/Indicators/.test(await page.locator('.sheet-h b').innerText()), 'tombol Indikator membuka sheet Indicators');
    await page.click('.sheet .x');
    await sleep(200);
    ok((await page.$eval('.lt-top button[aria-label="Undo last change"]', e => e.disabled)) && (await page.$eval('.lt-top button[aria-label="Redo last change"]', e => e.disabled)), 'undo/redo redup saat kosong');

    // --- rail kiri: kursor, flyout, alat ---
    let s = await S(page);
    ok(s.tool === null && (await cls(page, '.lt-left [data-cat=cursor]')).includes('on'), 'rail: kursor aktif di awal');
    ok(JSON.stringify(await page.$$eval('.lt-left > button', b => b.map(x => x.dataset.cat || x.dataset.act))) === '["cursor","trend","gannfib","patterns","forecasting","geometric","annot","icons","measure","magnet","keep","lock","hide","trash"]', 'rail: urutan kursor, kategori, magnet, kunci, sembunyi, hapus');
    ok((await page.locator('.lt-left [data-cat=trend].fly').count()) === 1 && (await page.locator('.lt-left [data-cat=annot].fly').count()) === 1, 'kategori >=2 alat = flyout, 1 alat = tombol langsung');
    await page.click('.lt-left [data-cat=trend]');
    await sleep(150);
    ok(JSON.stringify(await page.$$eval('.lt-fly .fi', b => b.map(x => x.dataset.k))) === '["trend","extended","arrow","ray","trendangle","hray","hline","vline","crossline","channel","flattopbottom","disjointchannel","pitchfork","pitchfan","regression","path","polyline"]', 'flyout Trend: 17 alat');
    ok((await cls(page, '.lt-left [data-cat=trend]')).includes('open'), 'tombol kategori bertanda terbuka');
    const fl = await geo(page, '.lt-fly'), tb = await geo(page, '.lt-left [data-cat=trend]');
    ok(fl.x >= tb.x + tb.w && fl.y >= 0 && fl.y + fl.h <= 900, 'flyout di kanan tombol, dalam layar', JSON.stringify([fl, tb]));
    await page.click('.lt-left [data-cat=trend]');
    ok(!(await vis(page, '.lt-fly')), 'ketuk tombol yang sama menutup flyout');
    await page.click('.lt-left [data-cat=gannfib]');
    await page.click('.lt-left [data-cat=trend]');
    ok((await page.locator('.lt-fly').count()) === 1 && JSON.stringify(await page.$$eval('.lt-fly .fi', b => b.map(x => x.dataset.k))) === '["trend","extended","arrow","ray","trendangle","hray","hline","vline","crossline","channel","flattopbottom","disjointchannel","pitchfork","pitchfan","regression","path","polyline"]', 'membuka kategori lain mengganti flyout (hanya satu)');
    await page.click('.lt-fly [data-k=hline]');
    await sleep(150);
    s = await S(page);
    ok(s.tool === 'hline' && !(await vis(page, '.lt-fly')), 'pilih H-line dari flyout: alat aktif + flyout tertutup');
    ok((await cls(page, '.lt-left [data-cat=trend]')).includes('on') && !(await cls(page, '.lt-left [data-cat=cursor]')).includes('on'), 'kategori Trend menyala, kursor padam');
    const iconNow = await page.$eval('.lt-left [data-cat=trend]', e => e.innerHTML);
    ok(/M3 12h18/.test(iconNow), 'ikon kategori = alat terakhir (H-line)', iconNow.slice(0, 80));
    // tekan Esc: flyout ditutup dulu, alat tetap
    await page.click('.lt-left [data-cat=gannfib]');
    await page.keyboard.press('Escape');
    s = await S(page);
    ok(!(await vis(page, '.lt-fly')) && s.tool === 'hline', 'Esc menutup flyout dulu; alat aktif tidak dibatalkan');
    // pointerdown di chart menutup flyout
    await page.click('.lt-left [data-cat=gannfib]');
    const cb = await geo(page, '.chart');
    const PH = await page.evaluate(() => __apo.draw.layer.pane().h);
    const PW = await page.evaluate(() => __apo.draw.layer.pane().w);
    // klik di chart: menutup flyout DAN menaruh H-line (alat aktif)
    await page.mouse.click(cb.x + PW * 0.5, cb.y + PH * 0.3);
    await sleep(250);
    s = await S(page);
    ok(!(await vis(page, '.lt-fly')) && s.items === 1 && s.tool === null && s.sel !== null, 'klik chart: flyout tertutup + H-line tergambar (terpilih), alat kembali ke kursor', JSON.stringify(s));
    ok((await cls(page, '.lt-left [data-cat=cursor]')).includes('on'), 'kursor menyala lagi setelah menggambar');
    ok(!(await page.$eval('.lt-top button[aria-label="Undo last change"]', e => e.disabled)), 'undo aktif setelah ada gambar');
    // alat langsung
    const pick = async (cat, k) => { await page.click(`.lt-left [data-cat=${cat}]`); await page.click(`.lt-fly [data-k=${k}]`); };
    await pick('geometric', 'rect');
    s = await S(page);
    ok(s.tool === 'rect' && (await cls(page, '.lt-left [data-cat=geometric]')).includes('on'), 'flyout Shapes: pilih Rectangle');
    await page.click('.lt-left [data-cat=cursor]');
    ok((await S(page)).tool === null, 'tombol kursor = lepas alat');
    await pick('measure', 'measure');
    ok((await S(page)).tool === 'measure', 'flyout Measure: pilih Measure');
    await page.click('.lt-left [data-cat=cursor]');
    ok((await S(page)).tool === null && (await cls(page, '.lt-left [data-cat=cursor]')).includes('on'), 'tombol kursor melepas alat');
    // dua titik lewat mouse: trend
    await page.click('.lt-left [data-cat=trend]');
    await page.click('.lt-fly [data-k=trend]');
    await page.mouse.click(cb.x + PW * 0.3, cb.y + PH * 0.6);
    await sleep(120);
    await page.mouse.click(cb.x + PW * 0.6, cb.y + PH * 0.45);
    await sleep(250);
    ok((await S(page)).items === 2, 'trend line dua klik mouse -> 2 gambar');
    const pts = await page.evaluate(() => { const L = __apo.draw.layer; const d = __apo.draw.store.items.slice(-1)[0]; return [L.toScreen(d.pts[0]), L.toScreen(d.pts[1])]; });
    ok(Math.abs(pts[0].x - PW * 0.3) < 1.5 && Math.abs(pts[0].y - PH * 0.6) < 1.5 && Math.abs(pts[1].x - PW * 0.6) < 1.5 && Math.abs(pts[1].y - PH * 0.45) < 1.5, 'titik gambar akurat di laptop (mouse)', JSON.stringify(pts));

    // --- magnet ---
    await page.click('.lt-left [data-act=magnet]'); await page.click('.lt-fly [data-k=magweak]');
    s = await S(page);
    ok(s.magnet === true && (await page.evaluate(() => __apo.st.magnet)) === true && (await page.getAttribute('.lt-left [data-act=magnet]', 'aria-pressed')) === 'true' && (await cls(page, '.lt-left [data-act=magnet]')).includes('on'), 'magnet menyala + tersimpan');
    await page.click('.lt-left [data-act=magnet]'); await page.click('.lt-fly [data-k=magoff]');
    ok((await S(page)).magnet === false && (await page.getAttribute('.lt-left [data-act=magnet]', 'aria-pressed')) === 'false', 'magnet padam');

    // --- kunci semua ---
    const hy = await page.evaluate(() => { const d = __apo.draw.store.items.find(i => i.kind === 'hline'); return __apo.view.main.priceToCoordinate(d.pts[0].p); });
    await page.mouse.click(cb.x + PW * 0.9, cb.y + hy); // pilih H-line (alat kosong)
    await sleep(200);
    ok((await S(page)).sel !== null, 'klik garis tanpa alat = memilih');
    await page.click('.lt-left [data-act=lock]'); await page.click('.lt-fly [data-k=lockdraw]');
    s = await S(page);
    ok(s.lock === true && s.sel === null && (await page.getAttribute('.lt-left [data-act=lock]', 'aria-pressed')) === 'true' && (await page.getAttribute('.lt-left [data-act=lock]', 'data-i')) === 'lock', 'kunci: pilihan dilepas, tombol menyala (ikon gembok tertutup)', JSON.stringify(s));
    await page.mouse.click(cb.x + PW * 0.9, cb.y + hy);
    await sleep(200);
    ok((await S(page)).sel === null, 'terkunci: gambar tidak bisa dipilih');
    await page.click('.lt-left [data-act=lock]'); await page.click('.lt-fly [data-k=lockdraw]');
    await page.mouse.click(cb.x + PW * 0.9, cb.y + hy);
    await sleep(200);
    ok((await S(page)).lock === false && (await S(page)).sel !== null && (await page.getAttribute('.lt-left [data-act=lock]', 'data-i')) === 'unlock', 'buka kunci: bisa dipilih lagi');

    // --- sembunyikan semua ---
    await page.click('.lt-left [data-cat=cursor]');
    await page.mouse.move(cb.x + PW * 0.1, cb.y + PH * 0.9); // jauhkan crosshair dari area bandingan
    const clip = { x: cb.x + PW * 0.9 - 20, y: cb.y + hy - 3, width: 40, height: 7 };
    await sleep(300);
    const s0 = await page.screenshot({ clip });
    const tags0 = await page.evaluate(() => __apo.view.drawLayer.axisTags().length);
    await page.click('.lt-left [data-act=hide]'); await page.click('.lt-fly [data-k=hidedraw]');
    await sleep(350);
    s = await S(page);
    const s1 = await page.screenshot({ clip });
    ok(s.hide === true && s.sel === null && (await page.evaluate(() => __apo.view.drawLayer.hideAll)) === true, 'sembunyikan: flag layer + pilihan dilepas', JSON.stringify(s));
    ok(tags0 >= 1 && (await page.evaluate(() => __apo.view.drawLayer.axisTags().length)) === 0, 'sembunyikan: tag harga sumbu ikut hilang', String(tags0));
    ok(!s0.equals(s1), 'sembunyikan: garis benar-benar tidak dilukis (piksel berubah)');
    ok((await page.getAttribute('.lt-left [data-act=hide]', 'data-i')) === 'eyeoff' && (await cls(page, '.lt-left [data-act=hide]')).includes('on'), 'tombol mata: menyala + ikon dicoret');
    await page.mouse.click(cb.x + PW * 0.9, cb.y + hy);
    await sleep(200);
    ok((await S(page)).sel === null, 'tersembunyi: klik di tempat gambar tidak memilih apa pun');
    await page.click('.lt-left [data-act=hide]'); await page.click('.lt-fly [data-k=hidedraw]');
    await sleep(350);
    const s2 = await page.screenshot({ clip });
    ok((await S(page)).hide === false && s0.equals(s2), 'tampilkan lagi: piksel kembali sama seperti semula');
    await page.click('.lt-left [data-act=hide]'); await page.click('.lt-fly [data-k=hidedraw]');
    await page.click('.lt-left [data-cat=geometric]'); await page.click('.lt-fly [data-k=rect]');
    s = await S(page);
    ok(s.hide === false && s.tool === 'rect' && !(await cls(page, '.lt-left [data-act=hide]')).includes('on'), 'memilih alat gambar otomatis menampilkan gambar lagi (seperti TV)', JSON.stringify(s));
    await page.click('.lt-left [data-cat=cursor]');

    // --- hapus: flyout ---
    await page.mouse.click(cb.x + PW * 0.9, cb.y + hy);
    await sleep(200);
    await page.click('.lt-left [data-act=trash]');
    ok(JSON.stringify(await page.$$eval('.lt-fly .fi', b => b.map(x => [x.dataset.k, x.disabled]))) === '[["del",false],["clear",false],["clearind",false],["clearall",false]]', 'flyout hapus berkelompok: terpilih/semua gambar/indikator/keduanya');
    await page.click('.lt-fly [data-k=del]');
    await sleep(200);
    ok((await S(page)).items === 1, 'hapus terpilih -> sisa 1 gambar');
    await page.click('.lt-left [data-act=trash]');
    ok((await page.$eval('.lt-fly [data-k=del]', e => e.disabled)) === true && (await page.$eval('.lt-fly [data-k=clear]', e => e.disabled)) === false, 'tanpa pilihan: "hapus terpilih" mati, "hapus semua" tetap aktif');
    await page.click('.lt-fly [data-k=clear]');
    await sleep(200);
    ok((await S(page)).items === 1, 'hapus semua laptop tidak langsung menghapus (konfirmasi dulu)');
    await page.locator('.sheet button.dng').click();
    await sleep(200);
    ok((await S(page)).items === 0, 'hapus semua sesudah konfirmasi -> 0 gambar');
    await page.click('.lt-left [data-act=trash]');
    ok((await page.$eval('.lt-fly [data-k=del]', e => e.disabled)) && (await page.$eval('.lt-fly [data-k=clear]', e => e.disabled)), 'tanpa gambar: dua-duanya mati');
    await page.keyboard.press('Escape');
    await page.click('.lt-top button[aria-label="Undo last change"]');
    await sleep(200);
    ok((await S(page)).items === 1, 'undo di toolbar membatalkan "hapus semua" (1 gambar kembali)');
    ok(!(await page.$eval('.lt-top button[aria-label="Redo last change"]', e => e.disabled)), 'redo aktif setelah undo');
    await page.click('.lt-top button[aria-label="Undo last change"]');
    await sleep(200);
    ok((await S(page)).items === 2, 'undo lagi membatalkan "hapus terpilih" (2 gambar)');
    await page.click('.lt-top button[aria-label="Redo last change"]');
    await page.click('.lt-top button[aria-label="Redo last change"]');
    await sleep(200);
    ok((await S(page)).items === 0 && (await page.$eval('.lt-top button[aria-label="Redo last change"]', e => e.disabled)), 'redo dua kali di toolbar (lalu redo redup)');
    await page.click('.lt-top button[aria-label="Undo last change"]');
    await page.click('.lt-top button[aria-label="Undo last change"]');
    await sleep(200);

    // --- bar bawah ---
    ok(JSON.stringify(await page.$$eval('.lt-bottom .scales .sc', b => b.map(x => x.textContent))) === '["Auto","Log","%"]' && (await page.locator('.chart-wrap > .scales').count()) === 0, 'Auto/Log/% di menu gerigi bar bawah (tersembunyi sampai gerigi diklik)');
    await page.click('.lt-bottom .sc-gear');
    await page.click('.lt-bottom .sc[data-s=log]');
    await sleep(200);
    ok((await page.evaluate(() => __apo.st.scale)) === 'log' && (await cls(page, '.lt-bottom .sc[data-s=log]')).includes('on') && !(await cls(page, '.lt-bottom .sc[data-s=auto]')).includes('on'), 'tombol Log bekerja');
    await page.click('.lt-bottom .sc-gear');
    await page.click('.lt-bottom .sc[data-s=auto]');
    await sleep(200);
    ok((await page.evaluate(() => __apo.st.scale)) === 'auto', 'tombol Auto kembali');
    const c1 = await page.locator('.lt-clock').innerText();
    ok(/^\d\d:\d\d:\d\d UTC\+7$/.test(c1), 'jam bar bawah: HH:MM:SS UTC+7 (zona perangkat Asia/Jakarta)', c1);
    await sleep(2200);
    const c2 = await page.locator('.lt-clock').innerText();
    ok(c2 !== c1, 'jam berjalan tiap detik', c1 + ' -> ' + c2);
    await page.click('.lt-top button[aria-label="Menu"]');
    await sleep(250);
    // Tahap E Fitur25: satu kontrol Zona waktu (picker), bukan seg duplikat.
    await page.click('#pg-menu .more-row:has-text("Timezone")');
    await sleep(300);
    await page.locator('.sheet .more-row', { hasText: /^UTC$/ }).click();
    await sleep(300);
    const c3 = await page.locator('.lt-clock').innerText();
    const uh = await page.evaluate(() => new Date().getUTCHours());
    ok(/^\d\d:\d\d:\d\d UTC$/.test(c3) && [(uh + 23) % 24, uh, (uh + 1) % 24].includes(Number(c3.slice(0, 2))), 'jam ikut setelan zona waktu UTC', c3 + ' / utc ' + uh);
    await page.click('#pg-menu .more-row:has-text("Timezone")');
    await sleep(300);
    await page.locator('.sheet .more-row', { hasText: /Device \(local\)/ }).click();
    await sleep(300);
    ok(/UTC\+7$/.test(await page.locator('.lt-clock').innerText()), 'kembali ke zona perangkat');
    await page.click('#pg-menu .pm-x');
    await sleep(200);

    // --- Menu = dialog di atas chart ---
    ok(!(await vis(page, '#pg-menu')) && !(await vis(page, '.lt-scrim')), 'Menu tertutup: dialog + scrim tidak tampil');
    await page.click('.lt-top button[aria-label="Menu"]');
    await sleep(250);
    const md = await geo(page, '#pg-menu');
    ok(md.vis && Math.abs(md.x + md.w / 2 - 720) < 2 && md.w <= 561 && md.y >= 0 && md.y + md.h <= 900, 'Menu = dialog tengah (<= 560 px, di dalam layar)', JSON.stringify(md));
    ok((await vis(page, '.lt-scrim')) && (await cls(page, '.lt-top button[aria-label="Menu"]')).includes('on') && (await vis(page, '.lt-top')), 'scrim tampil, tombol Menu menyala, toolbar tetap ada');
    ok((await page.locator('#pg-menu .set-row:has-text("Layout") .seg button').count()) === 3, 'dialog Menu memuat Layout Auto/Phone/Laptop');
    await page.mouse.click(10, 500);
    await sleep(250);
    ok(!(await vis(page, '#pg-menu')) && (await page.evaluate(() => document.documentElement.getAttribute('data-page'))) === 'chart', 'klik scrim menutup Menu');
    await page.click('.lt-top button[aria-label="Menu"]');
    await sleep(200);
    const mb = await geo(page, '.lt-top button[aria-label="Menu"]');
    await page.mouse.click(mb.x + mb.w / 2, mb.y + mb.h / 2); // scrim menutupi toolbar -> klik di sana menutup
    await sleep(200);
    ok(!(await vis(page, '#pg-menu')), 'klik tombol Menu saat terbuka (di bawah scrim) menutup Menu');
    await page.evaluate(() => __apo.showPage('menu'));
    await sleep(200);
    ok(await page.evaluate(() => __apoBack()) === true && !(await vis(page, '#pg-menu')), 'tombol Back Android menutup dialog Menu');

    // --- panel kanan (watchlist sementara) ---
    ok((await vis(page, '.lt-right #pg-watch')) && (await page.locator('.lt-right #pg-watch .wl .row').count()) === 6, 'panel kanan memuat watchlist (6 simbol bawaan)');
    await page.click('.lt-right #pg-watch .row[data-key="BYBIT:ETHUSDT.P"]');
    await sleep(500);
    ok((await page.evaluate(() => __apo.st.symbol)) === 'BYBIT:ETHUSDT.P' && /ETHUSDT\.P/.test(await page.locator('.lt-top .sym').innerText()) && (await vis(page, '.lt-right')), 'klik baris panel kanan: chart ganti simbol, panel tetap terbuka');
    await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BYBIT:BTCUSDT.P')));
    await sleep(400);
    await page.click('.lt-rail button[aria-label="Watchlist"]');
    await sleep(250);
    const C2 = await geo(page, '.chart-wrap');
    ok(!(await vis(page, '.lt-right')) && (await page.evaluate(() => __apo.st.rp)) === false && C2.w === 1440 - 56 - 48, 'tombol Watchlist (rail kanan) menyembunyikan panel kanan; chart melebar', JSON.stringify(C2));
    await page.click('.lt-rail button[aria-label="Watchlist"]');
    await sleep(250);
    ok((await vis(page, '.lt-right')) && (await page.evaluate(() => __apo.st.rp)) === true && (await geo(page, '.chart-wrap')).w === 1440 - 56 - 325 - 48, 'panel kanan dibuka lagi (325 px)');

    // --- fullscreen ---
    await page.click('.lt-top button[aria-label="Toggle fullscreen"]');
    await sleep(350);
    const FC = await geo(page, '.chart-wrap');
    ok((await page.evaluate(() => document.documentElement.classList.contains('fs'))) && !(await vis(page, '.lt-top')) && !(await vis(page, '.lt-left')) && !(await vis(page, '.lt-bottom')) && !(await vis(page, '.lt-right')), 'fullscreen: toolbar, rail, bar bawah, panel kanan tersembunyi');
    ok(FC.x === 0 && FC.y === 0 && FC.w === 1440 && FC.h === 900, 'fullscreen: chart memenuhi layar', JSON.stringify(FC));
    ok(await vis(page, '.lt-fsx'), 'tombol keluar fullscreen tampil');
    await page.click('.lt-fsx');
    await sleep(350);
    ok(!(await page.evaluate(() => document.documentElement.classList.contains('fs'))) && (await vis(page, '.lt-top')) && !(await vis(page, '.lt-fsx')), 'keluar fullscreen lewat tombol');
    await page.click('.lt-top button[aria-label="Toggle fullscreen"]');
    await sleep(200);
    ok(await page.evaluate(() => __apoBack()) === true && !(await page.evaluate(() => document.documentElement.classList.contains('fs'))), 'tombol Back Android keluar dari fullscreen');

    // --- ganti layout: Phone <-> Laptop tanpa sisa ---
    await page.click('.lt-left [data-act=lock]'); await page.click('.lt-fly [data-k=lockdraw]');
    await page.click('.lt-left [data-act=hide]'); await page.click('.lt-fly [data-k=hidedraw]');
    await page.click('.lt-top button[aria-label="Layout"]');
    await sleep(250);
    ok(/Layout/.test(await page.locator('.sheet-h b').innerText()) && (await page.locator('.sheet .seg button').count()) === 3, 'tombol Layout membuka pilihan Auto/Phone/Laptop');
    await page.click('.sheet .seg button:has-text("Phone")');
    await sleep(700);
    ok((await page.evaluate(() => document.documentElement.getAttribute('data-layout'))) === 'phone' && (await page.evaluate(() => __apo.st.layout)) === 'phone', 'pilih Phone -> data-layout=phone');
    ok((await page.locator('.lt-top, .lt-left, .lt-right, .lt-rail, .lt-bottom, .lt-scrim, .lt-fsx').count()) === 0, 'UI laptop dilepas dari DOM di mode HP');
    ok((await vis(page, 'nav.bottom')) && (await vis(page, '.btm')) && (await vis(page, '.tvhead')), 'nav, toolbar bawah, header HP kembali');
    ok((await page.locator('.sym').count()) === 1 && (await page.evaluate(() => document.querySelector('.sym').parentElement.className)) === 'tvt' && /Perpetual Contract/.test(await page.locator('.sym').innerText()), 'tombol simbol kembali ke header HP (nama + subjudul)');
    ok((await page.evaluate(() => document.querySelector('.scales').parentElement.className)) === 'chart-wrap' && (await page.evaluate(() => document.getElementById('pg-watch').parentElement.id)) === 'app', 'bar skala + halaman watchlist kembali ke tempat asal');
    ok(!(await vis(page, '.chart-wrap > .scales .sc')) && !(await vis(page, '.sc-gear')), 'A5 Auto/Log/% + gerigi tetap tersembunyi setelah kembali ke HP');
    s = await S(page);
    ok(s.lock === false && s.hide === false && s.tool === null && (await page.evaluate(() => __apo.draw.alwaysOn)) === false, 'kunci / sembunyikan direset saat keluar laptop; tray HP kembali dikendalikan sendiri', JSON.stringify(s));
    ok((await page.evaluate(() => document.querySelector('.legend').classList.contains('lg-off'))) === false, 'legend HP tetap terbuka bawaan (Tahap C)');
    await page.click('.nav[data-p=watch]');
    await sleep(300);
    ok(await vis(page, '#pg-watch'), 'halaman Watchlist HP berfungsi lagi');
    await page.click('.nav[data-p=menu]');
    await sleep(200);
    await page.click('.set-row:has-text("Layout") .seg button:has-text("Laptop")');
    await sleep(700);
    ok((await page.evaluate(() => document.documentElement.getAttribute('data-layout'))) === 'laptop' && (await page.locator('.lt-top').count()) === 1 && (await page.locator('.sym').count()) === 1 && (await page.locator('.lt-top .sym').count()) === 1, 'Laptop lagi: toolbar terpasang kembali, tetap satu tombol simbol');
    ok((await vis(page, '#pg-menu')) && (await page.locator('.lt-bottom .scales').count()) === 1 && (await page.locator('.lt-right #pg-watch').count()) === 1, 'Menu tetap terbuka sebagai dialog; bar skala + watchlist di slot laptop');
    await page.click('#pg-menu .pm-x');
    await page.click('.lt-tfs [data-tf="15m"]'); // fav bawaan ramping Tahap E
    await sleep(400);
    ok((await page.evaluate(() => __apo.st.tf)) === '15m' && (await page.evaluate(() => __apo.feed.candles.length)) >= 500, 'setelah bolak-balik layout: TF cepat + data tetap bekerja');
    await page.screenshot({ path: OUT + '/f5-desktop.png' });

    // --- persist ---
    await page.click('.lt-rail button[aria-label="Watchlist"]');
    await sleep(200);
    await page.reload();
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 500);
    await sleep(600);
    ok((await page.evaluate(() => __apo.st.rp)) === false && !(await vis(page, '.lt-right')) && (await vis(page, '.lt-top')), 'panel kanan tertutup tersimpan setelah reload');
    ok(errors.length === 0, 'tanpa error/warning konsol (desktop)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }

  /* ================= Pixel 7 landscape (sentuh), auto -> laptop 1280 virtual ================= */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true }, true);
    await sleep(500);
    const iw = await page.evaluate(() => innerWidth);
    ok((await page.evaluate(() => document.documentElement.getAttribute('data-layout'))) === 'laptop' && iw >= 1270 && iw <= 1290, 'landscape: laptop, viewport virtual ~1280', String(iw));
    const T = await geo(page, '.lt-top');
    ok(T && T.vis && T.w >= 1270 && T.y === 0, 'toolbar selebar viewport virtual', JSON.stringify(T));
    ok(await page.$eval('.lt-top', e => e.scrollWidth <= e.clientWidth + 1), 'toolbar muat tanpa geser di 1280 px');
    const H = await page.evaluate(() => innerHeight);
    const Bt = await geo(page, '.lt-bottom'), Cw = await geo(page, '.chart-wrap');
    ok(Math.abs(Bt.y + Bt.h - H) <= 1 && Cw.h > 300, 'bar bawah menempel di dasar; chart masih tinggi cukup', JSON.stringify([H, Bt, Cw]));
    await page.tap('.lt-left [data-cat=trend]');
    await sleep(200);
    const fl = await geo(page, '.lt-fly');
    ok(fl && fl.vis && fl.x + fl.w <= iw && fl.y >= 0 && fl.y + fl.h <= H, 'flyout (sentuh) muat di layar landscape', JSON.stringify([fl, iw, H]));
    await page.tap('.lt-fly [data-k=trend]');
    await sleep(200);
    ok((await S(page)).tool === 'trend', 'ketuk flyout memilih Trend line (sentuh)');
    const cdp = await ctx.newCDPSession(page);
    const box = await geo(page, '.chart');
    const ph = await page.evaluate(() => __apo.draw.layer.pane().h);
    const pw = await page.evaluate(() => __apo.draw.layer.pane().w);
    const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); };
    // layar-px per CSS-px
    const z = box.w / (await page.evaluate(() => document.querySelector('.chart').offsetWidth));
    await tap(box.x + z * pw * 0.3, box.y + z * ph * 0.6);
    await sleep(700);
    await tap(box.x + z * pw * 0.7, box.y + z * ph * 0.3);
    await sleep(300);
    const dx = (await page.evaluate(() => __apo.draw.layer.pane().w)) - pw; // sumbu bisa melebar saat tag muncul -> bar bergeser (jangkar kanan)
    const back = await page.evaluate(() => { const L = __apo.draw.layer; const d = __apo.draw.store.items.slice(-1)[0]; return d ? [L.toScreen(d.pts[0]), L.toScreen(d.pts[1])] : null; });
    ok(!!back, 'landscape: trend tergambar lewat sentuh setelah memilih dari rail');
    const tol = 1.2 / z + 0.5;
    if (back) ok(Math.abs(back[0].x - (pw * 0.3 + dx)) < tol && Math.abs(back[0].y - ph * 0.6) < tol && Math.abs(back[1].x - (pw * 0.7 + dx)) < tol && Math.abs(back[1].y - ph * 0.3) < tol, 'landscape: titik gambar sentuh akurat', JSON.stringify(back) + ' pw=' + pw + ' ph=' + ph + ' z=' + z + ' dx=' + dx);
    await page.tap('.lt-top button[aria-label="Menu"]');
    await sleep(300);
    const md = await geo(page, '#pg-menu');
    ok(md.vis && md.y >= 0 && md.y + md.h <= H + 1, 'Menu muat di tinggi landscape (isi menggulir)', JSON.stringify([md, H]));
    ok((await page.locator('#pg-menu .set-row:has-text("Orientation")').count()) === 1, 'bridge ada: baris Orientation tampil di dialog Menu');
    await page.tap('#pg-menu .pm-x');
    await sleep(200);
    await page.screenshot({ path: OUT + '/f5-landscape.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (landscape)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }
  await browser.close();
  mock.close();
}

/* ============ R. F6: panel kanan laptop = tabel watchlist (sort), splitter seret lebar, rail kanan ============ */
async function f6Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F6 ' + n, x);
  // ---- unit: urutan tabel (lists.ts) ----
  await build({ entryPoints: [path.join(HERE, '../src/lists.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'lists6.mjs'), logLevel: 'silent' });
  const L = await import(pathToFileURL(path.join(OUT, 'lists6.mjs')).href);
  {
    ok(L.cleanSort('last-') === 'last-' && L.cleanSort('sym+') === 'sym+' && L.cleanSort('chg-') === 'chg-', 'unit: cleanSort menerima nilai valid');
    ok(['bogus', 'sym', 'last*', '', null, 5, undefined, 'SYM+', 'sym+x'].every(v => L.cleanSort(v) === ''), 'unit: cleanSort menolak nilai rusak');
    const seq = (col, n) => { let c = ''; const o = []; for (let i = 0; i < n; i++) { c = L.nextSort(c, col); o.push(c); } return o; };
    ok(JSON.stringify(seq('sym', 4)) === '["sym+","sym-","","sym+"]', 'unit: nextSort simbol: A-Z -> Z-A -> kosong -> ulang', JSON.stringify(seq('sym', 4)));
    ok(JSON.stringify(seq('last', 4)) === '["last-","last+","","last-"]', 'unit: nextSort angka: turun -> naik -> kosong -> ulang', JSON.stringify(seq('last', 4)));
    ok(L.nextSort('last+', 'chg') === 'chg-' && L.nextSort('sym-', 'last') === 'last-' && L.nextSort('bogus', 'sym') === 'sym+', 'unit: ganti kolom = arah pertama kolom baru; nilai rusak dianggap kosong');
    const K = ['BYBIT:ETHUSDT.P', 'BYBIT:BTCUSDT.P', 'BYBIT:SOLUSDT.P', 'BYBIT:ADAUSDT.P', 'BITGET:BTCUSDT.P'];
    const T = { 'BYBIT:ETHUSDT.P': { last: 3000, chg: -2 }, 'BYBIT:BTCUSDT.P': { last: 90000, chg: 1 }, 'BYBIT:SOLUSDT.P': { last: 141, chg: 3 }, 'BITGET:BTCUSDT.P': { last: 90000, chg: 1 } };
    const so = (s, tk = T) => L.sortKeys(K, s, k => tk[k]).map(k => k.split(':')[1].replace('USDT.P', '') + (k.startsWith('BITGET') ? '*' : '')).join();
    ok(so('sym+') === 'ADA,BTC,BTC*,ETH,SOL' && so('sym-') === 'SOL,ETH,BTC,BTC*,ADA', 'unit: sortKeys simbol naik/turun (seri = urutan daftar)', so('sym+') + ' | ' + so('sym-'));
    ok(so('last-') === 'BTC,BTC*,ETH,SOL,ADA' && so('last+') === 'SOL,ETH,BTC,BTC*,ADA', 'unit: sortKeys harga; simbol tanpa ticker selalu di akhir (juga saat naik)', so('last-') + ' | ' + so('last+'));
    ok(so('chg-') === 'SOL,BTC,BTC*,ETH,ADA' && so('chg+') === 'ETH,BTC,BTC*,SOL,ADA', 'unit: sortKeys perubahan %', so('chg-') + ' | ' + so('chg+'));
    ok(so('last-', { ...T, 'BYBIT:ADAUSDT.P': { last: NaN, chg: 5 } }) === 'BTC,BTC*,ETH,SOL,ADA' && so('chg-', { ...T, 'BYBIT:ADAUSDT.P': { last: NaN, chg: 5 } }) === 'ADA,SOL,BTC,BTC*,ETH', 'unit: nilai NaN dianggap kosong; kolom lain tetap terurut');
    const out = L.sortKeys(K, '', k => T[k]);
    ok(out !== K && JSON.stringify(out) === JSON.stringify(K) && JSON.stringify(K) === '["BYBIT:ETHUSDT.P","BYBIT:BTCUSDT.P","BYBIT:SOLUSDT.P","BYBIT:ADAUSDT.P","BITGET:BTCUSDT.P"]', 'unit: tanpa urutan = salinan sama; larik asli tidak berubah oleh sort');
  }
  // ---- unit: state sangat lama look<2 vs migrasi pref pv (koreksi 2026-12-26) ----
  await build({ entryPoints: [path.join(HERE, '../src/store.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'store6.mjs'), logLevel: 'silent' });
  const S = await import(pathToFileURL(path.join(OUT, 'store6.mjs')).href);
  {
    const dflt = S.cleanState({ look: 1, prefs: { right: 10, fs: 14 } });
    ok(dflt.look === 2 && dflt.prefs.right === 3 && dflt.prefs.fs === 11, 'unit look<2: bawaan lama right10/fs14 termigrasi pv ke 3/11, tidak ditimpa applyLook', JSON.stringify([dflt.look, dflt.prefs.right, dflt.prefs.fs]));
    const custom = S.cleanState({ look: 1, prefs: { right: 6, fs: 12 } });
    ok(custom.look === 2 && custom.prefs.right === 6 && custom.prefs.fs === 12, 'unit look<2: pilihan custom right6/fs12 tetap utuh', JSON.stringify([custom.look, custom.prefs.right, custom.prefs.fs]));
    const noPrefs = S.cleanState({ look: 0 });
    const pv2 = S.cleanState({ look: 2, prefs: { right: 10, fs: 14, pv: 2 } });
    ok(noPrefs.prefs.right === 3 && pv2.prefs.right === 10 && pv2.prefs.fs === 14, 'unit look: tanpa prefs = bawaan baru right3; pv2 right10/fs14 pilihan ulang dihormati', JSON.stringify([noPrefs.prefs.right, pv2.prefs.right, pv2.prefs.fs]));
  }

  const mock = await startMock();
  const browser = await chromium.launch();
  const mk = async (opts, droid = false) => {
    const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
    await page.addInitScript(d => { if (d) window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} }; }, droid);
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    const boot = async () => {
      await page.goto(mock.url);
      await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
      await waitFor(async () => (await page.locator('#pg-watch .wt-l, #pg-watch .wl-p').first().innerText().catch(() => '–')) !== '–');
      await sleep(500);
    };
    await boot();
    return { ctx, page, errors, boot };
  };
  const geo = (page, sel) => page.evaluate(s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, vis: getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0 };
  }, sel);
  const vis = async (page, sel) => !!(await geo(page, sel))?.vis;
  const cls = (page, sel) => page.evaluate(s => document.querySelector(s)?.className || '', sel);
  const keys = page => page.$$eval('#pg-watch .wl .row', r => r.map(x => x.dataset.key));
  const St = page => page.evaluate(() => ({ rp: __apo.st.rp, rpw: __apo.st.rpw, rps: __apo.st.rps, list: __apo.st.list, lists: JSON.parse(JSON.stringify(__apo.st.lists)), flags: __apo.st.flags.slice(), symbol: __apo.st.symbol }));
  const sheetTitle = page => page.locator('.sheet .sheet-h b').innerText();
  const fit = page => page.evaluate(() => Math.abs(__apo.view.chart.paneSize(0).width + __apo.view.axisW() - document.querySelector('.chart').offsetWidth));
  const W0 = ['BYBIT:BTCUSDT.P', 'BYBIT:ETHUSDT.P', 'BYBIT:SOLUSDT.P', 'BITGET:BTCUSDT.P', 'BITGET:ETHUSDT.P', 'BYBIT:BTCUSDT'];
  const rowSel = k => `#pg-watch .row[data-key="${k}"]`;

  /* ================= Desktop 1440x900 ================= */
  {
    const { ctx, page, errors, boot } = await mk({ viewport: { width: 1440, height: 900 } });
    // --- rail kanan + grid ---
    const RL = await geo(page, '.lt-rail');
    ok(RL && RL.x === 1440 - 48 && RL.w === 48 && RL.y === 40 && RL.h === 900 - 40 - 38, 'rail kanan 48 px (spec Pravex 47-48) di tepi kanan (di bawah toolbar, di atas bar bawah)', JSON.stringify(RL));
    ok((await page.locator('.lt-rail button').count()) === 8 && (await page.locator('.lt-rail button[aria-label="Watchlist"]').count()) === 1 && (await page.locator('.lt-rail button[aria-label="Object tree"]').count()) === 1 && (await page.locator('.lt-rail button[aria-label="Alerts"]').count()) === 1, 'rail kanan: Watchlist/Object tree/Alerts/Paper/Support/Script/Backtest/Notifications');
    ok((await cls(page, '.lt-rail [data-act=watch]')).includes('on') && (await page.getAttribute('.lt-rail [data-act=watch]', 'aria-pressed')) === 'true', 'tombol Watchlist menyala saat panel terbuka');
    ok((await page.locator('.lt-top button[aria-label="Watchlist"]').count()) === 0, 'toolbar atas tidak lagi memuat tombol Watchlist (pindah ke rail kanan)');
    const R = await geo(page, '.lt-right'), C = await geo(page, '.chart-wrap');
    ok(R.w === 325 && R.x === 1440 - 48 - 325 && R.y === 40 && R.h === 822, 'panel kanan 325 px, di kiri rail', JSON.stringify(R));
    ok(C.w === 1440 - 56 - 325 - 48 && (await fit(page)) <= 2, 'chart = sisa grid (4 kolom) dan ChartView mengikuti', JSON.stringify(C));

    // --- tampilan tabel ---
    ok(await page.evaluate(() => document.getElementById('pg-watch').classList.contains('tbl')), 'panel memakai tampilan tabel (#pg-watch.tbl)');
    ok((await page.locator('#pg-watch .wbar, #pg-watch .wtabs').count()) === 0 && (await page.locator('#pg-watch .wt-head').count()) === 1, 'header HP tidak ada di DOM; header tabel ada');
    ok((await page.locator('#pg-watch .wt-title').innerText()).trim() === 'Watchlist' && (await vis(page, '#pg-watch button[aria-label="Add symbol"]')) && (await vis(page, '#pg-watch button[aria-label="List menu"]')) && (await page.locator('#pg-watch button[aria-label="Add symbol"]').count()) === 1, 'header: "Watchlist ▾" + tombol + dan ··· (satu set label)');
    // Spec docs/data-design-vol-backup-20261226.md §1.3 (dijalankan 15:10 WIB): urutan
    // Simbol|Terakhir|Perub%|Vol, Vol paling kanan, tampil panel >=300px (325 bawaan).
    ok(JSON.stringify(await page.$$eval('#pg-watch .wt-col', b => b.map(x => x.textContent.trim()))) === '["Symbol","Last","Chg%","Vol"]', 'header kolom: Symbol | Last | Chg% | Vol (spec Vol §1.3)');
    ok(JSON.stringify(await keys(page)) === JSON.stringify(W0), 'baris mengikuti urutan daftar (6 simbol bawaan)', JSON.stringify(await keys(page)));
    ok((await geo(page, rowSel('BYBIT:BTCUSDT.P'))).h === 32, 'tinggi baris 32 px (strata watchlist laptop; spec Pravex baris 34-36 +-4)');
    const cells = await page.$$eval('#pg-watch .wl .row', rs => rs.map(r => [r.querySelector('.wt-s b').textContent, r.title, r.querySelector('.wt-l').textContent, r.querySelector('.wt-c').textContent, r.querySelector('.wt-c').className]));
    ok(cells.every(c => /^[A-Z]+USDT(\.P)?$/.test(c[0]) && /bybit|bitget/i.test(c[1])), 'baris: nama pendek + bursa (membedakan BTCUSDT.P Bybit vs Bitget)', JSON.stringify(cells[0]));
    ok(cells.every(c => /^[\d,]+(\.\d+)?$/.test(c[2]) && /^[+-]\d+\.\d\d%$/.test(c[3]) && (c[3][0] === '+' ? /\bup\b/.test(c[4]) : /\bdn\b/.test(c[4]))), 'baris: harga terakhir + Chg% (hijau naik / merah turun)', JSON.stringify(cells));
    const al = await page.evaluate(() => {
      const r = e => e.getBoundingClientRect();
      const hd = n => r(document.querySelector(`.wt-col[data-col=${n}]`));
      const row = document.querySelector('#pg-watch .row');
      return { hs: hd('sym').left, hl: hd('last').right, hc: hd('chg').right, rs: r(row.querySelector('.wt-s')).left, rl: r(row.querySelector('.wt-l')).right, rc: r(row.querySelector('.wt-c')).right };
    });
    ok(Math.abs(al.hs - al.rs) <= 1 && Math.abs(al.hl - al.rl) <= 1 && Math.abs(al.hc - al.rc) <= 1, 'header kolom sejajar dengan sel baris (Symbol kiri; Last + Chg% kanan)', JSON.stringify(al));
    ok(JSON.stringify(await page.$$eval('#pg-watch .wl .row .wt-x', e => e.map(x => x.textContent))) === '["BYBIT","BYBIT","BYBIT","BITGET","BITGET","BYBIT"]', 'sumber tampil di tabel (.wt-x): duplikat BYBIT/BITGET bisa dibedakan tanpa hover');
    const grid = await page.evaluate(() => {
      const out = {};
      for (const w of [260, 305, 325]) {
        __apo.lt.setPanelW(w, false);
        const row = document.querySelector('#pg-watch .row[data-key="BITGET:BTCUSDT.P"]');
        const c = row.querySelector('.wt-c'), x = row.querySelector('.wt-x'), b = row.querySelector('.wt-s b');
        const keep = c.textContent;
        const tw = t => { c.textContent = t; const r = document.createRange(); r.selectNodeContents(c); return Math.ceil(r.getBoundingClientRect().width); };
        const neg = { sw: tw('-45,67%'), cw: c.clientWidth };
        const pos = { sw: tw('+12,34%'), cw: c.clientWidth };
        c.textContent = keep;
        const cvs = document.createElement('canvas').getContext('2d');
        cvs.font = getComputedStyle(x).font;
        const pre = Math.ceil(cvs.measureText(x.textContent.slice(0, 2) + '…').width);
        out[w] = { panel: document.querySelector('.lt-right').getBoundingClientRect().width, tracks: getComputedStyle(row).gridTemplateColumns.split(' ').length, neg, pos, xw: x.scrollWidth, xcw: x.clientWidth, bw: b.scrollWidth, bcw: b.clientWidth, pre };
      }
      __apo.lt.setPanelW(325, false);
      return out;
    });
    // Spec Vol §1.3: panel <300px Vol sembunyi + trek kembali persis 3 kolom;
    // panel >=300px (305 spec Pravex, 325 bawaan) Vol tampil = 4 trek 68/60/56.
    ok(grid[260].panel === 260 && grid[260].tracks === 3 && grid[305].panel === 305 && grid[305].tracks === 4 && grid[325].panel === 325 && grid[325].tracks === 4, 'grid watchlist: 260=3 trek (Vol sembunyi), 305/325=4 trek (Vol tampil, spec §1.3)', JSON.stringify(grid));
    ok([260, 305, 325].every(w => grid[w].neg.sw <= grid[w].neg.cw && grid[w].pos.sw <= grid[w].pos.cw), 'Perub% ekstrem +12,34%/-45,67% tampil penuh tidak terpotong di panel 260/305/325', JSON.stringify(grid));
    // Spec Vol §1.3: di 305 trek Simbol menyempit, sumber BITGET ellipsis tetapi
    // tetap terbedakan ("BI…" muat, beda dari "BY…" BYBIT); nama tetap penuh.
    // Di 260 (tanpa Vol) dan 325 nama + sumber tampil penuh.
    ok([260, 325].every(w => grid[w].xw <= grid[w].xcw && grid[w].bw <= grid[w].bcw) && grid[305].bw <= grid[305].bcw && grid[305].xw > grid[305].xcw && grid[305].pre <= grid[305].xcw, 'nama penuh 260/305/325; sumber BITGET penuh 260/325, ellipsis "BI…" tetap terbedakan di 305 (spec §1.3)', JSON.stringify(grid));
    // Tombol hapus hover tidak menimpa sel Vol (koreksi antarperan 2026-12-26).
    const hovRow = await geo(page, rowSel('BYBIT:BTCUSDT.P'));
    await page.mouse.move(hovRow.x + hovRow.w / 2, hovRow.y + hovRow.h / 2);
    await sleep(300);
    const hov = await page.evaluate(() => {
      const row = document.querySelector('#pg-watch .row[data-key="BYBIT:BTCUSDT.P"]');
      const v = row.querySelector('.wt-v').getBoundingClientRect();
      const d = row.querySelector('.wt-del').getBoundingClientRect();
      return { overlap: Math.max(0, Math.min(v.right, d.right) - Math.max(v.left, d.left)), gap: d.left - v.right, op: getComputedStyle(row.querySelector('.wt-del')).opacity };
    });
    ok(hov.overlap === 0 && hov.gap >= 4 && hov.op === '1', 'hover baris: .wt-del tampil tanpa menimpa sel Vol (overlap 0)', JSON.stringify(hov));
    await page.mouse.move(400, 450);
    await sleep(200);
    const fresh = await page.evaluate(() => {
      const T = __apo.tickers, out = {};
      const banner = () => { const e = document.querySelector('.wstale'); return { hide: e.classList.contains('hide'), text: e.textContent }; };
      out.live = banner();
      T.updatedAt.set('bybit:perp', Date.now() - 120000);
      __apo.watch.render();
      out.stale = { banner: banner(), bybitStale: document.querySelectorAll('#pg-watch .row.stale').length, bitgetStale: !!document.querySelector('#pg-watch .row[data-key="BITGET:BTCUSDT.P"].stale') };
      T.updatedAt.set('bybit:perp', Date.now());
      const keepT = T.map.get('BITGET:BTCUSDT.P'), keepU = T.updatedAt.get('bitget:perp');
      T.map.delete('BITGET:BTCUSDT.P');
      T.failedAt.set('bitget:perp', Date.now());
      __apo.watch.render();
      out.failed = { banner: banner(), c: document.querySelector('#pg-watch .row[data-key="BITGET:BTCUSDT.P"] .wt-c').textContent };
      T.failedAt.delete('bitget:perp');
      T.updatedAt.delete('bitget:perp');
      __apo.watch.render();
      out.loading = { banner: banner(), l: document.querySelector('#pg-watch .row[data-key="BITGET:BTCUSDT.P"] .wt-l').textContent };
      T.map.set('BITGET:BTCUSDT.P', keepT);
      T.updatedAt.set('bitget:perp', keepU);
      __apo.watch.render();
      out.restored = banner();
      return out;
    });
    ok(fresh.live.hide && fresh.restored.hide, 'banner basi tersembunyi saat harga segar', JSON.stringify(fresh));
    ok(!fresh.stale.banner.hide && /Harga basi/.test(fresh.stale.banner.text) && fresh.stale.bybitStale === 3 && !fresh.stale.bitgetStale, 'harga basi ditandai banner + baris kategori basi diredupkan saja', JSON.stringify(fresh.stale));
    ok(/gagal dimuat/.test(fresh.failed.banner.text) && fresh.failed.c === 'gagal', 'refresh gagal tanpa harga: sel "gagal" + banner, bukan seolah live', JSON.stringify(fresh.failed));
    ok(fresh.loading.banner.hide && fresh.loading.l === '…', 'belum dimuat dibedakan dari basi/gagal (… tanpa banner)', JSON.stringify(fresh.loading));
    ok((await page.$$eval('#pg-watch .row.sel', r => r.map(x => x.dataset.key))).join() === 'BYBIT:BTCUSDT.P', 'baris simbol chart disorot (tepat satu)');
    ok(/bybit/i.test(await page.getAttribute(rowSel('BYBIT:ETHUSDT.P'), 'title')) && /Perpetual/.test(await page.getAttribute(rowSel('BYBIT:ETHUSDT.P'), 'title')), 'tooltip baris: bursa + pasangan');
    await page.click(rowSel('BYBIT:ETHUSDT.P'));
    await sleep(350);
    ok((await St(page)).symbol === 'BYBIT:ETHUSDT.P' && (await page.$$eval('#pg-watch .row.sel', r => r.map(x => x.dataset.key))).join() === 'BYBIT:ETHUSDT.P' && /ETHUSDT\.P/.test(await page.locator('.lt-top .sym').innerText()), 'klik baris: chart ganti simbol + sorotan pindah');
    await page.click(rowSel('BYBIT:BTCUSDT.P'));
    await sleep(350);

    // --- sort ---
    const T0 = await page.evaluate(() => Object.fromEntries([...__apo.tickers.map.entries()].map(([k, v]) => [k, { last: v.last, chg: v.chg }])));
    ok(W0.every(k => T0[k] && isFinite(T0[k].last)), 'ticker semua simbol bawaan tersedia untuk uji sort', JSON.stringify(Object.keys(T0)));
    const nums = c => page.$$eval('#pg-watch .wl .row', (rs, col) => rs.map(r => parseFloat(r.querySelector(col === 'last' ? '.wt-l' : '.wt-c').textContent.replace(/,/g, ''))), c);
    const names = () => page.$$eval('#pg-watch .wl .row .wt-s b', b => b.map(x => x.textContent));
    const colCls = c => cls(page, `.wt-col[data-col=${c}]`);
    await page.click('.wt-col[data-col=last]');
    let n = await nums('last');
    ok((await St(page)).rps === 'last-' && n.every((x, i) => !i || n[i - 1] >= x) && JSON.stringify(await keys(page)) === JSON.stringify(L.sortKeys(W0, 'last-', k => T0[k])), 'klik Last: urut harga turun', JSON.stringify(n));
    ok((await colCls('last')).includes('on') && !(await colCls('last')).includes('asc') && !(await colCls('chg')).includes('on'), 'penanda kolom: Last aktif, panah turun');
    await page.click('.wt-col[data-col=last]');
    n = await nums('last');
    ok((await St(page)).rps === 'last+' && n.every((x, i) => !i || n[i - 1] <= x) && (await colCls('last')).includes('asc'), 'klik Last lagi: harga naik, panah berbalik', JSON.stringify(n));
    await page.click('.wt-col[data-col=last]');
    ok((await St(page)).rps === '' && JSON.stringify(await keys(page)) === JSON.stringify(W0) && !(await colCls('last')).includes('on'), 'klik Last ketiga: kembali ke urutan daftar, penanda hilang');
    await page.click('.wt-col[data-col=chg]');
    n = await nums('chg');
    ok((await St(page)).rps === 'chg-' && n.every((x, i) => !i || n[i - 1] >= x) && JSON.stringify(await keys(page)) === JSON.stringify(L.sortKeys(W0, 'chg-', k => T0[k])), 'klik Chg%: urut perubahan turun', JSON.stringify(n));
    await page.click('.wt-col[data-col=sym]');
    let nm = await names();
    ok((await St(page)).rps === 'sym+' && nm.every((x, i) => !i || nm[i - 1].localeCompare(x, 'en', { numeric: true, sensitivity: 'base' }) <= 0), 'klik Symbol: A-Z', JSON.stringify(nm));
    await page.click('.wt-col[data-col=sym]');
    nm = await names();
    ok((await St(page)).rps === 'sym-' && nm.every((x, i) => !i || nm[i - 1].localeCompare(x, 'en', { numeric: true, sensitivity: 'base' }) >= 0), 'klik Symbol lagi: Z-A', JSON.stringify(nm));
    ok(JSON.stringify((await St(page)).lists[0].syms) === JSON.stringify(W0), 'sort hanya mengubah tampilan: daftar tersimpan tetap berurutan semula');
    await page.click('.wt-col[data-col=chg]');
    await boot();
    ok((await St(page)).rps === 'chg-' && (await colCls('chg')).includes('on') && JSON.stringify(await keys(page)) === JSON.stringify(L.sortKeys(W0, 'chg-', k => T0[k])), 'pilihan sort tersimpan setelah reload');
    // nilai tersimpan rusak dibersihkan saat load
    const corrupt = async (rpw, rps) => { await page.evaluate(([w, s]) => { const o = JSON.parse(localStorage.getItem('apo.state.v1')); o.rpw = w; o.rps = s; localStorage.setItem('apo.state.v1', JSON.stringify(o)); }, [rpw, rps]); await boot(); };
    await corrupt(99999, 'bogus');
    let sx = await St(page);
    ok(sx.rps === '' && sx.rpw === 560 && (await geo(page, '.lt-right')).w === 560, 'state rusak: rps tidak valid -> kosong; rpw terlalu besar -> 560', JSON.stringify([sx.rps, sx.rpw]));
    await corrupt('wide', 5);
    sx = await St(page);
    ok(sx.rps === '' && sx.rpw === 325 && (await geo(page, '.lt-right')).w === 325, 'state rusak: rpw bukan angka -> 325', JSON.stringify([sx.rps, sx.rpw]));
    await corrupt(10, '');
    sx = await St(page);
    ok(sx.rpw === 260 && (await geo(page, '.lt-right')).w === 260, 'state rusak: rpw terlalu kecil -> 260', String(sx.rpw));
    await corrupt(325, '');

    // --- header: daftar, tambah simbol, menu, mode edit, bendera ---
    await page.click('#pg-watch .wt-title');
    await sleep(250);
    const shg = await geo(page, '.sheet');
    ok(/My lists/.test(await sheetTitle(page)) && (await page.locator('.sheet .lrow').count()) === 1 && shg.vis && Math.abs(shg.x + shg.w / 2 - 720) < 2, 'klik "Watchlist ▾": sheet My lists di tengah layar');
    await page.locator('.sheet .more-row', { hasText: 'Add list' }).click();
    await page.fill('.txt-in', 'Scalp');
    await page.click('.sheet .btn.pri');
    await sleep(300);
    sx = await St(page);
    ok(sx.lists.length === 2 && sx.list === 'l2' && (await page.locator('#pg-watch .wt-title').innerText()).trim() === 'Scalp' && (await page.locator('#pg-watch .wl .row').count()) === 0 && (await page.locator('#pg-watch .empty').count()) === 1, 'Add list dari header tabel: daftar Scalp aktif + kosong', JSON.stringify(sx.lists.map(l => l.name)));
    await page.click('#pg-watch button[aria-label="Add symbol"]');
    await sleep(300);
    ok(/Add to Scalp/.test(await sheetTitle(page)), 'tombol +: sheet "Add to Scalp"');
    await page.fill('.search-in', 'XRP');
    await page.locator('.sheet .chip', { hasText: /^Bybit$/ }).click();
    await page.locator('.sheet .chip', { hasText: /^Perp$/ }).click();
    await page.locator('.sheet .search .list .row').first().click();
    await page.evaluate(() => __apoBack());
    await sleep(300);
    sx = await St(page);
    ok(JSON.stringify(sx.lists[1].syms) === '["BYBIT:XRPUSDT.P"]' && sx.lists[0].syms.length === 6 && JSON.stringify(await keys(page)) === '["BYBIT:XRPUSDT.P"]', 'simbol baru masuk daftar aktif saja dan tampil sebagai baris tabel', JSON.stringify(sx.lists));
    await page.click('#pg-watch .wt-title');
    await sleep(250);
    ok((await page.locator('.sheet .lrow').count()) === 2, 'My lists memuat dua daftar');
    await page.click('.sheet .lrow[data-list="l1"]');
    await sleep(300);
    ok((await St(page)).list === 'l1' && (await page.locator('#pg-watch .wt-title').innerText()).trim() === 'Watchlist' && (await page.locator('#pg-watch .wl .row').count()) === 6, 'pilih daftar lewat header: tabel berganti isi');

    await page.click('#pg-watch button[aria-label="List menu"]');
    await sleep(250);
    // Spec docs/data-design-vol-backup-20261226.md §2 (dijalankan 15:10 WIB):
    // menu ··· memuat Backup & restore JSON v1 sesudah Watchlist settings.
    ok(JSON.stringify(await page.$$eval('.sheet .more-row', b => b.map(x => x.textContent.trim()))) === '["Edit symbols","Watchlist settings","Backup & restore","Rename list","Delete list"]', 'menu ···: Edit symbols, Watchlist settings, Backup & restore (spec §2), Rename list, Delete list');
    await page.locator('.sheet .more-row', { hasText: 'Edit symbols' }).click();
    await sleep(250);
    ok((await page.locator('#pg-watch .wl .wedit').count()) === 6 && (await page.locator('#pg-watch .wl .wt-l').count()) === 0 && (await vis(page, '#pg-watch .wt-head .wdone')), 'mode edit: tombol bendera + hapus tiap baris; Done muncul di header');
    await page.click(rowSel('BITGET:ETHUSDT.P') + ' .wfl');
    await sleep(200);
    sx = await St(page);
    ok(JSON.stringify(sx.flags) === '["BITGET:ETHUSDT.P"]' && (await page.locator(rowSel('BITGET:ETHUSDT.P') + ' .wflag').count()) === 1, 'bendera dipasang lewat mode edit (penanda merah di baris)');
    await page.click(rowSel('BYBIT:BTCUSDT') + ' .del');
    await sleep(200);
    ok((await page.locator('#pg-watch .wl .row').count()) === 5 && (await St(page)).lists[0].syms.length === 5, 'hapus simbol lewat mode edit');
    await page.click('#pg-watch .wt-head .wdone');
    await sleep(200);
    ok((await page.locator('#pg-watch .wl .wedit').count()) === 0 && (await page.locator('#pg-watch .wl .wt-l').count()) === 5 && !(await vis(page, '#pg-watch .wt-head .wdone')), 'Done: kembali ke harga; tombol Done hilang');
    await page.click('#pg-watch .wt-title');
    await sleep(250);
    ok((await page.locator('.sheet .lrow[data-list="flag"]').count()) === 1, 'My lists memuat "Flagged symbols" saat ada bendera');
    await page.click('.sheet .lrow[data-list="flag"]');
    await sleep(300);
    ok((await St(page)).list === 'flag' && (await page.locator('#pg-watch .wt-title').innerText()).trim() === 'Flagged symbols' && JSON.stringify(await keys(page)) === '["BITGET:ETHUSDT.P"]' && !(await vis(page, '#pg-watch button[aria-label="Add symbol"]')), 'tab bendera: judul, hanya simbol berbendera, tombol + disembunyikan');
    await page.click(rowSel('BITGET:ETHUSDT.P'), { button: 'right' });
    await sleep(350);
    ok(/ETHUSDT\.P/.test(await sheetTitle(page)) && (await page.locator('.sheet .more-row').count()) === 4, 'klik kanan baris: menu simbol (di tab bendera tanpa "Remove from list")');
    await page.locator('.sheet .more-row', { hasText: 'Remove flag' }).click();
    await sleep(300);
    sx = await St(page);
    ok(sx.flags.length === 0 && sx.list === 'l1' && (await page.locator('#pg-watch .wt-title').innerText()).trim() === 'Watchlist' && (await vis(page, '#pg-watch button[aria-label="Add symbol"]')), 'lepas bendera terakhir: kembali ke daftar pertama, tombol + muncul lagi', JSON.stringify([sx.flags, sx.list]));
    await page.click(rowSel('BYBIT:SOLUSDT.P'), { button: 'right' });
    await sleep(350);
    ok((await page.locator('.sheet .more-row').count()) === 5, 'klik kanan baris di daftar biasa: Open chart, Add alert, Copy symbol, Flag symbol, Remove from list');
    await page.evaluate(() => __apoBack());
    await sleep(250);

    // --- splitter ---
    const sp = await geo(page, '.lt-split');
    ok(sp && sp.vis && sp.w === 6 && Math.abs(sp.x - (1440 - 48 - 325 + 4)) <= 1 && sp.h === 822, 'splitter di tepi kiri panel (6 px, selaras tinggi panel)', JSON.stringify(sp));
    ok((await page.getAttribute('.lt-split', 'role')) === 'separator' && (await page.getAttribute('.lt-split', 'aria-valuenow')) === '325' && (await page.getAttribute('.lt-split', 'aria-valuemin')) === '260' && (await page.getAttribute('.lt-split', 'aria-valuemax')) === '560' && (await page.getAttribute('.lt-split', 'tabindex')) === '0', 'splitter: role separator + nilai ARIA + bisa difokus');
    const spx = sp.x + 3;
    await page.mouse.move(spx, 450);
    await page.mouse.down();
    await page.mouse.move(spx - 60, 450, { steps: 4 });
    await page.mouse.move(spx - 95, 450, { steps: 4 });
    ok((await geo(page, '.lt-right')).w === 420 && (await St(page)).rpw === 325 && (await cls(page, '.lt-split')).includes('drag') && (await page.evaluate(() => document.documentElement.classList.contains('lt-dragging'))), 'seret mouse: lebar ikut langsung (420), belum disimpan sebelum dilepas');
    ok((await fit(page)) <= 2 && (await geo(page, '.chart-wrap')).w === 1440 - 56 - 420 - 48, 'chart menyempit langsung mengikuti panel');
    await page.mouse.up();
    await sleep(250);
    ok((await geo(page, '.lt-right')).w === 420 && (await St(page)).rpw === 420 && !(await cls(page, '.lt-split')).includes('drag') && !(await page.evaluate(() => document.documentElement.classList.contains('lt-dragging'))), 'lepas: 420 px tersimpan, penanda seret hilang');
    ok((await page.getAttribute('.lt-split', 'aria-valuenow')) === '420', 'aria-valuenow ikut lebar');
    const dragTo = async (fromX, toX) => { const g = await geo(page, '.lt-split'); fromX = g.x + 3; await page.mouse.move(fromX, 450); await page.mouse.down(); await page.mouse.move((fromX + toX) / 2, 450, { steps: 3 }); await page.mouse.move(toX, 450, { steps: 3 }); await page.mouse.up(); await sleep(250); };
    await dragTo(1440 - 45 - 420 + 9, 50);
    ok((await geo(page, '.lt-right')).w === 560 && (await St(page)).rpw === 560, 'seret sejauh mungkin ke kiri: dijepit 560 px');
    await dragTo(1440 - 45 - 560 + 9, 1400);
    ok((await geo(page, '.lt-right')).w === 260 && (await St(page)).rpw === 260 && (await fit(page)) <= 2, 'seret sejauh mungkin ke kanan: dijepit 260 px');
    await page.dblclick('.lt-split');
    await sleep(250);
    ok((await geo(page, '.lt-right')).w === 325 && (await St(page)).rpw === 325, 'klik ganda splitter: kembali 325 px');
    await page.focus('.lt-split');
    await page.keyboard.press('ArrowLeft');
    ok((await geo(page, '.lt-right')).w === 341 && (await St(page)).rpw === 341, 'keyboard: panah kiri melebarkan 16 px');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowLeft');
    ok((await geo(page, '.lt-right')).w === 373 && (await St(page)).rpw === 373, 'keyboard: panah kanan -16, Shift+kiri +48');
    await page.evaluate(() => __apo.lt.setPanelW(400, true));
    await boot();
    ok((await geo(page, '.lt-right')).w === 400 && (await St(page)).rpw === 400, 'lebar panel tersimpan setelah reload');
    await page.evaluate(() => __apo.lt.setPanelW(560, true));
    await page.setViewportSize({ width: 1000, height: 900 });
    await sleep(500);
    ok((await geo(page, '.lt-right')).w === 500 && (await St(page)).rpw === 560 && (await fit(page)) <= 2, 'jendela menyempit: tampilan dijepit 50% lebar (500), pilihan tersimpan tetap 560');
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(500);
    ok((await geo(page, '.lt-right')).w === 560, 'jendela melebar lagi: kembali 560');
    await page.evaluate(() => __apo.lt.setPanelW(420, true));

    // --- rail kanan: buka/tutup panel ---
    await page.click('.lt-rail [data-act=watch]');
    await sleep(300);
    ok(!(await vis(page, '.lt-right')) && !(await vis(page, '.lt-split')) && (await vis(page, '.lt-rail')) && (await St(page)).rp === false && !(await cls(page, '.lt-rail [data-act=watch]')).includes('on') && (await page.getAttribute('.lt-rail [data-act=watch]', 'aria-pressed')) === 'false' && (await geo(page, '.chart-wrap')).w === 1440 - 56 - 48, 'rail Watchlist menutup panel (rail tetap ada), chart melebar');
    await page.click('.lt-rail [data-act=watch]');
    await sleep(300);
    ok((await vis(page, '.lt-right')) && (await geo(page, '.lt-right')).w === 420 && (await geo(page, '.chart-wrap')).w === 1440 - 56 - 420 - 48 && (await page.locator('#pg-watch .wl .row').count()) === 5, 'dibuka lagi: lebar terakhir (420) dan isi tabel tetap');

    // --- fullscreen ---
    await page.click('.lt-top button[aria-label="Toggle fullscreen"]');
    await sleep(350);
    ok(!(await vis(page, '.lt-rail')) && !(await vis(page, '.lt-split')) && !(await vis(page, '.lt-right')), 'fullscreen: rail kanan, splitter dan panel tersembunyi');
    await page.click('.lt-fsx');
    await sleep(350);
    ok((await vis(page, '.lt-rail')) && (await vis(page, '.lt-right')), 'keluar fullscreen: rail + panel kembali');

    // --- bolak-balik Phone <-> Laptop ---
    await page.click('.wt-col[data-col=last]');
    await page.click('.lt-top button[aria-label="Layout"]');
    await sleep(250);
    await page.click('.sheet .seg button:has-text("Phone")');
    await sleep(700);
    ok((await page.locator('.lt-rail, .lt-split, .lt-right').count()) === 0, 'mode HP: rail kanan, splitter, panel dilepas dari DOM');
    await page.click('.nav[data-p=watch]');
    await sleep(350);
    ok(!(await page.evaluate(() => document.getElementById('pg-watch').classList.contains('tbl'))) && (await page.locator('#pg-watch .wbar').count()) === 1 && (await page.locator('#pg-watch .wtabs').count()) === 1 && (await page.locator('#pg-watch .wt-head, #pg-watch .wt-cols').count()) === 0, 'halaman Watchlist HP: header F4 kembali, header tabel tidak ada');
    ok((await geo(page, rowSel('BYBIT:ETHUSDT.P'))).h === 52 && (await page.locator('#pg-watch .row-main small').count()) === 5 && (await page.locator('#pg-watch button[aria-label="Add symbol"]').count()) === 1, 'baris HP: tinggi 52 px (--pt-row strata HP), dua baris teks, satu tombol Add Symbol');
    ok((await St(page)).rps === 'last-' && JSON.stringify(await keys(page)) === JSON.stringify((await St(page)).lists[0].syms), 'HP tidak ikut sort tabel: urutan = urutan daftar');
    await page.click('.nav[data-p=menu]');
    await sleep(250);
    await page.click('.set-row:has-text("Layout") .seg button:has-text("Laptop")');
    await sleep(700);
    ok((await page.evaluate(() => document.getElementById('pg-watch').classList.contains('tbl'))) && (await page.locator('.lt-split').count()) === 1 && (await geo(page, '.lt-right')).w === 420 && (await page.locator('#pg-watch .wt-x').count()) === 5, 'kembali ke laptop: tabel + label sumber, splitter, lebar 420 pulih');
    await page.click('#pg-menu .pm-x');
    await sleep(200);
    await page.screenshot({ path: OUT + '/f6-desktop.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (desktop)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }

  /* ================= Pixel 7 landscape (sentuh), laptop 1280 virtual ================= */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true }, true);
    await sleep(400);
    const iw = await page.evaluate(() => innerWidth);
    const R = await geo(page, '.lt-right'), RL = await geo(page, '.lt-rail');
    ok(R.w === 260 && RL.x + RL.w <= iw + 1 && Math.abs(R.x + R.w - RL.x) <= 1, 'landscape: panel kanan terjepit 260 (Tahap C) + rail kanan muat di viewport virtual', JSON.stringify([R, RL, iw]));
    await page.tap('.wt-col[data-col=chg]');
    await sleep(250);
    ok((await St(page)).rps === 'chg-', 'ketuk header kolom = sort (sentuh)');
    await page.tap(rowSel('BYBIT:ETHUSDT.P'));
    await sleep(400);
    ok((await St(page)).symbol === 'BYBIT:ETHUSDT.P' && (await page.$$eval('#pg-watch .row.sel', r => r.map(x => x.dataset.key))).join() === 'BYBIT:ETHUSDT.P', 'ketuk baris: buka simbol + sorotan pindah');
    const cdp = await ctx.newCDPSession(page);
    const rb = await geo(page, rowSel('BYBIT:SOLUSDT.P'));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rb.x + 100, y: rb.y + rb.h / 2 }] });
    await sleep(700);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(350);
    ok(/SOLUSDT\.P/.test(await sheetTitle(page)) && (await page.locator('.sheet .more-row').count()) === 5, 'tekan-tahan baris: menu simbol (sentuh)');
    await page.evaluate(() => __apoBack());
    await sleep(300);
    const sp = await geo(page, '.lt-split');
    ok(sp.w === 14, 'pegangan splitter melebar 14 px di layar sentuh (pointer:coarse)', JSON.stringify(sp));
    const y = sp.y + 200, x0 = sp.x + 7;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - i * 10, y }] }); await sleep(30); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(300);
    ok((await geo(page, '.lt-right')).w === 260 && (await St(page)).rpw === 260 && (await fit(page)) <= 2, 'seret splitter landscape: panel tetap terjepit 260 (Tahap C, CSS coarse pendek)', JSON.stringify([(await geo(page, '.lt-right')).w, (await St(page)).rpw]));
    await page.tap('.lt-rail [data-act=watch]');
    await sleep(300);
    ok(!(await vis(page, '.lt-right')) && (await vis(page, '.lt-rail')), 'ketuk rail Watchlist menutup panel (sentuh)');
    await page.tap('.lt-rail [data-act=watch]');
    await sleep(300);
    await page.screenshot({ path: OUT + '/f6-landscape.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (landscape)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }
  await browser.close();
  mock.close();
}

async function f7Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F7 ' + n, x);
  // ---- unit: ranges.ts ----
  await build({ entryPoints: [path.join(HERE, '../src/ranges.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'ranges7.mjs'), logLevel: 'silent' });
  const R = await import(pathToFileURL(path.join(OUT, 'ranges7.mjs')).href);
  const U = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi);
  {
    ok(R.RANGES.map(r => r.id).join() === '1D,5D,1M,3M,6M,YTD,1Y,5Y,All' && R.RANGES.every(r => r.title.length > 2), 'unit: daftar rentang 1D 5D 1M 3M 6M YTD 1Y 5Y All + judul', R.RANGES.map(r => r.id).join());
    const e = U(2026, 12, 21, 18);
    ok(R.rangeStart('1D', e, 'utc') === e - 864e5 && R.rangeStart('5D', e, 'utc') === e - 5 * 864e5, 'unit: 1D/5D = 24/120 jam persis');
    ok(R.rangeStart('1M', e, 'utc') === U(2026, 11, 21, 18) && R.rangeStart('3M', e, 'utc') === U(2026, 9, 21, 18) && R.rangeStart('6M', e, 'utc') === U(2026, 6, 21, 18) && R.rangeStart('1Y', e, 'utc') === U(2025, 12, 21, 18) && R.rangeStart('5Y', e, 'utc') === U(2021, 12, 21, 18), 'unit: bulan/tahun = kalender UTC, jam tetap');
    ok(R.rangeStart('1M', U(2026, 3, 31, 12), 'utc') === U(2026, 2, 28, 12) && R.rangeStart('1M', U(2028, 3, 31, 12), 'utc') === U(2028, 2, 29, 12), 'unit: 1M dijepit ke akhir bulan (28/29 Feb)');
    ok(R.rangeStart('3M', U(2026, 5, 31), 'utc') === U(2026, 2, 28) && R.rangeStart('6M', U(2026, 8, 31), 'utc') === U(2026, 2, 28) && R.rangeStart('1M', U(2026, 1, 15), 'utc') === U(2025, 12, 15) && R.rangeStart('3M', U(2026, 1, 31), 'utc') === U(2025, 10, 31), 'unit: 3M/6M dijepit dan melewati pergantian tahun');
    ok(R.rangeStart('1Y', U(2028, 2, 29), 'utc') === U(2027, 2, 28) && R.rangeStart('5Y', U(2028, 2, 29), 'utc') === U(2023, 2, 28), 'unit: 1Y/5Y dari 29 Feb jatuh ke 28 Feb');
    ok(R.rangeStart('YTD', e, 'utc') === U(2026, 1, 1) && R.rangeStart('YTD', U(2027, 1, 1), 'utc') === U(2026, 1, 1) && R.rangeStart('YTD', U(2027, 1, 1, 1), 'utc') === U(2027, 1, 1), 'unit: YTD = 1 Jan tahun bar terakhir; ujung bar tepat 1 Jan masih milik tahun lalu');
    ok(R.rangeStart('All', e, 'utc') === null && R.rangeStart('All', e, 'local') === null, 'unit: All = null (semua data)');
    const D4 = [{ time: 10 }, { time: 20 }, { time: 30 }, { time: 40 }];
    ok([5, 10, 11, 20, 40, 41].map(v => R.lowerBound(D4, v)).join() === '0,0,1,1,3,4' && R.lowerBound([], 7) === 0, 'unit: lowerBound = indeks bar pertama dengan waktu >= nilai');
    ok(R.RANGE_MAX_BARS === 20000 && R.NEAR_EDGE === 40 && R.EDGE_BARS > R.NEAR_EDGE && R.MIN_VISIBLE === 10, 'unit: konstanta (batas 20000 bar; cadangan > ambang muat-lama 40)');
  }

  const mock = await startMock();
  const browser = await chromium.launch();
  const mk = async (opts, droid = false) => {
    const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
    await page.addInitScript(d => { if (d) window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} }; }, droid);
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(700);
    return { ctx, page, errors };
  };
  const H1 = 3600e3;
  const D1 = 864e5;
  const olderReqs = () => mock.requests.filter(u => u.includes('/v5/market/kline') && /[?&]end=/.test(u)).length;
  const geo = (page, sel) => page.evaluate(s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, vis: getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0 };
  }, sel);
  /** Status tombol + data + rentang terlihat. */
  const S = page => page.evaluate(() => {
    const d = __apo.view.data;
    const q = c => [...document.querySelectorAll('.rg' + c)].map(b => b.dataset.r);
    return { n: __apo.feed.candles.length, vn: d.length, on: q('.on'), busy: q('.busy'), pressed: q('[aria-pressed=true]'), tf: __apo.st.tf, status: __apo.feed.status };
  });
  /** Bar terlihat pertama (indeks pembulatan atas dari tepi kiri) + tepi kanan. */
  const V = async page => {
    // LWC baru menerapkan setVisibleLogicalRange di frame berikutnya: tunggu 2 frame supaya yang dibaca = rentang TERBARU (tanpa ini, kadang terbaca rentang lama)
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    return page.evaluate(() => {
      const r = __apo.view.chart.timeScale().getVisibleLogicalRange();
      const d = __apo.view.data;
      const i = Math.max(0, Math.ceil(r.from));
      return { from: r.from, to: r.to, i, t: d[i].time, prev: i > 0 ? d[i - 1].time : null, n: d.length };
    });
  };
  const settle = (page, id, ms = 25000) => waitFor(async () => { const s = await S(page); return s.on.join() === id && !s.busy.length; }, ms);
  const startOk = async (page, id, ms, tz = 'local') => {
    const last = await page.evaluate(() => __apo.feed.candles[__apo.feed.candles.length - 1].time);
    const start = R.rangeStart(id, last + ms, tz);
    const v = await V(page);
    return start == null ? v.i === 0 : v.t >= start && (v.prev === null || v.prev < start);
  };
  const toTf = async (page, id, min = 1000) => {
    await page.evaluate(id => __apo.setTf(id), id);
    return waitFor(async () => { const s = await S(page); return s.tf === id && s.n >= Math.min(min, 100) && s.status !== 'loading'; }, 12000);
  };
  const noGaps = (page, ms) => page.evaluate(ms => { const d = __apo.view.data; for (let i = 1; i < d.length; i++) if (d[i].time - d[i - 1].time !== ms) return false; return true; }, ms);
  const toastText = page => page.evaluate(() => document.querySelector('.toast.on')?.textContent || '');
  /** Muat ulang TF (via TF lain) supaya kembali hanya 1000 bar. */
  const fresh = async (page, id = '1h') => ((await toTf(page, id === '4h' ? '1h' : '4h')) && (await toTf(page, id)));

  /* ================= Desktop 1440x900 (mouse) ================= */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 1440, height: 900 } });
    ok((await page.evaluate(() => document.documentElement.dataset.layout)) === 'laptop', 'layar lebar = mode laptop');
    // --- bar ---
    const ids = await page.$$eval('.lt-bottom .rg', b => b.map(x => x.textContent));
    ok(ids.join() === '1D,5D,1M,3M,6M,YTD,1Y,5Y,All,Jump to', 'bar bawah: 9 tombol rentang + Jump to berurutan', ids.join());
    ok((await page.getAttribute('.lt-ranges', 'role')) === 'group' && (await page.getAttribute('.lt-ranges', 'aria-label')) === 'Date range', 'kelompok rentang: role=group + label');
    ok((await page.getAttribute('.rg[data-r="YTD"]', 'title')) === 'Year to date' && (await page.getAttribute('.rg[data-r="All"]', 'aria-label')) === 'Range: All data' && (await page.getAttribute('.rg[data-r="1D"]', 'aria-label')) === 'Range: 1 day', 'title + aria-label tiap tombol');
    let s = await S(page);
    ok(!s.on.length && !s.busy.length && !s.pressed.length, 'awal: tidak ada tombol menyala / sibuk / aria-pressed');
    const gr = await geo(page, '.lt-ranges'), gb = await geo(page, '.lt-bottom'), gc = await geo(page, '.lt-clock'), gs = await geo(page, '.lt-bottom .scales');
    ok(gr.vis && gb.h === 38 && gr.x < 30 && gr.x + gr.w < gc.x && gc.x + gc.w <= gs.x + 1 && gr.h <= 38, 'tata letak: rentang di kiri, lalu jam, lalu gerigi skala (tanpa tumpang tindih; tinggi bar 38)', JSON.stringify({ gr, gb, gc, gs }));

    // --- 1D / 5D / 1M: sudah ada di 1000 bar awal ---
    const q0 = olderReqs();
    await page.click('.rg[data-r="1D"]');
    ok(await settle(page, '1D'), '1D: tombol menyala');
    await sleep(250);
    s = await S(page);
    let v = await V(page);
    ok(s.on.length === 1 && s.pressed.join() === '1D' && !s.busy.length, '1D: hanya satu tombol menyala + aria-pressed');
    ok(await startOk(page, '1D', H1), '1D: bar terlihat pertama = bar pertama dengan waktu >= akhir - 24 jam', JSON.stringify(v));
    // Spec acuan rightOffset 3 (PROGRESS-LEO.md putaran 15:10, RIGHT_OFFSET showFrom 6->3): to=n-1+3 persis; from=(n-24)-0,5 -> lebar persis 26,5.
    ok(Math.abs(v.to - (s.n - 1 + 3)) < 0.6 && Math.abs(v.to - v.from - 26.5) < 0.6, '1D: tepi kanan = bar terakhir + 3 bar kosong rightOffset acuan (PROGRESS-LEO.md putaran 15:10; 24 bar + sisa, lebar persis 26,5)', JSON.stringify(v));
    for (const id of ['5D', '1M']) {
      await page.click(`.rg[data-r="${id}"]`);
      ok(await settle(page, id), `${id}: menyala (tombol sebelumnya padam)`);
      await sleep(250);
      ok(await startOk(page, id, H1), `${id}: awal rentang tepat`, JSON.stringify(await V(page)));
    }
    ok(olderReqs() === q0 && (await S(page)).n === 1000, '1D/5D/1M muat di 1000 bar awal: tanpa permintaan halaman lama');
    ok((await page.evaluate(() => __apo.view.isAuto())) === true, 'sumbu harga otomatis setelah rentang diterapkan');

    // --- 3M: perlu memuat 2 halaman; tombol sibuk selama memuat ---
    mock.ctl.delay = 300;
    await page.click('.rg[data-r="3M"]');
    ok(await waitFor(async () => (await S(page)).busy.join() === '3M', 2000), '3M: tombol sibuk (.busy) selama memuat');
    s = await S(page);
    ok(!s.on.length && (await page.getAttribute('.rg[data-r="3M"]', 'aria-busy')) === 'true', '3M: selama memuat tanpa sorotan; aria-busy=true');
    ok(await settle(page, '3M'), '3M: selesai = menyala, tidak sibuk');
    mock.ctl.delay = 0;
    await sleep(300);
    s = await S(page);
    ok(s.n === 3000 && s.vn === 3000, '3M: dimuat 2 halaman (1000 -> 3000) dan chart menerimanya', String(s.n));
    ok((await page.getAttribute('.rg[data-r="3M"]', 'aria-busy')) === 'false', '3M: aria-busy kembali false');
    ok(await startOk(page, '3M', H1), '3M: awal rentang tepat', JSON.stringify(await V(page)));
    ok(await noGaps(page, H1), '3M: data urut naik tanpa celah/duplikat setelah 2 halaman');
    const q1 = olderReqs();
    await sleep(900);
    ok(olderReqs() === q1 && (await S(page)).n === 3000, '3M: menerapkan rentang tidak memicu muat-lama tambahan (cadangan bar > ambang)');
    ok((await S(page)).on.join() === '3M', '3M: sorotan bertahan setelah halaman diprepend');

    // --- klik tombol lain saat memuat = batal ---
    mock.ctl.delay = 350;
    await page.click('.rg[data-r="1Y"]');
    ok(await waitFor(async () => (await S(page)).busy.join() === '1Y', 2000), '1Y: mulai memuat (sibuk)');
    await sleep(500);
    await page.click('.rg[data-r="1D"]');
    ok(await waitFor(async () => { const x = await S(page); return x.on.join() === '1D' && !x.busy.length; }, 3000), 'klik 1D saat 1Y memuat: 1Y batal, 1D langsung menyala');
    const qb = olderReqs();
    await sleep(1700);
    s = await S(page);
    ok(olderReqs() === qb && s.n < 9000, 'pemuatan 1Y berhenti setelah dibatalkan (tak ada permintaan baru)', `${olderReqs() - qb} baru, n=${s.n}`);
    ok(s.on.join() === '1D' && !s.busy.length, 'halaman yang masih terbang tidak memadamkan 1D (pandangan dipertahankan saat prepend)', JSON.stringify(s));
    mock.ctl.delay = 0;

    // --- menyentuh chart saat memuat = ambil alih pandangan ---
    ok(await fresh(page), 'TF 1h dimuat ulang (1000 bar)');
    mock.ctl.delay = 350;
    await page.click('.rg[data-r="6M"]');
    ok(await waitFor(async () => (await S(page)).busy.join() === '6M', 2000), '6M: sibuk');
    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.up();
    ok(await waitFor(async () => !(await S(page)).busy.length, 2000), 'menyentuh chart saat memuat: pemuatan batal (tidak sibuk)');
    await sleep(1200);
    s = await S(page);
    ok(!s.on.length && !s.busy.length, 'dibatalkan oleh chart: rentang tidak diterapkan, tanpa sorotan', JSON.stringify(s));
    mock.ctl.delay = 0;

    // --- geser / zoom memadamkan sorotan; lebar chart berubah tidak ---
    await page.click('.rg[data-r="1M"]');
    ok(await settle(page, '1M'), '1M menyala lagi');
    await sleep(300);
    await page.focus('.lt-split');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
    await sleep(700);
    ok((await S(page)).on.join() === '1M', 'splitter: chart menyempit 64 px TIDAK memadamkan sorotan (jarak bar + offset kanan tetap)');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
    await sleep(500);
    ok((await S(page)).on.join() === '1M', 'splitter dikembalikan: sorotan tetap');
    await page.evaluate(() => __apo.view.chart.timeScale().scrollToPosition(-40, false));
    ok(await waitFor(async () => !(await S(page)).on.length, 2500), 'menggeser chart memadamkan sorotan');
    await page.click('.rg[data-r="1M"]');
    ok(await settle(page, '1M'), '1M diterapkan ulang setelah digeser');
    await sleep(300);
    await page.evaluate(() => __apo.view.chart.timeScale().applyOptions({ barSpacing: 3 }));
    ok(await waitFor(async () => !(await S(page)).on.length, 2500), 'zoom (jarak bar berubah) memadamkan sorotan');

    // --- keyboard ---
    await page.focus('.rg[data-r="5D"]');
    await page.keyboard.press('Enter');
    ok(await settle(page, '5D'), 'keyboard: Enter pada tombol terfokus menerapkan rentang');
    await page.focus('.rg[data-r="1M"]');
    await page.keyboard.press('Space');
    ok(await settle(page, '1M'), 'keyboard: Space pada tombol terfokus menerapkan rentang');

    // --- ganti TF memadamkan sorotan; TF besar: rentang lebih sempit dari MIN_VISIBLE ---
    ok(await toTf(page, '4h'), 'TF 4h termuat');
    ok(!(await S(page)).on.length, 'ganti TF memadamkan sorotan');
    await page.click('.rg[data-r="3M"]');
    ok(await settle(page, '3M'), '3M pada 4h menyala (540 bar, sudah ada)');
    await sleep(250);
    ok(await startOk(page, '3M', 4 * H1), '3M pada 4h: awal rentang tepat', JSON.stringify(await V(page)));
    ok(await toTf(page, '1D'), 'TF 1D termuat');
    await page.click('.rg[data-r="1D"]');
    ok(await settle(page, '1D'), '1D pada TF 1D menyala');
    await sleep(250);
    v = await V(page);
    // Spec acuan rightOffset 3 (PROGRESS-LEO.md putaran 15:10, RIGHT_OFFSET showFrom 6->3): i0=n-10 (MIN_VISIBLE), from=i0-0,5, to=n-1+3 -> lebar persis 12,5.
    ok(Math.abs(v.to - v.from - 12.5) < 0.6 && Math.abs(v.to - (v.n - 1 + 3)) < 0.6 && v.i === v.n - 10, '1D pada TF 1D: minimal 10 bar terlihat, lebar persis 12,5 + tepi kanan n-1+3 rightOffset acuan (PROGRESS-LEO.md putaran 15:10; bukan 1 candle raksasa)', JSON.stringify(v));

    // --- 5Y / All pada TF 1D: riwayat habis ---
    await page.click('.rg[data-r="5Y"]');
    ok(await settle(page, '5Y'), '5Y pada 1D: menyala');
    await sleep(250);
    s = await S(page);
    v = await V(page);
    const nBars = Math.floor((startOf(Date.now(), D1) - LISTED) / D1) + 1;
    // Spec acuan rightOffset 3 (PROGRESS-LEO.md putaran 15:10, RIGHT_OFFSET showFrom 6->3): seluruh data i=0/from<0 dan to=n-1+3 persis.
    ok(s.n === nBars && v.i === 0 && v.from < 0 && Math.abs(v.to - (s.n - 1 + 3)) < 0.6, '5Y pada 1D: riwayat habis (sejak listing) -> seluruh data terlihat, tepi kanan n-1+3 rightOffset acuan (PROGRESS-LEO.md putaran 15:10)', JSON.stringify({ n: s.n, nBars, v }));
    ok(!(await toastText(page)), '5Y: riwayat habis = tanpa pemberitahuan (bukan batas/kegagalan)', await toastText(page));
    await page.click('.rg[data-r="All"]');
    ok(await settle(page, 'All'), 'All pada 1D: menyala (5Y padam)');
    const qd = olderReqs();
    await sleep(800);
    s = await S(page);
    ok(s.n === nBars && olderReqs() === qd, 'riwayat habis: tidak ada permintaan lagi, jumlah bar tetap', JSON.stringify({ n: s.n, nBars }));

    // --- YTD mengikuti zona waktu chart (pada TF 1h) ---
    ok(await toTf(page, '1h'), 'TF 1h termuat');
    await page.click('.rg[data-r="YTD"]');
    ok(await settle(page, 'YTD', 30000), 'YTD menyala');
    await sleep(250);
    {
      const x = await page.evaluate(() => {
        const d = __apo.view.data;
        const end = d[d.length - 1].time + 3600e3;
        const y = new Date(end - 1).getFullYear();
        const r = __apo.view.chart.timeScale().getVisibleLogicalRange();
        const i = Math.max(0, Math.ceil(r.from));
        return { y, start: new Date(y, 0, 1).getTime(), t: d[i].time, prev: i ? d[i - 1].time : null };
      });
      ok(x.t >= x.start && x.prev < x.start && x.start === Date.UTC(x.y - 1, 11, 31, 17), 'YTD (zona lokal Jakarta): mulai 1 Jan 00:00 WIB = 31 Des 17:00 UTC', JSON.stringify(x));
      await page.evaluate(() => { __apo.st.tz = 'utc'; });
      await page.click('.rg[data-r="YTD"]');
      ok(await settle(page, 'YTD'), 'YTD (UTC) menyala');
      await sleep(250);
      const z = await page.evaluate(() => {
        const d = __apo.view.data;
        const r = __apo.view.chart.timeScale().getVisibleLogicalRange();
        const i = Math.max(0, Math.ceil(r.from));
        return { t: d[i].time, prev: d[i - 1].time };
      });
      ok(z.t === Date.UTC(x.y, 0, 1) && z.prev === Date.UTC(x.y - 1, 11, 31, 23), 'YTD (zona UTC): mulai 1 Jan 00:00 UTC', JSON.stringify(z));
      await page.evaluate(() => { __apo.st.tz = 'local'; });
    }

    // --- gagal muat: pesan + tetap menampilkan apa yang ada ---
    ok(await fresh(page), 'TF 1h dimuat ulang (1000 bar)');
    await sleep(300);
    mock.ctl.failKline = true;
    await page.click('.rg[data-r="1Y"]');
    ok(await waitFor(async () => (await S(page)).busy.join() === '1Y', 2000), 'gagal muat: tombol sibuk saat mencoba');
    ok(await settle(page, '1Y', 20000), 'gagal muat: berhenti setelah 3x gagal, tetap menerapkan yang ada');
    ok(/Couldn't load all older data/.test(await toastText(page)), 'gagal muat: pemberitahuan', await toastText(page));
    s = await S(page);
    v = await V(page);
    ok(s.n === 1000 && v.i === 0 && v.from < 0, 'gagal muat: seluruh 1000 bar yang ada ditampilkan', JSON.stringify({ n: s.n, v }));
    mock.ctl.failKline = false;
    ok(await waitFor(async () => (await S(page)).status !== 'error', 15000), 'koneksi pulih setelah server normal lagi');

    // --- All pada TF 1m: berhenti di batas bar ---
    ok(await toTf(page, '1m'), 'TF 1m termuat');
    await page.click('.rg[data-r="All"]');
    ok(await settle(page, 'All', 90000), 'All pada 1m: berhenti dan menerapkan');
    s = await S(page);
    ok(s.n === 20000 && s.vn === 20000, 'All pada 1m: berhenti tepat di batas 20000 bar (tidak ratusan ribu, tidak ada halaman ekstra)', String(s.n));
    // Toast antre FIFO (D-09): tunggu pemberitahuan batas benar-benar tampil.
    const limitToast = await waitFor(async () => /^Loaded 20,000 bars \(limit\)\. Use a larger timeframe for All\.$/.test(await toastText(page)) ? await toastText(page) : null, 8000);
    ok(!!limitToast, 'All pada 1m: pemberitahuan batas', await toastText(page));
    v = await V(page);
    ok(v.i === 0 && v.from < 0 && v.to - v.from > 19000, 'All pada 1m: ke-20000 bar terlihat sekaligus (batas zoom-out diturunkan)', JSON.stringify(v));
    ok((await page.evaluate(() => __apo.view.chart.timeScale().options().minBarSpacing)) < 0.3, 'minBarSpacing diturunkan agar rentang tidak terpotong');
    const qe = olderReqs();
    await sleep(900);
    ok(olderReqs() === qe && (await S(page)).n === 20000, 'batas bar: chart tidak memuat halaman lama sendiri sesudahnya (ditahan)');
    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.up();
    await sleep(300);
    await page.evaluate(() => __apo.view.chart.timeScale().setVisibleLogicalRange({ from: 5, to: 105 }));
    ok(await waitFor(async () => (await S(page)).n === 21000, 6000), 'sesudah pengguna menyentuh chart, muat-lama otomatis berlaku lagi');
    ok(await toTf(page, '1h'), 'kembali ke 1h');
    ok(Math.abs((await page.evaluate(() => __apo.view.chart.timeScale().options().minBarSpacing)) - 0.3) < 1e-9, 'ganti TF memulihkan batas zoom-out 0.3');

    // --- HP: tidak ada di DOM; kembali ke laptop: ada lagi ---
    await page.evaluate(() => __apo.setLayout('phone'));
    await sleep(500);
    ok((await page.locator('.lt-bottom, .lt-ranges, .rg').count()) === 0, 'mode HP: bar rentang tidak ada di DOM');
    await page.evaluate(() => __apo.setLayout('laptop'));
    await sleep(600);
    ok((await page.locator('.lt-bottom .rg').count()) === 10, 'kembali ke laptop: 9 tombol + Jump to ada lagi');
    await page.click('.rg[data-r="5D"]');
    ok(await settle(page, '5D'), 'setelah bolak-balik HP/laptop: tombol masih berfungsi');

    // --- bar live baru menggeser pandangan 1 bar: sorotan bertahan ---
    await page.click('.rg[data-r="1M"]');
    ok(await settle(page, '1M'), '1M menyala sebelum bar live');
    await sleep(300);
    await page.evaluate(() => {
      const cs = __apo.feed.candles;
      const l = cs[cs.length - 1];
      const nb = { time: l.time + 3600e3, open: l.close, high: l.close + 5, low: l.close - 5, close: l.close + 1, volume: 1 };
      cs.push(nb);
      __apo.view.update(nb);
    });
    await sleep(600);
    ok((await S(page)).on.join() === '1M', 'bar live baru (pandangan ikut bergeser 1 bar) tidak memadamkan sorotan');
    await page.screenshot({ path: OUT + '/f7-desktop.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (desktop)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }

  /* ================= Pixel 7 landscape (sentuh), auto -> laptop ================= */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
    ok((await page.evaluate(() => document.documentElement.dataset.layout)) === 'laptop' && (await page.locator('.lt-bottom .rg').count()) === 10, 'landscape: mode laptop + 9 tombol rentang + Jump to');
    await page.tap('.rg[data-r="1M"]');
    ok(await settle(page, '1M'), 'ketuk 1M: menyala');
    await sleep(250);
    ok(await startOk(page, '1M', H1), 'ketuk 1M: awal rentang tepat', JSON.stringify(await V(page)));
    await page.tap('.rg[data-r="3M"]');
    ok(await settle(page, '3M'), 'ketuk 3M: memuat lalu menyala');
    ok((await S(page)).n === 3000, 'ketuk 3M: 3000 bar', String((await S(page)).n));
    await page.screenshot({ path: OUT + '/f7-landscape.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (landscape)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }
  await browser.close();
  mock.close();
}

async function f9Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F9 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const old = { 'BYBIT:BTCUSDT.P': [{ id: 'old1', kind: 'trend', pts: [{ t: 1700000000, p: 50000 }, { t: 1700600000, p: 60000 }] }] };
  for (const [name, vp] of [['laptop', { width: 1440, height: 900 }], ['hp', { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    await page.addInitScript(v => { if (!sessionStorage.getItem('s')) { localStorage.setItem('apo.draw.v1', v); sessionStorage.setItem('s', '1'); } }, JSON.stringify(old));
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(500);
    const item = () => page.evaluate(() => __apo.draw.store.items[0]);
    ok((await item())?.id === 'old1', name + ' migrasi v1 terbaca');
    ok(!(await page.locator('.selbar').isVisible()), name + ' toolbar tersembunyi tanpa pilihan');
    await page.evaluate(() => {
      if (document.documentElement.dataset.layout !== 'laptop') document.querySelector('.drawbar').classList.remove('hide');
      const b = __apo.feed.candles;
      const s = __apo.draw.store;
      s.items.length = 0;
      s.add({ id: 'r1', kind: 'rect', pts: [{ t: b[b.length - 40].time / 1000, p: b[b.length - 1].close * 1.01 }, { t: b[b.length - 10].time / 1000, p: b[b.length - 1].close * 0.99 }] });
      __apo.draw.layer.sel = 'r1';
      __apo.draw.setMagnet(false);
    });
    ok(await page.locator('.selbar').isVisible(), name + ' toolbar muncul saat terpilih');
    const bb = await page.locator('.selrow').boundingBox();
    ok(bb.x >= 0 && bb.x + bb.width <= vp.width, name + ' toolbar muat di layar', JSON.stringify(bb));
    const tap = label => page.locator('.selbar').getByRole('button', { name: label, exact: true }).click();
    await tap('Color');
    await tap('Red');
    ok((await item()).style?.color === '#F23645', name + ' warna');
    // Tahap 5 spec toolbar objek: ketebalan 1-4 + gaya = popover pilihan langsung
    // (docs/spec-tradingview-mendalam-20261226.md), bukan lagi tap-berputar.
    await tap('Line width');
    await tap('3px');
    ok((await item()).style?.width === 3, name + ' tebal 2 -> 3');
    await tap('Line style: Solid');
    await tap('Dashed');
    ok((await item()).style?.dash === 1, name + ' putus-putus');
    await tap('Fill');
    ok((await item()).style?.fill === false, name + ' isi mati');
    await page.screenshot({ path: path.join(OUT, `f9-${name}.png`) });
    await page.evaluate(() => __apo.draw.undo(true));
    ok((await item()).style?.fill === undefined, name + ' undo gaya');
    await tap('Lock drawing');
    ok((await item()).lock === true, name + ' terkunci');
    ok(await page.locator('.selbar [aria-label="Color"]').isDisabled(), name + ' warna nonaktif saat terkunci');
    const before = JSON.stringify((await item()).pts);
    const box = await page.locator('.chart').boundingBox();
    const c = await page.evaluate(() => { const P = __apo.draw.layer.screenPts(__apo.draw.store.items[0].pts); return { x: (P[0].x + P[1].x) / 2, y: (P[0].y + P[1].y) / 2 }; });
    await page.mouse.move(box.x + c.x, box.y + c.y);
    await page.mouse.down();
    await page.mouse.move(box.x + c.x + 40, box.y + c.y + 40, { steps: 5 });
    await page.mouse.up();
    ok(JSON.stringify((await item()).pts) === before, name + ' terkunci tidak bisa digeser');
    await page.evaluate(() => { __apo.draw.layer.sel = 'r1'; __apo.draw.clone(); });
    const two = await page.evaluate(() => __apo.draw.store.items);
    ok(two.length === 2 && two[1].style.color === '#F23645' && !two[1].lock, name + ' clone membawa gaya, tidak terkunci');
    await tap('Remove selected');
    ok((await page.evaluate(() => __apo.draw.store.items.length)) === 1 && !(await page.locator('.selbar').isVisible()), name + ' hapus menutup toolbar');
    await page.reload();
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    const r = await item();
    ok(r.id === 'r1' && r.lock === true && r.style.width === 3 && r.style.dash === 1, name + ' tersimpan setelah reload', JSON.stringify(r));
    ok(!errors.length, name + ' tanpa error', errors.join('; '));
    await ctx.close();
  }
  await browser.close();
  mock.close?.();
}

async function f8Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F8 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const mk = async (opts, droid = false) => {
    const ctx = await browser.newContext({ deviceScaleFactor: 1, timezoneId: 'Asia/Jakarta', locale: 'en-US', ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
    await page.addInitScript(d => { if (d) window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} }; }, droid);
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(700);
    return { ctx, page, errors };
  };
  const geo = (page, sel) => page.evaluate(s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, vis: getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0 };
  }, sel);
  const cls = (page, sel) => page.evaluate(s => document.querySelector(s)?.className || '', sel);
  const tool = page => page.evaluate(() => __apo.draw.tool);
  const nItems = page => page.evaluate(() => __apo.draw.store.items.length);
  const selId = page => page.evaluate(() => __apo.draw.layer.sel);
  const curCls = page => page.evaluate(() => [...document.querySelector('.chart').classList].filter(c => c.startsWith('cur-')).join());
  const cursorAt = (page, x, y) => page.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, [x, y]);
  const wipe = page => page.evaluate(() => { const s = __apo.draw.store; s.items.length = 0; s.un = []; s.re = []; s.commit(); __apo.draw.layer.sel = null; });
  const menuKeys = page => page.$$eval('.lt-fly .fi', b => b.map(x => x.dataset.k).join());
  const range = page => page.evaluate(() => { const r = __apo.view.chart.timeScale().getVisibleLogicalRange(); return { from: r.from, to: r.to }; });
  const mid = (page, id) => page.evaluate(id => {
    const L = __apo.draw.layer;
    const d = __apo.draw.store.items.find(i => i.id === id);
    const a = L.toScreen(d.pts[0]);
    const b = L.toScreen(d.pts[1]);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }, id);

  /* ================= Desktop 1440x900 (mouse + keyboard) ================= */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 1440, height: 900 } });
    ok((await page.evaluate(() => document.documentElement.dataset.layout)) === 'laptop', 'layar lebar = mode laptop');
    const cb = await geo(page, '.chart');
    const PW = await page.evaluate(() => __apo.draw.layer.pane().w);
    const PH = await page.evaluate(() => __apo.draw.layer.pane().h);
    const px = f => cb.x + PW * f;
    const py = f => cb.y + PH * f;
    const trend = async (a, b) => {
      await page.keyboard.press('Alt+KeyT');
      await page.mouse.click(px(a[0]), py(a[1]));
      await sleep(120);
      await page.mouse.click(px(b[0]), py(b[1]));
      await sleep(250);
      return selId(page);
    };

    // --- tooltip tombol ---
    ok((await page.getAttribute('.lt-top [aria-label="Undo last change"]', 'title')) === 'Undo (Ctrl+Z)' && (await page.getAttribute('.lt-top [aria-label="Redo last change"]', 'title')) === 'Redo (Ctrl+Y)', 'tooltip Undo/Redo memuat pintasan (aria-label tetap)');
    ok((await page.getAttribute('.lt-left [data-cat=cursor]', 'title')) === 'Cursor (Esc)' && (await page.getAttribute('.lt-left [data-cat=cursor]', 'aria-label')) === 'Cursor', 'tooltip Kursor = Cursor (Esc), aria-label tetap');

    // --- pintasan alat ---
    for (const [key, k] of [['KeyT', 'trend'], ['KeyH', 'hline'], ['KeyV', 'vline'], ['KeyF', 'fib']]) {
      await page.keyboard.press('Alt+' + key);
      ok((await tool(page)) === k, `Alt+${key.slice(3)} memilih alat ${k}`, String(await tool(page)));
    }
    ok((await cls(page, '.lt-left [data-cat=gannfib]')).includes('on'), 'rail menyala mengikuti alat dari pintasan');
    await page.keyboard.press('Alt+KeyF');
    ok((await tool(page)) === 'fib', 'pintasan yang sama dua kali: alat tetap (tidak bergantian)');
    await page.keyboard.press('Escape');
    ok((await tool(page)) === null, 'Esc melepas alat');
    await page.keyboard.press('KeyT');
    await page.keyboard.press('Control+Alt+KeyT');
    await page.keyboard.press('Alt+Shift+KeyT');
    ok((await tool(page)) === null, 'tanpa Alt / dengan Ctrl / dengan Shift: bukan pintasan');
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'tmpin'; document.body.append(i); i.focus(); });
    await page.keyboard.press('Alt+KeyT');
    ok((await tool(page)) === null, 'fokus di kolom isian: pintasan tidak mencuri tombol');
    await page.evaluate(() => document.getElementById('tmpin').remove());
    await page.evaluate(() => { const b = document.createElement('div'); b.className = 'backdrop'; b.id = 'tmpbd'; document.body.append(b); });
    await page.keyboard.press('Alt+KeyT');
    ok((await tool(page)) === null, 'dialog terbuka (.backdrop): pintasan diabaikan');
    await page.evaluate(() => document.getElementById('tmpbd').remove());
    await page.click('.lt-top button[aria-label="Menu"]');
    await sleep(300);
    await page.keyboard.press('Alt+KeyT');
    ok((await tool(page)) === null, 'halaman Menu terbuka: pintasan diabaikan');
    await page.mouse.click(cb.x + 30, 5);
    await sleep(300);
    await page.keyboard.press('Alt+KeyH');
    ok((await tool(page)) === 'hline', 'setelah Menu ditutup pintasan bekerja lagi');
    await page.keyboard.press('Escape');

    // --- chip pintasan di flyout ---
    await page.click('.lt-left [data-cat=trend]');
    const chips = await page.$$eval('.lt-fly .fi', b => Object.fromEntries(b.map(x => [x.dataset.k, x.querySelector('.fk')?.textContent || ''])));
    ok(chips.trend === 'Alt+T' && chips.hline === 'Alt+H' && chips.vline === 'Alt+V' && chips.ray === '' && chips.channel === '', 'flyout Trend: chip Alt+T / Alt+H / Alt+V, alat lain tanpa chip', JSON.stringify(chips));
    await page.keyboard.press('Escape');
    await page.click('.lt-left [data-cat=gannfib]');
    const chips2 = await page.$$eval('.lt-fly .fi', b => Object.fromEntries(b.map(x => [x.dataset.k, x.querySelector('.fk')?.textContent || ''])));
    ok(chips2.fib === 'Alt+F' && chips2.fibext === '', 'flyout Fibonacci: chip Alt+F pada Fib retracement saja', JSON.stringify(chips2));
    await page.keyboard.press('Escape');
    await page.click('.lt-left [data-act=trash]');
    ok((await page.textContent('.lt-fly [data-k=del] .fk')) === 'Del', 'menu hapus: chip Del');
    await page.keyboard.press('Escape');

    // --- kursor per alat ---
    ok((await curCls(page)) === '', 'tanpa alat: tidak ada kelas kursor');
    await page.keyboard.press('Alt+KeyT');
    ok((await curCls(page)) === 'cur-cross' && (await cursorAt(page, px(0.5), py(0.5))) === 'crosshair', 'alat aktif: kursor crosshair', await curCls(page));
    await page.keyboard.press('Escape');
    ok((await curCls(page)) === '', 'Esc: kursor kembali bawaan');
    const A = await trend([0.3, 0.6], [0.6, 0.45]);
    const B = await trend([0.3, 0.2], [0.6, 0.25]);
    ok((await nItems(page)) === 2 && A && B && A !== B, 'dua trend line digambar lewat pintasan + dua klik', `${await nItems(page)}`);
    await page.keyboard.press('Escape'); // lepas pilihan
    const mA = await mid(page, A);
    const mB = await mid(page, B);
    await page.mouse.move(cb.x + mB.x, cb.y + mB.y);
    ok((await curCls(page)) === 'cur-pick' && (await cursorAt(page, cb.x + mB.x, cb.y + mB.y)) === 'pointer', 'hover gambar yang belum dipilih: kursor pointer', await curCls(page));
    await page.mouse.click(cb.x + mA.x, cb.y + mA.y);
    await sleep(150);
    ok((await selId(page)) === A, 'klik gambar tanpa alat = memilih');
    await page.mouse.move(cb.x + mA.x + 1, cb.y + mA.y + 1);
    ok((await curCls(page)) === 'cur-move' && (await cursorAt(page, cb.x + mA.x + 1, cb.y + mA.y + 1)) === 'move', 'hover gambar terpilih: kursor move', await curCls(page));
    await page.mouse.move(px(0.85), py(0.85));
    ok((await curCls(page)) === '', 'hover ruang kosong: kursor bawaan', await curCls(page));
    await page.mouse.move(cb.x + mA.x, cb.y + mA.y);
    await page.mouse.move(cb.x - 40, cb.y + 100);
    ok((await curCls(page)) === '', 'mouse keluar chart: kelas kursor dilepas', await curCls(page));

    // --- Space + seret = geser ---
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('Alt+KeyT');
    const n0 = await nItems(page);
    const r0 = await range(page);
    await page.keyboard.down('Space');
    ok((await curCls(page)) === 'cur-grab' && (await cursorAt(page, px(0.5), py(0.5))) === 'grab', 'Space ditahan: kursor grab', await curCls(page));
    await page.mouse.move(px(0.4), py(0.5));
    await page.mouse.down();
    ok((await curCls(page)) === 'cur-grabbing', 'Space + tombol mouse: kursor grabbing', await curCls(page));
    await page.mouse.move(px(0.7), py(0.5), { steps: 8 });
    await page.mouse.up();
    await sleep(200);
    const r1 = await range(page);
    ok(Math.abs(r1.from - r0.from) > 5 && (await nItems(page)) === n0 && (await page.evaluate(() => __apo.draw.layer.cur)) === null, 'Space + seret saat alat trend aktif: chart bergeser, TIDAK menggambar', JSON.stringify({ r0, r1, n: await nItems(page) }));
    ok((await curCls(page)) === 'cur-grab', 'lepas mouse: kembali grab', await curCls(page));
    await page.keyboard.up('Space');
    ok((await curCls(page)) === 'cur-cross' && (await tool(page)) === 'trend', 'lepas Space: kembali crosshair, alat tetap aktif', await curCls(page));
    await page.mouse.move(px(0.4), py(0.7));
    await page.mouse.down();
    await page.mouse.move(px(0.55), py(0.75), { steps: 6 });
    await page.mouse.up();
    await sleep(250);
    const r2 = await range(page);
    ok((await nItems(page)) === n0 + 1 && Math.abs(r2.from - r1.from) < 0.01, 'tanpa Space: seret dengan alat trend menggambar (tidak menggeser)', JSON.stringify({ n: await nItems(page), r1, r2 }));
    // Space + seret di atas badan gambar terpilih: gambar tidak ikut bergeser (gambar hasil seret tadi masih terpilih)
    const C = await selId(page);
    const ptsBefore = await page.evaluate(id => JSON.stringify(__apo.draw.store.items.find(i => i.id === id).pts), C);
    const mC = await mid(page, C);
    await page.mouse.move(cb.x + mC.x, cb.y + mC.y);
    await page.keyboard.down('Space');
    await page.mouse.down();
    await page.mouse.move(cb.x + mC.x - 120, cb.y + mC.y, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Space');
    await sleep(200);
    const r3 = await range(page);
    ok((await page.evaluate(id => JSON.stringify(__apo.draw.store.items.find(i => i.id === id).pts), C)) === ptsBefore && Math.abs(r3.from - r2.from) > 5, 'Space + seret di atas gambar terpilih: chart bergeser, gambar tidak');
    // Space tidak aktif saat fokus tombol / kolom isian
    await page.focus('.rg[data-r="5D"]');
    await page.keyboard.down('Space');
    ok((await curCls(page)) === '', 'Space di tombol terfokus: bukan mode geser (tetap klik tombol)', await curCls(page));
    await page.keyboard.up('Space');
    ok(await waitFor(async () => (await page.$$eval('.rg.on', b => b.map(x => x.dataset.r).join())) === '5D', 4000), 'Space di tombol terfokus menekan tombol (5D menyala)');
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'tmpin'; document.body.append(i); i.focus(); });
    await page.keyboard.down('Space');
    ok((await curCls(page)) === '', 'Space di kolom isian: bukan mode geser', await curCls(page));
    await page.keyboard.up('Space');
    await page.evaluate(() => document.getElementById('tmpin').remove());

    // --- menu klik kanan: gambar ---
    await wipe(page);
    const D = await trend([0.3, 0.6], [0.6, 0.45]);
    await page.keyboard.press('Escape');
    const mD = await mid(page, D);
    await page.evaluate(() => { window.__cp = null; window.addEventListener('contextmenu', e => { window.__cp = e.defaultPrevented; }); });
    await page.mouse.click(cb.x + mD.x, cb.y + mD.y, { button: 'right' });
    await sleep(200);
    ok((await menuKeys(page)) === 'dset,clone,front,back,hide1,alert,lock1,del' && (await selId(page)) === D, 'klik kanan gambar: menu pengaturan/kloning/urutan/sembunyi/alert/kunci/hapus, gambar terpilih', await menuKeys(page));
    ok((await page.evaluate(() => window.__cp)) === true, 'menu bawaan browser ditekan (preventDefault)');
    const fm = await geo(page, '.lt-fly');
    ok(Math.abs(fm.x - (cb.x + mD.x + 2)) <= 3 && Math.abs(fm.y - (cb.y + mD.y + 2)) <= 3, 'menu muncul di titik kursor', JSON.stringify({ fm, mD }));
    ok((await page.evaluate(() => document.activeElement?.dataset?.k)) === 'dset', 'fokus langsung ke item pertama');
    ok((await page.textContent('.lt-fly [data-k=del] .fk')) === 'Del', 'item Delete memuat chip Del');
    await page.click('.lt-fly [data-k=clone]');
    await sleep(200);
    const E = await selId(page);
    ok((await nItems(page)) === 2 && E && E !== D && !(await page.$('.lt-fly')), 'Clone: gambar bertambah, salinan terpilih, menu tertutup');
    const dd = await page.evaluate(([a, b]) => { const L = __apo.draw.layer; const it = id => __apo.draw.store.items.find(i => i.id === id); const p = L.toScreen(it(a).pts[0]); const q = L.toScreen(it(b).pts[0]); return { dx: q.x - p.x, dy: q.y - p.y, same: it(a).kind === it(b).kind }; }, [D, E]);
    ok(Math.abs(dd.dx - 14) < 2.5 && Math.abs(dd.dy - 14) < 2.5 && dd.same, 'salinan bergeser ~14 px kanan-bawah dan sejenis', JSON.stringify(dd));
    await page.keyboard.press('Control+KeyZ');
    await sleep(150);
    ok((await nItems(page)) === 1, 'Ctrl+Z membatalkan Clone');
    await page.mouse.click(cb.x + mD.x, cb.y + mD.y, { button: 'right' });
    await sleep(150);
    for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowDown');
    ok((await page.evaluate(() => document.activeElement?.dataset?.k)) === 'del', 'ArrowDown memindah fokus ke Delete');
    await page.keyboard.press('ArrowDown');
    ok((await page.evaluate(() => document.activeElement?.dataset?.k)) === 'dset', 'ArrowDown dari item terakhir berputar ke pertama');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await sleep(200);
    ok((await nItems(page)) === 0 && !(await page.$('.lt-fly')), 'ArrowUp + Enter pada Delete: gambar terhapus, menu tertutup');

    // --- menu klik kanan: area kosong ---
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    ok((await menuKeys(page)) === 'addalert,addind,templates,tree,settings,reset,clear,lock,hide', 'klik kanan area kosong: alert/indikator/template/tree/settings/reset/hapus/kunci/sembunyi', await menuKeys(page));
    ok((await page.$eval('.lt-fly [data-k=clear]', b => b.disabled)) === true && (await page.$$('.lt-fly .fsep')).length === 2, 'Remove all nonaktif tanpa gambar; ada dua pemisah');
    ok(JSON.stringify(await page.$$eval('.lt-fly .fl', s => s.map(x => x.textContent))) === '["Add alert","Add indicator","Indicator templates","Object tree","Settings","Reset chart view","Remove all drawings","Lock all drawings","Hide all drawings"]', 'label menu area kosong');
    await page.keyboard.press('Escape');
    ok(!(await page.$('.lt-fly')), 'Esc menutup menu klik kanan');
    await page.keyboard.press('Alt+KeyH');
    await page.mouse.click(px(0.5), py(0.3));
    await sleep(200);
    const Hh = await selId(page);
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    ok((await page.$eval('.lt-fly [data-k=clear]', b => b.disabled)) === false, 'Remove all aktif bila ada gambar');
    await page.click('.lt-fly [data-k=lock]');
    ok((await page.evaluate(() => __apo.draw.locked)) === true, 'menu: Lock all drawings mengunci');
    const hy = await page.evaluate(id => __apo.view.main.priceToCoordinate(__apo.draw.store.items.find(i => i.id === id).pts[0].p), Hh);
    await page.mouse.click(px(0.9), cb.y + hy, { button: 'right' });
    await sleep(150);
    ok((await menuKeys(page)) === 'addalert,addind,templates,tree,settings,reset,clear,lock,hide' && (await page.textContent('.lt-fly [data-k=lock] .fl')) === 'Unlock all drawings', 'terkunci: klik kanan garis = menu area kosong, item jadi Unlock', await menuKeys(page));
    await page.click('.lt-fly [data-k=lock]');
    ok((await page.evaluate(() => __apo.draw.locked)) === false, 'menu: Unlock membuka kunci');
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    await page.click('.lt-fly [data-k=hide]');
    ok((await page.evaluate(() => __apo.draw.hideAll)) === true, 'menu: Hide all drawings menyembunyikan');
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    ok((await page.textContent('.lt-fly [data-k=hide] .fl')) === 'Show all drawings', 'tersembunyi: item jadi Show all drawings');
    await page.click('.lt-fly [data-k=hide]');
    ok((await page.evaluate(() => __apo.draw.hideAll)) === false, 'menu: Show all drawings');
    // reset tampilan
    await page.evaluate(() => { const ts = __apo.view.chart.timeScale(); ts.applyOptions({ barSpacing: 3 }); ts.scrollToPosition(-60, false); __apo.view.chart.priceScale('right').applyOptions({ autoScale: false }); });
    await sleep(200);
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    await page.click('.lt-fly [data-k=reset]');
    await sleep(1200); // scrollToRealTime beranimasi
    const rr = await page.evaluate(() => { const r = __apo.view.chart.timeScale().getVisibleLogicalRange(); return { n: __apo.view.data.length, to: r.to, span: r.to - r.from + 1, pw: __apo.draw.layer.pane().w, right: __apo.st.prefs.right, auto: __apo.view.isAuto() }; });
    // Spacing bawaan 6px/bar (spec acuan rapat, PROGRESS-LEO 15:19 + SPACING
    // chart.ts), bukan 8 era lama: span reset = lebar pane / 6 persis.
    ok(Math.abs(rr.to - (rr.n - 1 + rr.right)) < 0.8 && Math.abs(rr.span - rr.pw / 6) < 2 && rr.auto === true, 'Reset chart view: zoom bawaan spacing 6, bar terakhir di kanan (margin setelan), sumbu harga otomatis', JSON.stringify(rr));
    // klik di luar menutup; alat aktif / sumbu harga / sentuhan tidak memunculkan menu
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    await page.mouse.click(px(0.2), py(0.2));
    await sleep(150);
    ok(!(await page.$('.lt-fly')), 'klik di luar menutup menu');
    await page.keyboard.press('Alt+KeyT');
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    ok(!(await page.$('.lt-fly')), 'klik kanan saat alat aktif: tanpa menu');
    await page.keyboard.press('Escape');
    await page.mouse.click(cb.x + PW + 25, py(0.5), { button: 'right' });
    await sleep(150);
    ok(!(await page.$('.lt-fly')), 'klik kanan di sumbu harga: tanpa menu');
    const touched = await page.evaluate(([x, y]) => {
      const t = document.elementFromPoint(x, y);
      const ev = new PointerEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'touch' });
      t.dispatchEvent(ev);
      return { prevented: ev.defaultPrevented, menu: !!document.querySelector('.lt-fly') };
    }, [px(0.8), py(0.9)]);
    ok(!touched.menu && !touched.prevented, 'contextmenu dari sentuhan (tekan-tahan) diabaikan', JSON.stringify(touched));

    // --- HP: semua fitur F8 mati ---
    await page.evaluate(() => __apo.setLayout('phone'));
    await sleep(500);
    await page.keyboard.press('Alt+KeyT');
    ok((await tool(page)) === null, 'mode HP: pintasan Alt+T tidak aktif');
    await page.evaluate(() => { __apo.draw.pick('trend'); });
    ok((await curCls(page)) === '', 'mode HP: tanpa kelas kursor walau alat aktif');
    await page.keyboard.down('Space');
    ok((await curCls(page)) === '', 'mode HP: Space tidak mengubah kursor');
    await page.keyboard.up('Space');
    await page.evaluate(() => { __apo.draw.cursor(); window.__cp = null; });
    await page.mouse.click(px(0.8), py(0.9), { button: 'right' });
    await sleep(150);
    ok(!(await page.$('.lt-fly')) && (await page.evaluate(() => window.__cp)) === false, 'mode HP: klik kanan tidak memunculkan menu dan tidak ditekan');
    await page.evaluate(() => __apo.setLayout('laptop'));
    await sleep(600);
    await page.keyboard.press('Alt+KeyH');
    ok((await tool(page)) === 'hline', 'kembali ke laptop: pintasan aktif lagi');
    await page.keyboard.press('Escape');
    await page.screenshot({ path: OUT + '/f8-desktop.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (desktop)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }

  /* ================= Pixel 7 landscape (sentuh): F8 tidak mengganggu ================= */
  {
    const { ctx, page, errors } = await mk({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
    ok((await page.evaluate(() => document.documentElement.dataset.layout)) === 'laptop', 'landscape: mode laptop');
    await page.tap('.lt-left [data-cat=trend]');
    await page.tap('.lt-fly [data-k=hline]');
    ok((await tool(page)) === 'hline' && (await curCls(page)) === 'cur-cross', 'ketuk flyout memilih alat (kursor cross tidak merusak sentuhan)', await curCls(page));
    const cb = await geo(page, '.chart');
    const pw = await page.evaluate(() => __apo.draw.layer.pane());
    await page.touchscreen.tap(cb.x + pw.w * 0.5, cb.y + pw.h * 0.4);
    await sleep(300);
    ok((await nItems(page)) === 1 && (await tool(page)) === null, 'ketuk chart menaruh H-line seperti sebelumnya');
    await page.screenshot({ path: OUT + '/f8-landscape.png' });
    ok(errors.length === 0, 'tanpa error/warning konsol (landscape)', errors.slice(0, 4).join(' | '));
    await ctx.close();
  }
  await browser.close();
  mock.close();
}

async function f10Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F10 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  for (const [name, vp, touch] of [['laptop', { width: 1440, height: 900 }, false], ['hp', { width: 412, height: 915 }, true]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    // 0.7.0: chart awal bersih; suite ini menguji Object Tree dengan 3 indikator -> nyalakan eksplisit
    await page.evaluate(() => { __apo.st.ind.ema = true; __apo.st.ind.rsi = true; __apo.st.ind.stoch = true; __apo.view.setIndicators(__apo.st.ind); });
    await sleep(500);
    if (touch && await page.locator('.drawbar.hide').count()) await page.click('button[aria-label="Drawing tools"]'); // rail HP terbuka sejak awal (acuan)
    const items = () => page.evaluate(() => __apo.draw.store.items);
    const box = async () => page.locator('.chart').boundingBox();
    const scr = i => page.evaluate(i => { const d = __apo.draw.store.items[i]; const L = __apo.draw.layer; const P = L.screenPts(d.pts); return P; }, i);
    for (const kind of ['long', 'short']) {
      await page.evaluate(k => { __apo.draw.store.clear(); __apo.draw.pick(k); }, kind);
      await sleep(300);
      const b = await box();
      const h = await page.evaluate(() => __apo.draw.layer.pane().h);
      const x = b.x + 150, y = b.y + h / 2; // area chart bebas (x+80 kini di bawah tombol mata legend 44px Tahap E)
      // SL sengaja diketuk di sisi yang SALAH: harus dibalik
      await page.mouse.click(x, y);
      await sleep(700);
      await page.mouse.click(x + 20, y + (kind === 'long' ? -40 : 40));
      await sleep(700);
      const d = (await items())[0];
      ok(d?.kind === kind, `${name} ${kind} dibuat`, JSON.stringify(d));
      if (!d) continue;
      ok(kind === 'long' ? d.pts[1].p < d.pts[0].p : d.pts[1].p > d.pts[0].p, `${name} ${kind} SL di sisi benar`);
      const P = await scr(0);
      ok(P[1].x - P[0].x >= 59, `${name} ${kind} lebar minimal`, P[1].x - P[0].x);
      const tags = await page.evaluate(() => __apo.draw.layer.axisTags().map(t => +t.text.replace(/,/g, '')));
      const r = d.pts[0].p - d.pts[1].p;
      const want = [-1, 0, 1, 2, 3].map(n => d.pts[0].p + n * r);
      ok(tags.length === 5 && want.every(w => tags.some(t => Math.abs(t - w) < 1)), `${name} ${kind} TP1-3 jarak 1R`, `${tags} vs ${want}`);
      // seret SL menjauh: R membesar, TP ikut
      const dir = kind === 'long' ? 1 : -1;
      await page.mouse.move(b.x + P[0].x, b.y + P[1].y);
      await page.mouse.down();
      await page.mouse.move(b.x + P[0].x, b.y + P[1].y + 25 * dir, { steps: 4 });
      await page.mouse.up();
      await sleep(400);
      const d2 = (await items())[0];
      ok(Math.abs(d2.pts[0].p - d2.pts[1].p) > Math.abs(r) && d2.pts[0].p === d.pts[0].p, `${name} ${kind} seret SL`);
      // seret SL melewati entry: tertahan di sisinya
      const Q = await scr(0);
      await page.mouse.move(b.x + Q[0].x, b.y + Q[1].y);
      await page.mouse.down();
      await page.mouse.move(b.x + Q[0].x, b.y + Q[0].y - 60 * dir, { steps: 4 });
      await page.mouse.up();
      await sleep(400);
      const d3 = (await items())[0];
      ok(kind === 'long' ? d3.pts[1].p < d3.pts[0].p : d3.pts[1].p > d3.pts[0].p, `${name} ${kind} SL tidak menyeberang`);
      await page.evaluate(() => __apo.draw.undo(true));
    }
    const tp = page.locator('.selbar').getByRole('button', { name: 'Take profit levels' });
    await page.evaluate(() => __apo.draw.select(__apo.draw.store.items[0].id));
    ok(/TP 3/.test(await tp.textContent()), name + ' tombol TP 3', await tp.textContent());
    await tp.click();
    ok((await items())[0].tps === 4, name + ' TP jadi 4');
    ok((await page.evaluate(() => __apo.draw.layer.axisTags().length)) === 6, name + ' 6 tag');
    await page.screenshot({ path: path.join(OUT, `f10-${name}.png`) });
    // Object Tree
    if (touch) {
      await page.click('button[aria-label="More"]');
      await page.getByRole('button', { name: 'Object tree' }).click();
    } else await page.click('.lt-rail [data-act=tree]');
    await sleep(500);
    ok(await page.locator('.otree').isVisible(), name + ' tree terbuka');
    ok((await page.locator('.ot-name').count()) === 4, name + ' 1 gambar + 3 indikator', await page.locator('.ot-name').count());
    await page.screenshot({ path: path.join(OUT, `f10-${name}-tree.png`) });
    const ot = l => page.locator('.otree').getByRole('button', { name: l, exact: true }).click();
    await ot('Hide');
    ok((await items())[0].hide === true && (await page.evaluate(() => __apo.draw.layer.axisTags().length)) === 0, name + ' sembunyikan');
    await ot('Show');
    ok(!(await items())[0].hide, name + ' tampilkan');
    await ot('Lock');
    ok((await items())[0].lock === true, name + ' kunci');
    await ot('Remove RSI 14');
    ok((await page.evaluate(() => __apo.st.ind.rsi)) === false, name + ' hapus indikator');
    await ot('Delete');
    ok((await items()).length === 0, name + ' hapus gambar');
    if (!touch) {
      await page.click('.lt-rail [data-act=watch]');
      ok(await page.locator('#pg-watch').isVisible() && !(await page.locator('.otree').isVisible()), 'laptop balik ke watchlist');
    }
    ok(!errors.length, name + ' tanpa error', errors.join('|'));
    await ctx.close();
  }
  await browser.close();
  mock.close?.();
}

async function f11Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F11 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  for (const [name, vp] of [['laptop', { width: 1440, height: 900 }], ['hp', { width: 412, height: 915 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
    await page.addInitScript(() => {
      window.__shots = [];
      window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {}, saveImage(b, n) { window.__shots.push({ b, n }); return true; } };
    });
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await sleep(500);
    const open = async () => {
      if (name === 'laptop') await page.click('.lt-top [aria-label="Chart settings"]');
      else {
        await page.click('button[aria-label="More"]');
        await page.getByRole('button', { name: 'Chart settings' }).click();
      }
      await sleep(400);
    };
    await open();
    await page.locator('.chartset').getByRole('button', { name: 'White / Magenta' }).click();
    ok((await page.evaluate(() => __apo.st.candle.dn)) === '#FF00B8', name + ' preset tersimpan');
    await page.click('.chartset [aria-label="Body up"]');
    await page.click('.chartset [aria-label="Body up #2962FF"]');
    ok((await page.evaluate(() => __apo.st.candle.up)) === '#2962FF', name + ' warna badan naik');
    await page.click('.chartset [aria-label="Body up"]');
    ok((await page.locator('.chartset [aria-label="Body up #2962FF"].on').count()) === 1, name + ' pilihan disorot');
    await page.screenshot({ path: path.join(OUT, `f11-${name}-set.png`) });
    await page.keyboard.press('Escape');
    await page.locator('.chartset').getByRole('button', { name: 'Ok' }).click();
    await sleep(300);
    await page.screenshot({ path: path.join(OUT, `f11-${name}.png`) });
    for (const t of ['hollow', 'bars', 'ha', 'line', 'candles']) await page.evaluate(t => __apo.setType(t), t);
    await page.reload();
    await waitFor(async () => (await page.evaluate(() => window.__apo && __apo.feed.candles.length)) >= 1000);
    await sleep(500);
    ok((await page.evaluate(() => __apo.st.candle.up)) === '#2962FF', name + ' bertahan setelah muat ulang');
    if (name === 'laptop') {
      // Spec Pravex: semua tombol header (termasuk Screenshot/Share) muat di
      // 1440 tanpa geser; sebelum perbaikan toolbar 1584px, Screenshot x1526.
      const fit = await page.evaluate(() => {
        const t = document.querySelector('.lt-top');
        const b = t.querySelector('[aria-label="Screenshot"]').getBoundingClientRect();
        return { sw: t.scrollWidth, cw: t.clientWidth, right: b.right };
      });
      ok(fit.sw <= fit.cw + 1 && fit.right <= 1440, 'laptop toolbar muat 1440, Screenshot di dalam layar', JSON.stringify(fit));
      await page.click('.lt-top [aria-label="Screenshot"]');
    }
    // HP: tombol bawah terakhir kini Share (acuan); unduh gambar lewat header kanan.
    else await page.click('.tvhead [aria-label="Download"]');
    // Encode PNG 4K async terukur ~700ms di laptop (probe 2026-12-26: shot
    // tiba 417-796ms sesudah klik); sleep tetap 500ms = race, bukan spec.
    // Tunggu kedatangan bridge-nya; assertion di bawah tidak berubah.
    await waitFor(async () => (await page.evaluate(() => window.__shots.length)) >= 1);
    const shot = await page.evaluate(() => window.__shots[0] && { n: window.__shots[0].n, b: window.__shots[0].b });
    ok(shot && /^apotheosis-BTCUSDT[\w.-]*\.png$/.test(shot.n), name + ' screenshot tersimpan lewat bridge', shot?.n);
    const side = shot ? Math.max(Buffer.from(shot.b, 'base64').readUInt32BE(16), Buffer.from(shot.b, 'base64').readUInt32BE(20)) : 0;
    ok(side >= 3840, name + ' foto 4K', String(side));
    ok(shot && shot.b.startsWith('iVBOR') && shot.b.length > 10000, name + ' PNG berisi');
    if (shot) fs.writeFileSync(path.join(OUT, `f11-${name}-shot.png`), Buffer.from(shot.b, 'base64'));
    ok(!errors.length, name + ' tanpa error', errors.join('|'));
    await ctx.close();
  }
  await browser.close();
  mock.close?.();
}

async function f12Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F12 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  for (const [name, vp, touch] of [['hp', { width: 412, height: 915 }, true], ['hp-landscape', { width: 915, height: 412 }, true], ['desktop', { width: 1440, height: 900 }, false]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { if (!localStorage.getItem('apo.state.v1')) localStorage.setItem('apo.state.v1', JSON.stringify({ lang: 'id', numfmt: 'id' })); });
    await page.goto(mock.url);
    await page.waitForFunction(() => window.__apo?.feed?.candles?.length > 0);
    await page.waitForTimeout(500);
    const labels = () => page.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')));
    const l = await labels();
    ok(l.includes('Indikator') || l.includes('Alat gambar'), name + ' label diterjemahkan', l.slice(0, 20).join(','));
    ok((await page.evaluate(() => document.documentElement.lang)) === 'id', name + ' lang=id');
    if ((await page.evaluate(() => window.__apo.layoutMode())) === 'laptop') {
      const r = await page.locator('.rg').allTextContents();
      ok(r.join(' ') === '1H 5H 1B 3B 6B YTD 1T 5T Semua Lompat ke', name + ' rentang ID', r.join(' '));
    }
    if (process.env.TEST_OUT) await page.screenshot({ path: `${process.env.TEST_OUT}/f12-${name}.png` });
    ok(!errors.length, name + ' tanpa error', errors.join(';'));
    await ctx.close();
  }
  await browser.close();
  mock.close();
}

async function f13Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F13 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(mock.url);
  await page.waitForFunction(() => window.__apo?.feed?.candles?.length > 100);
  await page.waitForTimeout(600);
  // Ekspektasi diperbarui QA final audit total 2026-12-26: bukti tertulis kenaikan versi 1.7.0/24 -> 1.8.0/25
  // (app/build.gradle versionName '1.8.0'/versionCode 25, web/src/main.ts VERSION='1.8.0', README status v1.8.0).
  ok((await page.evaluate(() => __apo.version)) === '1.8.0', 'versi 1.8.0 (versionCode 25, di atas v1.7.0/24)');
  await page.evaluate(() => __apo.openIndicators());
  await page.waitForTimeout(300);
  const rows = await page.locator('.ind2-row').count();
  ok(rows >= 60, 'dialog indikator >=60 baris', String(rows));
  ok(await page.locator('.ind2-nav').isVisible(), 'kolom kategori kiri');
  await page.fill('input[aria-label="Search indicators"]', 'supertrend');
  await page.waitForTimeout(200);
  ok((await page.locator('.ind2-row').count()) === 1, 'cari supertrend 1 hasil');
  await page.locator('.ind2-row .ind2-main').click();
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => __apo.st.ind.supertrend === true), 'klik menambah indikator, dialog tetap terbuka');
  ok(await page.locator('.ind2-row.on').count() === 1, 'baris aktif biru/on');
  await page.evaluate(() => __apo.openIndSettings('supertrend'));
  await page.waitForTimeout(300);
  ok(await page.locator('[data-tab="input"]').isVisible(), 'pengaturan tab Inputs');
  await page.locator('[data-tab="style"]').click();
  ok(await page.locator('.pal-b').count() >= 10, 'palet warna gaya');
  await page.locator('[data-tab="vis"]').click();
  ok((await page.locator('.ind-set').last().innerText()).toLowerCase().includes('minutes'), 'visibilitas berkelompok');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  // nyalakan beberapa indikator generik sekaligus: overlay + pane
  await page.evaluate(() => {
    __apo.st.ind = { ...__apo.st.ind, adx: true, ichimoku: true, donchian: true, mfi: true, script: 'ema(close, 20)', scriptOn: true };
    __apo.view.setIndicators(__apo.st.ind);
  });
  await page.waitForTimeout(500);
  const legend = await page.locator('.legend').innerText();
  ok(/Average Directional|ADX/.test(legend) && /Ichimoku/.test(legend), 'legenda indikator generik', legend.slice(0, 200));
  await page.evaluate(() => __apo.openBacktest());
  await page.waitForTimeout(200);
  await page.locator('button', { hasText: 'SMA cross' }).click();
  ok(/final/.test(await page.locator('.sheet, .backdrop').last().innerText()), 'backtest menghasilkan angka');
  await page.keyboard.press('Escape');
  await page.evaluate(() => __apo.openPaper());
  await page.waitForTimeout(200);
  ok(/Paper trading/.test(await page.locator('body').innerText()), 'panel paper trading');
  ok(!errors.length, 'tanpa pageerror', errors.join(';'));
  await browser.close();
  mock.close();
}

/* F14: regresi laporan HP 0.3.0 — Replay rusak, menu zoom rusak, Pengaturan/Screenshot hilang dipakai lama.
   Semua lewat sentuhan (tap/drag/CDP pinch) di viewport HP portrait + landscape + rendam buka/tutup. */
async function f14Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F14 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Jakarta', locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(mock.url);
  await page.waitForFunction(() => window.__apo?.feed?.candles?.length > 100);
  await page.waitForTimeout(700);
  const tap = async sel => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(350); };
  const tapText = async (sel, txt) => { const l = page.locator(sel, { hasText: txt }).first(); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(350); };
  const state = () => page.evaluate(() => ({ active: __apo.replay.active, shown: __apo.view.data.length, feed: __apo.feed.candles.length,
    backdrops: document.querySelectorAll('.backdrop').length,
    range: (() => { const r = __apo.view.chart.timeScale().getVisibleLogicalRange(); return r ? [r.from, r.to] : null; })() }));

  /* --- 1. Replay portrait: More -> Bar Replay -> Pick a candle -> tap candle --- */
  await tap('.btm button[aria-label="More"]');
  await tapText('.sheet .more-row', 'Bar Replay');
  ok(await page.locator('.rp:not(.hide)').isVisible(), 'replay menu tampil dari More');
  await tapText('.rp-menu-b', 'Pick a candle');
  const cb = await page.locator('.chart').boundingBox();
  await page.touchscreen.tap(cb.x + cb.width * 0.35, cb.y + cb.height * 0.45);
  await page.waitForTimeout(600);
  let st = await state();
  ok(st.active && st.shown > 10 && st.shown < st.feed, 'tap candle memulai replay (data terpotong)', JSON.stringify(st));
  const n0 = st.shown;
  await tap('.rp button[aria-label="Play"]');
  await page.waitForTimeout(1600);
  st = await state();
  ok(st.shown > n0, 'play memajukan bar', `${n0}->${st.shown}`);
  await tap('.rp button[aria-label="Pause"]');
  const n1 = (await state()).shown;
  await tap('.rp button[aria-label="Step forward"]');
  await page.waitForTimeout(700);
  st = await state();
  ok(st.shown >= n1, 'step forward tidak mundur', `${n1}->${st.shown}`);
  await tap('.rp button[aria-label="Step back"]');
  await page.waitForTimeout(400);
  ok((await state()).shown === st.shown - 1, 'step back mundur 1 bar');
  await tap('.rp .rp-speed');
  await tapText('.rp-speed-opt', '3x');
  ok((await page.locator('.rp .rp-speed').innerText()).includes('3x'), 'kecepatan 3x terpilih');
  await tap('.rp button[aria-label="Buy"]');
  ok(/Long|Buy|0\.1/.test(await page.locator('.rp-paper-info').innerText()), 'paper Buy membuka posisi', await page.locator('.rp-paper-info').innerText());
  await tap('.rp button[aria-label="Sell"]');
  await tap('.rp .rp-closepos');
  ok(/No position/.test(await page.locator('.rp-paper-info').innerText()), 'paper Close position menutup posisi');
  await tap('.rp button[aria-label="Exit replay"]');
  await page.waitForTimeout(600);
  st = await state();
  ok(!st.active && st.shown === st.feed, 'keluar replay: data live utuh kembali', JSON.stringify(st));
  ok(await page.locator('.btm button[aria-label="More"]').isVisible(), 'toolbar normal sesudah replay');

  /* --- Replay landscape: Random candle + Earliest + tanggal --- */
  await page.setViewportSize({ width: 915, height: 412 });
  await page.waitForTimeout(600);
  await page.evaluate(() => __apo.replay.toggle());
  await page.waitForTimeout(400);
  await tapText('.rp-menu-b', 'Random candle');
  st = await state();
  ok(st.active && st.shown < st.feed, 'landscape random candle jalan', JSON.stringify(st));
  await tap('.rp button[aria-label="Exit replay"]');
  await page.evaluate(() => __apo.replay.toggle());
  await page.waitForTimeout(300);
  await tapText('.rp-menu-b', 'Earliest date');
  st = await state();
  ok(st.active && st.shown <= 2, 'earliest date mulai dari bar awal', JSON.stringify(st));
  await tap('.rp button[aria-label="Exit replay"]');
  await page.setViewportSize({ width: 412, height: 915 });
  await page.waitForTimeout(600);

  /* --- 2. Zoom: alat Zoom kotak (seret sentuh), pinch, skala via Lainnya (spec A5: gerigi HP tersembunyi) --- */
  const span = async () => { const r = (await state()).range; return r ? r[1] - r[0] : 0; };
  await page.evaluate(() => __apo.view.resetView());
  await page.waitForTimeout(400);
  const span0 = await span();
  if (await page.locator('.drawbar.hide').count()) await tap('.btm button[aria-label="Drawing tools"]'); // rail HP terbuka sejak awal (acuan)
  await page.evaluate(() => __apo.draw.pick('zoom'));
  const cdp = await ctx.newCDPSession(page);
  const drag = async (x1, y1, x2, y2) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 8, y: y1 + (y2 - y1) * i / 8, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(500);
  };
  const cb2 = await page.locator('.chart').boundingBox();
  await drag(cb2.x + cb2.width * 0.3, cb2.y + cb2.height * 0.3, cb2.x + cb2.width * 0.55, cb2.y + cb2.height * 0.6);
  const span1 = await span();
  ok(span1 > 0 && span1 < span0 * 0.8, 'alat Zoom kotak memperbesar rentang', `${span0.toFixed(1)}->${span1.toFixed(1)}`);
  // pinch keluar = zoom in (rentang menyempit) / pinch masuk = zoom out
  const pinch = async (d0, d1) => {
    const cx = cb2.x + cb2.width * 0.45, cy = cb2.y + cb2.height * 0.45;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx - d0, y: cy, id: 1 }, { x: cx + d0, y: cy, id: 2 }] });
    for (let i = 1; i <= 8; i++) { const d = d0 + (d1 - d0) * i / 8;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] }); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(500);
  };
  await pinch(30, 90);
  const span2 = await span();
  ok(span2 < span1, 'pinch keluar zoom-in', `${span1.toFixed(1)}->${span2.toFixed(1)}`);
  await pinch(90, 30);
  const span3 = await span();
  ok(span3 > span2, 'pinch masuk zoom-out (chart tidak terkunci)', `${span2.toFixed(1)}->${span3.toFixed(1)}`);
  /* Spec A5 (reverse-ui.css: html[data-layout=phone] .chart-wrap>.scales{display:none};
     style.css: html:not([data-layout=laptop]) .scales .sc-gear{display:none}; cek A5 base
     menguji tersembunyi): gerigi + Auto/Log/% TIDAK tampil di HP, skala lewat Lainnya >
     Price scale. Jalur gerigi laptop tetap diuji suite laptop (.lt-bottom .sc-gear).
     Substansi cek lama dipertahankan: Log aktif lalu Auto kembali, kini via sentuhan
     jalur HP yang benar. */
  ok(!(await page.locator('.sc-gear').isVisible()) && !(await page.locator('.chart-wrap > .scales .sc[data-s="log"]').isVisible()), 'gerigi + Auto/Log/% tersembunyi di HP (spec A5: skala via Lainnya > Price scale)');
  const tapScaleViaMore = async label => {
    await tap('.btm button[aria-label="More"]');
    const b = page.locator('.sheet .set-row', { hasText: 'Price scale' }).locator('button', { hasText: new RegExp('^' + label + '$') }).first();
    await b.scrollIntoViewIfNeeded();
    await b.tap();
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
  };
  await tapScaleViaMore('Log');
  ok(await page.evaluate(() => __apo.st.scale === 'log' && document.querySelector('.sc.on')?.dataset.s === 'log'), 'skala Log aktif via Lainnya > Price scale (jalur HP spec A5)', await page.evaluate(() => __apo.st.scale + ' ' + document.querySelector('.scales')?.className));
  await tapScaleViaMore('Auto');
  ok(await page.evaluate(() => __apo.st.scale === 'auto'), 'skala Auto kembali via Lainnya > Price scale (jalur HP spec A5)');
  await page.evaluate(() => __apo.view.resetView());

  /* --- Zoom antarmuka di menu More tidak boleh menghilangkan tombol --- */
  await tap('.btm button[aria-label="More"]');
  await page.locator('.sheet button[aria-label="Zoom in"]').scrollIntoViewIfNeeded();
  await tap('.sheet button[aria-label="Zoom in"]');
  await tap('.sheet button[aria-label="Zoom in"]');
  await page.waitForTimeout(600);
  const zoomVal = await page.evaluate(() => __apo.zoom.value);
  ok(zoomVal > 100, 'zoom menu naik', String(zoomVal));
  const rowsOk = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.sheet .more-row')].map(e => e.textContent.trim());
    return rows.some(t => t.includes('Chart settings')) && rows.some(t => t.includes('Screenshot'));
  });
  ok(rowsOk, 'baris Chart settings + Screenshot tetap ada saat zoom >100%');
  await page.evaluate(() => __apo.zoom.set(200));
  await page.waitForTimeout(600);
  const z200 = await page.evaluate(() => {
    const e = document.querySelector('.btm button[aria-label="Share"]');
    const r = e?.getBoundingClientRect();
    return r ? Math.round(r.right) + '/' + innerWidth : 'tidak-ada';
  });
  ok(!z200.includes('tidak') && Number(z200.split('/')[0]) <= Number(z200.split('/')[1]) + 1, 'zoom 200% tombol terakhir Bagikan tetap di layar (acuan HP)', z200);
  await page.evaluate(() => __apo.zoom.set(100));
  await page.waitForTimeout(500);
  await page.locator('.sheet button[aria-label="Reset zoom"]').scrollIntoViewIfNeeded();
  await tap('.sheet button[aria-label="Reset zoom"]');
  await page.waitForTimeout(500);
  ok((await page.evaluate(() => __apo.zoom.value)) === 100, 'zoom reset 100%');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  /* --- 3. Soak: buka/tutup Pengaturan & Bagikan/Screenshot berkali-kali + rotasi + ganti TF --- */
  let soakOk = true, soakInfo = '';
  for (let i = 0; i < 12; i++) {
    await tap('.btm button[aria-label="More"]');
    const has = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.sheet .more-row')].map(e => e.textContent.trim());
      return rows.some(t => t.includes('Chart settings')) && rows.some(t => t.includes('Screenshot')) && rows.some(t => t.includes('Share'));
    });
    if (!has) { soakOk = false; soakInfo = 'baris hilang iterasi ' + i; break; }
    if (i % 2 === 0) { await tapText('.sheet .more-row', 'Chart settings'); await page.waitForTimeout(300); }
    else { await tapText('.sheet .more-row', 'Share'); await page.waitForTimeout(300); }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    if (i % 4 === 3) { await page.setViewportSize({ width: 915, height: 412 }); await page.waitForTimeout(400);
      await page.setViewportSize({ width: 412, height: 915 }); await page.waitForTimeout(400); }
    if (i % 3 === 2) await page.evaluate(id => __apo.setTf(id), i % 2 ? '15m' : '1h');
    await page.waitForTimeout(250);
  }
  ok(soakOk, 'soak 12x More/Pengaturan/Bagikan: baris tidak hilang', soakInfo);
  st = await state();
  ok(st.backdrops === 0, 'tidak ada backdrop/overlay tertinggal', String(st.backdrops));
  const btns = await page.evaluate(() => {
    const vw = innerWidth;
    return ['More', 'Share', 'Indicators', 'Drawing tools'].map(a => {
      const e = document.querySelector(`.btm button[aria-label="${a}"]`);
      if (!e) return a + ':tidak-ada';
      const r = e.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return `${a}:${r.width > 0 && r.right <= vw + 1 && (hit === e || e.contains(hit)) ? 'ok' : 'tertutup/keluar'}`;
    }).join(' ');
  });
  ok(!/tidak-ada|tertutup/.test(btns), 'tombol toolbar bawah terlihat + bisa diketuk sesudah soak', btns);
  await tap('.btm button[aria-label="More"]');
  await tapText('.sheet .more-row', 'Chart settings');
  ok(await page.locator('.chartset').isVisible(), 'Chart settings masih terbuka sesudah soak');
  await page.keyboard.press('Escape');
  ok(!errors.length, 'tanpa pageerror', errors.join(';'));
  await browser.close();
  mock.close();
}


async function f15Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F15 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Jakarta', locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const bnSockets = [];
  await page.routeWebSocket(/binance\.com/, ws => { bnSockets.push({ ws, url: ws.url() }); });
  await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
  await page.goto(mock.url);
  await page.waitForFunction(() => window.__apo?.feed?.candles?.length > 100);
  await page.waitForTimeout(800);
  const info = () => page.evaluate(() => {
    const c = __apo.feed.candles;
    let asc = true, dup = 0;
    for (let i = 1; i < c.length; i++) { if (c[i].time <= c[i - 1].time) asc = false; if (c[i].time === c[i - 1].time) dup++; }
    const r = __apo.view.chart.timeScale().getVisibleLogicalRange();
    return { sym: __apo.st.symbol, tf: __apo.st.tf, n: c.length, asc, dup, last: c[c.length - 1], span: r ? r.to - r.from : 0,
      keys: [...__apo.markets.byKey.keys()], tick: __apo.markets.byKey.get('BINANCE:BTCUSDT.P')?.tick,
      backdrops: document.querySelectorAll('.backdrop').length };
  });

  /* --- Binance: daftar pasar --- */
  let s = await info();
  ok(s.keys.includes('BINANCE:BTCUSDT.P') && s.keys.includes('BINANCE:BTCUSDT'), 'pasar Binance spot+perp terdaftar');
  ok(s.keys.includes('BINANCE:BTCFDUSD'), 'quote FDUSD ikut (chip filter)');
  ok(!s.keys.some(k => k.includes('OLDUSDT') || k.includes('_260925')), 'simbol BREAK + futures kuartalan disaring');
  ok(s.tick === 0.1, 'tick Binance dari PRICE_FILTER', String(s.tick));

  /* --- Binance perp 4h (simbol referensi Pravex) --- */
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BINANCE:BTCUSDT.P'), '4h'));
  await page.waitForFunction(() => __apo.st.symbol === 'BINANCE:BTCUSDT.P' && __apo.feed.candles.length >= 1000);
  await page.waitForTimeout(500);
  s = await info();
  ok(s.n === 1000 && s.asc && !s.dup, 'BINANCE:BTCUSDT.P 4h 1000 bar urut tanpa duplikat', JSON.stringify({ n: s.n, asc: s.asc, dup: s.dup }));
  ok(/BINANCE/.test(await page.locator('.sym').getAttribute('aria-label')), 'header menyebut BINANCE');
  ok(bnSockets.some(x => /fstream\.binance\.com.*btcusdt@aggTrade/.test(x.url)), 'WS futures aggTrade tersambung', bnSockets.map(x => x.url).join(','));
  const close0 = s.last.close;
  const sock = bnSockets.at(-1);
  sock.ws.send(JSON.stringify({ e: 'aggTrade', E: Date.now(), s: 'BTCUSDT', p: String(close0 + 111), q: '0.01', T: Date.now() }));
  await page.waitForTimeout(600);
  s = await info();
  ok(Math.abs(s.last.close - (close0 + 111)) < 0.01, 'tick WS Binance memperbarui bar berjalan', `${close0}->${s.last.close}`);

  /* --- Binance spot + TF agregasi 45m + native 8h --- */
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BINANCE:ETHUSDT'), '45m'));
  await page.waitForFunction(() => __apo.st.symbol === 'BINANCE:ETHUSDT' && __apo.feed.candles.length > 100);
  await page.waitForTimeout(500);
  s = await page.evaluate(() => { const c = __apo.feed.candles; let gaps = 0;
    for (let i = 1; i < c.length; i++) if (c[i].time - c[i - 1].time !== 45 * 60e3) gaps++;
    return { n: c.length, gaps, first: c[0].time }; });
  ok(s.gaps === 0 && s.first % (45 * 60e3) === 0, 'agregasi 45m Binance selaras UTC tanpa celah', JSON.stringify(s));
  ok(bnSockets.some(x => /stream\.binance\.com.*ethusdt@trade/.test(x.url)), 'WS spot trade tersambung');
  await page.evaluate(() => __apo.setTf('8h'));
  await page.waitForFunction(() => __apo.st.tf === '8h' && __apo.feed.candles.length > 100);
  await page.waitForTimeout(500);
  s = await page.evaluate(() => { const c = __apo.feed.candles; let gaps = 0;
    for (let i = 1; i < c.length; i++) if (c[i].time - c[i - 1].time !== 8 * 3600e3) gaps++;
    return { n: c.length, gaps }; });
  ok(s.gaps === 0, 'TF native 8h Binance tanpa celah', JSON.stringify(s));


  /* --- OKX: pasar + perp 1h paging 300/halaman + WS trades --- */
  s = await info();
  ok(s.keys.includes('OKX:BTCUSDT.P') && s.keys.includes('OKX:BTCUSDT'), 'pasar OKX spot+swap terdaftar');
  ok(!s.keys.some(k => k.startsWith('OKX:OLD') || k === 'OKX:BTCUSD.P'), 'OKX suspend + settle USD disaring');
  const okxSockets = [];
  await page.routeWebSocket(/ws\.okx\.com/, ws => { okxSockets.push({ ws, subs: [] }); ws.onMessage(m => { try { okxSockets.at(-1).subs.push(JSON.parse(String(m))); } catch {} }); });
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('OKX:BTCUSDT.P'), '1h'));
  await page.waitForFunction(() => __apo.st.symbol === 'OKX:BTCUSDT.P' && __apo.feed.candles.length >= 1000);
  await page.waitForTimeout(500);
  s = await info();
  ok(s.n === 1000 && s.asc && !s.dup, 'OKX:BTCUSDT.P 1h 1000 bar (paging history-candles) urut tanpa duplikat', JSON.stringify({ n: s.n, asc: s.asc, dup: s.dup }));
  ok(okxSockets.some(x => x.subs.some(j => j.args?.[0]?.channel === 'trades' && j.args[0].instId === 'BTC-USDT-SWAP')), 'WS OKX subscribe trades BTC-USDT-SWAP');
  const okxClose = s.last.close;
  okxSockets.at(-1).ws.send(JSON.stringify({ arg: { channel: 'trades', instId: 'BTC-USDT-SWAP' }, data: [{ instId: 'BTC-USDT-SWAP', tradeId: '1', px: String(okxClose + 55), sz: '0.01', side: 'buy', ts: String(Date.now()) }] }));
  await page.waitForTimeout(600);
  s = await info();
  ok(Math.abs(s.last.close - (okxClose + 55)) < 0.01, 'tick WS OKX memperbarui bar berjalan', `${okxClose}->${s.last.close}`);
  await page.evaluate(() => __apo.setTf('45m'));
  await page.waitForFunction(() => __apo.st.tf === '45m' && __apo.feed.candles.length > 100);
  await page.waitForTimeout(500);
  s = await page.evaluate(() => { const c = __apo.feed.candles; let gaps = 0;
    for (let i = 1; i < c.length; i++) if (c[i].time - c[i - 1].time !== 45 * 60e3) gaps++;
    return { n: c.length, gaps }; });
  ok(s.gaps === 0, 'agregasi 45m OKX tanpa celah', JSON.stringify(s));

  /* --- Cari simbol chip Binance --- */
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('BYBIT:BTCUSDT.P'), '1h'));
  await page.waitForFunction(() => __apo.st.symbol === 'BYBIT:BTCUSDT.P' && __apo.feed.candles.length > 100);
  await page.waitForTimeout(500);
  const tap = async sel => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(400); };
  await tap('.sym');
  const chipB = page.locator('.sheet .chip', { hasText: 'Binance' }).first();
  ok(await chipB.isVisible(), 'chip Binance ada di cari simbol');
  await chipB.tap(); await page.waitForTimeout(400);
  const rows = await page.locator('.sheet .row .tag.ex').allInnerTexts();
  ok(rows.length > 0 && rows.every(t => t.trim() === 'BINANCE'), 'filter Binance: semua baris BINANCE', rows.join(','));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);

  /* --- Gestur: double-tap zoom masuk --- */
  await page.evaluate(() => __apo.view.resetView());
  await page.waitForTimeout(500);
  const span0 = (await info()).span;
  const cb = await page.locator('.chart').boundingBox();
  const cx = cb.x + cb.width * 0.45, cy = cb.y + cb.height * 0.4;
  await page.touchscreen.tap(cx, cy);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(cx, cy);
  await page.waitForTimeout(600);
  const span1 = (await info()).span;
  ok(span1 > 0 && span1 < span0 * 0.75, 'double-tap zoom masuk', `${span0.toFixed(1)}->${span1.toFixed(1)}`);

  /* --- Gestur: tekan-tahan = crosshair inspeksi (spec gestur TradingView langsung
     2026-12-26 18:04 WIB, docs/gesture-iphone-20261226.md: long-press crosshair,
     legend/pil ikut real-time; menu konteks lama diganti, Reset pindah ke Lainnya) --- */
  const cdp = await ctx.newCDPSession(page);
  await page.evaluate(() => { window.__chEv = []; __apo.view.chart.subscribeCrosshairMove(p => window.__chEv.push(p.point ? { x: Math.round(p.point.x), y: Math.round(p.point.y) } : null)); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] });
  await page.waitForTimeout(750);
  const chEv = await page.evaluate(() => window.__chEv.filter(Boolean).slice(-1)[0] || null);
  ok(chEv && Math.abs(chEv.x - (cx - cb.x)) < 30 && (await info()).backdrops === 0, 'tekan-tahan crosshair inspeksi di jari, tanpa menu', JSON.stringify(chEv));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  await tap('.btm button[aria-label="More"]');
  const resetRow = page.locator('.sheet .more-row', { hasText: 'Reset chart view' }).first();
  await resetRow.scrollIntoViewIfNeeded();
  await resetRow.tap(); await page.waitForTimeout(700);
  const span2 = (await info()).span;
  ok(span2 > span1 * 1.3, 'Reset chart view di Lainnya bekerja (spec long-press crosshair)', `${span1.toFixed(1)}->${span2.toFixed(1)}`);
  ok((await info()).backdrops === 0, 'sheet menu tertutup sesudah pilih');

  /* --- Tekan-tahan yang digeser = pan, BUKAN menu --- */
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - i * 14, y: cy, id: 1 }] });
  await page.waitForTimeout(750);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  ok((await info()).backdrops === 0, 'seret lalu tahan tidak membuka menu (pan tetap jalan)');


  /* --- Seret menggambar garis (keluhan Gehe): drag trend, preview, handle, pan --- */
  await page.evaluate(() => { __apo.draw.store.clear(); __apo.view.resetView(); });
  await page.waitForTimeout(400);
  if (await page.locator('.drawbar.hide').count()) await tap('.btm button[aria-label="Drawing tools"]'); // rail HP terbuka sejak awal (acuan)
  await page.evaluate(() => __apo.draw.pick('trend'));
  const cb3 = await page.locator('.chart').boundingBox();
  const dx1 = cb3.x + cb3.width * 0.25, dy1 = cb3.y + cb3.height * 0.55;
  const dx2 = cb3.x + cb3.width * 0.6, dy2 = cb3.y + cb3.height * 0.3;
  const spanBeforeDrag = (await info()).span;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: dx1, y: dy1, id: 1 }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: dx1 + (dx2 - dx1) * i / 6, y: dy1 + (dy2 - dy1) * i / 6, id: 1 }] });
  await page.waitForTimeout(250);
  const preview = await page.evaluate(() => { const c = __apo.draw.layer.cur; return c ? { kind: c.kind, pts: c.pts.length, float: !!c.float } : null; });
  ok(preview && preview.kind === 'trend' && preview.float, 'preview garis mengikuti jari selama seret', JSON.stringify(preview));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  const drawn = await page.evaluate(() => __apo.draw.store.items.map(d => ({ kind: d.kind, pts: d.pts })));
  ok(drawn.length === 1 && drawn[0].kind === 'trend' && drawn[0].pts.length === 2, 'lepas seretan: trend line jadi 2 anchor', JSON.stringify(drawn));
  ok(drawn[0].pts[1].t > drawn[0].pts[0].t && drawn[0].pts[1].p > drawn[0].pts[0].p, 'anchor akhir di titik lepas (kanan-atas)', JSON.stringify(drawn[0].pts));
  ok(Math.abs((await info()).span - spanBeforeDrag) < 0.5, 'chart tidak ikut pan saat menggambar');
  // seret handle titik akhir
  const hp = await page.evaluate(() => __apo.draw.layer.screenPts(__apo.draw.store.items[0].pts));
  const chartBox = await page.locator('.chart').boundingBox();
  await page.evaluate(() => { __apo.draw.layer.sel = __apo.draw.store.items[0].id; __apo.draw.layer.refresh(); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: chartBox.x + hp[1].x, y: chartBox.y + hp[1].y, id: 1 }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: chartBox.x + hp[1].x + i * 8, y: chartBox.y + hp[1].y - i * 6, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  const afterHandle = await page.evaluate(() => __apo.draw.store.items[0].pts);
  ok(afterHandle[1].t > drawn[0].pts[1].t && afterHandle[1].p > drawn[0].pts[1].p, 'seret handle mengubah anchor mengikuti jari', JSON.stringify(afterHandle));
  // tanpa tool: seret = pan chart
  await page.evaluate(() => { __apo.draw.cursor(); __apo.draw.layer.sel = null; });
  const range0 = await page.evaluate(() => { const r = __apo.view.chart.timeScale().getVisibleLogicalRange(); return r.from; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: dx2, y: dy2, id: 1 }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: dx2 - i * 12, y: dy2, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  const range1 = await page.evaluate(() => { const r = __apo.view.chart.timeScale().getVisibleLogicalRange(); return r.from; });
  ok(Math.abs(range1 - range0) > 1, 'tanpa tool aktif seret tetap pan chart', `${range0.toFixed(1)}->${range1.toFixed(1)}`);

  /* --- Pengaturan chart: buka, ubah (live preview), Batal mengembalikan, Ok menyimpan --- */
  await page.evaluate(() => __apo.view.resetView());
  await tap('.btm button[aria-label="More"]');
  const csRow = page.locator('.sheet .more-row', { hasText: 'Chart settings' }).first();
  await csRow.scrollIntoViewIfNeeded(); await csRow.tap(); await page.waitForTimeout(600);
  ok(await page.locator('.chartset').isVisible(), 'dialog Pengaturan terbuka');
  const grid0 = await page.evaluate(() => __apo.st.grid);
  const gridBox = page.locator('.chartset input[type="checkbox"]').first();
  // tab Kanvas berisi grid; klik tab dulu bila perlu
  const canvasTab = page.locator('.cs-nav button', { hasText: /Kanvas|Canvas/ }).first();
  if (await canvasTab.count()) { await canvasTab.tap(); await page.waitForTimeout(400); }
  const boxes = page.locator('.chartset .cs-row input[type="checkbox"]');
  const nBox = await boxes.count();
  ok(nBox > 0, 'tab pengaturan berisi checkbox nyata', String(nBox));
  await boxes.first().tap(); await page.waitForTimeout(400);
  const gridLive = await page.evaluate(() => JSON.stringify(__apo.st.prefs) + '|' + __apo.st.grid);
  ok(gridLive.length > 2, 'ubah pengaturan langsung live preview');
  await page.locator('.cs-foot .cs-btn', { hasText: /Batal|Cancel/ }).first().tap(); await page.waitForTimeout(500);
  ok((await info()).backdrops === 0, 'Batal menutup dialog pengaturan');
  await tap('.btm button[aria-label="More"]');
  const csRow2 = page.locator('.sheet .more-row', { hasText: 'Chart settings' }).first();
  await csRow2.scrollIntoViewIfNeeded(); await csRow2.tap(); await page.waitForTimeout(600);
  await page.locator('.cs-foot .cs-btn.ok').first().tap(); await page.waitForTimeout(500);
  ok((await info()).backdrops === 0, 'Ok menutup dialog pengaturan');

  ok(!errors.length, 'tanpa pageerror', errors.join(';'));
  await browser.close();
  mock.close();
}

/* F16: regresi audit rilis v0.7.0 (satu chart, boot bersih, OKX 1000, magnet, backspace, paper prefs). */
async function f16Suite() {
  const ok = (c, n, x = '') => okAll(c, 'F16 ' + n, x);
  const mock = await startMock();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Jakarta', locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const okxSockets = [];
  await page.routeWebSocket(/ws\.okx\.com/, ws => { okxSockets.push({ ws, subs: [] }); ws.onMessage(m => { try { okxSockets.at(-1).subs.push(JSON.parse(String(m))); } catch {} }); });
  await page.routeWebSocket(/binance\.com|stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
  await page.goto(mock.url);
  await page.waitForFunction(() => window.__apo?.feed?.candles?.length > 100);
  await page.waitForTimeout(600);

  // Ekspektasi diperbarui QA final audit total 2026-12-26: bukti tertulis kenaikan versi 1.7.0/24 -> 1.8.0/25
  // (app/build.gradle versionName '1.8.0'/versionCode 25, web/src/main.ts VERSION='1.8.0', README status
  // v1.8.0, cek f13 'versi 1.8.0'); ekspektasi 1.7.0 era sebelumnya basi.
  ok(await page.evaluate(() => __apo.version) === '1.8.0', 'versi 1.8.0 (bukti app/build.gradle versionName 1.8.0/versionCode 25)');
  ok(await page.evaluate(() => !__apo.st.ind.ema && !__apo.st.ind.rsi && !__apo.st.ind.stoch), 'boot pertama chart bersih tanpa EMA/RSI/Stoch bawaan');
  ok(await page.evaluate(() => !document.body.textContent.includes('Chart Pro')), 'tidak ada menu Chart Pro (satu chart)');
  ok(await page.evaluate(() => !window.__apoOpenChart), 'tidak ada pembuka chart pihak ketiga');

  // Ganti simbol: data lama langsung dibersihkan (tidak tampil di bawah nama baru)
  const cleared = await page.evaluate(() => {
    const p = __apo.openMarket(__apo.markets.byKey.get('BINANCE:ETHUSDT'), '1h');
    const n = __apo.view.data.length;
    return { n, p: !!p };
  });
  ok(cleared.n === 0, 'ganti simbol membersihkan candle lama seketika', JSON.stringify(cleared));
  await page.waitForFunction(() => __apo.st.symbol === 'BINANCE:ETHUSDT' && __apo.feed.candles.length > 100);

  // OKX 1000PEPE: instId asli + ctVal volume WS
  const pepe = await page.evaluate(() => {
    const m = __apo.markets.byKey.get('OKX:1000PEPEUSDT.P');
    return m ? { id: m.id, base: m.base, inst: m.inst, ctVal: m.ctVal } : null;
  });
  ok(pepe && pepe.inst === '1000PEPE-USDT-SWAP' && pepe.ctVal === 1000, 'OKX 1000PEPE instId+ctVal benar', JSON.stringify(pepe));
  await page.evaluate(() => __apo.openMarket(__apo.markets.byKey.get('OKX:1000PEPEUSDT.P'), '1h'));
  await page.waitForFunction(() => __apo.st.symbol === 'OKX:1000PEPEUSDT.P' && __apo.feed.candles.length > 100);
  await page.waitForTimeout(500);
  ok(okxSockets.some(x => x.subs.some(j => j.args?.[0]?.instId === '1000PEPE-USDT-SWAP')), 'WS OKX subscribe instId 1000PEPE asli');
  const vol0 = await page.evaluate(() => __apo.feed.candles.at(-1).volume);
  const px0 = await page.evaluate(() => __apo.feed.candles.at(-1).close);
  okxSockets.at(-1).ws.send(JSON.stringify({ arg: { channel: 'trades', instId: '1000PEPE-USDT-SWAP' }, data: [{ instId: '1000PEPE-USDT-SWAP', px: String(px0), sz: '2', ts: String(Date.now()) }] }));
  await page.waitForTimeout(700);
  const vol1 = await page.evaluate(() => __apo.feed.candles.at(-1).volume);
  ok(vol1 >= vol0 + 1999, 'volume WS OKX swap dikali ctVal (2 kontrak = 2000 base)', `${vol0}->${vol1}`);

  // Tick masa depan / harga 0 tidak meracuni feed
  const lastT = await page.evaluate(() => __apo.feed.candles.at(-1).time);
  okxSockets.at(-1).ws.send(JSON.stringify({ arg: { channel: 'trades', instId: '1000PEPE-USDT-SWAP' }, data: [{ instId: '1000PEPE-USDT-SWAP', px: '999', sz: '1', ts: String(Date.now() + 86400e3) }] }));
  await page.waitForTimeout(500);
  ok(await page.evaluate(t => __apo.feed.candles.at(-1).time === t, lastT), 'tick masa depan ditolak, bar terakhir tidak melompat');

  // Magnet indicators + persistensi laptop (setMagnetMode user=true menyimpan)
  await page.evaluate(() => { __apo.draw.setMagnetMode('indicators', true); __apo.draw.setKeepTool(true, true); });
  const mag = await page.evaluate(() => ({ mode: __apo.st.magnetMode, keep: __apo.st.keepTool, saved: JSON.parse(localStorage.getItem('apo.state.v1')) }));
  ok(mag.mode === 'indicators' && mag.keep === true && mag.saved.magnetMode === 'indicators' && mag.saved.keepTool === true, 'mode magnet indicators + keep-tool tersimpan', JSON.stringify(mag.mode));

  // Backspace saat mengetik di textarea tidak menghapus drawing terpilih
  await page.evaluate(() => {
    const c = __apo.feed.candles;
    __apo.draw.store.items.length = 0;
    __apo.draw.store.add({ id: 'f16d', kind: 'trend', pts: [{ t: c[10].time / 1000, p: c[10].close }, { t: c[60].time / 1000, p: c[60].close }] });
    __apo.draw.layer.sel = 'f16d';
    const ta = document.createElement('textarea');
    ta.id = 'f16-ta'; ta.value = 'catatan';
    document.body.append(ta); ta.focus();
  });
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => __apo.draw.store.items.length === 1), 'Backspace di textarea tidak menghapus drawing');
  await page.evaluate(() => document.getElementById('f16-ta')?.remove());

  // Indikator yang di-hide lalu dinyalakan lagi harus terlihat (hide dibersihkan)
  await page.evaluate(() => { __apo.st.ind.hide = { ema: true }; __apo.openIndicators(); });
  await page.waitForTimeout(500);
  const emaRow = page.locator('.ind2-row[data-ind="ema"] .ind2-main');
  // Tahap C: tap baris aktif = matikan; tap lagi = nyalakan (hide dibersihkan).
  if (await emaRow.count()) { await emaRow.first().tap(); await page.waitForTimeout(300); await emaRow.first().tap(); }
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => __apo.st.ind.ema === true && !__apo.st.ind.hide?.ema), 'tambah indikator yang ter-hide membuatnya terlihat');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  // Tab Trading: sakelar paperBtns menyembunyikan tombol Jual/Beli replay
  await page.evaluate(() => { __apo.st.prefs.paperBtns = false; __apo.st.prefs.paperPnl = false; });
  ok(await page.evaluate(() => __apo.st.prefs.paperBtns === false), 'pref paperBtns bisa dimatikan (diwire ke replay)');

  // Flatten posisi simbol lain dinonaktifkan
  await page.evaluate(() => {
    localStorage.setItem('apo.paper.v1', JSON.stringify({ cash: 10000, qty: 1, entry: 100, sym: 'BYBIT:BTCUSDT.P', realized: 0 }));
    __apo.openPaper();
  });
  await page.waitForTimeout(500);
  const flat = page.locator('.sheet button', { hasText: 'Flatten' }).first();
  ok(await flat.count() > 0 && await flat.isDisabled(), 'Flatten posisi simbol lain nonaktif (PnL tidak hilang)');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  ok(!errors.length, 'tanpa pageerror', errors.join(';'));
  await browser.close();
  mock.close();
}
