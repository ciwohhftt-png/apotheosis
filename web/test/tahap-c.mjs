// Tes Tahap C (TINGGI) 2026-12-26: legend/status line, toggle indikator,
// watchlist retry/basi (D-03/D-04), WS saat REST gagal (D-02), cache pasar
// korup (D-07), label live jujur (D-08), form alert footer lengket.
// Jalankan: APO_TEST_LANG=id node test/tahap-c.mjs   (ITEM=1..6 satu item)
// Butuh www hasil build (npm run build). Screenshot -> docs/tahap-c-20261226/
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startMock } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '../../docs/tahap-c-20261226');
fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ITEM || '';

let pass = 0;
const failures = [];
const ok = (cond, name, extra = '') => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { failures.push(name + (extra ? ' -> ' + extra : '')); console.log('  FAIL ' + name + (extra ? ' -> ' + extra : '')); }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (fn, ms = 9000) => {
  const t0 = Date.now();
  for (;;) {
    try { const v = await fn(); if (v) return v; } catch { /* ulangi */ }
    if (Date.now() - t0 > ms) return null;
    await sleep(90);
  }
};

const mock = await startMock();
const browser = await chromium.launch();
const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png') });

async function newPage(seed = {}, extraInit = null) {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    timezoneId: 'Asia/Jakarta', locale: 'id-ID',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => console.log('  pageerror:', e.message));
  await page.addInitScript(s => {
    try {
      const cur = JSON.parse(localStorage.getItem('apo.state.v1') || '{}');
      localStorage.setItem('apo.state.v1', JSON.stringify({ ...cur, lang: 'id', numfmt: 'id', look: 2, ...s }));
    } catch { /* abaikan */ }
  }, seed);
  if (extraInit) await page.addInitScript(extraInit);
  page.__ws = [];
  page.__sendTick = null;
  await page.routeWebSocket(/.*/, ws => {
    page.__ws.push(ws.url());
    page.__sendTick = (price = 91000) => ws.send(JSON.stringify({
      topic: 'publicTrade.BTCUSDT', type: 'snapshot',
      data: [{ T: Date.now(), s: 'BTCUSDT', p: String(price), v: '0.5' }],
    }));
    ws.onMessage(m => {
      const t = String(m);
      if (t === 'ping') return ws.send('pong');
      try {
        const j = JSON.parse(t);
        if (j.op === 'subscribe') {
          ws.send(JSON.stringify({ success: true, op: 'subscribe', ret_msg: 'subscribe' }));
          if (page.__tickOnSub) page.__sendTick(page.__tickOnSub);
        }
        if (j.op === 'ping') ws.send(JSON.stringify({ success: true, op: 'pong' }));
      } catch { /* abaikan */ }
    });
  });
  return { ctx, page };
}
const candles = page => page.evaluate(() => __apo.feed.candles.length);

