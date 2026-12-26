// Tes Tahap A (KRITIS) 2026-12-26: boot bursa gagal, hapus-semua konfirmasi+undo,
// QA-01 magnet saat pane RSI, chip filter cari simbol, OKX WS 443, mode Laptop di HP.
// Jalankan: APO_TEST_LANG=id node test/tahap-a.mjs   (ITEM=1..6 untuk satu item)
// Butuh www hasil build (npm run build). Screenshot bukti -> docs/tahap-a-20261226/
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startMock, ctl } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '../../docs/tahap-a-20261226');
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

async function newPage(seed = {}) {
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
  // WS palsu semua bursa; catat URL OKX untuk item 5.
  page.__wsUrls = [];
  await page.routeWebSocket(/.*/, ws => {
    page.__wsUrls.push(ws.url());
    ws.onMessage(m => {
      const t = String(m);
      if (t === 'ping') return ws.send('pong');
      try {
        const j = JSON.parse(t);
        if (j.op === 'subscribe') ws.send(JSON.stringify({ success: true, op: 'subscribe', ret_msg: 'subscribe' }));
        if (j.op === 'ping') ws.send(JSON.stringify({ success: true, op: 'pong' }));
      } catch { /* abaikan */ }
    });
  });
  return { ctx, page };
}
const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png') });
const candles = page => page.evaluate(() => __apo.feed.candles.length);
const sym = page => page.evaluate(() => __apo.st.symbol);

/* ---------- 5. OKX WS port 443 ---------- */
if (!ONLY || ONLY === '5') {
  console.log('# 5 OKX WS 443 (D-01)');
  const src = fs.readFileSync(path.join(HERE, '../src/exchanges.ts'), 'utf8');
  ok(!src.includes('8443'), '5a tidak ada port 8443 di exchanges.ts');
  ok(src.includes("'wss://ws.okx.com/ws/v5/public'"), '5b URL OKX WS port 443 (tanpa :8443)');
  const { ctx, page } = await newPage({ symbol: 'OKX:BTCUSDT.P' });
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '5c candle OKX termuat (mock)');
  await waitFor(() => page.__wsUrls.some(u => u.includes('ws.okx.com')), 6000);
  ok(page.__wsUrls.some(u => u === 'wss://ws.okx.com/ws/v5/public'), '5d WS yang dibuka = wss://ws.okx.com/ws/v5/public', page.__wsUrls.join(','));
  await ctx.close();
}

