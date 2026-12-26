// Tes kolom Vol + backup/restore JSON v1: node test/vol-backup.mjs
// (butuh Playwright global + app/src/main/assets/www hasil build, sama seperti e2e.mjs)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { startMock } from './mock.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.TEST_OUT || path.join(HERE, '../test-out');
fs.mkdirSync(OUT, { recursive: true });

let pass = 0;
const failures = [];
const ok = (cond, name, extra = '') => {
  if (cond) pass++;
  else { failures.push(name + (extra ? ' -> ' + extra : '')); console.log('  FAIL ' + name + (extra ? ' -> ' + extra : '')); }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (fn, ms = 9000) => {
  const t0 = Date.now();
  for (;;) {
    try { const v = await fn(); if (v) return v; } catch { /* ulangi */ }
    if (Date.now() - t0 > ms) return null;
    await sleep(80);
  }
};

/* ================= unit: normalisasi Vol (exchanges.ts) ================= */
await build({ entryPoints: [path.join(HERE, '../src/exchanges.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'exchanges-vol.mjs'), logLevel: 'silent' });
const X = await import(pathToFileURL(path.join(OUT, 'exchanges-vol.mjs')).href);
{
  const lasts = new Map([['BTCUSDT', 90000], ['ETHUSDT', 3100], ['BNBUSDT', 600]]);
  // 8 kategori BTCUSDT(.P) harus seorde besaran sama sesudah normalisasi.
  const cats = {
    'binance spot quoteVolume': X.volQuoteUsdt('BTCUSDT', 1.2e9, lasts),
    'binance perp quoteVolume': X.volQuoteUsdt('BTCUSDT', 3.0e9, lasts),
    'bybit spot turnover24h': X.volQuoteUsdt('BTCUSDT', 8.0e8, lasts),
    'bybit perp turnover24h': X.volQuoteUsdt('BTCUSDT', 2.5e9, lasts),
    'bitget spot usdtVolume': X.volUsdtDirect(5.0e8),
    'bitget perp usdtVolume': X.volUsdtDirect(1.5e9),
    'okx spot volCcy24h(quote)': X.volQuoteUsdt('BTCUSDT', 7.0e8, lasts),
    'okx perp volCcy24h(base)xlast': X.volBaseUsdt(20000, 90000), // 20rb BTC x 90rb = 1,8B
  };
  ok(Object.values(cats).every(v => v >= 1e8 && v <= 1e10), 'unit vol: 8 kategori BTC seorde besaran (1e8..1e10)', JSON.stringify(cats));
  ok(cats['okx perp volCcy24h(base)xlast'] === 1.8e9, 'unit vol: OKX perp base x last');
  ok(X.volQuoteUsdt('ETHBTC', 100, lasts) === 100 * 90000, 'unit vol: quote BTC dikonversi via BTCUSDT spot');
  ok(X.volQuoteUsdt('SOLBNB', 1000, lasts) === 1000 * 600, 'unit vol: quote BNB dikonversi via BNBUSDT');
  ok(X.volQuoteUsdt('BTCUSDC', 5e8, lasts) === 5e8 && X.volQuoteUsdt('BTCFDUSD', 5e8, lasts) === 5e8, 'unit vol: quote stable apa adanya');
  ok(Number.isNaN(X.volQuoteUsdt('ETHBTC', 100, new Map())), 'unit vol: ticker konversi tidak ada -> NaN (bukan 0)');
  ok(Number.isNaN(X.volQuoteUsdt('BTCEUR', 100, lasts)), 'unit vol: quote tidak dikenal -> NaN');
  ok(Number.isNaN(X.volQuoteUsdt('BTCUSDT', NaN, lasts)) && Number.isNaN(X.volQuoteUsdt('BTCUSDT', -5, lasts)), 'unit vol: mentah rusak/negatif -> NaN');
  ok(X.volQuoteUsdt('BTCUSDT', 0, lasts) === 0, 'unit vol: nol nyata tetap 0');
  ok(Number.isNaN(X.volBaseUsdt(100, 0)) && Number.isNaN(X.volUsdtDirect(undefined)), 'unit vol: base tanpa harga / direct rusak -> NaN');
  // 1000x OKX: rumus apa adanya TANPA faktor tebakan (satuan volCcy24h belum terbukti live).
  ok(X.volBaseUsdt(5e7, 0.0123) === 5e7 * 0.0123, 'unit vol: 1000PEPE OKX perp tanpa faktor koreksi tebakan');
  ok(X.quoteOf('1000PEPEUSDT') === 'USDT' && X.quoteOf('ETHBTC') === 'BTC' && X.quoteOf('BTC') === null, 'unit vol: quoteOf');
}

/* ================= unit: sortir Vol (lists.ts) ================= */
await build({ entryPoints: [path.join(HERE, '../src/lists.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'lists-vol.mjs'), logLevel: 'silent' });
const L = await import(pathToFileURL(path.join(OUT, 'lists-vol.mjs')).href);
{
  ok(L.cleanSort('vol-') === 'vol-' && L.cleanSort('vol+') === 'vol+', 'unit sort: cleanSort menerima vol');
  ok(L.nextSort('', 'vol') === 'vol-' && L.nextSort('vol-', 'vol') === 'vol+' && L.nextSort('vol+', 'vol') === '', 'unit sort: klik Vol terbesar dulu -> terkecil -> urutan daftar');
  const K = ['BYBIT:BTCUSDT.P', 'BYBIT:ETHUSDT.P', 'BYBIT:SOLUSDT.P', 'BITGET:BTCUSDT.P'];
  const T = { 'BYBIT:BTCUSDT.P': { last: 1, chg: 0, vol: 5e8 }, 'BYBIT:ETHUSDT.P': { last: 1, chg: 0, vol: 9e8 }, 'BYBIT:SOLUSDT.P': { last: 1, chg: 0, vol: NaN } };
  const so = s => L.sortKeys(K, s, k => T[k]).join();
  ok(so('vol-') === 'BYBIT:ETHUSDT.P,BYBIT:BTCUSDT.P,BYBIT:SOLUSDT.P,BITGET:BTCUSDT.P', 'unit sort: vol turun, NaN + tanpa ticker paling akhir (seri stabil)', so('vol-'));
  ok(so('vol+') === 'BYBIT:BTCUSDT.P,BYBIT:ETHUSDT.P,BYBIT:SOLUSDT.P,BITGET:BTCUSDT.P', 'unit sort: vol naik, NaN tetap paling akhir', so('vol+'));
  ok(L.cleanWatchPrefs(null).vol === true && L.cleanWatchPrefs({ vol: false }).vol === false, 'unit prefs: Vol bawaan nyala, bisa dimatikan');
}

/* ================= unit: backup/restore (backup.ts) ================= */
// alerts.ts mengimpor ui.ts (window); stub UI untuk tes Node murni.
const stubUi = {
  name: 'stub-ui',
  setup(b) {
    b.onResolve({ filter: /^\.\/ui$/ }, () => ({ path: 'ui', namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: 'export const openSheet=()=>({close(){}});export const toast=()=>{};export const askConfirm=()=>{};export const askText=()=>{};export const ico=()=>document.createElement("span");export const openSearch=()=>{};',
    }));
  },
};
await build({ entryPoints: [path.join(HERE, '../src/backup.ts')], bundle: true, format: 'esm', outfile: path.join(OUT, 'backup.mjs'), logLevel: 'silent', plugins: [stubUi] });
const B = await import(pathToFileURL(path.join(OUT, 'backup.mjs')).href);

class FakeKV {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.failKey = null; this.failOnce = false; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (k === this.failKey) { if (this.failOnce) this.failKey = null; throw new Error('quota'); }
    this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
}
const alertRow = (id, extra = {}) => ({
  id, key: 'BYBIT:BTCUSDT.P', conds: [{ kind: 'above', price: 100000 }], trigger: 'once',
  createdAt: 1, notify: { toast: true, sound: true, vibrate: true }, status: 'active', armed: true, side: [-1], count: 0, ...extra,
});
{
  const kv = new FakeKV({
    'apo.state.v1': JSON.stringify({ lists: [{ id: 'l1', name: 'Utama', syms: ['BYBIT:BTCUSDT.P'] }], list: 'l1', flags: [] }),
    'apo.watchui.v1': JSON.stringify({ vol: false }),
    'apo.draw.v2': JSON.stringify({ 'BYBIT:BTCUSDT.P': [{ id: 'd1', kind: 'hline', pts: [{ t: 1700000000, p: 90000 }] }] }),
    'apo.alerts.v2': JSON.stringify({ v: 2, alerts: [alertRow(1, { webhook: 'https://example.com/hook?token=RAHASIA' })], log: [] }),
  });
  const built = B.buildBackup(kv, '0.7.1', new Date(2026, 11, 26, 15, 30));
  ok(built.file.app === 'apotheosis' && built.file.schema === 1 && Object.keys(built.file.sections).join() === 'state,watchui,draw,alerts', 'unit backup: amplop v1, 4 seksi inti');
  ok(!built.text.includes('RAHASIA') && !built.text.includes('webhook'), 'unit backup: export TANPA webhook/token');
  ok(/^apotheosis-backup-20261226-1530\.json$/.test(built.filename), 'unit backup: nama file', built.filename);
  ok(built.summary.some(s => /webhook TIDAK ikut/.test(s)), 'unit backup: ringkasan menyebut webhook tidak ikut');

  ok(B.parseBackup('{rusak').ok === false, 'unit backup: JSON rusak ditolak');
  ok(/bukan backup/.test(B.parseBackup(JSON.stringify({ app: 'lain', schema: 1, sections: { state: {} } })).error || ''), 'unit backup: app lain ditolak');
  const newer = B.parseBackup(JSON.stringify({ app: 'apotheosis', schema: 2, sections: { state: {} } }));
  ok(!newer.ok && /lebih baru/.test(newer.error), 'unit backup: skema lebih baru ditolak utuh');
  ok(B.parseBackup('x'.repeat(64), { sizeBytes: B.BACKUP_MAX_BYTES + 1 }).ok === false, 'unit backup: file >10MB ditolak');
  ok(B.parseBackup(JSON.stringify({ app: 'apotheosis', schema: 1, sections: { state: [1] } })).ok === false, 'unit backup: seksi rusak ditolak utuh');
  ok(B.parseBackup(JSON.stringify({ app: 'apotheosis', schema: 1, sections: { jurnal: {} } })).ok === false, 'unit backup: tanpa seksi dikenal ditolak');

  // Kelebihan limit: 31 daftar, 301 simbol, 201 gambar, 51 alert -> dipotong + dilaporkan.
  const many = {
    app: 'apotheosis', schema: 1, exportedAt: '2026-12-26T15:00:00+07:00', appVersion: '0.7.1',
    sections: {
      state: {
        lists: Array.from({ length: 31 }, (_, i) => ({ id: 'l' + (i + 1), name: 'L' + i, syms: i === 0 ? Array.from({ length: 301 }, (_, j) => 'BYBIT:S' + j + 'USDT.P') : [] })),
        list: 'l1', flags: [], fieldAneh: 1,
      },
      draw: { 'BYBIT:BTCUSDT.P': Array.from({ length: 201 }, (_, i) => ({ id: 'd' + i, kind: 'hline', pts: [{ t: 1700000000 + i, p: 1 }] })), 'KUNCI-RUSAK': [{ id: 'x', kind: 'hline', pts: [{ t: 1, p: 1 }] }] },
      alerts: { alerts: Array.from({ length: 51 }, (_, i) => alertRow(i + 1)), log: Array.from({ length: 101 }, (_, i) => ({ id: i, time: 1, key: 'BYBIT:BTCUSDT.P', kind: 'fired', condition: 'c', message: 'm' })) },
    },
  };
  const pr = B.parseBackup(JSON.stringify(many), { priceOf: () => 90000 });
  ok(pr.ok, 'unit backup: file kelebihan limit tetap bisa dipratinjau');
  if (pr.ok) {
    const st = JSON.parse(pr.prepared.writes.state);
    const dr = JSON.parse(pr.prepared.writes.draw);
    const al = JSON.parse(pr.prepared.writes.alerts);
    ok(st.lists.length === 30 && st.lists[0].syms.length === 300 && !('fieldAneh' in st), 'unit backup: limit 30/300 + field tak dikenal dibuang');
    ok(dr['BYBIT:BTCUSDT.P'].length === 200 && !('KUNCI-RUSAK' in dr), 'unit backup: gambar maks 200/simbol, kunci rusak dibuang');
    ok(al.alerts.length === 50 && al.log.length === 100, 'unit backup: alert maks 50, log maks 100');
    ok(pr.prepared.report.some(r => /dibuang/.test(r)) && pr.prepared.report.some(r => /tidak diubah/.test(r)), 'unit backup: pratinjau melaporkan yang dibuang + seksi absen', pr.prepared.report.join(' | '));
  }

  // Kedaluwarsa + hitung ulang armed dari harga saat restore.
  const exp = B.parseBackup(JSON.stringify({
    app: 'apotheosis', schema: 1,
    sections: { alerts: { alerts: [
      alertRow(1, { expiresAt: 1000 }),
      alertRow(2, { conds: [{ kind: 'above', price: 80000 }] }), // harga 90000: sudah terpenuhi
      alertRow(3, { webhook: 'https://example.com/x?token=RAHASIA' }),
      alertRow(4, { status: 'done' }),
    ], log: [] } },
  }), { now: 2000, priceOf: () => 90000 });
  ok(exp.ok, 'unit backup: pratinjau alert kedaluwarsa/rearm');
  if (exp.ok) {
    const al = JSON.parse(exp.prepared.writes.alerts).alerts;
    ok(al[0].status === 'expired', 'unit backup: alert lewat expiresAt -> expired');
    ok(al[1].armed === false && al[1].side[0] === 1, 'unit backup: kondisi sudah terpenuhi -> armed dihitung ulang (tidak langsung bunyi)');
    ok(!('webhook' in al[2]) && !exp.prepared.writes.alerts.includes('RAHASIA'), 'unit backup: webhook di file dibuang saat import');
    ok(al[3].status === 'done', 'unit backup: done tetap done');
    ok(exp.prepared.report.some(r => /kedaluwarsa/.test(r) && /webhook/.test(r)), 'unit backup: laporan menyebut kedaluwarsa + webhook dibuang', exp.prepared.report.join(' | '));
  }

  // Restore ganti-semua + snapshot + jalan pulang (tukar).
  const kv2 = new FakeKV({ 'apo.state.v1': '{"lama":1}', 'apo.alerts.v2': '{"lama":2}' });
  const prep = B.parseBackup(JSON.stringify({ app: 'apotheosis', schema: 1, sections: { state: { lists: [{ id: 'l1', name: 'Baru', syms: [] }], list: 'l1', flags: [] } } }));
  ok(prep.ok && B.applyRestore(kv2, prep.prepared).ok, 'unit restore: ganti-semua berhasil');
  ok(JSON.parse(kv2.getItem('apo.state.v1')).lists[0].name === 'Baru' && kv2.getItem('apo.alerts.v2') === '{"lama":2}', 'unit restore: hanya seksi di file yang diganti');
  ok(!!B.prerestoreInfo(kv2), 'unit restore: snapshot pra-restore tersimpan');
  ok(B.restorePrerestore(kv2).ok && kv2.getItem('apo.state.v1') === '{"lama":1}', 'unit restore: jalan pulang memulihkan keadaan lama');
  ok(B.restorePrerestore(kv2).ok && JSON.parse(kv2.getItem('apo.state.v1')).lists[0].name === 'Baru', 'unit restore: jalan pulang bisa dibalik lagi (tukar)');

  // Gagal tulis di tengah -> pulihkan snapshot.
  const kv3 = new FakeKV({ 'apo.state.v1': '{"lama":1}', 'apo.draw.v2': '{"lama":3}' });
  const prep2 = B.parseBackup(JSON.stringify({ app: 'apotheosis', schema: 1, sections: { state: { lists: [{ id: 'l1', name: 'Baru', syms: [] }], list: 'l1', flags: [] }, draw: {} } }));
  kv3.failKey = 'apo.draw.v2';
  kv3.failOnce = true; // gagal sesaat saat menulis seksi draw; rollback snapshot harus berhasil
  const fail = prep2.ok ? B.applyRestore(kv3, prep2.prepared) : { ok: true };
  ok(!fail.ok && fail.rolledBack === true && kv3.getItem('apo.state.v1') === '{"lama":1}', 'unit restore: gagal tulis -> snapshot dipulihkan, tidak setengah jadi');
  const kv4 = new FakeKV({ 'apo.state.v1': '{"lama":1}' });
  kv4.failKey = B.PRERESTORE_KEY;
  const fail2 = prep2.ok ? B.applyRestore(kv4, prep2.prepared) : { ok: true };
  ok(!fail2.ok && kv4.getItem('apo.state.v1') === '{"lama":1}', 'unit restore: snapshot gagal disimpan -> restore dibatalkan utuh');
}

/* ================= e2e: kolom Vol laptop + backup UI ================= */
const mock = await startMock();
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Jakarta', locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.routeWebSocket(/stream\.bybit\.com|ws\.bitget\.com/, ws => { ws.onMessage(() => {}); });
  const boot = async () => {
    await page.goto(mock.url);
    await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length)) >= 1000);
    await waitFor(async () => (await page.locator('#pg-watch .wt-l').first().innerText().catch(() => '–')) !== '–');
    await sleep(400);
  };
  await boot();

  const cols = await page.$$eval('#pg-watch .wt-col', b => b.map(x => x.textContent.trim()));
  ok(JSON.stringify(cols) === '["Symbol","Last","Chg%","Vol"]', 'e2e vol: urutan header Symbol|Last|Chg%|Vol', JSON.stringify(cols));
  const volCells = await page.$$eval('#pg-watch .wl .row .wt-v', e => e.map(x => x.textContent));
  ok(volCells.length === 6 && volCells.every(v => /^[\d.,]+[KMBT]?$/.test(v)), 'e2e vol: nilai fmtCompact tampil di panel 325', JSON.stringify(volCells));
  const title = await page.getAttribute('.wt-col[data-col=vol]', 'title');
  ok(/setara USDT \(perkiraan\)/.test(title || ''), 'e2e vol: tooltip satuan ≈USDT', title || '');

  const panelState = async w => {
    await page.evaluate(x => __apo.lt.setPanelW(x, false), w);
    await sleep(200);
    return page.evaluate(() => {
      const el = document.getElementById('pg-watch');
      const row = el.querySelector('.wl .row');
      const v = row.querySelector('.wt-v');
      return {
        w: document.querySelector('.lt-right').getBoundingClientRect().width,
        show: el.classList.contains('show-vol'),
        vDisp: getComputedStyle(v).display,
        tracks: getComputedStyle(row).gridTemplateColumns.split(' ').length,
      };
    });
  };
  let ps = await panelState(260);
  ok(ps.w === 260 && !ps.show && ps.vDisp === 'none' && ps.tracks === 3, 'e2e vol: panel 260 tetap 3 kolom', JSON.stringify(ps));
  ps = await panelState(299);
  ok(!ps.show && ps.tracks === 3, 'e2e vol: panel 299 Vol sembunyi', JSON.stringify(ps));
  ps = await panelState(300);
  ok(ps.show && ps.vDisp !== 'none' && ps.tracks === 4, 'e2e vol: panel 300 Vol tampil 4 trek', JSON.stringify(ps));
  ps = await panelState(325);
  ok(ps.show && ps.tracks === 4, 'e2e vol: panel 325 (bawaan) Vol tampil', JSON.stringify(ps));

  // Sortir Vol: terbesar dulu, NaN paling akhir dua arah.
  const keys = () => page.$$eval('#pg-watch .wl .row', r => r.map(x => x.dataset.key));
  const vols = await page.evaluate(() => Object.fromEntries([...__apo.tickers.map.entries()].map(([k, v]) => [k, v.vol])));
  const W0 = await keys();
  const expectDesc = W0.slice().sort((a, b) => (vols[b] ?? NaN) - (vols[a] ?? NaN));
  await page.click('.wt-col[data-col=vol]');
  await sleep(150);
  ok((await page.evaluate(() => __apo.st.rps)) === 'vol-' && JSON.stringify(await keys()) === JSON.stringify(expectDesc), 'e2e vol: klik Vol urut terbesar dulu', JSON.stringify(await keys()));
  await page.evaluate(() => { const t = __apo.tickers.map.get('BITGET:ETHUSDT.P'); t.vol = NaN; __apo.watch.render(); });
  await page.click('.wt-col[data-col=vol]');
  await sleep(150);
  const asc = await keys();
  ok((await page.evaluate(() => __apo.st.rps)) === 'vol+' && asc[asc.length - 1] === 'BITGET:ETHUSDT.P', 'e2e vol: vol naik, NaN paling akhir', JSON.stringify(asc));
  const nanCell = await page.locator('#pg-watch .row[data-key="BITGET:ETHUSDT.P"] .wt-v').innerText();
  ok(nanCell === '–', 'e2e vol: Vol tidak diketahui tampil –', nanCell);
  await page.click('.wt-col[data-col=vol]'); // kembali urutan daftar
  await sleep(150);

  // Basi: baris + sel Vol redup.
  const stale = await page.evaluate(() => {
    __apo.tickers.updatedAt.set('bybit:perp', Date.now() - 120000);
    __apo.watch.render();
    const row = document.querySelector('#pg-watch .row[data-key="BYBIT:BTCUSDT.P"]');
    return { stale: row.classList.contains('stale'), op: getComputedStyle(row.querySelector('.wt-v')).opacity };
  });
  ok(stale.stale && stale.op === '0.55', 'e2e vol: basi -> sel Vol ikut redup', JSON.stringify(stale));
  await page.evaluate(() => { __apo.tickers.updatedAt.set('bybit:perp', Date.now()); __apo.watch.render(); });

  // Toggle menu kolom: mati = sembunyi di semua lebar; keterangan <300px ada.
  await page.click('#pg-watch button[aria-label="List menu"]');
  await page.locator('.sheet button', { hasText: 'Watchlist settings' }).click();
  await sleep(200);
  const volRow = page.locator('.sheet label', { hasText: 'Vol column' });
  ok(/300px/.test(await volRow.innerText()), 'e2e vol: keterangan aturan <300px di menu kolom', await volRow.innerText());
  await volRow.locator('input').uncheck();
  await sleep(150);
  ps = await page.evaluate(() => ({ show: document.getElementById('pg-watch').classList.contains('show-vol') }));
  ok(!ps.show, 'e2e vol: toggle mati menyembunyikan Vol di panel 325');
  await volRow.locator('input').check();
  await sleep(150);
  await page.locator('.sheet .x').click();
  await sleep(250);

  /* ---- backup UI ---- */
  await page.evaluate(() => {
    localStorage.setItem('apo.alerts.v2', JSON.stringify({
      v: 2,
      alerts: [{ id: 1, key: 'BYBIT:BTCUSDT.P', conds: [{ kind: 'above', price: 100000 }], trigger: 'once', createdAt: 1, notify: { toast: true, sound: true, vibrate: true }, webhook: 'https://example.com/hook?token=RAHASIA', status: 'active', armed: true, side: [-1], count: 0 }],
      log: [],
    }));
  });
  await page.click('#pg-watch button[aria-label="List menu"]');
  await page.locator('.sheet button', { hasText: 'Backup & restore' }).click();
  await sleep(250);
  const sheetText = await page.locator('.sheet').innerText();
  ok(/Webhook alert tidak ikut/.test(sheetText) && /simpan baik-baik/.test(sheetText), 'e2e backup: peringatan isi file + webhook tidak ikut');
  const dlPromise = page.waitForEvent('download', { timeout: 8000 });
  await page.locator('.sheet button', { hasText: 'Unduh file JSON' }).click();
  const dl = await dlPromise;
  const dlPath = await dl.path();
  const dlText = fs.readFileSync(dlPath, 'utf8');
  const dlJson = JSON.parse(dlText);
  ok(/^apotheosis-backup-\d{8}-\d{4}\.json$/.test(dl.suggestedFilename()), 'e2e backup: nama file unduhan', dl.suggestedFilename());
  ok(dlJson.app === 'apotheosis' && dlJson.schema === 1 && !dlText.includes('RAHASIA') && !dlText.includes('webhook'), 'e2e backup: file v1 tanpa webhook/token');

  const paste = page.locator('.sheet textarea.bk-ta');
  await paste.fill(JSON.stringify({ app: 'apotheosis', schema: 2, sections: { state: {} } }));
  await page.locator('.sheet button', { hasText: 'Periksa & pratinjau' }).click();
  await sleep(200);
  ok(/lebih baru/.test(await page.locator('.sheet .bk-status').innerText()), 'e2e backup: skema lebih baru ditolak di UI');
  await paste.fill('{rusak');
  await page.locator('.sheet button', { hasText: 'Periksa & pratinjau' }).click();
  await sleep(200);
  ok(/bukan JSON/.test(await page.locator('.sheet .bk-status').innerText()), 'e2e backup: file rusak ditolak di UI');

  const importFile = {
    app: 'apotheosis', schema: 1, exportedAt: '2026-12-26T15:00:00+07:00', appVersion: '0.7.1',
    sections: {
      state: { lists: [{ id: 'l1', name: 'Impor', syms: ['OKX:BTCUSDT.P', 'BYBIT:ETHUSDT'] }], list: 'l1', flags: ['BYBIT:ETHUSDT'] },
      watchui: { vol: false },
      draw: { 'BYBIT:BTCUSDT.P': [{ id: 'd1', kind: 'hline', pts: [{ t: 1700000000, p: 90000 }] }] },
      alerts: { alerts: [
        { id: 1, key: 'BYBIT:BTCUSDT.P', conds: [{ kind: 'above', price: 100000 }], trigger: 'once', expiresAt: 1000, createdAt: 1, notify: { toast: true, sound: true, vibrate: true }, status: 'active', armed: true, side: [-1], count: 0 },
        { id: 2, key: 'BYBIT:ETHUSDT', conds: [{ kind: 'below', price: 2000 }], trigger: 'once', createdAt: 1, notify: { toast: true, sound: true, vibrate: true }, webhook: 'https://example.com/x?token=RAHASIA', status: 'active', armed: true, side: [1], count: 0 },
      ], log: [] },
    },
  };
  await paste.fill(JSON.stringify(importFile));
  await page.locator('.sheet button', { hasText: 'Periksa & pratinjau' }).click();
  await sleep(250);
  const preview = await page.locator('.sheet').innerText();
  ok(/1 daftar, 2 simbol/.test(preview) && /1 gambar/.test(preview) && /2 alert/.test(preview), 'e2e backup: pratinjau jumlah masuk', preview.slice(0, 400));
  ok(/webhook di file dibuang/.test(preview) && /kedaluwarsa/.test(preview), 'e2e backup: pratinjau webhook dibuang + kedaluwarsa');
  ok((await page.evaluate(() => __apo.st.lists[0].name)) !== 'Impor', 'e2e backup: pratinjau belum menulis apa pun');
  await page.locator('.sheet button', { hasText: 'Ganti semua & restore' }).click();
  const restored = await waitFor(async () => (await page.evaluate(() => __apo.st.lists[0].name).catch(() => '')) === 'Impor');
  ok(!!restored, 'e2e backup: restore + muat ulang, daftar Impor aktif');
  await waitFor(async () => (await page.evaluate(() => __apo.feed.candles.length).catch(() => 0)) >= 1000);
  const after = await page.evaluate(() => ({
    pre: !!localStorage.getItem('apo.backup.prerestore'),
    watchui: JSON.parse(localStorage.getItem('apo.watchui.v1')),
    alerts: JSON.parse(localStorage.getItem('apo.alerts.v2')).alerts,
    draw: JSON.parse(localStorage.getItem('apo.draw.v2')),
    flags: __apo.st.flags,
  }));
  ok(after.pre, 'e2e backup: snapshot pra-restore ada');
  ok(after.watchui.vol === false, 'e2e backup: watchui terganti (Vol mati dari file)');
  ok(after.alerts[0].status === 'expired' && !('webhook' in after.alerts[1]), 'e2e backup: alert kedaluwarsa + webhook tidak direstore');
  ok(after.draw['BYBIT:BTCUSDT.P'].length === 1 && after.flags.join() === 'BYBIT:ETHUSDT', 'e2e backup: gambar + bendera terganti');

  // Jalan pulang. (State impor berbahasa Indonesia: label menu ikut berubah.)
  await sleep(400);
  await page.locator('#pg-watch .wt-head button').last().click();
  await page.locator('.sheet button', { hasText: 'Backup & restore' }).click();
  await sleep(250);
  await page.locator('.sheet button', { hasText: 'Pulihkan keadaan sebelum restore terakhir' }).click();
  const back = await waitFor(async () => (await page.evaluate(() => __apo.st.lists[0].name).catch(() => '')) === 'Watchlist');
  ok(!!back, 'e2e backup: jalan pulang memulihkan daftar sebelum restore');
  ok(!errors.length, 'e2e: tanpa pageerror', errors.join('; '));
  await ctx.close();
} finally {
  await browser.close();
  mock.close?.();
}

console.log(`\n${pass} ok, ${failures.length} gagal`);
if (failures.length) console.log(failures.map(f => ' - ' + f).join('\n'));
process.exit(failures.length ? 1 : 0);