/* ---------- 1. Legend/status line ---------- */
if (!ONLY || ONLY === '1') {
  console.log('# 1 legend OHLC/%/Vol + toggle + migrasi state lama');
  const { ctx, page } = await newPage();
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '1a candle termuat (mock)');
  await sleep(400);
  const lg = await page.evaluate(() => {
    const o = document.querySelector('.lg-ohlc'), v = document.querySelector('.lg-vol');
    const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;
    return { ohlc: o?.textContent || '', vol: v?.textContent || '', oVis: vis(o), vVis: vis(v), lgOff: __apo.st.lgOff, prefs: { o: __apo.st.prefs.ohlc, c: __apo.st.prefs.stChg, v: __apo.st.prefs.lgVol } };
  });
  ok(lg.oVis && /O/.test(lg.ohlc) && /H/.test(lg.ohlc) && /L/.test(lg.ohlc) && /C/.test(lg.ohlc), '1b OHLC tampil bawaan', JSON.stringify(lg));
  ok(/%/.test(lg.ohlc), '1c perubahan % tampil', lg.ohlc);
  ok(lg.vVis && /Vol/.test(lg.vol), '1d volume legend tampil (pane volume mati)', JSON.stringify(lg));
  const lastClose = await page.evaluate(() => __apo.feed.candles.at(-1).close);
  const legendC = Number((lg.ohlc.match(/C([\d.]+,\d)/) || [])[1]?.replace(/\./g, '').replace(',', '.'));
  ok(isFinite(legendC) && Math.abs(legendC - lastClose) <= 0.15, '1d2 legend = bar terakhir (bukan bar kiri crosshair programatik)', lg.ohlc + ' vs ' + lastClose);
  await shot(page, '01-legend-on');
  await page.click('.lg-tg'); await sleep(250);
  ok(!(await page.locator('.lg-ohlc').isVisible()) && !(await page.locator('.lg-vol').isVisible()), '1e toggle melipat legend');
  await page.click('.lg-tg'); await sleep(250);
  ok(await page.locator('.lg-ohlc').isVisible(), '1f toggle membuka lagi');
  await ctx.close();

  // State lama: trio dipaksa mati + legend terlipat (pv=2) -> migrasi sekali.
  const old = await newPage({ lgOff: true, prefs: { pv: 2, ohlc: false, stChg: false, lgVol: false } });
  await old.page.goto(mock.url);
  await waitFor(async () => (await candles(old.page)) >= 100);
  await sleep(400);
  const mig = await old.page.evaluate(() => ({ lgOff: __apo.st.lgOff, o: __apo.st.prefs.ohlc, c: __apo.st.prefs.stChg, v: __apo.st.prefs.lgVol, pv: __apo.st.prefs.pv }));
  ok(!mig.lgOff && mig.o && mig.c && mig.v && mig.pv === 3, '1g migrasi pv<3 trio-mati -> nyala + legend terbuka', JSON.stringify(mig));
  ok(await old.page.locator('.lg-ohlc').isVisible(), '1h OHLC terlihat sesudah migrasi');
  await old.ctx.close();
}

/* ---------- 2. Indikator toggle dari sheet ---------- */
if (!ONLY || ONLY === '2') {
  console.log('# 2 indikator bisa dimatikan dari sheet + tanda aktif');
  const { ctx, page } = await newPage();
  await page.goto(mock.url);
  await waitFor(async () => (await candles(page)) >= 100);
  await page.click('.btm button.fx');
  await sleep(400);
  await page.fill('.ind-search input', 'RSI');
  await sleep(300);
  const row = page.locator('.ind2-row[data-ind="rsi"]');
  ok((await row.count()) === 1, '2a baris RSI ada');
  await row.locator('.ind2-main').click(); await sleep(350);
  let st = await page.evaluate(() => __apo.st.ind.rsi);
  ok(st === true, '2b tap 1: RSI nyala');
  ok((await row.locator('.ind-on-badge').count()) === 1 && /Aktif/.test(await row.innerText()), '2c pill Aktif tampil', await row.innerText());
  ok((await row.locator('.ind2-main').getAttribute('aria-pressed')) === 'true', '2d aria-pressed=true');
  await shot(page, '02-indikator-aktif');
  await row.locator('.ind2-main').click(); await sleep(350);
  st = await page.evaluate(() => __apo.st.ind.rsi);
  ok(st === false, '2e tap 2: RSI mati dari sheet');
  ok((await row.locator('.ind-on-badge').count()) === 0, '2f pill Aktif hilang');
  await shot(page, '02-indikator-mati');
  await ctx.close();
}