/* ---------- 1. Boot bursa bawaan gagal ---------- */
if (!ONLY || ONLY === '1') {
  console.log('# 1 boot Bybit gagal -> banner ID + coba lagi/ganti bursa + fallback otomatis');
  ctl.failKline = true; // Bybit kline HTTP 500 (mock); bursa lain hidup
  const { ctx, page } = await newPage({});
  await page.goto(mock.url);
  const banner = page.locator('.feed-banner');
  ok(!!(await waitFor(async () => await banner.isVisible().catch(() => false), 8000)), '1a banner error tampil saat boot gagal');
  const txt = await banner.innerText().catch(() => '');
  console.log('  banner:', JSON.stringify(txt.replace(/\n/g, ' | ')));
  ok(/Bybit/.test(txt) && /gagal|tidak bisa|bermasalah/i.test(txt), '1b banner Bahasa Indonesia menyebut bursa', txt);
  ok(!/HTTP 500 \{|Connection problem|retrying automatically|unavailable:/.test(txt), '1c tidak ada error mentah Inggris/JSON di banner');
  const bodyTxt = await page.locator('body').innerText();
  ok(!/HTTP 500 \{|symbol list unavailable|Connection problem:/.test(bodyTxt), '1d tidak ada error mentah Inggris di layar');
  ok(await page.locator('.feed-banner button', { hasText: 'Coba lagi' }).count() >= 1, '1e tombol Coba lagi ada');
  ok(await page.locator('.feed-banner button', { hasText: 'OKX' }).count() >= 1, '1f tombol Ganti ke OKX ada');
  ok(await page.locator('.feed-banner button', { hasText: 'Bitget' }).count() >= 1, '1g tombol Ganti ke Bitget ada');
  await shot(page, '1-boot-gagal-banner');
  // fallback otomatis: tanpa tap, chart harus hidup di bursa lain
  ok(!!(await waitFor(async () => (await candles(page)) >= 100, 12000)), '1h fallback otomatis: candle termuat tanpa tap');
  const s1 = await sym(page);
  ok(/^(OKX|BITGET):/.test(s1), '1i fallback pindah ke OKX/Bitget', s1);
  const txt2 = await banner.innerText().catch(() => '');
  console.log('  banner sesudah fallback:', JSON.stringify(txt2.replace(/\n/g, ' | ')), 'simbol', s1);
  ok(/dialihkan|Bybit/i.test(txt2), '1j ada pemberitahuan pengalihan (tidak diam-diam)');
  await shot(page, '1-boot-fallback-hidup');
  ctl.failKline = false;
  await ctx.close();

  // 1k: tombol Coba lagi benar-benar memuat ulang bursa asal setelah pulih.
  // Matikan fallback dengan menekan Coba lagi cepat? Fallback terjadwal; tekan
  // tombol ganti bursa manual juga harus jalan. Skenario terpisah:
  ctl.failKline = true;
  const b = await newPage({});
  await b.page.goto(mock.url);
  ok(!!(await waitFor(async () => await b.page.locator('.feed-banner').isVisible().catch(() => false), 8000)), '1k banner tampil (skenario manual)');
  await b.page.locator('.feed-banner button', { hasText: 'Bitget' }).first().tap();
  ok(!!(await waitFor(async () => (await candles(b.page)) >= 100, 10000)), '1l tap Ganti Bitget -> candle termuat');
  ok((await sym(b.page)).startsWith('BITGET:'), '1m simbol jadi Bitget', await sym(b.page));
  ctl.failKline = false;
  await b.ctx.close();

  // 1n: Coba lagi membatalkan fallback; sesudah bursa pulih, Coba lagi memuat bursa asal.
  ctl.failKline = true;
  const c = await newPage({});
  await c.page.goto(mock.url);
  ok(!!(await waitFor(async () => await c.page.locator('.feed-banner').isVisible().catch(() => false), 8000)), '1n banner tampil (skenario coba lagi)');
  await c.page.locator('.feed-banner button', { hasText: 'Coba lagi' }).first().tap();
  await sleep(2500); // melewati jadwal fallback 1,5 dtk: tidak boleh pindah sendiri
  ok((await sym(c.page)).startsWith('BYBIT:'), '1o Coba lagi membatalkan fallback otomatis', await sym(c.page));
  ok(await c.page.locator('.feed-banner').isVisible().catch(() => false), '1p banner kembali tampil karena masih gagal');
  ctl.failKline = false;
  await c.page.locator('.feed-banner button', { hasText: 'Coba lagi' }).first().tap();
  ok(!!(await waitFor(async () => (await candles(c.page)) >= 100, 10000)), '1q Coba lagi sesudah pulih -> candle Bybit termuat');
  ok((await sym(c.page)).startsWith('BYBIT:'), '1r tetap di Bybit', await sym(c.page));
  await c.ctx.close();

  // 1s: semua bursa gagal -> rantai fallback habis, banner akhir tetap bersih + ada tombol.
  ctl.failKline = true;
  const d = await newPage({});
  await d.page.route(/\/x\/(okx|bitget|binance)\//, r => r.fulfill({ status: 403, contentType: 'text/html', body: '<html>blocked</html>' }));
  await d.page.goto(mock.url);
  await sleep(9000); // Bybit gagal -> OKX gagal -> Bitget gagal
  const dtxt = await d.page.locator('.feed-banner').innerText().catch(() => '');
  console.log('  banner semua gagal:', JSON.stringify(dtxt.replace(/\n/g, ' | ')), 'simbol', await sym(d.page));
  ok(await d.page.locator('.feed-banner').isVisible().catch(() => false), '1s banner akhir tampil saat semua bursa gagal');
  ok(!/blocked|<html>|HTTP 403 \{|Connection problem/.test(dtxt), '1t banner akhir tanpa error mentah', dtxt);
  ok((await d.page.locator('.feed-banner button').count()) >= 3, '1u banner akhir tetap punya Coba lagi + Ganti bursa');
  await shot(d.page, '1-semua-bursa-gagal');
  ctl.failKline = false;
  await d.ctx.close();
}

/* ---------- 2. Hapus semua gambar: konfirmasi + undo ---------- */
if (!ONLY || ONLY === '2') {
  console.log('# 2 hapus semua gambar: konfirmasi + undo');
  const { ctx, page } = await newPage({});
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '2a chart termuat');
  const n0 = await page.evaluate(() => {
    const t = __apo.feed.candles.at(-50).time, p = __apo.feed.candles.at(-50).close;
    for (let i = 0; i < 5; i++)
      __apo.draw.store.add({ id: 'ta' + i, kind: 'trend', pts: [{ t, p: p + i }, { t: t + 3600e3 * 10, p: p + 100 + i }] });
    return __apo.draw.store.items.length;
  });
  ok(n0 === 5, '2b 5 gambar disemai', String(n0));
  // buka rail bila tertutup, scroll dtools ke ujung, tap Clear
  await page.evaluate(() => { document.querySelector('.drawbar')?.classList.remove('hide'); const d = document.querySelector('.dtools'); if (d) d.scrollTop = d.scrollHeight; });
  await sleep(300);
  await page.locator('button[aria-label="Hapus semua gambar"], button[aria-label="Clear all drawings"]').first().tap();
  await sleep(400);
  const nAfterTap = await page.evaluate(() => __apo.draw.store.items.length);
  ok(nAfterTap === 5, '2c tap Hapus semua TIDAK langsung menghapus (menunggu konfirmasi)', String(nAfterTap));
  const sheetTxt = await page.locator('.sheet').last().innerText().catch(() => '');
  console.log('  sheet:', JSON.stringify(sheetTxt.replace(/\n/g, ' | ')));
  ok(/5/.test(sheetTxt), '2d dialog konfirmasi menyebut jumlah gambar', sheetTxt);
  await shot(page, '2-hapus-semua-konfirmasi');
  // Batal dulu: gambar tetap
  await page.locator('.sheet button', { hasText: /Batal|Cancel/ }).last().tap();
  await sleep(300);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 5, '2e Batal -> gambar tetap 5');
  // Ulangi, konfirmasi hapus
  await page.evaluate(() => { const d = document.querySelector('.dtools'); if (d) d.scrollTop = d.scrollHeight; });
  await sleep(200);
  await page.locator('button[aria-label="Hapus semua gambar"], button[aria-label="Clear all drawings"]').first().tap();
  await sleep(400);
  await page.locator('.sheet button.dng, .sheet button', { hasText: /Hapus semua|Remove all/ }).last().tap();
  await sleep(400);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 0, '2f konfirmasi -> semua terhapus');
  await shot(page, '2-hapus-semua-toast-undo');
  // Undo lewat toast
  const undoToast = page.locator('.toast button', { hasText: /Urungkan|Undo/ });
  ok((await undoToast.count()) >= 1 && await undoToast.first().isVisible(), '2g toast menawarkan Urungkan');
  if (await undoToast.count()) await undoToast.first().tap();
  await sleep(400);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 5, '2h Urungkan dari toast mengembalikan 5 gambar');
  // Hapus lagi lalu undo lewat tombol toolbar bawah
  await page.evaluate(() => __apo.draw.clearAllConfirm());
  await sleep(400);
  await page.locator('.sheet button', { hasText: /Hapus semua|Remove all/ }).last().tap();
  await sleep(300);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 0, '2i hapus kedua -> 0');
  const undoBtn = page.locator('button[aria-label="Undo last change"], button[aria-label="Urungkan perubahan"]');
  ok(!(await undoBtn.first().isDisabled()), '2j tombol Undo toolbar aktif sesudah hapus semua');
  await undoBtn.first().tap();
  await sleep(300);
  ok((await page.evaluate(() => __apo.draw.store.items.length)) === 5, '2k Undo toolbar mengembalikan 5 gambar');
  await ctx.close();
}

