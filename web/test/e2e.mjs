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
const priceTxt = await page.locator('.price').innerText();
ok(Math.abs(parseFloat(priceTxt.replace(/,/g, '')) - a.last.close) < 1e-6, 'B8 harga header = close terakhir', priceTxt + ' vs ' + a.last.close);
const legend0 = await page.locator('.legend').innerText();
console.log('  legend:', JSON.stringify(legend0));
ok(legend0.replace(/,/g, '').includes(a.last.close.toFixed(1)), 'B9 legend memuat close bar terakhir');
ok(/BTCUSDT/.test(await page.locator('.sym').innerText()), 'B10 tombol simbol');
ok(/[+\-−]?\d/.test(await page.locator('.chg').innerText()) && /24h/.test(await page.locator('.chg').innerText()), 'B11 perubahan 24h tampil', await page.locator('.chg').innerText());
ok(sockets.bybit.length > 0 && (await waitFor(() => sockets.bybit.some(s => s.subs.includes('publicTrade.BTCUSDT')))), 'B12 WS subscribe publicTrade.BTCUSDT');
ok(await waitFor(async () => (await A()).status === 'live'), 'B13 status live');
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
await page.click('.tfbar .tf[data-tf="15m"]');
ok(await waitFor(async () => (await A()).st.tf === '15m' && (await A()).n === 1000 && (await gaps(15 * 60e3, 0, 1000)) === 0), 'D1 15m dari bar TF');
ok(mock.requests.some(u => u.includes('/kline') && u.includes('interval=15&')), 'D2 request interval=15');
await page.click('.tfbar .tf.more');
await page.waitForSelector('.tfc');
await shot('s6-tf-sheet');
ok((await page.locator('.tfc.off').count()) === 1, 'D3 TF tak didukung Bybit tampil redup (hanya 3D)', String(await page.locator('.tfc.off').count()));
await page.locator('.tfc', { hasText: /^4h$/ }).click();
ok(await waitFor(async () => (await A()).st.tf === '4h' && (await gaps(4 * H1, 0, 1000)) === 0 && (await A()).n === 1000), 'D4 4h lewat sheet');
for (const [id, ms] of [['1D', 24 * H1], ['1W', 7 * 24 * H1]]) {
  await page.evaluate(id => __apo.setTf(id), id);
  ok(await waitFor(async () => { const x = await A(); return x.st.tf === id && x.status !== 'loading' && x.n > 20; }), `D5 ${id} termuat`);
  const x = await A();
  ok(x.asc && (await gaps(ms, 0, x.n)) === 0, `D6 ${id} urut dan tanpa celah`);
  ok(x.last.time === startOf(Date.now(), id === '1W' ? 7 * 24 * H1 : ms), `D7 ${id} bar terakhir selaras UTC`);
}
await page.evaluate(() => __apo.setTf('1M'));
ok(await waitFor(async () => { const x = await A(); return x.st.tf === '1M' && x.n > 5; }), 'D8 1M termuat');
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
ok(await waitFor(async () => parseFloat((await page.locator('.price').innerText()).replace(/,/g, '')) === up), 'F3 harga header ikut tick');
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
  await page.click('.toolbar .tool[aria-label="Chart type"]');
  await page.locator('.sheet .row', { hasText: label }).first().click();
  await sleep(150);
  const x = await A();
  ok(x.st.type === id && (await page.evaluate(() => __apo.view.type)) === id, `G1 tipe ${id}`);
  if (id === 'ha' || id === 'line') await shot('s-type-' + id);
}
await page.click('.sc[data-s="log"]');
ok((await A()).st.scale === 'log' && (await page.locator('.sc.on').innerText()) === 'Log', 'G2 skala log');
await page.click('.sc[data-s="pct"]');
ok((await A()).st.scale === 'pct' && (await page.locator('.sc.on').innerText()) === '%', 'G3 skala persen');
await sleep(150);
await page.click('.sc[data-s="auto"]');
ok((await A()).st.scale === 'auto', 'G4 skala auto');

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
ok(/SOLUSDT/.test(await page.locator('.sym').innerText()) && /BITGET/i.test(await page.locator('.sym').innerText()), 'H5 header menyebut Bitget');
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
await page.click('.tfbar .tf.more');
await page.waitForSelector('.tfc');
ok((await page.locator('.tfc.off').count()) === 2, 'H12 Bitget spot: 3m dan 2h redup', String(await page.locator('.tfc.off').count()));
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
ok((await page.locator('#pg-watch .row').count()) === 7 && (await A()).st.watch.includes('BYBIT:XRPUSDT.P'), 'I5 tambah XRP perp ke watchlist');
await page.click('button[aria-label="Edit watchlist"]');
await page.locator('#pg-watch .row[data-key="BYBIT:XRPUSDT.P"] .del').click();
ok((await page.locator('#pg-watch .row').count()) === 6 && !(await A()).st.watch.includes('BYBIT:XRPUSDT.P'), 'I6 hapus dari watchlist (mode edit)');
await page.click('button[aria-label="Edit watchlist"]');
await page.locator('#pg-watch .row[data-key="BYBIT:ETHUSDT.P"]').click();
ok(await waitFor(async () => (await A()).st.symbol === 'BYBIT:ETHUSDT.P' && (await A()).n === 1000), 'I7 klik baris membuka chart simbol itu');
ok(await page.locator('#pg-chart.on').count() === 1, 'I8 pindah ke halaman chart');