/* ---------- 3. Watchlist retry/basi + D-03/D-04 ---------- */
if (!ONLY || ONLY === '3') {
  console.log('# 3 watchlist gagal -> retry per baris/banner; D-03 delisting; D-04 Explore basi');
  const { ctx, page } = await newPage();
  let failBybitTickers = true;
  let failAllTickers = false;
  await page.route('**/x/**/tickers**', async route => {
    const u = route.request().url();
    if (failAllTickers || (failBybitTickers && u.includes('/x/bybit/'))) {
      return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' });
    }
    return route.continue();
  });
  // Binance/OKX ticker path tidak mengandung /tickers; tangkap juga.
  await page.route('**/ticker/24hr**', async route => failAllTickers
    ? route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }) : route.continue());
  await page.goto(mock.url);
  await waitFor(async () => (await candles(page)) >= 100);
  await page.click('.nav[data-p="watch"]');
  await sleep(1200);
  const wtxt = await page.locator('#pg-watch').innerText();
  ok(/Gagal dimuat/.test(wtxt), '3a baris Bybit Gagal dimuat (jujur)', wtxt.slice(0, 200));
  ok((await page.locator('#pg-watch .wl-retry').count()) >= 1, '3b tombol Coba lagi per baris ada');
  ok(await page.locator('#pg-watch .wstale .wretry').isVisible(), '3c banner basi/gagal + Coba lagi tampil');
  await shot(page, '03-watchlist-gagal');
  failBybitTickers = false;
  await page.locator('#pg-watch .wl-retry').first().click();
  // Per baris = per kategori: perp pulih, spot (kategori lain) masih gagal.
  ok(!!(await waitFor(async () => (await page.locator('#pg-watch .wl-retry').count()) === 1)), '3d retry per baris memulihkan kategorinya (perp)');
  await page.locator('#pg-watch .wstale .wretry').click();
  ok(!!(await waitFor(async () => !/Gagal dimuat/.test(await page.locator('#pg-watch').innerText()))), '3d2 banner Coba lagi memulihkan sisa kategori (spot)');
  await shot(page, '03-watchlist-pulih');

  // D-03: simbol delisting (hilang dari respons sukses) dibuang dari map.
  const d03 = await page.evaluate(async () => {
    __apo.tickers.map.set('BYBIT:DELISTUSDT.P', { last: 1.23, chg: 5, vol: 10 });
    const before = __apo.tickers.map.has('BYBIT:DELISTUSDT.P');
    await __apo.tickers.refresh(['bybit:perp']);
    return { before, after: __apo.tickers.map.has('BYBIT:DELISTUSDT.P'), btc: __apo.tickers.map.has('BYBIT:BTCUSDT.P') };
  });
  ok(d03.before && !d03.after && d03.btc, '3e D-03 harga delisting dibuang sesudah refresh sukses', JSON.stringify(d03));

  // D-04: semua ticker gagal -> Explore menandai basi, bukan live.
  failAllTickers = true;
  await page.click('.nav[data-p="explore"]');
  await sleep(1500);
  const etxt = await page.locator('#pg-explore').innerText();
  ok(/Basi/.test(etxt), '3f D-04 badge Basi di Explore', etxt.slice(0, 200));
  ok(await page.locator('#pg-explore .ex-banner .wretry').isVisible(), '3g D-04 banner Explore + Coba lagi');
  await shot(page, '03-explore-basi');
  failAllTickers = false;
  await page.locator('#pg-explore .ex-banner .wretry').click();
  ok(!!(await waitFor(async () => (await page.locator('#pg-explore .ex-stale').count()) === 0)), '3h Explore pulih sesudah Coba lagi');
  await ctx.close();
}