/* ---------- 3. QA-01 magnet saat pane RSI ---------- */
if (!ONLY || ONLY === '3') {
  console.log('# 3 QA-01 magnet dengan pane RSI');
  const { ctx, page } = await newPage({ ind: { ema: true, rsi: true }, lgOff: false });
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '3a chart termuat');
  await sleep(800);
  const probe = await page.evaluate(() => {
    const b = document.querySelector('button[aria-label="Magnet"]');
    const r = b.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const el = document.elementFromPoint(cx, cy);
    return { stack: document.elementsFromPoint(cx, cy).slice(0,6).map(e=>e.tagName+'.'+String(e.className.baseVal??e.className).slice(0,40)), rail: (()=>{const r=document.querySelector('.drawbar').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})(), rect: [r.left, r.top, r.width, r.height], cx, cy, hit: el ? (el.tagName + '.' + (el.className.baseVal ?? el.className) + ' aria=' + (el.getAttribute?.('aria-label') || '')) : 'null', inBtn: !!(el && b.contains(el)), panes: __apo.view.chart.panes().length, magnet: __apo.draw.magnet };
  });
  console.log('  probe:', JSON.stringify(probe));
  ok(probe.panes >= 2, '3b pane RSI ada (>=2 pane)', String(probe.panes));
  ok(probe.inBtn, '3c elementFromPoint tengah Magnet = tombol Magnet', probe.hit);
  await page.touchscreen.tap(probe.cx, probe.cy);
  await sleep(400);
  ok((await page.evaluate(() => __apo.draw.magnet)) === true, '3d tap Magnet menyalakan magnet (pane RSI ada)');
  await shot(page, '3-magnet-rsi-aktif');
  await page.touchscreen.tap(probe.cx, probe.cy);
  await sleep(400);
  ok((await page.evaluate(() => __apo.draw.magnet)) === false, '3e tap lagi mematikan magnet');
  await ctx.close();
  // HP lebih pendek: ujung rail menyeberangi batas pane RSI (kondisi QA-01 asli)
  const b = await newPage({ ind: { ema: true, rsi: true }, lgOff: false });
  await b.page.setViewportSize({ width: 412, height: 700 });
  await b.page.goto(mock.url);
  await waitFor(async () => (await candles(b.page)) >= 100);
  await sleep(800);
  const p2 = await b.page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Magnet"]');
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { rect: [r.left, r.top, r.width, r.height], inBtn: !!(el && btn.contains(el)), hit: el ? el.tagName + '.' + String(el.className.baseVal ?? el.className).slice(0, 40) : 'null', panes: __apo.view.chart.panes().map(p => p.getHeight()) };
  });
  console.log('  probe HP700:', JSON.stringify(p2));
  ok(p2.inBtn, '3f HP 700px: elementFromPoint Magnet = tombol', p2.hit);
  await b.page.touchscreen.tap(p2.rect[0] + 22, p2.rect[1] + 22);
  await sleep(400);
  ok((await b.page.evaluate(() => __apo.draw.magnet)) === true, '3g HP 700px: tap Magnet menyala');
  await shot(b.page, '3-magnet-rsi-hp700');
  await b.ctx.close();
  // Geometri audit QA-01 persis: rail panjang (h~531) ujungnya menyeberangi pane RSI.
  const c = await newPage({ ind: { ema: true, rsi: true, macd: true }, lgOff: false });
  await c.page.goto(mock.url);
  await waitFor(async () => (await candles(c.page)) >= 100);
  await sleep(800);
  const p3 = await c.page.evaluate(() => {
    const rail = document.querySelector('.drawbar');
    rail.style.setProperty('max-height', '560px', 'important');
    rail.style.setProperty('height', '560px', 'important');
    const btn = document.querySelector('button[aria-label="Magnet"]');
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { rect: [r.left, r.top, r.width, r.height], inBtn: !!(el && btn.contains(el)), hit: el ? el.tagName + '.' + String(el.className?.baseVal ?? el.className ?? '').slice(0, 40) : 'null', panes: __apo.view.chart.panes().map(p => p.getHeight()) };
  });
  console.log('  probe rail560:', JSON.stringify(p3));
  ok(p3.inBtn, '3h rail panjang menimpa pane RSI: Magnet tetap teratas', p3.hit);
  await c.page.touchscreen.tap(p3.rect[0] + 22, p3.rect[1] + 22);
  await sleep(400);
  ok((await c.page.evaluate(() => __apo.draw.magnet)) === true, '3i rail panjang: tap Magnet menyala');
  await shot(c.page, '3-magnet-rail-panjang-rsi');
  await c.ctx.close();
}

