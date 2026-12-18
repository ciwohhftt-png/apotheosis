// Screenshot cepat untuk cek visual (bukan tes): node test/shot.mjs <folder-out> [phone|landscape|desktop] [auto|phone|laptop] [langkah|langkah...]
// pisah langkah dengan | ; langkah: eval:<js>, click:<selector>, draw (buka tray), watch, menu, chart, theme-light, settings, search, tfsheet, ind
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { startMock } from './mock.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const [out = '/tmp/shots', dev = 'phone', lay = 'auto', steps = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mock = await startMock();
const browser = await chromium.launch();
const ctxOpts = dev === 'desktop'
  ? { viewport: { width: 1440, height: 900 } }
  : dev === 'landscape'
    ? { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true };
const E = process.env; if (E.VW) ctxOpts.viewport = { width: +E.VW, height: +E.VH };
const ctx = await browser.newContext({ deviceScaleFactor: +(E.DPR || 1), timezoneId: 'Asia/Jakarta', locale: 'en-US', ...ctxOpts });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) errs.push(m.type() + ': ' + m.text()); });
await page.addInitScript(() => { window.ApoAndroid = { setBars() {}, openExternal() {}, setLandscape() {} }; });
await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
await page.goto(mock.url);
for (let i = 0; i < 100; i++) { if ((await page.evaluate(() => window.__apo && __apo.feed.candles.length)) >= 1000) break; await sleep(80); }
await sleep(500);
if (lay !== 'auto') { await page.evaluate(l => __apo.setLayout(l), lay); await sleep(500); }
let n = 0;
const snap = async name => { await sleep(350); await page.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name}.png`) }); };
await snap('start');
for (const s of steps.split('|').filter(Boolean)) {
  if (s === 'draw') await page.click('button[aria-label="Drawing tools"]');
  else if (s === 'watch') await page.click('.nav[data-p=watch]');
  else if (s === 'menu') await page.click('.nav[data-p=menu]');
  else if (s === 'chart') await page.click('.nav[data-p=chart]');
  else if (s === 'theme-light') await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  else if (s === 'search') await page.click('.sym');
  else if (s === 'tfsheet') await page.click('button[aria-label="All timeframes"]');
  else if (s === 'ind') await page.click('button[aria-label="Indicators"]');
  else if (s.startsWith('eval:')) await page.evaluate(s.slice(5));
  else if (s.startsWith('click:')) await page.click(s.slice(6));
  await snap(s.replace(/[^a-z0-9]+/gi, '_').slice(0, 24));
}
console.log(errs.length ? 'ERR ' + errs.join(' | ') : 'no console errors');
await browser.close();
process.exit(0);