/* ============ J. pengaturan ============ */
section('J settings');
await page.click('.nav[data-p="menu"]');
await page.locator('#pg-menu .seg button', { hasText: /^Light$/ }).click();
ok((await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'light' && (await A()).st.theme === 'light', 'J1 tema terang');
ok(await page.evaluate(() => __bars.at(-1)[1] === true), 'J2 setBars dipanggil untuk tema terang');
await page.locator('#pg-menu .seg button', { hasText: /^UTC$/ }).click();
ok((await A()).st.tz === 'utc', 'J3 zona waktu UTC tersimpan');
const t0 = Date.UTC(2026, 5, 15, 13, 45) / 1000;
ok(/13:45/.test(await page.evaluate(t => __apo.view.crossFmt(t), t0)), 'J4 format crosshair UTC', await page.evaluate(t => __apo.view.crossFmt(t), t0));
await page.locator('#pg-menu .seg button', { hasText: /^Device$/ }).click();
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
const ind = () => page.evaluate(() => ({ panes: window.__apo.view.chart.panes().length, txt: document.querySelector('.lg-ind').textContent }));
await waitFor(async () => /RSI 14\d/.test((await ind()).txt));
let x = await ind();
ok(x.panes === 3 && /EMA 20\d/.test(x.txt) && /RSI 14\d/.test(x.txt) && /Stoch\d/.test(x.txt), 'M1 EMA+RSI+Stoch tampil', JSON.stringify(x));
await page.click('.tool.fx');
await sleep(300);
await shot('s6-indicators');
const rsiRow = page.locator('.sheet .set-row', { hasText: /^RSI(?! length)/ });
await rsiRow.getByText('Off').click();
ok(!!(await waitFor(async () => (await ind()).panes === 2)), 'M2 RSI off -> pane hilang');
await rsiRow.getByText('On').click();
await page.locator('.sheet input[aria-label="EMA lengths"]').fill('9, 21');
await page.locator('.sheet input[aria-label="EMA lengths"]').press('Enter');
await page.click('.sheet .x');
ok(!!(await waitFor(async () => (await ind()).panes === 3 && /EMA 9\d/.test((await ind()).txt))), 'M3 RSI on + EMA diubah', JSON.stringify(await ind()));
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
await page.click('.sc[data-s=auto]');
await sleep(300);
const box = await page.locator('.chart').boundingBox();
const p0 = await ps();
await drag(box.x + box.width - 20, box.y + 150, 100);
const p1 = await ps();
ok(p0.auto && !p1.auto && Math.abs(p1.span / p0.span - 1) > 0.1 && !p1.btn, 'N1 geser sumbu harga mengubah skala', JSON.stringify([p0, p1]));
await drag(box.x + 150, box.y + 200, 80);
const p2 = await ps();
ok(p2.top !== p1.top && Math.abs(p2.span / p1.span - 1) < 0.02, 'N2 chart bisa digeser atas-bawah', JSON.stringify([p1, p2]));
await page.click('.sc[data-s=auto]');
await sleep(300);
const p3 = await ps();
ok(p3.auto && p3.btn, 'N3 tombol Auto mengembalikan', JSON.stringify(p3));
await drag(box.x + box.width - 20, box.y + 150, 100);
await page.evaluate(() => window.__apo.setTf('4h'));
await sleep(800);
const p4 = await ps();
ok(p4.auto && p4.btn, 'N4 ganti TF -> autoskala lagi', JSON.stringify(p4));

/* ============ selesai ============ */
ok(errors.length === 0, 'Z tidak ada error JS/console', errors.slice(0, 5).join(' | '));
await browser.close();
mock.close();
console.log(`\n${pass} ok, ${failures.length} gagal`);
if (failures.length) {
  console.log(failures.map(f => ' - ' + f).join('\n'));
  process.exit(1);
}
process.exit(0);