/* ---------- 4. Chip filter cari simbol ---------- */
if (!ONLY || ONLY === '4') {
  console.log('# 4 chip filter cari simbol');
  const { ctx, page } = await newPage({});
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '4a chart termuat');
  await waitFor(() => page.evaluate(() => __apo.markets.list.length > 0), 8000);
  await page.locator('.sym').first().tap();
  await sleep(700);
  const chips = await page.evaluate(() => [...document.querySelectorAll('.chips .chip')].map(c => {
    const r = c.getBoundingClientRect();
    return { t: c.textContent.trim(), x: r.left, y: r.top, w: r.width, h: r.height, sw: c.scrollWidth, cw: c.clientWidth };
  }));
  console.log('  chips:', JSON.stringify(chips));
  ok(chips.length >= 10, '4b chip filter tampil', String(chips.length));
  let overlap = 0;
  for (let i = 0; i < chips.length; i++) for (let j = i + 1; j < chips.length; j++) {
    const a = chips[i], b = chips[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 1 && oy > 1) overlap++;
  }
  ok(overlap === 0, '4c tidak ada chip tumpang tindih', 'overlap=' + overlap);
  ok(chips.every(c => c.sw <= c.cw + 1), '4d teks chip tidak meluber dari kotaknya', JSON.stringify(chips.filter(c => c.sw > c.cw + 1)));
  ok(chips.every(c => c.w >= 40 && c.h >= 28), '4e chip cukup besar untuk di-tap', JSON.stringify(chips.map(c => [c.t, Math.round(c.w), Math.round(c.h)])));
  await shot(page, '4-chip-filter');
  // filter berfungsi: tap OKX -> semua baris OKX
  await page.locator('.chips .chip', { hasText: /^OKX$/ }).first().tap();
  await sleep(500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.search .list .row')].map(r => r.textContent));
  console.log('  baris sesudah filter OKX:', rows.length, JSON.stringify(rows.slice(0, 3)));
  ok(rows.length > 0 && rows.every(t => /OKX/.test(t)), '4f filter OKX: semua hasil OKX');
  await shot(page, '4-chip-filter-okx');
  await ctx.close();
}

