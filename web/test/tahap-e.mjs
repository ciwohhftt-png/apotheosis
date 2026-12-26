// Tes Tahap E (sisa audit sedang/rendah paling terasa) 2026-12-26:
// QA-08 Jelajahi dedupe spot/perp + gainers∩losers, QA-13 Back web saat sheet,
// QA-14/Fitur24-25 label Jurnal/Menu + Zona waktu tunggal,
// Fitur17 pencarian relevansi+harga, 18 skeleton Jelajahi, 19 selbar 1 baris
// berlabel, 20 toast hint di bawah+singkat, 21 Lainnya bisa dicari,
// 23 bintang TF (tanpa titik oranye, target besar, bawaan ramping),
// UI aksi legend 44 (mata+more saja), D-14 cleanState zoom.
// Jalankan: node test/tahap-e.mjs   (ITEM=unit|ui)
// Butuh www hasil build (npm run build). Screenshot -> docs/tahap-e-20261226/
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { startMock } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '../../docs/tahap-e-20261226');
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
  console.log('# unit D-14 zoom + relevansi pencarian + fav TF bawaan');
  const bundle = async (entry, out) => {
    await build({ entryPoints: [path.join(HERE, '../src', entry)], bundle: true, format: 'esm', outfile: path.join(TMP, out), logLevel: 'silent' });
    return import(pathToFileURL(path.join(TMP, out)).href + '?t=' + Date.now());
  };
  const S = await bundle('store.ts', 'e-store.mjs');
  ok(S.cleanState({ zoom: 'x' }).zoom === 100, 'D-14 zoom non-angka -> 100', String(S.cleanState({ zoom: 'x' }).zoom));
  ok(S.cleanState({ zoom: NaN }).zoom === 100 && S.cleanState({ zoom: Infinity }).zoom === 100, 'D-14 zoom NaN/Infinity -> 100');
  ok(S.cleanState({ zoom: 150 }).zoom === 150, 'D-14 zoom sah dipertahankan');
  ok(S.DEFAULTS.favTf.length <= 4, '23 fav TF bawaan ramping (<=4)', S.DEFAULTS.favTf.join(','));

  const M = await bundle('market.ts', 'e-market.mjs');
  const mk = (ex, type, base, quote = 'USDT') => ({ ex, type, id: base + quote, base, quote, tick: 0.01 });
  const markets = new M.Markets();
  markets.list = [
    mk('okx', 'perp', 'WBTC'), mk('okx', 'perp', 'BGBTC'), mk('okx', 'perp', 'RF-BTC'.replace('-', '')),
    mk('bybit', 'spot', 'BTC'), mk('bybit', 'perp', 'BTC'), mk('okx', 'perp', 'BTC'),
    mk('bybit', 'perp', 'ETH'), mk('bybit', 'perp', 'BTCDOM'),
  ];
  const r1 = markets.search('BTCUSDT', {});
  ok(r1[0]?.id === 'BTCUSDT' && r1[0]?.base === 'BTC', '17 cari BTCUSDT: persis BTCUSDT paling atas', r1.map(m => m.id).join(','));
  const r2 = markets.search('BTC', {});
  ok(r2[0]?.base === 'BTC' && r2.findIndex(m => m.base === 'WBTC') > r2.findIndex(m => m.base === 'BTC'),
    '17 cari BTC: BTC sebelum WBTC/BGBTC', r2.map(m => m.id).join(','));
  ok(markets.search('ZZZZ', {}).length === 0, '17 cari omong kosong: hasil kosong (pesan tidak ditemukan)');
}

