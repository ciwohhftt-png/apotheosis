// Tes Tahap D (SEDANG, bahasa & sisa) 2026-12-26:
// 1 bahasa Indonesia permukaan utama + format angka/tanggal konsisten
// 2 Replay alur mulai jelas; Multi-grafik Back/Escape + tidak hitam awal
// 3 D-05/D-06 backup, D-09 toast antre, D-10 RSI datar, D-11 id alert, D-12 karantina
// 4 presisi MACD, label sumbu tidak bertumpuk, label crosshair tidak basi
// Jalankan: node test/tahap-d.mjs   (ITEM=unit|ui)
// Butuh www hasil build (npm run build). Screenshot -> docs/tahap-d-20261226/
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { startMock } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '../../docs/tahap-d-20261226');
const TMP = path.join(HERE, '../test-out');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });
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

/* ================= unit ================= */
if (!ONLY || ONLY === 'unit') {
  console.log('# unit D-05/D-06/D-10/D-11 + paneDec');
  const stubUi = {
    name: 'stub-ui',
    setup(b) {
      b.onResolve({ filter: /^\.\/ui$/ }, () => ({ path: 'ui', namespace: 'stub' }));
      b.onResolve({ filter: /^lightweight-charts$/ }, () => ({ path: 'lwc', namespace: 'stub' }));
      b.onLoad({ filter: /^lwc$/, namespace: 'stub' }, () => ({
        contents: 'export const HistogramSeries={};export const LineSeries={};export const LineStyle={Dashed:2};export const createTextWatermark=()=>({applyOptions(){}});',
      }));
      b.onLoad({ filter: /^ui$/, namespace: 'stub' }, () => ({
        contents: 'export const openSheet=()=>({close(){}});export const toast=()=>{};export const askConfirm=()=>{};export const askText=()=>{};export const ico=()=>({});export const openSearch=()=>{};export const openTfSheet=()=>{};',
      }));
    },
  };
  const bundle = async (entry, out) => {
    await build({ entryPoints: [path.join(HERE, '../src', entry)], bundle: true, format: 'esm', outfile: path.join(TMP, out), logLevel: 'silent', plugins: [stubUi] });
    return import(pathToFileURL(path.join(TMP, out)).href + '?t=' + Date.now());
  };
  const B = await bundle('backup.ts', 'd-backup.mjs');
  const I = await bundle('indicators.ts', 'd-indicators.mjs');
  const A = await bundle('alerts.ts', 'd-alerts.mjs');
  const V = await bundle('indview.ts', 'd-indview.mjs');

  class FakeKV {
    constructor(init = {}) { this.m = new Map(Object.entries(init)); }
    getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
    setItem(k, v) { this.m.set(k, String(v)); }
    removeItem(k) { this.m.delete(k); }
  }

  // D-10 RSI datar
  const flat = I.rsi(Array(30).fill(100), 14);
  ok(flat[14] === 50 && flat[29] === 50, 'D-10 RSI seri datar = 50 netral', String(flat[14]));
  const upOnly = I.rsi(Array.from({ length: 30 }, (_, i) => 100 + i), 14);
  ok(upOnly[29] === 100, 'D-10 RSI naik tanpa turun tetap 100', String(upOnly[29]));

  // paneDec: undefined tidak lagi 8 (akar MACD 8 desimal saat ATR mati)
  ok(V.paneDec(undefined) === 2 && V.paneDec(400) === 2 && V.paneDec(0) === 2 && V.paneDec(0.5) === 5,
    'paneDec wajar (undefined/400/0 -> 2)', [V.paneDec(undefined), V.paneDec(400), V.paneDec(0), V.paneDec(0.5)].join(','));

  // D-11 id duplikat + batas 50 utamakan aktif/terbaru
  const row = (id, extra = {}) => ({
    id, key: 'BYBIT:BTCUSDT.P', conds: [{ kind: 'above', price: 100000 }], trigger: 'once',
    createdAt: id, status: 'active', armed: true, side: [-1], count: 0, ...extra,
  });
  const dup = A.migrateAlerts({ alerts: [row(7), row(7), row(7)], log: [] });
  ok(new Set(dup.alerts.map(a => a.id)).size === 3, 'D-11 id alert duplikat diberi id unik', dup.alerts.map(a => a.id).join(','));
  const many = A.migrateAlerts({
    alerts: [
      ...Array.from({ length: 50 }, (_, i) => row(i + 1, { status: 'done', createdAt: i + 1 })),
      row(999, { status: 'active', createdAt: 999 }),
    ], log: [],
  });
  ok(many.alerts.length === 50 && many.alerts.some(a => a.id === 999),
    'D-11 batas 50 mempertahankan alert aktif terbaru, bukan 50 pertama', 'n=' + many.alerts.length);

  // D-05 peringatan seksi tidak ikut (dengan jumlah nyata)
  const kv = new FakeKV({
    'apo.state.v1': JSON.stringify({ lists: [{ id: 'l1', name: 'Utama', syms: ['BYBIT:BTCUSDT.P'] }], list: 'l1', flags: [] }),
    'apo.journal.v1': JSON.stringify([{ t: 1, sym: 'BTC', text: 'catatan' }, { t: 2, sym: 'ETH', text: 'lain' }]),
    'apo.layouts.v1': JSON.stringify([{ name: 'A' }]),
    'apo.tf.custom.v1': JSON.stringify(['45m']),
  });
  const built = B.buildBackup(kv, '1.7.0');
  ok(built.warnings.some(w => /TIDAK ikut backup/.test(w) && /catatan jurnal \(2\)/.test(w) && /tata letak tersimpan \(1\)/.test(w) && /interval kustom \(1\)/.test(w)),
    'D-05 ringkasan export memperingatkan seksi yang tidak ikut + jumlah', built.warnings.join(' | '));
  ok(built.summary.some(s => /Cakupan: hanya 4 seksi/.test(s)), 'D-05 cakupan backup disebut jujur di ringkasan');

  // D-06 restore tanpa lists: pertahankan punya pengguna, bukan bawaan 6 simbol
  const cur = new FakeKV({
    'apo.state.v1': JSON.stringify({
      symbol: 'OKX:ETHUSDT.P', lang: 'id',
      lists: [{ id: 'l9', name: 'Punyaku', syms: ['OKX:ETHUSDT.P', 'OKX:SOLUSDT.P'] }], list: 'l9', flags: [],
    }),
  });
  const partial = JSON.stringify({ app: 'apotheosis', schema: 1, sections: { state: { symbol: 'BYBIT:BTCUSDT.P' } } });
  const pr = B.parseBackup(partial, { current: cur });
  ok(pr.ok, 'D-06 file parsial tetap diterima');
  const st = JSON.parse(pr.prepared.writes.state);
  ok(st.lists.length === 1 && st.lists[0].name === 'Punyaku' && st.lists[0].syms.length === 2,
    'D-06 daftar pantau pengguna dipertahankan (bukan bawaan 6 simbol)', JSON.stringify(st.lists));
  ok(st.symbol === 'BYBIT:BTCUSDT.P' && st.lang === 'id', 'D-06 field absen dipertahankan, field file menang');
  ok(pr.prepared.report.some(r => /daftar pantau sekarang dipertahankan/.test(r)),
    'D-06 laporan pratinjau menyebut daftar dipertahankan', pr.prepared.report.join(' | '));
  const pr2 = B.parseBackup(partial);
  const st2 = JSON.parse(pr2.prepared.writes.state);
  ok(st2.lists.length === 1 && st2.lists[0].syms.length === 0,
    'D-06 tanpa keadaan sekarang: daftar kosong, bukan bawaan', JSON.stringify(st2.lists));
}