/* ---------- 6. Mode Laptop di HP ---------- */
if (!ONLY || ONLY === '6') {
  console.log('# 6 mode Laptop di HP tidak menjebak');
  const { ctx, page } = await newPage({});
  await page.goto(mock.url);
  ok(!!(await waitFor(async () => (await candles(page)) >= 100)), '6a chart termuat');
  // Lewat UI sungguhan: Lainnya -> Tata letak -> Laptop
  await page.locator('button[aria-label="Lainnya"], button[aria-label="More"]').first().tap();
  await sleep(600);
  const seg = page.locator('.sheet .seg button', { hasText: /^Laptop$/ });
  ok((await seg.count()) >= 1, '6b pilihan Laptop ada di Lainnya');
  await seg.first().tap();
  await sleep(900);
  const st6 = await page.evaluate(() => ({ layout: document.documentElement.getAttribute('data-layout'), iw: innerWidth, pref: __apo.st.layout }));
  console.log('  sesudah pilih Laptop di HP:', JSON.stringify(st6));
  const warn = page.locator('.laptop-warn:visible').first();
  const warned = await warn.isVisible().catch(() => false);
  ok(st6.layout !== 'laptop' || warned, '6c tidak terjebak: mode laptop ditolak ATAU ada peringatan + jalan pulang');
  if (warned) {
    const wt = await warn.innerText();
    console.log('  peringatan:', JSON.stringify(wt.replace(/\n/g, ' | ')));
    ok(/kecil|HP|ponsel/i.test(wt), '6d peringatan menjelaskan UI akan sangat kecil di HP', wt);
    await shot(page, '6-laptop-di-hp-peringatan');
    const back = warn.locator('button', { hasText: /Kembali|HP|Batal/ });
    ok((await back.count()) >= 1, '6e ada tombol jalan pulang yang jelas');
    await back.first().tap();
    await sleep(700);
    const st6b = await page.evaluate(() => ({ layout: document.documentElement.getAttribute('data-layout'), iw: innerWidth }));
    ok(st6b.layout !== 'laptop' && st6b.iw <= 500, '6f jalan pulang mengembalikan mode HP', JSON.stringify(st6b));
    await shot(page, '6-laptop-di-hp-kembali');
  } else {
    await shot(page, '6-laptop-di-hp-ditolak');
  }
  // Tetap pakai Laptop: masuk mode laptop, pil jalan pulang harus tampil & bekerja.
  if (!(await page.locator('.sheet .seg button', { hasText: /^Laptop$/ }).first().isVisible().catch(() => false))) {
    await page.locator('button[aria-label="Lainnya"], button[aria-label="More"]').first().tap();
    await sleep(500);
  }
  await page.locator('.sheet .seg button', { hasText: /^Laptop$/ }).first().tap();
  await sleep(500);
  await page.locator('.laptop-warn:visible button', { hasText: /Tetap pakai Laptop/ }).first().tap();
  await sleep(900);
  const st6c = await page.evaluate(() => ({ layout: document.documentElement.getAttribute('data-layout'), iw: innerWidth }));
  ok(st6c.layout === 'laptop', '6i Tetap pakai Laptop benar-benar masuk mode laptop', JSON.stringify(st6c));
  ok(await page.locator('.laptop-warn-pill:visible').first().isVisible().catch(() => false), '6j pil jalan pulang tampil di mode laptop HP');
  await shot(page, '6-laptop-di-hp-tetap-pakai');
  await page.locator('.laptop-warn-pill button', { hasText: /Kembali ke mode HP/ }).first().tap();
  await sleep(800);
  const st6d = await page.evaluate(() => ({ layout: document.documentElement.getAttribute('data-layout'), iw: innerWidth, pref: __apo.st.layout }));
  ok(st6d.layout === 'phone' && st6d.iw <= 500 && st6d.pref === 'phone', '6k pil mengembalikan ke mode HP (pref tersimpan phone)', JSON.stringify(st6d));
  await ctx.close();

  // Boot dengan pref laptop tersimpan di HP: juga tidak boleh terjebak diam-diam.
  const b = await newPage({ layout: 'laptop' });
  await b.page.goto(mock.url);
  await sleep(1200);
  const stb = await b.page.evaluate(() => ({ layout: document.documentElement.getAttribute('data-layout'), iw: innerWidth }));
  const warnB = await b.page.locator('.laptop-warn:visible').first().isVisible().catch(() => false);
  console.log('  boot pref laptop di HP:', JSON.stringify(stb), 'peringatan', warnB);
  ok(stb.layout !== 'laptop' || warnB, '6g boot pref Laptop di HP: ditolak atau diperingatkan');
  if (warnB) {
    await shot(b.page, '6-laptop-di-hp-pil-pulang');
    await b.page.locator('.laptop-warn:visible button', { hasText: /Kembali|HP/ }).first().tap();
    await sleep(700);
    ok((await b.page.evaluate(() => document.documentElement.getAttribute('data-layout'))) !== 'laptop', '6h jalan pulang dari boot laptop bekerja');
  }
  await b.ctx.close();
}

await browser.close();
mock.close();
console.log(`\n${pass} ok, ${failures.length} gagal`);
if (failures.length) { console.log(failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