/* ================= UI ================= */
if (!ONLY || ONLY === 'ui') {
  const mock = await startMock();
  const browser = await chromium.launch();
  const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png') });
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
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => window.__apo?.feed?.candles?.length || 0)) >= 100);
    await sleep(700);
    return { ctx, page };
  }
  const sheetText = page => page.evaluate(() => { const s = [...document.querySelectorAll('.sheet')]; return s[s.length - 1]?.innerText || ''; });

  /* QA-14/Fitur24-25 label jujur + Zona waktu tunggal */
  {
    console.log('# QA-14 label Jurnal/Menu');
    const { ctx, page } = await newPage();
    const nav = await page.evaluate(() => [...document.querySelectorAll('nav.bottom .nav span')].map(e => e.textContent.trim()).join('|'));
    ok(/Jurnal/.test(nav) && !/Komunitas/.test(nav), 'QA-14 nav Komunitas -> Jurnal', nav);
    ok(/Menu/.test(nav) && !/Profil/.test(nav), '24 nav Profil -> Menu', nav);
    await page.locator('nav.bottom .nav[data-p="journal"]').click();
    await sleep(400);
    const jt = await page.evaluate(() => document.querySelector('#pg-journal')?.innerText || '');
    ok(/^Jurnal/.test(jt.trim()) && /Catatan lokal/.test(jt), 'QA-14 judul halaman Jurnal, isi jujur lokal', jt.slice(0, 120).replace(/\n/g, ' '));
    await shot(page, '01-jurnal');
    await page.locator('nav.bottom .nav[data-p="menu"]').click();
    await sleep(400);
    const tzCount = await page.evaluate(() =>
      [...document.querySelectorAll('#pg-menu .set-row')].filter(e => /Zona waktu/.test(e.textContent)).length);
    ok(tzCount === 1, '25 Zona waktu muncul sekali di Menu', 'n=' + tzCount);
    await shot(page, '02-menu');
    await ctx.close();
  }

  /* QA-08 + Fitur18 Jelajahi: skeleton, dedupe, gainers/losers bersih */
  {
    console.log('# QA-08/18 Jelajahi');
    const { ctx, page } = await newPage();
    await page.route(/tickers/, async route => { await sleep(900); await route.continue(); });
    await page.locator('nav.bottom .nav[data-p="explore"]').click();
    await sleep(250);
    const skel = await page.evaluate(() => document.querySelectorAll('#pg-explore .skel').length);
    ok(skel >= 4, '18 skeleton Jelajahi tampil saat memuat', 'skel=' + skel);
    await shot(page, '03-jelajahi-skeleton');
    await page.unroute(/tickers/);
    const rows = await waitFor(async () => {
      const r = await page.evaluate(() => [...document.querySelectorAll('#pg-explore .row[data-key]')].map(e => e.getAttribute('data-key')));
      return r.length >= 4 ? r : null;
    }, 12000);
    const data = await page.evaluate(() => {
      const secs = [...document.querySelectorAll('#pg-explore .cs-head')].map(h => {
        const out = [];
        let el = h.nextElementSibling;
        while (el && !el.classList.contains('cs-head')) {
          if (el.classList.contains('row')) out.push({
            key: el.getAttribute('data-key'),
            sym: el.querySelector('b')?.textContent || '',
            chg: el.querySelector('.up,.dn')?.textContent || '',
          });
          el = el.nextElementSibling;
        }
        return { title: h.textContent, out };
      });
      return secs;
    });
    const gain = data.find(s => /Kenaikan/.test(s.title))?.out || [];
    const lose = data.find(s => /Penurunan/.test(s.title))?.out || [];
    const bases = list => list.map(r => r.sym.replace(/USDT.*$/, ''));
    ok(gain.length > 0 && new Set(bases(gain)).size === gain.length, 'QA-08 gainers tanpa duplikat spot/perp', gain.map(r => r.key).join(','));
    ok(lose.length > 0 && new Set(bases(lose)).size === lose.length, 'QA-08 losers tanpa duplikat spot/perp', lose.map(r => r.key).join(','));
    ok(!bases(gain).some(b => bases(lose).includes(b)), 'QA-08 gainers dan losers tidak tumpang tindih',
      bases(gain).join(',') + ' vs ' + bases(lose).join(','));
    ok(gain.every(r => !r.chg.trim().startsWith('-')) && lose.every(r => r.chg.trim().startsWith('-')),
      'QA-08 gainers hanya naik, losers hanya turun', gain.map(r => r.chg).join(',') + ' | ' + lose.map(r => r.chg).join(','));
    await shot(page, '04-jelajahi');
    await ctx.close();
  }

  /* Fitur17 pencarian: relevansi + harga + tidak ditemukan */
  {
    console.log('# 17 pencarian simbol');
    const { ctx, page } = await newPage();
    await waitFor(async () => page.evaluate(() => window.__apo.markets.list.length > 10));
    await page.locator('button.sym').first().click();
    await sleep(400);
    await page.fill('.search-in', 'BTCUSDT');
    await sleep(900);
    const first = await page.evaluate(() => {
      const r = document.querySelector('.sheet .list .row');
      return r ? { text: r.innerText.replace(/\n/g, ' '), px: r.querySelector('.sr-px')?.textContent || '' } : null;
    });
    ok(!!first && /BTCUSDT/.test(first.text) && !/WBTC|BGBTC/.test(first.text), '17 hasil pertama BTCUSDT persis', first?.text);
    ok(!!first && /[\d]/.test(first.px), '17 baris hasil menampilkan harga', first?.px);
    await shot(page, '05-cari-simbol');
    await page.fill('.search-in', 'ZZZZQQ');
    await sleep(400);
    const none = await sheetText(page);
    ok(/tidak ditemukan/i.test(none), '17 pesan tidak ditemukan jelas', none.slice(0, 120).replace(/\n/g, ' '));
    await ctx.close();
  }

  /* QA-13 Back web menutup sheet, app tidak keluar; sheet bertumpuk satu-satu */
  {
    console.log('# QA-13 Back sheet');
    const { ctx, page } = await newPage();
    await page.locator('.btm button.tool').nth(2).click(); // Lainnya
    await sleep(400);
    ok(await page.evaluate(() => document.querySelectorAll('.backdrop').length === 1), 'QA-13 sheet Lainnya terbuka');
    await page.goBack();
    await sleep(500);
    ok(await page.evaluate(() => document.querySelectorAll('.backdrop').length === 0 && !!window.__apo),
      'QA-13 Back menutup sheet, app tetap hidup');
    // Bertumpuk: Lainnya -> Pengaturan, Back sekali hanya menutup yang atas
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    await page.locator('.sheet .more-row').filter({ hasText: /^Pengaturan$/ }).first().click();
    await sleep(500);
    const depth = await page.evaluate(() => document.querySelectorAll('.backdrop').length);
    await page.goBack();
    await sleep(500);
    const after = await page.evaluate(() => ({ n: document.querySelectorAll('.backdrop').length, alive: !!window.__apo }));
    ok(after.alive && after.n === Math.max(0, depth - 1), 'QA-13 Back menutup sheet teratas saja', `depth=${depth} after=${after.n}`);
    await ctx.close();
  }

  /* Fitur21 Lainnya bisa dicari + Fitur23 TF */
  {
    console.log('# 21 Lainnya + 23 TF');
    const { ctx, page } = await newPage();
    await page.locator('.btm button.tool').nth(2).click();
    await sleep(400);
    const hasSearch = await page.evaluate(() => !!document.querySelector('.sheet .more-search'));
    ok(hasSearch, '21 sheet Lainnya punya pencarian');
    if (hasSearch) {
      await page.fill('.sheet .more-search', 'kalkulator');
      await sleep(300);
      const vis = await page.evaluate(() =>
        [...document.querySelectorAll('.sheet .more-row')].filter(e => e.offsetParent !== null).map(e => e.textContent.trim()));
      ok(vis.length >= 1 && vis.every(t => /kalkulator/i.test(t)), '21 filter Lainnya menyisakan yang cocok', vis.join('|'));
    }
    await shot(page, '06-lainnya-cari');
    await page.keyboard.press('Escape');
    await sleep(300);
    // TF sheet: buka lewat strip TF (tombol interval aktif)
    const tfBtn = page.locator('.chip-s.on[data-tf]').first();
    if (await tfBtn.count()) await tfBtn.click();
    await sleep(500);
    const tf = await page.evaluate(() => {
      const star = document.querySelector('.tf-star');
      const fav = document.querySelector('.tfc.fav');
      const dot = fav ? getComputedStyle(fav, '::after').content : 'none';
      const r = star?.getBoundingClientRect();
      return { starW: r?.width || 0, starH: r?.height || 0, dot, hint: document.querySelector('.tf-sheet .hint')?.textContent || '' };
    });
    ok(tf.starW >= 36 && tf.starH >= 36, '23 bintang TF target besar', `${tf.starW}x${tf.starH}`);
    ok(tf.dot === 'none' || tf.dot === 'normal', '23 tidak ada titik oranye tak dijelaskan', tf.dot);
    ok(/bintang/i.test(tf.hint), '23 petunjuk bintang terbaca', tf.hint.slice(0, 80));
    await shot(page, '07-tf');
    await ctx.close();
  }

  /* Fitur19 selbar 1 baris berlabel + Fitur20 toast hint di bawah */
  {
    console.log('# 19 selbar + 20 toast hint');
    const { ctx, page } = await newPage();
    // Pilih alat tren dari rail, gambar garis, selbar muncul
    const trend = page.locator('button.dt[data-k="trend"]').first();
    ok(await trend.count() > 0, '19 alat tren ada di rail');
    if (await trend.count()) {
      await trend.click();
      await sleep(300);
      const toastPos = await page.evaluate(() => {
        const t = document.querySelector('.toast.on');
        if (!t) return null;
        const r = t.getBoundingClientRect();
        return { y: r.y, h: r.height, text: t.textContent };
      });
      ok(!!toastPos && toastPos.y > 600, '20 toast hint di bawah, tidak menutupi legend/chart atas', JSON.stringify(toastPos));
      await page.mouse.move(120, 400);
      await page.mouse.down();
      await page.mouse.move(260, 300, { steps: 8 });
      await page.mouse.up();
      await sleep(600);
      const sel = await page.evaluate(() => {
        const bar = document.querySelector('.selbar:not(.hide)');
        if (!bar) return null;
        const r = bar.getBoundingClientRect();
        const btns = [...bar.querySelectorAll('.sb')].filter(b => !b.hidden);
        const labels = btns.map(b => b.querySelector('small')?.textContent || '').filter(Boolean);
        return { w: r.width, h: r.height, n: btns.length, labels };
      });
      ok(!!sel && sel.h <= 64 && sel.w <= 412, '19 selbar satu baris ringkas (tidak raksasa 2 baris)', JSON.stringify(sel));
      ok(!!sel && sel.labels.length >= 5, '19 tombol selbar berlabel teks', sel?.labels.join(','));
      const hintGone = await page.evaluate(() => !document.querySelector('.toast.on'));
      ok(hintGone, '20/QA-16 toast hint hilang sesudah gambar jadi');
      await shot(page, '08-selbar');
    }
    await ctx.close();
  }

  /* UI aksi legend 44: mata+more saja, target 44 */
  {
    console.log('# legend aksi 44');
    const { ctx, page } = await newPage({ ind: { ema: true, rsi: true } });
    const lg = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.lg-row')];
      const acts = [...document.querySelectorAll('.lg-row .lg-act')].map(b => {
        const r = b.getBoundingClientRect();
        const after = getComputedStyle(b, '::after');
        return { act: b.getAttribute('data-ind-act'), w: r.width, h: r.height, inset: after.inset };
      });
      return { rows: rows.length, acts };
    });
    ok(lg.rows >= 1 && lg.acts.length === lg.rows * 2, 'legend hanya 2 aksi per baris (mata+more)', JSON.stringify(lg.acts.map(a => a.act)));
    ok(lg.acts.every(a => a.w >= 36 && /-4px/.test(a.inset)), 'aksi legend target efektif 44x44 (visual 36 + inset)', JSON.stringify(lg.acts));
    await shot(page, '09-legend');
    // More membuka menu berisi Pengaturan + Hapus (fungsi gear/sampah tidak hilang)
    const more = page.locator('.lg-act[data-ind-act="more"]').first();
    if (await more.count()) {
      await more.click();
      await sleep(400);
      const t = await sheetText(page);
      ok(/Pengaturan/.test(t) && /Hapus/.test(t), 'menu more legend berisi Pengaturan+Hapus', t.slice(0, 160).replace(/\n/g, ' '));
      await shot(page, '10-legend-menu');
    }
    await ctx.close();
  }

  await browser.close();
}

console.log(`\nTahap E: ${pass} ok, ${failures.length} gagal`);
if (failures.length) { console.log(failures.map(f => ' - ' + f).join('\n')); process.exit(1); }
process.exit(0); // mock/browser sudah ditutup; jangan gantung di keep-alive
