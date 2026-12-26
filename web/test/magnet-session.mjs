// Bukti magnet ON/OFF dalam SATU sesi Playwright mock (412x915).
// Jalankan dari web/:  node test/magnet-session.mjs
// Alur: trendline magnet OFF -> klik tombol Magnet (UI) -> trendline titik klik sama
//       -> klik tombol Magnet lagi (OFF) -> trendline titik klik sama.
// Titik klik = pusat bar +offsetX, harga O/H/L/C terisolasi +6px (di dalam SNAP_PX=14,
// jadi magnet weak HARUS menempel; tanpa magnet titik harus tersimpan mentah di piksel klik).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { startMock } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const SHOT = process.env.MAGNET_SHOT || path.resolve(process.env.HOME, 'workspace/proactivity/apotheosis-magnet.png');
fs.mkdirSync(path.dirname(SHOT), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const r2 = n => Math.round(n * 100) / 100;

const mock = await startMock();
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
  timezoneId: 'Asia/Jakarta', locale: 'en-US',
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
await page.addInitScript(() => { window.ApoAndroid = { setBars() {}, openExternal() {} }; });
await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
await page.goto(mock.url);
for (let i = 0; i < 100 && (await page.evaluate(() => window.__apo?.feed.candles.length || 0)) < 1000; i++) await sleep(100);
await sleep(600);

// Pilih 2 bar target (kiri & kanan) + field O/H/L/C yang terisolasi >=14px dari field lain,
// supaya offset klik +6px tidak ambigu: field terdekat tetap target, jarak 6 <= SNAP_PX 14.
const plan = await page.evaluate(() => {
  const L = __apo.draw.layer, bars = __apo.feed.candles, pane = L.pane();
  const scr = (c, p) => L.toScreen({ t: c.time / 1000, p });
  /* Spacing bawaan rapat 6px (2026-12-26): jendela ±25 bar di sekitar indeks
     tetap tidak lagi menemukan field terisolasi >=18px (skala harga mencakup
     lebih banyak bar). Cari di semua bar terlihat, target posisi x kiri/kanan;
     syarat isolasi & penilaian snap tidak berubah. */
  const pick = targetX => {
    let best = null;
    for (let i = Math.max(0, bars.length - 110); i < bars.length - 4; i++) {
      const c = bars[i];
      const ys = {};
      for (const f of ['open', 'high', 'low', 'close']) { const s = scr(c, c[f]); if (s) ys[f] = s; }
      for (const f of Object.keys(ys)) {
        const s = ys[f];
        if (s.x < 50 || s.x > pane.w - 40 || s.y < 150 || s.y > 620) continue;
        const iso = Math.min(...Object.keys(ys).filter(g => g !== f).map(g => Math.abs(ys[g].y - s.y)));
        if (iso < 14) continue; // offset klik 6px: target tetap terdekat (lainnya >=8px)
        const score = Math.abs(s.x - targetX) - Math.min(iso, 40) / 10;
        if (!best || score < best.score) best = { score, idx: i, field: f, t: c.time / 1000, price: c[f], cx: s.x, cy: s.y, iso };
      }
    }
    return best;
  };
  const n = bars.length;
  const a = pick(110), b = pick(pane.w - 100);
  const sp = Math.abs(scr(bars[n - 20], bars[n - 20].close).x - scr(bars[n - 21], bars[n - 21].close).x);
  return { pane, n, spacing: sp, a, b, magnet: __apo.draw.magnet, mode: __apo.draw.magnetMode, stMagnet: !!__apo.st.magnet };
});
if (!plan.a || !plan.b) { console.log('FAIL tidak ketemu bar target', JSON.stringify(plan)); process.exit(1); }
const offX = Math.min(3, plan.spacing * 0.35), offY = 6; // skala vertikal lebih rapat: isolasi maks terukur 16,9px
console.log('plan', JSON.stringify({ ...plan, offX: r2(offX), offY }));

const box = await page.locator('.chart').boundingBox();
const ensureTray = async () => {
  if (await page.locator('.drawbar.hide').count()) { await page.click('button[aria-label="Drawing tools"]'); await sleep(350); }
};
const magnetState = () => page.evaluate(() => ({
  draw: __apo.draw.magnet, st: !!__apo.st.magnet,
  pressed: document.querySelector('button[aria-label="Magnet"]')?.getAttribute('aria-pressed'),
}));
const setMagnetUI = async want => {
  await ensureTray();
  const cur = await magnetState();
  if (cur.draw !== want) { await page.click('button[aria-label="Magnet"]'); await sleep(300); }
  return magnetState();
};
// target klik dihitung ulang tiap fase dari bar yang sama (sumbu harga bisa melebar setelah gambar pertama)
const targets = () => page.evaluate(([a, b, offX, offY]) => {
  const L = __apo.draw.layer;
  return [a, b].map(p => {
    const s = L.toScreen({ t: p.t, p: p.price });
    return { ...p, snapX: s.x, snapY: s.y, clickX: Math.round(s.x + offX), clickY: Math.round(s.y + offY) };
  });
}, [plan.a, plan.b, offX, offY]);

async function drawTrend(label) {
  const tg = await targets();
  await ensureTray();
  await page.click('.dt[data-k=trend]');
  await sleep(200);
  for (const t of tg) { await page.mouse.click(box.x + t.clickX, box.y + t.clickY); await sleep(250); }
  await sleep(350);
  const got = await page.evaluate(() => {
    const L = __apo.draw.layer, d = __apo.draw.store.items.at(-1);
    return { kind: d.kind, pts: d.pts, screen: L.screenPts(d.pts), n: __apo.draw.store.items.length, tool: __apo.draw.tool };
  });
  const rows = tg.map((t, i) => ({
    field: t.field, barT: t.t, ohlc: t.price,
    click: [t.clickX, t.clickY], snapTarget: [r2(t.snapX), r2(t.snapY)],
    storedScreen: [r2(got.screen[i].x), r2(got.screen[i].y)],
    storedPt: got.pts[i],
    dClick: [r2(got.screen[i].x - t.clickX), r2(got.screen[i].y - t.clickY)],
    dSnap: [r2(got.screen[i].x - t.snapX), r2(got.screen[i].y - t.snapY)],
  }));
  console.log(label, JSON.stringify({ n: got.n, tool: got.tool, rows }));
  return { tg, got, rows };
}

const results = {};
results.initial = await magnetState();
console.log('initial magnet', JSON.stringify(results.initial));

results.off1State = await setMagnetUI(false);
results.off1 = await drawTrend('OFF-1');

results.onState = await setMagnetUI(true);
console.log('after UI click ON', JSON.stringify(results.onState));
results.on = await drawTrend('ON');

results.off2State = await setMagnetUI(false);
console.log('after UI click OFF', JSON.stringify(results.off2State));
results.off2 = await drawTrend('OFF-2');

await page.mouse.move(200, 120);
await sleep(400);
await page.screenshot({ path: SHOT });
console.log('screenshot', SHOT);
console.log('errors', JSON.stringify(errors));

// ---- penilaian ----
const near = (v, tol) => Math.abs(v) <= tol;
const offOk = r => r.rows.every(x => near(x.dClick[0], 1.0) && near(x.dClick[1], 1.0) && Math.abs(x.dSnap[1]) >= 5);
const onOk = results.on.rows.every(x => near(x.dSnap[0], 1.0) && near(x.dSnap[1], 1.0)
  && Math.abs(x.dClick[1]) >= 5 && x.storedPt.p === x.ohlc && x.storedPt.t === x.barT);
const checks = {
  'UI tombol Magnet ON (aria-pressed/draw/st)': results.onState.draw === true && results.onState.st === true && results.onState.pressed === 'true',
  'UI tombol Magnet OFF lagi': results.off2State.draw === false && results.off2State.st === false && results.off2State.pressed === 'false',
  'OFF-1 titik mentah = piksel klik (<=1px), tidak snap (>=5px dari OHLC)': offOk(results.off1),
  'ON titik snap ke pusat bar + harga OHLC persis': onOk,
  'OFF-2 kembali mentah = piksel klik, tidak snap': offOk(results.off2),
  '3 trendline tercipta dalam satu sesi': results.off2.got.n === 3,
  'tanpa error JS/console': errors.length === 0,
};
let fail = 0;
for (const [k, v] of Object.entries(checks)) { console.log((v ? 'PASS ' : 'FAIL ') + k); if (!v) fail++; }
console.log(fail ? `HASIL: FAIL (${fail})` : 'HASIL: PASS');
await browser.close();
mock.close();
process.exit(fail ? 1 : 0);