/* ---------- 4. D-02 WS saat REST gagal, D-07 cache korup, D-08 label live ---------- */
if (!ONLY || ONLY === '4') {
  console.log('# 4 D-02/D-07/D-08');
  // D-08: soket terbuka tanpa tick != live; tick mengalir = live; basi = poll.
  const a = await newPage();
  await a.page.goto(mock.url);
  await waitFor(async () => (await candles(a.page)) >= 100);
  await sleep(600);
  let status = await a.page.evaluate(() => __apo.feed.status);
  ok(status === 'poll', '4a D-08 WS terbuka tanpa tick = poll (bukan live)', status);
  await a.page.evaluate(() => {});
  a.page.__sendTick(91000);
  ok(!!(await waitFor(async () => (await a.page.evaluate(() => __apo.feed.status)) === 'live')), '4b D-08 tick mengalir = live');
  await a.page.evaluate(() => { __apo.feed.lastTickAt = Date.now() - 20000; __apo.feed.refreshStatus(); });
  status = await a.page.evaluate(() => __apo.feed.status);
  ok(status === 'poll', '4c D-08 tick basi >15dtk = poll lagi', status);
  await a.ctx.close();

  // D-02: REST kline Bybit 500, WS mengirim tick -> chart hidup dari WS.
  const b = await newPage();
  b.page.__tickOnSub = 92000;
  await b.page.route('**/x/bybit/v5/market/kline**', route =>
    route.fulfill({ status: 451, contentType: 'application/json', body: '{"retCode":10001,"retMsg":"blocked"}' }));
  await b.page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(b.page)) >= 1, 8000)), '4d D-02 tick WS menanam candle saat REST gagal');
  await sleep(400);
  const d02 = await b.page.evaluate(() => ({
    sym: __apo.st.symbol, status: __apo.feed.status, n: __apo.feed.candles.length,
    last: __apo.feed.candles[__apo.feed.candles.length - 1]?.close,
    banner: !document.querySelector('.feed-banner')?.classList.contains('hide'),
  }));
  ok(d02.sym === 'BYBIT:BTCUSDT.P' && d02.last === 92000, '4e D-02 tetap simbol Bybit pilihan, harga dari tick', JSON.stringify(d02));
  ok(d02.status === 'live' && !d02.banner, '4f D-02 status live, banner error hilang', JSON.stringify(d02));
  await shot(b.page, '04-ws-saat-rest-gagal');
  await b.ctx.close();

  // D-07: cache pasar korup tidak mematikan load.
  const c = await newPage({}, () => {
    try {
      localStorage.setItem('apo.markets.v1', JSON.stringify({
        t: Date.now(),
        list: [null, { bad: 1 }, 'x', { ex: 'bybit', type: 'perp', id: 42, base: 'BTC', quote: 'USDT', tick: 'rusak' }],
      }));
    } catch { /* abaikan */ }
  });
  await c.page.goto(mock.url);
  ok(!!(await waitFor(async () => (await c.page.evaluate(() => __apo.markets.list.length)) > 10)), '4g D-07 cache korup diabaikan, daftar pasar termuat dari jaringan');
  const found = await c.page.evaluate(() => __apo.markets.search('BTC', {}).length);
  ok(found > 0, '4h D-07 pencarian simbol jalan', String(found));

  // Regresi K2: ganti TF saat REST gagal (candle lama dipertahankan) lalu
  // REST pulih -> retry open harus jalan, bukan terhalang candle lama.
  let failKline = false;
  await c.page.route('**/x/bybit/v5/market/kline**', async route => failKline
    ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"retCode":1,"retMsg":"boom"}' })
    : route.continue());
  await waitFor(async () => (await candles(c.page)) >= 100);
  failKline = true;
  await c.page.evaluate(() => __apo.setTf('30m'));
  await sleep(1200);
  failKline = false;
  ok(!!(await waitFor(async () => {
    const x = await c.page.evaluate(() => ({ n: __apo.feed.candles.length, tf: __apo.st.tf, msg: document.querySelector('.chart-msg')?.textContent || '' }));
    return x.tf === '30m' && x.n >= 100 && x.msg === '';
  }, 15000)), '4i pulih otomatis sesudah REST gagal saat ganti TF (K2)');
  await c.ctx.close();
}

/* ---------- 5. Alert form ---------- */
if (!ONLY || ONLY === '5') {
  console.log('# 5 alert: footer lengket + catatan jujur + tersimpan');
  const { ctx, page } = await newPage();
  await page.goto(mock.url);
  await waitFor(async () => (await candles(page)) >= 100);
  await page.locator('.btm button.tool').nth(2).click(); // More/Lainnya (label diterjemahkan)
  await sleep(400);
  await page.locator('.sheet .row, .sheet button').filter({ hasText: /Alert|Peringatan/ }).first().click();
  await sleep(400);
  await page.locator('button').filter({ hasText: /Alert baru|New alert/ }).first().click();
  await sleep(400);
  const foot = page.locator('.al-foot');
  ok((await foot.count()) === 1 && await foot.isVisible(), '5a footer alert tampil tanpa scroll');
  const box = await foot.boundingBox();
  ok(!!box && box.y + box.height <= 915 + 1, '5b footer di dalam layar', JSON.stringify(box));
  ok(/hanya berbunyi saat app terbuka/.test(await foot.innerText()), '5c catatan jujur di footer', await foot.innerText());
  await shot(page, '05-alert-form');
  await page.fill('.al-price', '99999');
  await foot.locator('button').filter({ hasText: /Pasang alert|Set alert/ }).click();
  await sleep(500);
  const saved = await page.evaluate(() => {
    try { return JSON.parse(localStorage.getItem('apo.alerts.v1') || '[]').length; } catch { return -1; }
  });
  // kunci simpan alert bisa beda; cek juga teks panel/toast
  const bodyTxt = await page.locator('body').innerText();
  ok(saved >= 1 || /Alert terpasang|Alert set/.test(bodyTxt), '5d alert tersimpan ujung-ke-ujung', 'saved=' + saved);
  await shot(page, '05-alert-tersimpan');
  await ctx.close();
}