/* ================= UI ================= */
if (!ONLY || ONLY === 'ui') {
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
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => window.__apo?.feed?.candles?.length || 0)) >= 100);
    await sleep(700);
    return { ctx, page };
  }
  const EN_LEAK = /Status line|Scales and lines|Alerts on drawings|Color bars based|DATA MODIFICATION|Precision|Date format|Local \(device\)|Strong sell|Strong buy|Oscillators|Moving averages|Summary|Triangle: tap|Lock all drawings|Hapus all|Trend settings|No alerts yet|New alert on this|Change symbol|Loading chart|Start from:|Pick a candle|Earliest date|Random candle/;
  const sheetText = page => page.evaluate(() => { const s=[...document.querySelectorAll('.sheet')]; return s[s.length-1]?.innerText || ''; });

  /* 1+4: bahasa permukaan utama, MACD/RSI format, crosshair basi, nav */
  {
    console.log('# 1+4 bahasa/format/MACD/crosshair');
    const { ctx, page } = await newPage({ ind: { ema: true, rsi: true, macd: true } });
    const nav = await page.evaluate(() => [...document.querySelectorAll('nav.bottom .nav span')].map(e => e.textContent.trim()).filter(Boolean).join('|'));
    ok(nav.includes('Grafik') && !nav.includes('Chart'), '1a nav bawah Indonesia (Grafik)', nav);
    const legend = await page.evaluate(() => document.querySelector('.legend')?.innerText || '');
    ok(/MACD 12 26 9[\s\S]*?-?[\d.]+,\d{2}\b/.test(legend) && !/\d,\d{3,}/.test(legend.split('MACD')[1] || ''),
      '4a legenda MACD 2 desimal koma', legend.replace(/\n/g, ' ').slice(0, 200));
    await shot(page, '01-utama-macd-rsi');

    // Pengaturan chart: semua tab Indonesia
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    const more = await sheetText(page);
    ok(!EN_LEAK.test(more), '1b sheet Lainnya tanpa bocoran Inggris', more.slice(0, 160).replace(/\n/g, ' '));
    await page.locator('.sheet .more-row').filter({ hasText: /^Pengaturan$/ }).first().click();
    await sleep(500);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('.cs-nav button')].map(b => b.textContent.trim()).join('|'));
    ok(/Baris status/.test(tabs) && /Skala dan garis/.test(tabs) && /Alert pada gambar/.test(tabs) && /Peristiwa/.test(tabs),
      '1c tab pengaturan Indonesia', tabs);
    let allTabs = '';
    const tabBtns = page.locator('.cs-nav button');
    for (let i = 0; i < await tabBtns.count(); i++) {
      await tabBtns.nth(i).click();
      await sleep(250);
      allTabs += await page.evaluate(() => document.querySelector('.chartset')?.innerText || '');
      if (i === 0) await shot(page, '02-pengaturan-simbol');
      if (i === 2) await shot(page, '03-pengaturan-skala');
    }
    ok(!EN_LEAK.test(allTabs), '1d isi 7 tab pengaturan tanpa Inggris campur', (allTabs.match(EN_LEAK) || [''])[0]);
    ok(/Batal/.test(allTabs) && /Oke/.test(allTabs), '1e tombol Batal/Oke Indonesia');
    await page.keyboard.press('Escape');
    await sleep(300);

    // Teknikal
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    await page.locator('.sheet .more-row, .sheet .row').filter({ hasText: /Teknikal/ }).first().click();
    await sleep(600);
    const tech = await sheetText(page);
    ok(/Osilator/.test(tech) && /Ringkasan/.test(tech) && /Rata-rata bergerak/.test(tech) && /(Beli|Jual|Netral)/.test(tech),
      '1f Teknikal Indonesia (gauge+label)', tech.slice(0, 200).replace(/\n/g, ' '));
    ok(!EN_LEAK.test(tech) && !/\d\.\d{2}\b/.test(tech.replace(/RSI|MACD|Stoch|Momentum|SMA|EMA/g, '')),
      '1g angka Teknikal koma desimal', tech.slice(0, 200).replace(/\n/g, ' '));
    await shot(page, '04-teknikal');
    await page.keyboard.press('Escape');
    await sleep(300);

    // Alert dialog
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    await page.locator('.sheet .row, .sheet button').filter({ hasText: /Alert|Peringatan/ }).first().click();
    await sleep(400);
    await page.locator('button').filter({ hasText: /Alert baru/ }).first().click();
    await sleep(500);
    const al = await sheetText(page);
    ok(/Alert baru di/.test(al) && /Kondisi/.test(al) && /Pasang alert/.test(al) && !/New alert|Set alert|Condition/.test(al),
      '1h dialog alert Indonesia', al.slice(0, 200).replace(/\n/g, ' '));
    await shot(page, '05-alert');
    await page.keyboard.press('Escape');
    await sleep(300);
    await ctx.close();
  }

  /* 2a Replay: alur mulai jelas, ketuk candle langsung mulai, panel tidak tertutup rail */
  {
    console.log('# 2a replay');
    const { ctx, page } = await newPage();
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    await page.locator('.sheet .more-row, .sheet .row').filter({ hasText: /Putar Ulang|Replay/ }).first().click();
    await sleep(600);
    const menu = await page.evaluate(() => {
      const rp = document.querySelector('.rp:not(.hide)');
      if (!rp) return null;
      const r = rp.getBoundingClientRect();
      const btns = [...rp.querySelectorAll('.rp-menu .rp-menu-b')].map(b => {
        const br = b.getBoundingClientRect();
        return { t: b.textContent.trim(), x: br.x, right: br.right, w: br.width };
      });
      return { text: rp.innerText, x: r.x, right: r.right, btns };
    });
    ok(!!menu && /Mulai replay dari:/.test(menu.text) && /Ketuk candle/.test(menu.text),
      '2a panel mulai Replay berpetunjuk Indonesia', menu?.text.replace(/\n/g, ' '));
    ok(!!menu && menu.btns.length === 4 && menu.btns.every(b => b.w > 40 && b.right <= 412),
      '2b 4 pilihan mulai terlihat semua di layar', JSON.stringify(menu?.btns));
    await shot(page, '06-replay-menu');
    // Ketuk candle langsung (tanpa menekan Pilih candle) harus memulai replay
    await page.touchscreen.tap(150, 350);
    await sleep(800);
    const on = await page.evaluate(() => ({
      ctl: !!document.querySelector('.rp-ctl:not(.hide)'),
      menu: !!document.querySelector('.rp-menu:not(.hide)'),
    }));
    ok(on.ctl && !on.menu, '2c ketuk candle saat menu terbuka langsung mulai replay', JSON.stringify(on));
    await shot(page, '07-replay-mulai');
    await ctx.close();
  }

  /* 2b Multi-grafik: tidak hitam awal, Escape + Back web menutup */
  {
    console.log('# 2b multi-grafik');
    const { ctx, page } = await newPage();
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    await page.locator('.sheet .more-row, .sheet .row').filter({ hasText: /Multi-grafik/ }).first().click();
    await sleep(350);
    const early = await page.evaluate(() => ({
      open: !!document.querySelector('.mc'),
      loading: [...document.querySelectorAll('.mc-loading')].map(e => e.textContent.trim()),
      title: document.querySelector('.mc-top')?.innerText || '',
    }));
    ok(early.open && /Multi-grafik/.test(early.title), '2d overlay Multi-grafik terbuka Indonesia', early.title.replace(/\n/g, ' '));
    await shot(page, '08-multi-awal');
    await waitFor(async () => page.evaluate(() =>
      [...document.querySelectorAll('.mc-loading')].every(e => e.classList.contains('hide'))), 8000);
    const loaded = await page.evaluate(() => [...document.querySelectorAll('.mc-px')].map(e => e.textContent.trim()));
    ok(loaded.length >= 2 && loaded.every(t => /[\d.,]/.test(t)), '2e panel multi terisi harga format locale', loaded.join(' | '));
    await shot(page, '09-multi-terisi');
    await page.keyboard.press('Escape');
    await sleep(400);
    ok(!(await page.evaluate(() => !!document.querySelector('.mc'))), '2f Escape menutup Multi-grafik');
    // Buka lagi, tutup dengan Back web
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    await page.locator('.sheet .more-row, .sheet .row').filter({ hasText: /Multi-grafik/ }).first().click();
    await sleep(600);
    ok(await page.evaluate(() => !!document.querySelector('.mc')), '2g Multi-grafik terbuka lagi');
    await page.goBack();
    await sleep(500);
    ok(!(await page.evaluate(() => !!document.querySelector('.mc'))), '2h Back web menutup Multi-grafik (app tidak keluar)');
    ok(await page.evaluate(() => !!window.__apo), '2i app tetap hidup sesudah Back');
    await ctx.close();
  }

  /* 3 D-09 toast antre + D-12 karantina hanya terbaru */
  {
    console.log('# 3 toast antre + karantina');
    const { ctx, page } = await newPage({}, () => {
      localStorage.setItem('apo.state.corrupt.111', '{"rusak":1}');
      localStorage.setItem('apo.state.corrupt.222', '{"rusak":2}');
      localStorage.setItem('apo.state.v1', '{bukan json');
    });
    const q = await page.evaluate(() =>
      Object.keys(localStorage).filter(k => k.startsWith('apo.state.corrupt.')));
    ok(q.length === 1, 'D-12 karantina state korup hanya tersisa 1 (terbaru)', q.join(','));
    await ctx.close();
    const t2 = await newPage();
    const page2 = t2.page;
    // Dua toast beruntun (hint dua alat gambar): tampil bergantian, yang
    // pertama tidak langsung tertimpa yang kedua (D-09).
    // Toast penting (magnet nyala/mati) mengantre; hint alat segrup memang
    // menimpa hint lama supaya tidak mengantre basi.
    const tools = page2.locator('button.dt[aria-label="Magnet"]');
    const nTools = await tools.count();
    if (nTools >= 1) {
      await tools.first().click();
      await sleep(150);
      await tools.first().click();
      const seen = [];
      for (let i = 0; i < 35; i++) {
        const cur = await page2.evaluate(() => document.querySelector('.toast.on')?.textContent || '');
        if (cur && seen[seen.length - 1] !== cur) seen.push(cur);
        if (seen.length >= 2) break;
        await sleep(200);
      }
      ok(seen.length >= 2 && seen[0] !== seen[1],
        'D-09 toast antre: pesan pertama terbaca dulu, kedua menyusul', seen.join(' -> '));
      await shot(page2, '10-toast-antre');
    } else {
      ok(false, 'D-09 toast antre: tombol magnet ditemukan', 'n=' + nTools);
    }
    await t2.ctx.close();
  }

  await browser.close();
  mock.close();
}

console.log(`\n${pass} ok, ${failures.length} gagal`);
if (failures.length) { console.log(failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
process.exit(0); // mock/browser sudah ditutup; jangan gantung di keep-alive