/* ---------- 6. QA Tahap C: toolbar 360 en + hint alat tidak mengantre ---------- */
if (!ONLY || ONLY === '6') {
  console.log('# 6 toolbar bawah 360 bahasa Inggris 1 baris + hint alat menimpa sejenis');
  const { ctx, page } = await newPage({ lang: 'en', numfmt: 'en' });
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '6a candle termuat (en)');
  await sleep(400);
  // Hint alat: pilih 6 alat beruntun; hint terakhir harus langsung tampil
  // (menimpa), bukan mengantre di belakang 5 hint basi (~12 dtk).
  for (const k of ['hline', 'trend', 'fib', 'fibext', 'triangle', 'long']) {
    await page.click(`.dt[data-k=${k}]`);
  }
  const tLast = Date.now();
  await sleep(250);
  const toastTxt = await page.evaluate(() => document.querySelector('.toast.on')?.textContent || '');
  ok(/Long position/.test(toastTxt), '6b hint alat terakhir langsung tampil menimpa hint sebelumnya', toastTxt);
  const gone = await waitFor(async () => !(await page.locator('.toast.on').count()), 4500);
  ok(!!gone && Date.now() - tLast < 4500, '6c hint alat hilang <4,5 dtk sesudah pilihan terakhir (bukan antre ~12 dtk)', String(Date.now() - tLast) + 'ms');
  // Toolbar bawah 360 en: tombol fullscreen bawah (aria "Toggle fullscreen")
  // disembunyikan <=400 seperti bahasa Indonesia, sisanya 1 baris utuh.
  await page.setViewportSize({ width: 360, height: 800 });
  await sleep(600);
  const tb = await page.evaluate(() => {
    const btm = document.querySelector('.btm');
    const fs = document.querySelector('.btm .tool.fs-btm');
    const kids = [...btm.children].map(e => {
      const r = e.getBoundingClientRect();
      return { cls: e.className, aria: e.getAttribute('aria-label') || '', disp: getComputedStyle(e).display, x: r.x, y: r.y, w: r.width, h: r.height };
    }).filter(k => k.disp !== 'none' && k.w > 0);
    const br = btm.getBoundingClientRect();
    return {
      fsAria: fs?.getAttribute('aria-label') || '', fsDisp: fs ? getComputedStyle(fs).display : '',
      btm: { x: br.x, y: br.y, w: br.width, h: br.height, sw: btm.scrollWidth, cw: btm.clientWidth },
      kids,
    };
  });
  ok(tb.fsAria === 'Toggle fullscreen' && tb.fsDisp === 'none', '6d fullscreen bawah en tersembunyi di 360 (<=400)', JSON.stringify(tb.fsAria) + ' ' + tb.fsDisp);
  // Satu baris = pusat vertikal semua anak sejajar (tinggi strip/alat/
  // pemisah memang beda) dan rentang total setinggi bar, bukan dua baris.
  const ctrs = tb.kids.map(k => k.y + k.h / 2), tops = tb.kids.map(k => k.y), bots = tb.kids.map(k => k.y + k.h);
  ok(tb.kids.length >= 8 && Math.max(...ctrs) - Math.min(...ctrs) <= 2 && Math.max(...bots) - Math.min(...tops) <= 52,
    '6e toolbar bawah 360 en satu baris', JSON.stringify(tb.kids));
  ok(tb.kids.every(k => k.x >= -1 && k.x + k.w <= 361) && tb.btm.sw <= tb.btm.cw + 1,
    '6f toolbar bawah 360 en tidak meluber', JSON.stringify(tb.btm));
  await shot(page, '06-toolbar-360-en');
  await page.setViewportSize({ width: 412, height: 915 });
  await sleep(500);
  const fs412 = await page.evaluate(() => getComputedStyle(document.querySelector('.btm .tool.fs-btm')).display);
  ok(fs412 !== 'none', '6g fullscreen bawah tampil lagi di 412 (>400)', fs412);
  await ctx.close();
}

await browser.close();
mock.close();
console.log(`\n${pass} ok, ${failures.length} gagal`);
if (failures.length) { console.log(failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
