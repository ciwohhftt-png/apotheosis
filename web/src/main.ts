import { ChartView, THEMES } from './chart';
import { Compare } from './compare';
import { alertCondText, deleteAlert, listAlerts, openAlertDialog, openAlerts, parsePriceInput, renderAlertsPanel } from './alerts';
import { openTechnicals } from './technicals';
import { showGuide } from './guide';
import { closeMulti, openMulti } from './multi';
import type { ThemeName } from './chart';
import { DrawController } from './drawui';
import { EXCHANGES } from './exchanges';
import { Feed } from './feed';
import { LaptopUi } from './laptop';
import { RangeCtl } from './rangectl';
import { Replay } from './replay';
import { Zoom, clampZoom } from './zoom';
import { initLayout, layoutMode, physicalWidth, setLayoutPref } from './layout';
import type { LayoutMode } from './layout';
import type { FeedStatus } from './feed';
import { activeSyms } from './lists';
import { Markets, TickerStore, catOf } from './market';
import { DEFAULTS, cacheGet, cacheSet, loadState, saveState, stateNotice } from './store';
import type { IndCfg, IndKey } from './indicators';
import { IND_KEYS } from './indicators';
import { IND_META, evalScript, metaOf, paramsOf } from './ind2';
import { TFS, tfById } from './tf';
import { keyOf, nameOf, parseKey, EX_NAME } from './types';
import type { ChartType, ExId, Market } from './types';
import { PREF_DEF, chartSettingsBody, cleanPrefs } from './chartset';
import { CANDLE_DEF, cleanCandle } from './candle';
import { composeShot, saveShot, snap4k } from './shot';
import { ObjTree } from './objtree';
import type { TreeCtx } from './objtree';
import { CHART_TYPES, closeTopSheet, ico, openSearch, openSheet, openTfSheet, openTypeSheet, toast, toastAction } from './ui';
import { autoDecimals, avatar, dateLocale, decimalsOf, fmtNum, fmtPct, h, setAppLang, setNumFmt, clockText } from './util';
import { WatchPage } from './watchui';
import { initI18n } from './i18n';

const VERSION = '1.8.0';
const st = loadState();
if (!tfById(st.tf)) st.tf = DEFAULTS.tf;
if (!parseKey(st.symbol)) st.symbol = DEFAULTS.symbol;
if (!CHART_TYPES.some(t => t.id === st.type)) st.type = 'candles';

setNumFmt(st.numfmt);
setAppLang(st.lang);
initI18n(st.lang);
let saveWarnAt = 0;
const save = (): void => {
  if (!saveState(st) && Date.now() - saveWarnAt > 10000) {
    saveWarnAt = Date.now();
    toast('Perubahan tidak bisa disimpan (penyimpanan penuh/diblokir)');
  }
};
const markets = new Markets();
const tickers = new TickerStore();
const feed = new Feed();

/* Jembatan opsional ke Android (warna status bar, buka tautan di browser) */
const droid: any = (window as any).ApoAndroid;
const resolveTheme = (t: typeof st.theme): ThemeName => (t === 'ref' ? (innerWidth < innerHeight ? 'dark' : 'light') : t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t);
function applyTheme(t: ThemeName): void {
  document.documentElement.setAttribute('data-theme', st.theme === 'ref' ? 'ref' : t);
  document.documentElement.setAttribute('data-chart', t);
  document.documentElement.style.setProperty('--acc', st.accent);
  try {
    if (droid && droid.setBars) droid.setBars(t === 'dark' ? 0xff000000 | 0 : 0xffffffff | 0, t === 'light');
  } catch {
    /* abaikan */
  }
}
applyTheme(resolveTheme(st.theme));
let lastChartTheme = resolveTheme(st.theme);
window.addEventListener('resize', () => { const t = resolveTheme(st.theme); if (t !== lastChartTheme) { lastChartTheme = t; applyTheme(t); if (uiReady) view.setTheme(t); } });
const applyOrient = (): void => {
  try {
    if (droid && droid.setLandscape) droid.setLandscape(st.landscape);
  } catch {
    /* abaikan */
  }
};
applyOrient();
const zoom = new Zoom(
  clampZoom(st.zoom),
  z => {
    st.zoom = z;
    save();
  },
  () => document.querySelectorAll('.zoom-val').forEach(e => (e.textContent = zoom.value + '%')),
);
/* Ctrl + / - / 0 seperti di browser (keyboard fisik) */
window.addEventListener('keydown', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  if (e.key === '+' || e.key === '=') zoom.step(1);
  else if (e.key === '-') zoom.step(-1);
  else if (e.key === '0') zoom.set(100);
  else return;
  e.preventDefault();
});
/** false sampai DOM + komponen siap: initLayout() memanggil callback ini sinkron saat pertama dijalankan. */
let uiReady = false;
initLayout(st.layout, m => {
  if (uiReady) applyLayoutMode(m);
});

/* --------------------------- pasar aktif --------------------------- */

function resolveMarket(key: string): Market {
  const known = markets.byKey.get(key);
  if (known) return known;
  const p = parseKey(key) || parseKey(DEFAULTS.symbol)!;
  const mm = /^(.*?)(USDT|USDC|USD)$/.exec(p.id);
  return { ex: p.ex, type: p.type, id: p.id, base: mm ? mm[1] : p.id, quote: mm ? mm[2] : '', tick: 0.01 };
}

let market = resolveMarket(st.symbol);
let tf = tfById(st.tf)!;
if (!EXCHANGES[market.ex].supports(market, tf)) tf = tfById('1h')!;

/* --------------------------- kerangka DOM --------------------------- */

const app = document.getElementById('app')!;
const symBtn = h('button', { class: 'sym', onClick: () => pickSymbol() });
const pdot = h('span', { class: 'pdot loading' });
const pill = h('span', { class: 'pill', 'aria-hidden': 'true' }, pdot, h('span', { class: 'pill-a' }, '≈'));
const lgN = h('span', { class: 'lg-n' }, '0');
const lgTg = h('button', { class: 'lg-tg off', 'aria-label': 'Toggle legend', onClick: () => ((st.lgOff = !st.lgOff), save(), applyLegend()) }, ico('down', 16, 2.6), lgN);
const shareTop = h('button', { class: 'boxbtn', 'aria-label': 'Download', onClick: () => void downloadChart() }, ico('download', 14, 2));
const fsBtnTop = h('button', { class: 'boxbtn', 'aria-label': 'Fullscreen', onClick: () => toggleFs() }, ico('full', 15, 2));
const tvt = h('div', { class: 'tvt' }, symBtn, pill);
const tvHead = h('div', { class: 'tvhead' }, h('div', { class: 'tvl' }, tvt, lgTg), h('div', { class: 'tvr' }, shareTop, fsBtnTop));
const drawBtn = h('button', { class: 'tool', 'aria-label': 'Drawing tools', onClick: () => toggleDraw() }, ico('tvpen', 24, 2.2));
const fxBtn = h('button', { class: 'tool fx', 'aria-label': 'Indicators', onClick: () => openIndicators() }, ico('tvind', 26, 2.2));
const moreBtn = h('button', { class: 'tool', 'aria-label': 'More', onClick: () => openMore() }, ico('more3', 24, 2.2));
const undoBtn = h('button', { class: 'tool', 'aria-label': 'Undo last change', disabled: true, onClick: () => draw.undo(true) }, ico('tvundo', 18, 3.2));
const redoBtn = h('button', { class: 'tool', 'aria-label': 'Redo last change', disabled: true, onClick: () => draw.redo(true) }, ico('tvredo', 18, 3.2));
const fsBtnBtm = h('button', { class: 'tool fs-btm', 'aria-label': 'Toggle fullscreen', onClick: () => toggleFs() }, ico('full', 25, 2.2));
const strip = h('div', { class: 'wheel strip' });
const tfw = h('div', { class: 'wheel tfw' });
// Tombol terakhir toolbar bawah = Bagikan seperti acuan HP (spec
// ui-spec-hp-acuan.md: ... layar penuh, bagikan); unduh tetap ada di header
// kanan + baris "Simpan gambar grafik" di menu bagikan ini.
const shareBtm = h('button', { class: 'tool', 'aria-label': 'Share', onClick: () => openShare() }, ico('share', 22, 2));
const sep = () => h('span', { class: 'bsep' });
const btmBar = h('div', { class: 'btm' }, strip, tfw, drawBtn, fxBtn, moreBtn, sep(), undoBtn, redoBtn, fsBtnBtm, sep(), shareBtm);
const chartEl = h('div', { class: 'chart' });
const legendEl = h('div', { class: 'legend' });
const msgEl = h('div', { class: 'chart-msg' });
/* Jalan pulang mode Laptop di HP (Tahap A KRITIS): pil besar yang selalu tampil
   selama mode laptop aktif di layar sempit, supaya pemakai tidak terjebak di
   UI mungil 1280px. Ukuran font/padding sengaja raksasa dalam px layout
   (diskala ~0,32x di HP 412px) agar tetap terbaca & bisa diketuk. */
const laptopWarn = h('div', { class: 'laptop-warn laptop-warn-pill hide', role: 'alert' },
  h('span', null, 'Mode Laptop di HP: tampilan sangat kecil.'),
  h('button', { class: 'laptop-warn-back', onClick: () => { st.layout = 'phone'; save(); setLayoutPref('phone'); } }, 'Kembali ke mode HP'));
const jumpBtn = h('button', { class: 'jump hide', 'aria-label': 'Go to latest bar', onClick: () => view.scrollToEnd() }, ico('jump', 18));

const scaleBtns = (['auto', 'log', 'pct'] as const).map(s =>
  h('button', { class: 'sc' + (st.scale === s ? ' on' : ''), 'data-s': s, onClick: () => setScale(s) }, s === 'auto' ? 'Auto' : s === 'log' ? 'Log' : '%'),
);
const scaleGear = h('button', { class: 'sc-gear', 'aria-label': 'Scale settings', title: 'Scale settings', onClick: () => scaleBar.classList.toggle('open') }, ico('gear', 15));
const scaleBar = h('div', { class: 'scales' }, ...scaleBtns, scaleGear);

const feedBanner = h('div', { class: 'feed-banner hide', role: 'alert' });
const chartWrap = h('div', { class: 'chart-wrap' }, chartEl, legendEl, tvHead, msgEl, feedBanner, scaleBar, jumpBtn);
const pgChart = h(
  'section',
  { class: 'page on', id: 'pg-chart' },
  chartWrap,
  btmBar,
);

/* Halaman Watchlist (F4): tab daftar, baris ala TV, bendera, + Add Symbol (watchui.ts). */
const watchPage = new WatchPage({
  st,
  save,
  markets,
  tickers,
  resolve: resolveMarket,
  openChart: k => {
    showPage('chart');
    openMarket(markets.byKey.get(k) || resolveMarket(k));
  },
  searchChart: () => pickSymbol(),
  addAlert: k => openAlertDialog(k, () => tickers.map.get(k)?.last),
  changed: (fetch = true) => {
    renderStrip();
    if (fetch) void refreshTickers();
  },
  retryCat: async cat => {
    await tickers.refresh([cat]);
    updateHeader();
    renderStrip();
    watchPage.render();
  },
});
const pgWatch = watchPage.el;

const settingsBody = h('div', { class: 'settings' });
const pgMenu = h(
  'section',
  { class: 'page', id: 'pg-menu' },
  h(
    'header',
    { class: 'top' },
    h('b', { class: 'title' }, 'Menu'),
    h('span', { class: 'grow' }),
    // hanya tampil di mode laptop (Menu = dialog di atas chart); di HP Menu = halaman penuh dengan nav bawah
    h('button', { class: 'x pm-x', 'aria-label': 'Close menu', onClick: () => showPage('chart') }, ico('close')),
  ),
  settingsBody,
);

const exploreBody = h('div', { class: 'settings' });
const pgExplore = h('section', { class: 'page', id: 'pg-explore' }, h('header', { class: 'top' }, h('b', { class: 'title' }, 'Explore')), exploreBody);
const journalBody = h('div', { class: 'settings' });
const pgJournal = h('section', { class: 'page', id: 'pg-journal' }, h('header', { class: 'top' }, h('b', { class: 'title' }, 'Journal')), journalBody);
const navBtn = (id: 'chart' | 'watch' | 'menu' | 'explore' | 'journal', label: string, icon: string) =>
  h('button', { class: 'nav' + (id === 'chart' ? ' on' : ''), 'data-p': id, onClick: () => { try { navigator.vibrate?.(8); } catch { /* abaikan */ } showPage(id); } }, ico(icon, 24, 2), h('span', null, label));
const nav = h('nav', { class: 'bottom' }, navBtn('watch', 'Watchlist', 'tvwatch'), navBtn('chart', 'Chart', 'tvchart'), navBtn('explore', 'Explore', 'search'), navBtn('journal', 'Journal', 'note'), navBtn('menu', 'Menu', 'menu'));

app.append(pgChart, pgWatch, pgExplore, pgJournal, pgMenu, nav);

/* --------------------------- chart --------------------------- */

const view = new ChartView(chartEl, legendEl, {
  theme: resolveTheme(st.theme),
  tz: st.tz,
  type: st.type,
  vol: st.vol,
  grid: st.grid,
  scale: st.scale,
  ind: st.ind,
  cd: st.cd,
  candle: st.candle,
});
view.setPrefs(st.prefs);
// Sumbu harga: laptop lantai 70px (spec Pravex 68-72), HP otomatis (60 terukur).
view.setAxisMin(layoutMode() === 'laptop' ? 70 : 0);
view.setGrid(st.grid);
if (st.tzName) view.setTzName(st.tzName);

const draw = new DrawController(view.drawLayer, view.drawStore, chartEl, view.chart);
draw.setSymbol(st.symbol);
/* Gestur sentuh sendiri (drawui): crosshair inspeksi tekan-tahan + pan vertikal harga. */
draw.onCrosshair = (x, y) => {
  if (y === null) { view.crossClear(); return; }
  const pt = view.drawLayer.fromScreen(x, y);
  if (pt) view.crossAt(pt.t, pt.p);
};
draw.beginPricePan = () => view.beginPricePan();
draw.onMagnet = on => {
  st.magnet = on;
  save();
};
draw.setMagnet(!!st.magnet);
(draw as any).setMagnetMode?.(st.magnetMode);
(draw as any).setKeepTool?.(st.keepTool);
(draw as any).onMagnetMode = (m: typeof st.magnetMode) => { st.magnetMode = m; save(); };
(draw as any).onKeepTool = (on: boolean) => { st.keepTool = on; save(); };
draw.onAlert = price => openAlertDialog(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close, price);
chartWrap.append(draw.tray);
draw.tray.classList.add('float');

/* Mode laptop (F5): UI laptop.ts hanya terpasang di DOM saat html[data-layout=laptop]; simpul HP yang dipakai ulang dikembalikan lewat restore(). */
const treeCtx: TreeCtx = {
  draw,
  dec: () => view.dec,
  ind: () => st.ind,
  removeInd: key => {
    st.ind = key === 'script' ? { ...st.ind, scriptOn: false } : { ...st.ind, [key]: false };
    save();
    view.setIndicators(st.ind);
    applyLegend();
  },
  editInd: () => openIndicators(),
};
const lt = new LaptopUi({
  tree: treeCtx,
  st,
  draw,
  symBtn,
  scaleBar,
  pgWatch,
  restore: () => {
    tvt.prepend(symBtn);
    chartWrap.insertBefore(scaleBar, jumpBtn);
    app.insertBefore(pgWatch, pgMenu);
  },
  market: () => market,
  tf: () => tf,
  page: () => page,
  fs: () => fs,
  range: () => ranges,
  act: {
    setTf: id => setTf(id),
    allTf: () => openAllTf(),
    chartType: () => openTypeSheet(st.type, setType),
    indicators: () => openIndicators(),
    menu: () => showPage(page === 'menu' ? 'chart' : 'menu'),
    closeMenu: () => showPage('chart'),
    layout: () => openLayout(),
    technicals: () => showTechnicals(),
    multi: () => showMulti(),
    alerts: () => showAlerts(),
    compare: () => showCompare(),
    guide: () => showGuide(),
    chartSettings: () => openChartSettings(),
    screenshot: () => void downloadChart(),
    replay: () => replay.toggle(),
    fullscreen: () => toggleFs(),
    watch: () => setPanel('watch'),
    tree: () => setPanel('tree'),
    alertsPanel: () => setPanel('alerts'),
    alertAt: price => openAlertDialog(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close, price),
    range: id => void ranges.go(id),
    resetView: () => {
      view.resetView();
      view.setScale(st.scale);
      syncAuto();
    },
    templates: () => openIndTemplates(),
    layouts: () => openLayouts(),
    palette: () => openPalette(),
    share: () => openShare(),
    calculator: () => openCalculator(),
    journal: () => openJournal(),
    panel: tab => setPanel(tab),
    jumpTo: () => openJumpTo(),
    timezone: () => openTimezone(),
    clearIndicators: () => {
      const patch: Record<string, unknown> = { scriptOn: false };
      for (const k of IND_KEYS) patch[k] = false;
      applyInd(patch as Partial<IndCfg>);
      toast('Indicators removed');
    },
    hideIndicators: () => {
      const hide: Record<string, boolean> = {};
      for (const k of IND_KEYS) if (st.ind[k]) hide[k] = true;
      applyInd({ hide } as Partial<IndCfg>);
      toast('Indicators hidden');
    },
    panelWidth: w => {
      st.rpw = w;
      save();
    },
  },
});
renderAlertsPanel(lt.alertsEl, k => { const m = markets.byKey.get(k); if (m) openMarket(m); }, () => openAlertDialog(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close));
/* Tombol rentang bar bawah (F7): muat data lama sampai menutup + atur pandangan; sorotan padam bila pandangan berubah. */
const ranges: RangeCtl = new RangeCtl({
  feed,
  view,
  tz: () => st.tz,
  changed: () => lt.sync(),
  notify: m => toast(m),
  applied: () => syncAuto(),
});
draw.onSync = () => {
  undoBtn.disabled = !draw.canUndo;
  redoBtn.disabled = !draw.canRedo;
  lt.sync();
};

/* Tekan-tahan di chart HP = menu konteks (padanan klik kanan laptop): semua item nyata. */
draw.onLongPress = (_cx, _cy, d, price) => {
  if (layoutMode() === 'laptop') return;
  const items: Array<[string, string, () => void]> = d
    ? [
        ['Drawing settings', 'gear', () => draw.openSettings()],
        ['Clone drawing', 'copy', () => draw.clone()],
        [d.lock ? 'Unlock drawing' : 'Lock drawing', d.lock ? 'unlock' : 'lock', () => draw.toggleLockSel()],
        ['Add alert at price', 'alarm', () => openAlertDialog(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close, d.pts[0].p)],
        ['Delete drawing', 'trash', () => draw.del()],
      ]
    : [
        ...(price != null && isFinite(price)
          ? [['Add alert at price', 'alarm', () => openAlertDialog(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close, price)] as [string, string, () => void]]
          : []),
        ['Add indicator', 'tvind', () => openIndicators()],
        ['Chart settings', 'gear', () => openChartSettings()],
        ['Reset chart view', 'reset', () => { view.resetView(); view.setScale(st.scale); syncAuto(); }],
        ['Screenshot', 'camera', () => void downloadChart()],
      ];
  let sh: { close: () => void } | null = null;
  const body = h('div', { class: 'list' },
    ...items.map(([label, icon, fn]) =>
      h('button', { class: 'row', onClick: () => { sh?.close(); fn(); } }, ico(icon, 18), h('div', { class: 'row-main' }, h('b', null, label))),
    ),
  );
  sh = openSheet(d ? 'Drawing' : 'Chart', body);
};

/* Legend: ketuk panah di baris judul untuk melipat/membuka (mode HP). Di laptop selalu terbuka. */
function applyLegend(): void {
  legendEl.classList.toggle('lg-off', st.lgOff && layoutMode() !== 'laptop');
  lgTg.classList.toggle('off', st.lgOff);
  lgN.textContent = String(IND_KEYS.filter(k => st.ind[k]).length + (st.ind.scriptOn ? 1 : 0));
}
applyLegend();
/** Hapus indikator dari legend/dialog: pane hilang, bisa di-undo dari toast. */
function removeIndUndo(key: IndKey): void {
  const before = JSON.parse(JSON.stringify(st.ind)) as IndCfg;
  st.ind = { ...st.ind, [key]: false };
  save();
  view.setIndicators(st.ind);
  applyLegend();
  toastAction(`Removed ${indName(key)}`, 'Undo', () => {
    st.ind = before;
    save();
    view.setIndicators(st.ind);
    applyLegend();
  });
}
view.onIndAction = (key, act) => {
  if (act === 'gear') return openIndSettings(key);
  if (act === 'trash') return removeIndUndo(key);
  if (act === 'more') {
    const hidden = !!st.ind.hide?.[key];
    const pinned = !!st.ind.pin?.[key];
    const isGenPane = !!metaOf(key)?.pane;
    let sh: { close: () => void } | null = null;
    const item = (label: string, icon: string, fn: () => void) =>
      h('button', { class: 'row', onClick: () => { sh?.close(); fn(); } }, ico(icon, 18), h('div', { class: 'row-main' }, h('b', null, label)));
    const move = (dir: -1 | 1): void => {
      const active = IND_META.filter(m => m.pane && st.ind[m.key]).map(m => m.key)
        .sort((a, b) => (st.ind.order?.indexOf(a) ?? 99) - (st.ind.order?.indexOf(b) ?? 99));
      const i = active.indexOf(key);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= active.length) return;
      [active[i], active[j]] = [active[j], active[i]];
      applyInd({ order: active });
    };
    const body = h('div', { class: 'list' },
      item('Settings', 'gear', () => openIndSettings(key)),
      item(hidden ? 'Show' : 'Hide', hidden ? 'eye' : 'eyeoff', () => applyInd({ hide: { ...st.ind.hide, [key]: !hidden } })),
      item(pinned ? 'Unpin from scale' : 'Pin to scale', 'pricelabel', () => applyInd({ pin: { ...st.ind.pin, [key]: !pinned } })),
      ...(isGenPane ? [item('Move pane up', 'arrowup', () => move(-1)), item('Move pane down', 'arrowdown', () => move(1))] : []),
      item('Remove', 'trash', () => removeIndUndo(key)),
    );
    sh = openSheet(indName(key), body);
    return;
  }
  st.ind = { ...st.ind, hide: { ...st.ind.hide, [key]: !st.ind.hide?.[key] } };
  save();
  view.setIndicators(st.ind);
  applyLegend();
};

/* Toolbar gambar melayang: seret lewat pegangan; posisi disimpan sebagai pecahan area chart. */
function placeBar(): void {
  const bar = draw.tray;
  if (bar.classList.contains('hide')) return;
  const W = chartWrap.clientWidth, H = chartWrap.clientHeight, bw = bar.offsetWidth, bh = bar.offsetHeight;
  if (!st.dbar) {
    bar.style.left = '';
    bar.style.top = '';
    return;
  }
  /* Migrasi posisi era tray horizontal (tanpa v) ke rail vertikal HP:
     tray lama selebar layar, jadi pecahan x hanya menggeser belasan px dan
     tidak bermakna untuk rail 44px — memetakannya apa adanya menaruh rail
     di tengah chart (x=0,5 -> x184) menelan pan/pilihan/seret garis.
     Parkir di kolom sebelum sumbu harga seperti acuan (spec
     ui-spec-hp-acuan.md: rail x79-87%, sumbu harga x88-100%): tepi kanan
     rail berhenti 2px sebelum strip sumbu, jadi label harga tidak tertutup
     (keputusan Leo 2026-12-26; sebelumnya parkir tepi kanan menutupi strip).
     Lebar sumbu asli dari view.axisW() (fallback 74px = render terukur
     412px bila chart belum ter-layout), pecahan y dipertahankan (parkir
     bawah tetap bawah). Posisi v=2 hasil seretan pengguna dihormati apa
     adanya, termasuk bila sengaja diparkir di tengah/tepi — tidak direset.
     Bentuk horizontal (landscape >600px) tidak dimigrasi: di sana posisi
     lama masih sah. */
  if (st.dbar.v !== 2 && bh > bw) {
    const ax = view.axisW();
    const axis = ax > 0 && isFinite(ax) ? ax : 74;
    const left = Math.max(0, W - axis - bw - 2);
    st.dbar = { x: W > bw ? Math.min(1, left / (W - bw)) : 0, y: st.dbar.y, v: 2 };
    save();
  }
  bar.style.left = Math.round(st.dbar.x * Math.max(0, W - bw)) + 'px';
  bar.style.top = Math.round(st.dbar.y * Math.max(0, H - bh)) + 'px';
}
{
  let drag: { dx: number; dy: number; id: number } | null = null;
  const g = draw.grip;
  g.addEventListener('pointerdown', e => {
    const r = draw.tray.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    g.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  g.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const w = chartWrap.getBoundingClientRect(), bar = draw.tray;
    const W = w.width - bar.offsetWidth, H = w.height - bar.offsetHeight;
    const x = Math.min(Math.max(0, e.clientX - drag.dx - w.left), Math.max(0, W));
    const y = Math.min(Math.max(0, e.clientY - drag.dy - w.top), Math.max(0, H));
    /* v=2 hanya bila diseret dalam bentuk rail vertikal; seretan tray
       horizontal (landscape) tetap era lama agar dimigrasi saat portrait. */
    st.dbar = { x: W > 0 ? x / W : 0, y: H > 0 ? y / H : 0, ...(bar.offsetHeight > bar.offsetWidth ? { v: 2 } : {}) };
    bar.style.left = Math.round(x) + 'px';
    bar.style.top = Math.round(y) + 'px';
  });
  const end = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    save();
  };
  g.addEventListener('pointerup', end);
  g.addEventListener('pointercancel', end);
  new ResizeObserver(placeBar).observe(chartWrap);
}

/* Tombol Auto padam setelah sumbu harga digeser manual; ketuk lagi untuk kembali otomatis. */
const syncAuto = () => void setTimeout(() => scaleBtns[0].classList.toggle('on', st.scale === 'auto' && view.isAuto()), 50);
chartEl.addEventListener('touchend', syncAuto);
chartEl.addEventListener('pointerup', syncAuto);
/* Pengguna menyentuh / memutar roda chart saat rentang masih memuat = mengambil alih pandangan: batalkan penerapannya. */
for (const ev of ['pointerdown', 'wheel'] as const)
  chartEl.addEventListener(
    ev,
    () => {
      ranges.cancel(true);
      view.releaseOlder();
    },
    { passive: true },
  );

const replay: Replay = new Replay({
  feed,
  view,
  host: chartWrap,
  visible: () => layoutMode() === 'laptop' || page === 'chart',
  picking: () => draw.reset(),
  drawing: () => !!draw.tool,
  fileName: () => `apotheosis-${nameOf(market)}-${tf.id}`,
  notify: m => toast(m),
  paperPrefs: () => ({ btns: st.prefs.paperBtns, line: st.prefs.paperLine, pnl: st.prefs.paperPnl }),
});

/* ---- Banner kegagalan bursa + fallback otomatis saat boot (Tahap A KRITIS) ----
 * Bursa bawaan gagal (geo-block/jaringan) dulu = chart hitam + error mentah
 * Inggris tanpa jalan keluar. Sekarang: banner Bahasa Indonesia (atau Inggris
 * bersih bila bahasa en) berisi alasan yang bisa dimengerti + tombol Coba lagi
 * + Ganti bursa; khusus boot, sesudah 1,5 dtk chart dialihkan otomatis ke
 * OKX lalu Bitget (simbol/jenis sama) dengan pemberitahuan, bukan diam-diam.
 * Pilihan manual pemakai selalu membatalkan fallback. Error mentah server
 * (JSON/HTML) tidak pernah ditampilkan. */
const EX_LABEL: Record<ExId, string> = { bybit: 'Bybit', bitget: 'Bitget', binance: 'Binance', okx: 'OKX' };
let internalOpen = false;
let bootFallback: { orig: Market; queue: ExId[]; timer: number; userRetry?: boolean } | null = null;
let bannerKind: '' | 'error' | 'switched' = '';
let bannerHideT = 0;

function cancelBootFallback(hideBanner: boolean): void {
  if (bootFallback) clearTimeout(bootFallback.timer);
  bootFallback = null;
  if (hideBanner && bannerKind === 'error') hideFeedBanner();
}
function hideFeedBanner(): void {
  bannerKind = '';
  clearTimeout(bannerHideT);
  feedBanner.classList.add('hide');
  feedBanner.replaceChildren();
}
/** Alasan gagal yang aman ditampilkan: tidak pernah meneruskan teks mentah server. */
function cleanFeedReason(msg?: string): string {
  const id = st.lang === 'id';
  const m = String(msg || '');
  if (!navigator.onLine || /offline/i.test(m)) return id ? 'Tidak ada koneksi internet.' : 'No internet connection.';
  const http = /HTTP (\d{3})/.exec(m);
  if (http) {
    const c = Number(http[1]);
    if (c === 403 || c === 451) return id ? `Bursa menolak akses dari jaringan ini (HTTP ${c}), biasanya karena blokir wilayah.` : `The exchange refused access from this network (HTTP ${c}), usually a regional block.`;
    if (c === 429 || c === 418) return id ? 'Bursa membatasi permintaan sementara (terlalu sering). Tunggu sebentar lalu coba lagi.' : 'The exchange is rate-limiting requests. Wait a moment and try again.';
    if (c >= 500) return id ? `Server bursa sedang bermasalah (HTTP ${c}).` : `The exchange server has a problem (HTTP ${c}).`;
    return id ? `Bursa menolak permintaan (HTTP ${c}).` : `The exchange refused the request (HTTP ${c}).`;
  }
  if (/Tidak ada data candle/.test(m)) return id ? 'Bursa tidak mengirim data candle untuk simbol ini.' : 'The exchange sent no candle data for this symbol.';
  return id ? 'Koneksi ke bursa gagal. Cek internet lalu coba lagi.' : 'Connection to the exchange failed. Check your internet and try again.';
}
function marketOn(ex: ExId, like: Market): Market {
  const key = keyOf({ ex, type: like.type, id: like.id });
  return markets.byKey.get(key) || resolveMarket(key);
}
function bannerBtn(label: string, pri: boolean, fn: () => void): HTMLElement {
  return h('button', { class: 'feed-banner-btn' + (pri ? ' pri' : ''), onClick: fn }, label);
}
function showFeedError(reason: string): void {
  const id = st.lang === 'id';
  bannerKind = 'error';
  clearTimeout(bannerHideT);
  const next = bootFallback && !bootFallback.userRetry ? bootFallback.queue[0] : undefined;
  const alts = (['okx', 'bitget', 'bybit', 'binance'] as ExId[]).filter(e => e !== market.ex).slice(0, 2);
  feedBanner.replaceChildren(
    h('b', { class: 'feed-banner-t' }, id ? `Chart ${market.id} di ${EX_LABEL[market.ex]} gagal dimuat` : `${market.id} chart on ${EX_LABEL[market.ex]} failed to load`),
    h('p', { class: 'feed-banner-p' }, reason + (next
      ? (id ? ` Akan dialihkan otomatis ke ${EX_LABEL[next]}…` : ` Switching automatically to ${EX_LABEL[next]}…`)
      : (id ? ' Coba lagi, atau ganti bursa.' : ' Try again, or switch exchange.'))),
    h('div', { class: 'feed-banner-btns' },
      bannerBtn(id ? 'Coba lagi' : 'Try again', true, () => {
        if (bootFallback) { clearTimeout(bootFallback.timer); bootFallback.userRetry = true; } // pemakai memilih menunggu bursa ini: jangan jadwalkan fallback lagi
        hideFeedBanner();
        msgEl.textContent = 'Loading…';
        void feed.open(market, tf);
      }),
      ...alts.map(e => bannerBtn(id ? `Ganti ke ${EX_LABEL[e]}` : `Switch to ${EX_LABEL[e]}`, false, () => openMarket(marketOn(e, market))))),
  );
  feedBanner.classList.remove('hide');
}
function showSwitchedNotice(orig: Market): void {
  const id = st.lang === 'id';
  bannerKind = 'switched';
  feedBanner.replaceChildren(
    h('b', { class: 'feed-banner-t' }, id ? `Dialihkan ke ${EX_LABEL[market.ex]}` : `Switched to ${EX_LABEL[market.ex]}`),
    h('p', { class: 'feed-banner-p' }, id
      ? `${EX_LABEL[orig.ex]} gagal dimuat, jadi chart ${market.id} sekarang dari ${EX_LABEL[market.ex]}. Gambar di simbol ${EX_LABEL[orig.ex]} tidak ikut tampil.`
      : `${EX_LABEL[orig.ex]} failed to load, so the ${market.id} chart now comes from ${EX_LABEL[market.ex]}. Drawings on the ${EX_LABEL[orig.ex]} symbol are not shown.`),
    h('div', { class: 'feed-banner-btns' },
      bannerBtn(id ? `Coba ${EX_LABEL[orig.ex]} lagi` : `Try ${EX_LABEL[orig.ex]} again`, false, () => openMarket(orig)),
      bannerBtn(id ? 'Tutup' : 'Close', true, hideFeedBanner)),
  );
  feedBanner.classList.remove('hide');
  clearTimeout(bannerHideT);
  bannerHideT = window.setTimeout(hideFeedBanner, 20000);
}
function scheduleBootFallback(): void {
  if (!bootFallback || bootFallback.userRetry || !bootFallback.queue.length) return;
  clearTimeout(bootFallback.timer);
  bootFallback.timer = window.setTimeout(() => {
    if (!bootFallback || feed.candles.length) return;
    const ex = bootFallback.queue.shift()!;
    internalOpen = true;
    try { openMarket(marketOn(ex, bootFallback.orig)); } finally { internalOpen = false; }
  }, 1500);
}

feed.onReset = cs => {
  ranges.cancel();
  replay.exit(false);
  view.setData(cs, true);
  msgEl.textContent = '';
  updateHeader();
};
feed.onRefresh = cs => view.refresh(replay.slice(cs));
feed.onPrepend = (cs, added) => {
  const before = view.data.length;
  const sliced = replay.slice(cs);
  view.prepend(sliced, Math.max(0, sliced.length - before)); // replay membuang bar < startMs: geser hanya sebanyak yang benar-benar tampil
};
feed.onUpdate = c => {
  if (!replay.active) view.update(c);
  updateHeader();
};
feed.onStatus = (s: FeedStatus, msg?: string) => {
  view.setStatus(s);
  pdot.className = 'pdot ' + s;
  if (s === 'error') {
    if (!feed.candles.length) {
      msgEl.textContent = '';
      showFeedError(cleanFeedReason(msg));
      scheduleBootFallback();
    } else {
      // Data lama masih tampil: pesan singkat bersih saja, tanpa teks mentah server.
      msgEl.textContent = st.lang === 'id'
        ? 'Masalah koneksi — data terakhir tetap ditampilkan, mencoba lagi otomatis.'
        : 'Connection problem — showing last data, retrying automatically.';
    }
  } else if (s === 'loading') {
    msgEl.textContent = 'Loading…';
  } else {
    msgEl.textContent = '';
    if (bootFallback && feed.candles.length) {
      const orig = bootFallback.orig;
      cancelBootFallback(false);
      if (market.ex !== orig.ex) showSwitchedNotice(orig);
      else hideFeedBanner();
    } else if (bannerKind === 'error') hideFeedBanner();
  }
};
view.onNeedOlder = () => void feed.loadOlder();
view.onAtEnd = atEnd => jumpBtn.classList.toggle('hide', atEnd);

/** Lebar sumbu harga -> --axw: tombol kanan header berhenti di tepi pane (sumbu tidak tertutup), seperti TV. */
let axw = -1;
const syncAxw = (): void => {
  const w = view.axisW();
  if (w !== axw) {
    axw = w;
    chartWrap.style.setProperty('--axw', w + 'px');
  }
};
window.setInterval(syncAxw, 400);
syncAxw();

/** Dua roda terpisah di toolbar bawah (ala TV): roda SIMBOL dan roda TF. Geser salah satu sampai berhenti =
 *  hanya itu yang berganti (simbol -> buka simbol, TF tetap; TF -> ganti TF, simbol tetap).
 *  Ketuk simbol aktif = cari simbol; ketuk TF aktif = sheet semua TF; ketuk baris lain = pilih. */
const ROW = 24; // = tinggi .chip-s di style.css (F3d)
let stripKeys: string[] = [];
let tfKeys: string[] = [];
function renderStrip(): void {
  const cur = keyOf(market);
  const src = activeSyms(st);
  stripKeys = src.includes(cur) ? src : [cur, ...src];
  strip.replaceChildren(
    ...stripKeys.map(k => {
      const on = k === cur;
      return h(
        'div',
        { class: 'chip-s' + (on ? ' on' : ''), 'data-key': k, onClick: () => (on ? pickSymbol() : openMarket(markets.byKey.get(k) || resolveMarket(k))) },
        h('span', { class: 'ssym' }, parseKey(k)!.id),
      );
    }),
  );
  strip.scrollTop = Math.max(0, stripKeys.indexOf(cur)) * ROW;
  tfKeys = TFS.filter(t => EXCHANGES[market.ex].supports(market, t)).map(t => t.id);
  if (!tfKeys.includes(tf.id)) tfKeys.push(tf.id);
  tfw.replaceChildren(
    ...tfKeys.map(id => {
      const on = id === tf.id;
      return h('div', { class: 'chip-s' + (on ? ' on' : ''), 'data-tf': id, onClick: () => (on ? openAllTf() : setTf(id)) }, id);
    }),
  );
  tfw.scrollTop = Math.max(0, tfKeys.indexOf(tf.id)) * ROW;
  lt.sync();
}
{
  const onSettle = (el: HTMLElement, pick: (i: number) => void): void => {
    let t = 0;
    el.addEventListener('scroll', () => {
      clearTimeout(t);
      t = window.setTimeout(() => pick(Math.round(el.scrollTop / ROW)), 160);
    });
  };
  onSettle(strip, i => {
    const k = stripKeys[Math.min(stripKeys.length - 1, Math.max(0, i))];
    if (k && k !== keyOf(market)) openMarket(markets.byKey.get(k) || resolveMarket(k));
  });
  onSettle(tfw, i => {
    const id = tfKeys[Math.min(tfKeys.length - 1, Math.max(0, i))];
    if (id && id !== tf.id) setTf(id);
  });
}

let shooting = false;
const $chart = (): HTMLElement => view.element;
async function downloadChart(): Promise<void> {
  if (shooting) return;
  shooting = true;
  try {
    const now = new Date();
    const perp = keyOf(market).endsWith('.P');
    const ex = EX_NAME[market.ex];
    const title = `${nameOf(market).replace(/\.P$/, '')}${perp ? ' Perpetual Contract' : ''} · ${tf.id} · ${ex}`;
    const day = now.toLocaleDateString(st.lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: st.tz === 'utc' ? 'UTC' : undefined });
    const time = clockText(st.tz, now).replace(/^(\d\d:\d\d):\d\d/, '$1');
    const t = THEMES[resolveTheme(st.theme)];
    const chart = await snap4k($chart(), () => view.snapshot());
    const img = composeShot(chart, { date: `${day} ${time}`, title, bg: t.bg, fg: st.theme === 'dark' ? '#D1D4DC' : '#131722', border: t.border });
    const file = `apotheosis-${nameOf(market)}-${tf.id}-${Date.now()}.png`.replace(/[^\w.-]/g, '_');
    const r = await saveShot(img, file);
    if (r === 'saved') toast('Screenshot saved: ' + file);
    else if (r === 'fail') toast('Screenshot failed');
  } catch {
    toast('Screenshot failed');
  } finally {
    shooting = false;
  }
}

let fs = false;
function toggleFs(): void {
  fs = !fs;
  document.documentElement.classList.toggle('fs', fs);
  fsBtnBtm.replaceChildren(ico(fs ? 'unfull' : 'full', 20));
  fsBtnTop.replaceChildren(ico(fs ? 'unfull' : 'full', 18));
  fsBtnBtm.classList.toggle('on', fs);
  lt.sync();
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

function openChartSettings(): void {
  const before = { prefs: st.prefs, candle: st.candle, vol: st.vol, grid: st.grid, cd: st.cd, tz: st.tz, scale: st.scale };
  let ok = false;
  const apply = (): void => {
    save();
    view.setCandle(st.candle);
    view.setVolume(st.vol);
    view.setCountdown(st.cd);
    view.setTz(st.tz);
    view.setScale(st.scale);
    view.setPrefs(st.prefs);
    view.setGrid(st.grid);
  };
  let sheet: { close: () => void } | null = null;
  const body = chartSettingsBody({
    done: v => {
      ok = v;
      sheet?.close();
    },
    prefs: () => st.prefs,
    setPrefs: p => {
      st.prefs = p;
      save();
      view.setPrefs(p);
      view.setGrid(st.grid);
    },
    candle: () => st.candle,
    setCandle: c => {
      st.candle = c;
      save();
      view.setCandle(c);
    },
    flags: () => st,
    setFlag: (k, v) => {
      Object.assign(st, { [k]: v });
      apply();
    },
    alerts: {
      list: () => listAlerts().map(a => ({ id: a.id, key: a.key, text: alertCondText(a), status: a.status })),
      remove: id => deleteAlert(id),
      add: () => openAlertDialog(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close),
    },
    templates: (() => {
      interface ChartTpl { name: string; prefs: unknown; candle: unknown; vol: boolean; grid: boolean; cd: boolean; tz: string; scale: string }
      const load = (): ChartTpl[] => cacheGet<ChartTpl[]>('apo.charttpl.v1') || [];
      return {
        list: () => load().map(t => t.name),
        save: () => {
          const tpls = load();
          const name = `Template ${tpls.length + 1}`;
          cacheSet('apo.charttpl.v1', [...tpls, {
            name,
            prefs: JSON.parse(JSON.stringify(st.prefs)) as unknown,
            candle: JSON.parse(JSON.stringify(st.candle)) as unknown,
            vol: st.vol, grid: st.grid, cd: st.cd, tz: st.tz, scale: st.scale,
          }]);
          toast(`Saved chart template: ${name}`);
        },
        apply: (i: number) => {
          const t = load()[i];
          if (!t) return;
          st.prefs = cleanPrefs(t.prefs);
          st.candle = cleanCandle(t.candle);
          st.vol = !!t.vol; st.grid = !!t.grid; st.cd = !!t.cd;
          if (t.tz === 'local' || t.tz === 'utc') st.tz = t.tz;
          if (['auto', 'log', 'pct', 'idx'].includes(t.scale)) st.scale = t.scale as typeof st.scale;
          apply();
          toast(`Applied template: ${t.name}`);
        },
        remove: (i: number) => cacheSet('apo.charttpl.v1', load().filter((_, j) => j !== i)),
        defaults: () => {
          st.prefs = { ...PREF_DEF, pv: 2 };
          st.candle = { ...CANDLE_DEF };
          apply();
        },
      };
    })(),
  });
  sheet = openSheet('Settings', body, {
    tall: true,
    onClose: () => {
      if (ok) return;
      Object.assign(st, before);
      apply();
    },
  });
}


/** Menu bagikan: simpan gambar, salin info simbol, buka halaman bursa, posting ke X. */
/** Salin teks dengan fallback execCommand (WebView lama tanpa navigator.clipboard). */
async function copyText(s: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(s); return true; }
  } catch { /* lanjut fallback */ }
  try {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }) as HTMLTextAreaElement;
    ta.value = s;
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/** Jurnal tersanitasi: data rusak tidak boleh membuat halaman crash. */
function loadJournal(): Array<{ t: number; sym: string; text: string }> {
  try {
    const raw = JSON.parse(localStorage.getItem('apo.journal.v1') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((n: any) => n && typeof n.text === 'string' && typeof n.sym === 'string' && isFinite(n.t)).slice(0, 200);
  } catch { return []; }
}

function openShare(): void {
  const last = feed.candles[feed.candles.length - 1]?.close;
  const text = `${keyOf(market)} · ${tf.id}${last ? ` · ${fmtNum(last, view.dec)}` : ''} — Apotheosis`;
  const open = (url: string): void => {
    try {
      if (droid && droid.openExternal) droid.openExternal(url);
      else window.open(url, '_blank', 'noopener');
    } catch {
      toast('Could not open link');
    }
  };
  const exUrl =
    market.ex === 'bybit'
      ? `https://www.bybit.com/trade/usdt/${market.id}`
      : market.ex === 'okx'
        ? market.type === 'perp'
          ? `https://www.okx.com/trade-swap/${market.base.toLowerCase()}-${market.quote.toLowerCase()}-swap`
          : `https://www.okx.com/trade-spot/${market.base.toLowerCase()}-${market.quote.toLowerCase()}`
        : market.ex === 'binance'
        ? market.type === 'perp'
          ? `https://www.binance.com/en/futures/${market.id}`
          : `https://www.binance.com/en/trade/${market.base}_${market.quote}`
        : market.type === 'perp'
          ? `https://www.bitget.com/futures/usdt/${market.id}`
          : `https://www.bitget.com/spot/${market.id}`;
  const body = h('div', { class: 'settings' });
  let sh: { close: () => void } | null = null;
  const row = (label: string, icon: string, fn: () => void) =>
    h('button', { class: 'set-row more-row', onClick: () => { sh?.close(); fn(); } }, h('span', { class: 'more-l' }, ico(icon, 18), h('span', null, label)));
  body.replaceChildren(
    row('Save chart image', 'download', () => void downloadChart()),
    row('Copy link', 'copy', () => {
      const link = `apotheosis://chart?s=${encodeURIComponent(keyOf(market))}&i=${tf.id}`;
      void copyText(link).then(ok => toast(ok ? 'Copied: ' + link : 'Copy failed'));
    }),
    row('Copy image', 'camera', () => {
      void (async () => {
        try {
          const chart = await snap4k($chart(), () => view.snapshot());
          const img = composeShot(chart, { date: new Date().toLocaleString(dateLocale()), title: text, bg: THEMES[resolveTheme(st.theme)].bg, fg: '#D1D4DC', border: THEMES[resolveTheme(st.theme)].border });
          const blob = await new Promise<Blob | null>(res => img.toBlob(res, 'image/png'));
          if (!blob || !(navigator.clipboard as any)?.write) throw new Error('no clipboard image');
          await (navigator.clipboard as any).write([new (window as any).ClipboardItem({ 'image/png': blob })]);
          toast('Image copied');
        } catch { toast('Copy image not supported here — use Save chart image'); }
      })();
    }),
    row('Copy symbol info', 'copy', () => {
      void copyText(text).then(ok => toast(ok ? 'Copied: ' + text : 'Copy failed'));
    }),
    row('Open on exchange', 'chart', () => open(exUrl)),
    row('Post to X', 'share', () => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`)),
  );
  sh = openSheet('Share', body);
}


/** Kalkulator ukuran posisi: saldo + risiko% + entry/stop -> qty & nilai posisi. */
function openCalculator(): void {
  const last = feed.candles[feed.candles.length - 1]?.close ?? 0;
  const body = h('div', { class: 'settings calc' });
  const out = h('div', { class: 'hint calc-out' });
  const fields: Array<[string, string]> = [['Balance (USDT)', '1000'], ['Risk %', '1'], ['Entry price', String(last || '')], ['Stop price', last ? (last * 0.98).toFixed(view.dec) : '']];
  const inputs = fields.map(([lab, v]) => {
    const inp = h('input', { class: 'txt-in', type: 'text', inputmode: 'decimal', value: v }) as HTMLInputElement;
    inp.addEventListener('input', calc);
    body.append(h('div', { class: 'set-row' }, h('span', null, lab), inp));
    return inp;
  });
  function calc(): void {
    const [bal, risk, entry, stop] = inputs.map(i => parsePriceInput(i.value));
    const dist = Math.abs(entry - stop);
    if (!(bal > 0 && risk > 0 && risk <= 100 && entry > 0 && stop > 0 && dist > 0)) { out.textContent = 'Fill balance, risk %, entry and stop (stop must differ from entry).'; return; }
    const riskAmt = (bal * risk) / 100;
    const qty = riskAmt / dist;
    out.textContent = `Risk amount: ${fmtNum(riskAmt, 2)} USDT · Quantity: ${fmtNum(qty, 6)} · Position value: ${fmtNum(qty * entry, 2)} USDT · Stop distance: ${fmtNum((dist / entry) * 100, 2)}%`;
  }
  body.append(out);
  calc();
  openSheet('Position calculator', body);
}

/** Jurnal catatan lokal (tersimpan di perangkat). */
function openJournal(): void {
  const KEY = 'apo.journal.v1';
  let notes = loadJournal();
  const body = h('div', { class: 'settings' });
  const list = h('div', { class: 'list' });
  const ta = h('textarea', { class: 'txt-in journal-in', rows: '3', placeholder: 'Write a trade note…' }) as HTMLTextAreaElement;
  const save = (): void => { try { localStorage.setItem(KEY, JSON.stringify(notes.slice(0, 200))); } catch { /* penuh */ } };
  const render = (): void => {
    list.replaceChildren(...(notes.length ? notes.map((n, i) => h('div', { class: 'row' },
      h('div', { class: 'row-main' }, h('b', null, n.sym), h('small', null, new Date(n.t).toLocaleString(dateLocale())), h('div', null, n.text)),
      h('button', { class: 'del', 'aria-label': 'Delete note', onClick: () => { notes.splice(i, 1); save(); render(); } }, ico('trash', 16)),
    )) : [h('div', { class: 'empty' }, 'No journal notes yet.')]));
  };
  body.append(ta, h('button', { class: 'btn pri', onClick: () => {
    const text = ta.value.trim();
    if (!text) return;
    notes.unshift({ t: Date.now(), sym: keyOf(market), text });
    ta.value = ''; save(); render();
  } }, 'Add note'), list);
  render();
  openSheet('Journal', body, { tall: true });
}

/** Command palette: cari aksi lalu jalankan. */
function openPalette(): void {
  const actions: Array<[string, string, () => void]> = [
    ['Indicators', 'fx', () => openIndicators()], ['Price alert', 'alarm', () => showAlerts()],
    ['Replay', 'replay', () => replay.toggle()], ['Compare with', 'compare', () => showCompare()],
    ['Multi-chart', 'layout', () => showMulti()], ['Technicals', 'gauge', () => showTechnicals()],
    ['Chart settings', 'gear', () => openChartSettings()], ['Screenshot', 'camera', () => void downloadChart()],
    ['Share', 'share', () => openShare()], ['Calculator', 'measure', () => openCalculator()],
    ['Journal', 'note', () => openJournal()], ['Object tree', 'tree', () => openTree()],
    ['Search symbol', 'search', () => openSearch({ markets, mode: 'chart', inWatch: () => false, keyOfMarket: keyOf, onPick: m => openMarket(m), ...searchPrices })],
    ['Guide', 'help', () => showGuide()], ['Indicator templates', 'grid', () => openIndTemplates()],
    ['Layouts', 'layout', () => openLayouts()], ['Paper trading', 'chart', () => openPaper()],
    ['Script editor', 'pen', () => openScript()], ['Backtest', 'measure', () => openBacktest()],
    ['Notifications', 'alarm', () => openNotify()], ['Jump to', 'search', () => openJumpTo()],
    ['Timezone', 'menu', () => openTimezone()], ['Keyboard shortcuts', 'menu', () => openShortcuts()],
    ...IND_META.slice(0, 12).map(m => [`Add ${m.name}`, 'fx', () => { applyInd({ [m.key]: true } as Partial<IndCfg>); toast(`Added to chart: ${m.name}`); }] as [string, string, () => void]),
  ];
  const input = h('input', { class: 'search-in', type: 'text', placeholder: 'Find a tool or action', autocomplete: 'off' }) as HTMLInputElement;
  const list = h('div', { class: 'list' });
  let sh: { close: () => void } | null = null;
  const render = (): void => {
    const q = input.value.trim().toLowerCase();
    const rows = actions.filter(a => !q || a[0].toLowerCase().includes(q));
    list.replaceChildren(...(rows.length ? rows.map(a => h('div', { class: 'row', onClick: () => { sh?.close(); a[2](); } }, ico(a[1], 18), h('div', { class: 'row-main' }, h('b', null, a[0])))) : [h('div', { class: 'empty' }, 'No actions found.')]));
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') list.querySelector<HTMLElement>('.row')?.click(); });
  render();
  sh = openSheet('Find a tool or action', h('div', { class: 'search' }, h('div', { class: 'search-box' }, ico('search', 18), input), list), { tall: true });
  input.focus();
}

function openMore(): void {
  // Fitur21: sheet Lainnya ±25 baris -> pencarian lengket di atas + kepala
  // kelompok + sheet tinggi, supaya item bawah tidak perlu scroll jauh.
  const list = h('div', { class: 'settings more-list' });
  const search = h('input', {
    class: 'search-in more-search', type: 'text', placeholder: 'Search menu',
    'aria-label': 'Search menu', autocomplete: 'off', spellcheck: 'false',
  }) as HTMLInputElement;
  const body = h('div', { class: 'settings more-body' },
    h('div', { class: 'search-box more-search-box' }, ico('search', 18), search), list);
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    // Cocokkan teks yang tampil (sudah diterjemahkan i18n), bukan label Inggris.
    list.querySelectorAll<HTMLElement>('.more-row, .set-row').forEach(el => {
      el.style.display = !q || el.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
    list.querySelectorAll<HTMLElement>('.more-head').forEach(el => {
      el.style.display = q ? 'none' : '';
    });
  });
  let sh: { close: () => void } | null = null;
  const head = (t: string) => h('div', { class: 'cs-head more-head' }, t);
  const row = (label: string, icon: string, fn: () => void) =>
    h('button', { class: 'set-row more-row', onClick: () => { sh?.close(); fn(); } }, h('span', { class: 'more-l' }, ico(icon, 18), h('span', null, label)));
  const onOff: Array<['on' | 'off', string]> = [['on', 'On'], ['off', 'Off']];
  const render = (): void =>
    list.replaceChildren(
      head('Chart'),
      row('Chart type', 'candles', () => openTypeSheet(st.type, setType)),
      seg<'auto' | 'log' | 'pct'>('Price scale', [['auto', 'Auto'], ['log', 'Log'], ['pct', '%']], st.scale, v => (setScale(v), render())),
      seg('Volume', onOff, st.vol ? 'on' : 'off', v => {
        st.vol = v === 'on';
        save();
        view.setVolume(st.vol);
        render();
      }),
      seg<'auto' | 'phone' | 'laptop'>('Layout', [['auto', 'Auto'], ['phone', 'Phone'], ['laptop', 'Laptop']], st.layout, v => chooseLayout(v, render)),
      row('Bar Replay', 'replay', () => replay.toggle()),
      zoomRow(),
      row('Technicals', 'gauge', () => showTechnicals()),
      row('Multi-chart', 'grid', () => showMulti()),
      row('Price alert', 'alarm', () => showAlerts()),
      row('Compare', 'plus', () => showCompare()),
      row('Object tree', 'tree', () => openTree()),
      row('Chart settings', 'gear', () => openChartSettings()),
      row('Reset chart view', 'reset', () => { view.resetView(); view.setScale(st.scale); syncAuto(); }),
      head('Tools'),
      row('Screenshot', 'camera', () => void downloadChart()),
      row('Share', 'share', () => openShare()),
      row('Calculator', 'measure', () => openCalculator()),
      row('Journal', 'note', () => openJournal()),
      row('Find a tool or action', 'search', () => openPalette()),
      row('Fullscreen', 'full', () => toggleFs()),
      row('How to use', 'help', () => showGuide()),
      head('Advanced'),
      row('Indicator templates', 'grid', () => openIndTemplates()),
      row('Layouts', 'layout', () => openLayouts()),
      row('Paper trading', 'chart', () => openPaper()),
      row('Script editor', 'pen', () => openScript()),
      row('Backtest', 'measure', () => openBacktest()),
      row('Notifications', 'alarm', () => openNotify()),
      row('Jump to', 'search', () => openJumpTo()),
      row('Timezone', 'menu', () => openTimezone()),
      row('Keyboard shortcuts', 'menu', () => openShortcuts()),
      row('App settings', 'menu', () => showPage('menu')),
    );
  render();
  sh = openSheet('More', body, { tall: true });
}

function openAllTf(): void {
  openTfSheet(
    tf.id,
    id => EXCHANGES[market.ex].supports(market, tfById(id)!),
    st.favTf,
    id => setTf(id),
    id => {
      st.favTf = st.favTf.includes(id) ? st.favTf.filter(x => x !== id) : [...st.favTf, id];
      save();
      lt.sync();
    },
  );
}

/** Pilih tata letak (Auto / Phone / Laptop) dari tombol Layout di toolbar laptop. */
function openLayout(): void {
  const body = h('div', { class: 'settings' });
  const sh = openSheet('Layout', body);
  body.replaceChildren(
    seg<'auto' | 'phone' | 'laptop'>('Layout', [['auto', 'Auto'], ['phone', 'Phone'], ['laptop', 'Laptop']], st.layout, v => chooseLayout(v, () => sh.close())),
  );
}

function updateHeader(): void {
  const perp = market.type === 'perp';
  const title = perp ? `${market.id} Perpetual Contract` : market.quote ? `${market.base} / ${market.quote}` : market.id;
  /* Format judul acuan HP (docs/ui-spec-hp-acuan.md): "SIMBOL.P · SIMBOL
     Perpetual Contract" + ikon bursa. ".P" ditambah CSS .tvmain.perp::after
     (reverse-ui.css, kelas perp hanya untuk perpetual agar judul spot
     "BTC / USDT" tidak kena ".P"); segmen base di subjudul; bursa badge
     sendiri (bukan logo bursa) dengan nama penuh di title/aria-label,
     menggantikan teks "· BYBIT" yang membuat judul nabrak tombol kanan
     begitu segmen base ditambah (terukur berakhir x301 dari batas x330).
     Laptop: .tvshort (BTCUSDT.P) di toolbar, tvname disembunyikan CSS. */
  const main = perp || !market.quote ? market.id : `${market.base} / ${market.quote}`;
  const badge = h('span', {
    class: 'tvsub-x',
    title: EX_NAME[market.ex],
    'aria-hidden': 'true',
    // Badge ringkas: judul BTC natural ±9px lebih lebar dari ruang header
    // 412px; badge lebar membuat main+sub kena ellipsis (terukur screenshot).
    style: { display: 'inline-flex', marginLeft: '4px', padding: '0 3px', border: '1px solid currentColor', borderRadius: '3px', fontSize: '8px', fontWeight: '700', lineHeight: '1.35', verticalAlign: '2px', opacity: '0.85' },
  }, { bybit: 'BY', bitget: 'BG', binance: 'BN', okx: 'OK' }[market.ex]);
  symBtn.setAttribute('aria-label', `${title} · ${EX_NAME[market.ex]}`);
  symBtn.replaceChildren(
    avatar(market.base || market.id, 18),
    h('span', { class: 'tvname' },
      h('span', { class: 'tvmain' + (perp ? ' perp' : '') }, main),
      h('span', { class: 'tvsub' },
        ...(perp ? [h('span', null, `${market.base || market.id} `), h('span', null, 'Perpetual Contract')] : [h('span', null, 'Spot')]),
        badge)),
    h('span', { class: 'tvshort' }, nameOf(market)),
  );
}

function openMarket(m: Market, nextTf?: string): void {
  if (!internalOpen) cancelBootFallback(true);
  replay.exit();
  market = m;
  const want = tfById(nextTf || tf.id)!;
  tf = EXCHANGES[m.ex].supports(m, want) ? want : tfById('1h')!;
  st.symbol = keyOf(m);
  st.tf = tf.id;
  save();
  draw.setSymbol(st.symbol);
  view.setMarket(m, tf);
  syncAuto();
  view.setStatus('loading');
  chartWrap.classList.add('fading');
  setTimeout(() => chartWrap.classList.remove('fading'), 180);
  msgEl.textContent = 'Loading…';
  renderStrip();
  watchPage.syncSel();
  updateHeader();
  void feed.open(m, tf);
  void refreshTickers([catOf(m)]);
}

function setTf(id: string): void {
  const next = tfById(id);
  if (!next || next.id === tf.id) return;
  openMarket(market, id);
}

function setType(t: ChartType): void {
  st.type = t;
  save();
  view.setType(t);
  lt.sync();
}

function setScale(s: 'auto' | 'log' | 'pct'): void {
  st.scale = s;
  save();
  view.setScale(s);
  scaleBtns.forEach(b => b.classList.toggle('on', b.getAttribute('data-s') === s));
  scaleBar.classList.remove('open');
}

function toggleDraw(): void {
  const open = draw.tray.classList.contains('hide');
  draw.tray.classList.toggle('hide', !open);
  drawBtn.classList.toggle('on', open);
  if (!open) draw.reset();
  else placeBar();
}

/** Fitur17: harga hasil pencarian dari TickerStore + refresh kategori hasil. */
const searchPrices = {
  priceOf: (k: string) => tickers.map.get(k),
  refreshPrices: (cats: string[]) => tickers.refresh(cats),
};

function pickSymbol(): void {
  openSearch({
    markets,
    mode: 'chart',
    inWatch: k => activeSyms(st).includes(k),
    keyOfMarket: keyOf,
    ...searchPrices,
    onPick: m => {
      showPage('chart');
      openMarket(m);
    },
  });
}

/* --------------------------- tickers (halaman Watchlist + header) --------------------------- */

function catFromKey(k: string): string {
  const p = parseKey(k)!;
  return catOf(p);
}

let tickT = 0;
let page: 'chart' | 'watch' | 'menu' | 'explore' | 'journal' = 'chart';

/** Daftar pantau sedang tampil: halaman Watchlist (HP) atau panel kanan terbuka (laptop). */
const watchOn = (): boolean => (layoutMode() === 'laptop' ? st.rp : page === 'watch');

async function refreshTickers(extra: string[] = []): Promise<void> {
  const cats = new Set<string>(extra);
  cats.add(catOf(market));
  if (watchOn()) activeSyms(st).forEach(k => cats.add(catFromKey(k)));
  await tickers.refresh(cats);
  updateHeader();
  renderStrip();
  if (watchOn()) watchPage.render();
}

function scheduleTickers(): void {
  clearTimeout(tickT);
  tickT = window.setTimeout(async () => {
    if (!document.hidden) await refreshTickers();
    scheduleTickers();
  }, watchOn() ? 15000 : 60000);
}

/* --------------------------- halaman --------------------------- */


let exploreSeq = 0;
async function renderExplore(): Promise<void> {
  const seq = ++exploreSeq;
  // Fitur18: skeleton baris selagi memuat (bukan "Memuat…" kosong ±6 detik).
  exploreBody.replaceChildren(
    h('div', { class: 'cs-head' }, 'Top gainers 24h'),
    ...Array.from({ length: 6 }, () =>
      h('div', { class: 'skel', 'aria-hidden': 'true' }, h('i', { class: 'sk-av' }), h('i', { class: 'sk-ln' }), h('i', { class: 'sk-px' }))),
  );
  await tickers.refresh(['bybit:perp', 'bybit:spot', 'bitget:perp', 'bitget:spot', 'binance:perp', 'binance:spot', 'okx:perp', 'okx:spot']);
  if (seq !== exploreSeq || page !== 'explore') return; // hasil basi jangan menimpa halaman lain
  // QA-08: satu baris per koin+quote (spot DAN perp koin sama tidak lagi
  // memenuhi daftar); pemenang = volume notional terbesar, jenisnya
  // ditampilkan di label baris. vol NaN tidak pernah menang dari angka nyata.
  const best = new Map<string, { k: string; t: (typeof tickers.map extends Map<string, infer T> ? T : never) }>();
  for (const [k, t] of tickers.map.entries()) {
    const m = markets.byKey.get(k);
    if (!m || !isFinite(t.chg)) continue;
    const dk = `${m.base}:${m.quote}`;
    const cur = best.get(dk);
    if (!cur || (isFinite(t.vol) && !(t.vol <= cur.t.vol))) best.set(dk, { k, t });
  }
  const rows = [...best.values()];
  // Fitur18: semua bursa gagal/kosong = pesan + Coba lagi, bukan memuat selamanya.
  if (!rows.length) {
    exploreBody.replaceChildren(h('div', { class: 'empty' },
      st.lang === 'id' ? 'Harga belum bisa dimuat. Cek koneksi lalu coba lagi.' : 'Prices could not be loaded. Check your connection and try again.'),
      h('button', { class: 'btn pri', onClick: () => void renderExplore() }, 'Retry'));
    return;
  }
  // D-04: harga Explore tidak boleh tampil seolah live bila refresh
  // kategorinya gagal/basi -- badge Basi per baris + banner Coba lagi.
  const isStale = (k: string): boolean => {
    const p = parseKey(k);
    if (!p) return true;
    const cat = `${p.ex}:${p.type}`;
    const upd = tickers.updatedAt.get(cat);
    const fail = tickers.failedAt.get(cat);
    return upd === undefined || tickers.stale([cat]) || (fail !== undefined && fail > upd);
  };
  const anyStale = rows.some(r => isStale(r.k));
  const mk = (title: string, list: typeof rows) => h('div', null, h('div', { class: 'cs-head' }, title),
    ...(list.length ? list.slice(0, 15).map(r => {
      const m = markets.byKey.get(r.k)!;
      const stale = isStale(r.k);
      return h('div', { class: 'row' + (stale ? ' stale' : ''), 'data-key': r.k, onClick: () => { showPage('chart'); openMarket(m); } },
        avatar(m.base, 30),
        h('div', { class: 'row-main' }, h('b', null, r.k.split(':')[1]), h('small', null, `${r.k.split(':')[0]} · ${m.quote} · ${m.type === 'perp' ? 'Perp' : 'Spot'}`)),
        stale ? h('span', { class: 'ex-stale' }, 'Stale') : null,
        h('div', { class: 'wl-p' }, fmtNum(r.t.last, autoDecimals(r.t.last))),
        h('div', { class: r.t.chg >= 0 ? 'up' : 'dn' }, fmtPct(r.t.chg)));
    }) : [h('div', { class: 'empty' }, st.lang === 'id' ? 'Tidak ada koin di kelompok ini saat ini.' : 'No coins in this group right now.')]));
  // QA-08: gainers hanya yang naik, losers hanya yang turun, dan koin yang
  // sama tidak muncul di kedua daftar.
  const gainers = rows.filter(r => r.t.chg > 0).sort((a, b) => b.t.chg - a.t.chg).slice(0, 15);
  const gainKeys = new Set(gainers.map(r => r.k));
  const losers = rows.filter(r => r.t.chg < 0 && !gainKeys.has(r.k)).sort((a, b) => a.t.chg - b.t.chg).slice(0, 15);
  exploreBody.replaceChildren(
    ...(anyStale ? [h('div', { class: 'ex-banner', role: 'status' },
      h('span', { class: 'wstale-t' }, st.lang === 'id' ? 'Sebagian harga basi/gagal dimuat' : 'Some prices are stale or failed to load'),
      h('button', { class: 'wretry', 'aria-label': 'Retry prices', onClick: () => void renderExplore() }, 'Retry'))] : []),
    mk('Top gainers 24h', gainers),
    mk('Top losers 24h', losers),
  );
}

function renderJournalPage(): void {
  let notes = loadJournal();
  const ta = h('textarea', { class: 'txt-in journal-in', rows: '3', placeholder: 'Write a trade note…' }) as HTMLTextAreaElement;
  journalBody.replaceChildren(h('div', { class: 'empty' }, 'Local notes on this device. No account or public feed.'), ta, h('button', { class: 'btn pri', onClick: () => {
    const text = ta.value.trim(); if (!text) return;
    notes.unshift({ t: Date.now(), sym: keyOf(market), text });
    try { localStorage.setItem('apo.journal.v1', JSON.stringify(notes.slice(0, 200))); } catch { /* penuh */ }
    renderJournalPage();
  } }, 'Add note'),
  ...(notes.length ? notes.map(n => h('div', { class: 'row' }, h('div', { class: 'row-main' }, h('b', null, n.sym), h('small', null, new Date(n.t).toLocaleString(dateLocale())), h('div', null, n.text)))) : [h('div', { class: 'empty' }, 'No journal notes yet.')]));
}

function showPage(p: 'chart' | 'watch' | 'menu' | 'explore' | 'journal'): void {
  const lap = layoutMode() === 'laptop';
  if (lap && p === 'watch') {
    setRp(true); // laptop: watchlist = panel kanan, bukan halaman
    return;
  }
  page = p;
  document.documentElement.setAttribute('data-page', p);
  pgChart.classList.toggle('on', lap || p === 'chart'); // laptop: chart selalu tampil, Menu = dialog di atasnya
  if (!lap) pgWatch.classList.toggle('on', p === 'watch'); // laptop: kelas .on pgWatch diatur lt.sync() lewat st.rp
  pgMenu.classList.toggle('on', p === 'menu');
  pgExplore.classList.toggle('on', !lap && p === 'explore');
  pgJournal.classList.toggle('on', !lap && p === 'journal');
  nav.querySelectorAll('.nav').forEach(b => b.classList.toggle('on', b.getAttribute('data-p') === p));
  if (p !== 'watch' && !lap) watchPage.setEdit(false);
  if (p === 'watch') {
    watchPage.render();
    void refreshTickers();
  }
  if (p === 'menu') renderSettings();
  if (p === 'explore') void renderExplore();
  if (p === 'journal') renderJournalPage();
  lt.sync();
  scheduleTickers();
}

/** Tombol rail kanan: buka tab itu, atau tutup panel bila tab yang sama sudah terbuka. */
function setPanel(tab: typeof st.rpTab): void {
  if (tab === 'paper') return openPaper();
  if (tab === 'support') return openSupport();
  if (tab === 'script') return openScript();
  if (tab === 'backtest') return openBacktest();
  if (tab === 'notify') return openNotify();
  const same = st.rp && st.rpTab === tab;
  st.rpTab = tab;
  setRp(!same);
}

/** Object Tree di HP = sheet. */
let compare: Compare | null = null;
function showCompare(): void {
  compare ??= new Compare({
    view,
    host: chartEl.parentElement!,
    shown: () => replay.slice(feed.candles),
    tf: () => tf,
    scale: () => st.scale,
    setScale,
  });
  openSearch({ markets, mode: 'chart', title: 'Compare with', inWatch: () => false, keyOfMarket: keyOf, onPick: m => compare!.add(m), ...searchPrices });
}

function showAlerts(): void {
  openAlerts(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close);
}

function showMulti(): void {
  openMulti({
    theme: resolveTheme(st.theme),
    candle: st.candle,
    localTime: st.tz === 'local',
    start: { key: keyOf(market), tf: tf.id },
    resolve: resolveMarket,
    keyOf,
    pickSymbol: onPick => openSearch({ markets, mode: 'chart', inWatch: () => false, keyOfMarket: keyOf, onPick, ...searchPrices }),
    favTf: () => st.favTf,
    onFavTf: id => { st.favTf = st.favTf.includes(id) ? st.favTf.filter(x => x !== id) : [...st.favTf, id]; save(); renderStrip(); },
  });
}

function showTechnicals(): void {
  openTechnicals(() => feed.candles, () => `${market.ex.toUpperCase()}:${market.id} · ${tf.id}`);
}

function openTree(): void {
  const t = new ObjTree({
    ...treeCtx,
    editInd: () => {
      sh.close();
      openIndicators();
    },
    picked: id => {
      sh.close();
      if (draw.tray.classList.contains('hide')) { toggleDraw(); draw.select(id); }
    },
  });
  t.el.classList.remove('hide');
  t.render();
  const sh = openSheet('Object tree', t.el, { tall: true });
}

/** Buka/tutup panel kanan laptop (tabel watchlist; tombol di rail kanan, lebar = st.rpw lewat splitter). */
function setRp(on: boolean): void {
  st.rp = on;
  save();
  if (on) {
    watchPage.render();
    void refreshTickers();
  } else watchPage.setEdit(false);
  lt.sync();
  scheduleTickers();
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

/**
 * Pilih tata letak dari UI. Mode Laptop di layar sempit (<900px fisik) tidak
 * langsung diterapkan: viewport virtual 1280px membuat teks ±3px dan pemakai
 * terjebak (audit fitur KRITIS 4). Peringatkan dulu dalam UI HP yang terbaca;
 * yang tetap memilih dapat pil jalan pulang persisten (laptopWarn).
 */
function chooseLayout(v: 'auto' | 'phone' | 'laptop', after: () => void): void {
  const apply = (): void => { st.layout = v; save(); setLayoutPref(v); };
  if (v !== 'laptop' || physicalWidth() >= 900 || layoutMode() === 'laptop') { apply(); after(); return; }
  const id = st.lang === 'id';
  const body = h('div', { class: 'txt laptop-warn' },
    h('p', { class: 'cf-msg' }, id
      ? 'Mode Laptop di HP menampilkan tampilan selebar 1280px yang diperkecil ke layar HP, jadi tulisan dan tombol jadi sangat kecil dan sulit diketuk. Mode HP jauh lebih nyaman di layar ini.'
      : 'Laptop mode on a phone shrinks a 1280px-wide layout onto the phone screen, making text and buttons very small and hard to tap. Phone mode is much more comfortable here.'),
    h('div', { class: 'txt-btns' },
      h('button', { class: 'btn pri', onClick: () => { sh.close(); after(); } }, id ? 'Batal, tetap mode HP' : 'Cancel, stay in Phone mode'),
      h('button', { class: 'btn', onClick: () => { sh.close(); while (closeTopSheet()) { /* sheet asal (Lainnya/Layout) jangan ikut menutupi UI laptop mungil */ } apply(); after(); } }, id ? 'Tetap pakai Laptop' : 'Use Laptop anyway')));
  const sh = openSheet(id ? 'Mode Laptop di HP?' : 'Laptop mode on a phone?', body);
}
window.addEventListener('resize', () => {
  laptopWarn.classList.toggle('hide', !(layoutMode() === 'laptop' && physicalWidth() < 900));
});

/** Ganti tata letak: pasang/lepas UI laptop, selaraskan toolbar gambar, legend dan halaman. */
function applyLayoutMode(m: LayoutMode): void {
  const lap = m === 'laptop';
  if (!laptopWarn.isConnected) document.body.append(laptopWarn);
  laptopWarn.classList.toggle('hide', !(lap && physicalWidth() < 900));
  draw.alwaysOn = lap;
  view.setAxisMin(lap ? 70 : 0); // lantai sumbu laptop 68-72 spec Pravex; HP otomatis 60
  if (lap) {
    if (page === 'watch') page = 'chart'; // halaman Watchlist HP tidak ada di laptop (panel kanan)
    watchPage.setTable(true); // F6: panel kanan = tabel Simbol | Terakhir | Perub%
    lt.mount(pgChart, chartWrap, app);
  } else {
    lt.unmount();
    watchPage.setTable(false);
    // di HP tidak ada tombol kunci/sembunyikan: kembalikan; tray tertutup berarti tidak ada alat aktif
    draw.setLock(false);
    draw.setHide(false);
    /* Rail selalu tampil di HP portrait seperti acuan (spec
       ui-spec-hp-acuan.md: rail x79-87% y14-72% saat chart diam):
       terbuka sejak awal / saat kembali dari laptop, di kolom sebelum
       sumbu harga. Pensil + Back tetap bisa menutupnya (escape buat pan
       bebas); landscape >600px tray horizontal tidak dipaksa terbuka. */
    if (window.innerWidth <= 600 && draw.tray.classList.contains('hide')) toggleDraw();
    else if (draw.tray.classList.contains('hide')) draw.reset();
  }
  applyLegend();
  showPage(page);
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

function zoomRow(): HTMLElement {
  return h(
    'div',
    { class: 'set-row' },
    h('span', null, 'Zoom'),
    h(
      'div',
      { class: 'seg' },
      h('button', { 'aria-label': 'Zoom out', onClick: () => zoom.step(-1) }, '−'),
      h('button', { class: 'zoom-val', 'aria-label': 'Reset zoom', onClick: () => zoom.set(100) }, zoom.value + '%'),
      h('button', { 'aria-label': 'Zoom in', onClick: () => zoom.step(1) }, '+'),
    ),
  );
}

function seg<T extends string>(label: string, opts: Array<[T, string]>, cur: T, on: (v: T) => void): HTMLElement {
  return h(
    'div',
    { class: 'set-row' },
    h('span', null, label),
    h('div', { class: 'seg' }, ...opts.map(([v, t]) => h('button', { class: v === cur ? 'on' : '', onClick: () => on(v) }, t))),
  );
}

/** Teks lisensi pihak ketiga yang ikut di APK (assets/www/licenses/). */
async function openLicenses(): Promise<void> {
  const files: Array<[string, string]> = [
    ['TradingView Lightweight Charts (Apache-2.0)', 'licenses/lightweight-charts-LICENSE.txt'],
    ['Lucide icons (ISC)', 'licenses/lucide-LICENSE.txt'],
    ['mp4-muxer (MIT)', 'licenses/mp4-muxer-LICENSE.txt'],
  ];
  const body = h('div', { class: 'settings' }, h('div', { class: 'hint' }, 'Loading…'));
  openSheet('Third-party licenses', body, { tall: true });
  const parts: HTMLElement[] = [];
  for (const [name, url] of files) {
    let text = '';
    try {
      const r = await fetch(url);
      text = r.ok ? await r.text() : '';
    } catch { /* abaikan */ }
    parts.push(h('h4', null, name), h('pre', { class: 'lic-txt' }, text || 'License text is included in the app package under licenses/.'));
  }
  body.replaceChildren(...parts);
}

function renderSettings(): void {
  settingsBody.replaceChildren(
    seg<'ref' | 'dark' | 'light' | 'system'>('Theme', [['ref', 'Reference'], ['dark', 'Dark'], ['light', 'Light'], ['system', 'System']], st.theme, v => {
      st.theme = v;
      save();
      applyTheme(resolveTheme(v));
      view.setTheme(resolveTheme(v));
      renderSettings();
    }),
    h('div', { class: 'set-row' }, h('span', null, 'Accent'),
      h('div', { class: 'pal' }, ...['#2962FF', '#089981', '#F23645', '#FF9800', '#9C27B0', '#E91E63'].map(c => h('button', {
        class: 'pal-b' + (st.accent === c ? ' on' : ''), style: { background: c }, 'aria-label': `Accent ${c}`,
        onClick: () => { st.accent = c; save(); applyTheme(resolveTheme(st.theme)); renderSettings(); },
      })))),
    h('button', { class: 'set-row more-row', onClick: () => openTimezone() },
      h('span', { class: 'more-l' }, ico('menu', 18), h('span', null, 'Timezone')),
      h('span', { class: 'set-val' }, TZ_CITIES.find(([tz]) => tz === st.tzName)?.[1] || (st.tz === 'utc' ? 'UTC' : 'Device (local)'))),
    h('button', { class: 'set-row more-row', onClick: () => openShortcuts() },
      h('span', { class: 'more-l' }, ico('help', 18), h('span', null, 'Keyboard shortcuts'))),
    seg<'auto' | 'phone' | 'laptop'>('Layout', [['auto', 'Auto'], ['phone', 'Phone'], ['laptop', 'Laptop']], st.layout, v => chooseLayout(v, renderSettings)),
    ...(droid && droid.setLandscape
      ? [
          seg<'auto' | 'land'>('Orientation', [['auto', 'Auto'], ['land', 'Landscape']], st.landscape ? 'land' : 'auto', v => {
            st.landscape = v === 'land';
            save();
            applyOrient();
            renderSettings();
          }),
        ]
      : []),
    zoomRow(),
    seg<'on' | 'off'>('Volume', [['on', 'On'], ['off', 'Off']], st.vol ? 'on' : 'off', v => {
      st.vol = v === 'on';
      save();
      view.setVolume(st.vol);
      renderSettings();
    }),
    seg<'on' | 'off'>('Grid lines', [['on', 'On'], ['off', 'Off']], st.grid ? 'on' : 'off', v => {
      st.grid = v === 'on';
      save();
      view.setGrid(st.grid);
      renderSettings();
    }),
    seg<'on' | 'off'>('Bar countdown', [['on', 'On'], ['off', 'Off']], st.cd ? 'on' : 'off', v => {
      st.cd = v === 'on';
      save();
      view.setCountdown(st.cd);
      renderSettings();
    }),
    seg<'en' | 'id'>('Language', [['en', 'English'], ['id', 'Indonesia']], st.lang, v => {
      if (v === st.lang) return;
      st.lang = st.numfmt = v; // format angka ikut bahasa, masih bisa diubah sendiri
      save();
      location.reload();
    }),
    seg<'en' | 'id'>('Number format', [['en', '1,234.56'], ['id', '1.234,56']], st.numfmt, v => {
      st.numfmt = v;
      save();
      setNumFmt(v);
      view.setNumFmt();
      updateHeader();
      renderSettings();
    }),
    h(
      'div',
      { class: 'about' },
      h('div', { class: 'about-logo', html: '<svg viewBox="0 0 108 108" width="54" height="54" aria-hidden="true"><rect width="108" height="108" rx="24" fill="#131722"/><path fill="#D1D4DC" d="M29 80 L50 28 L57 28 L39 80 Z"/><path fill="#D1D4DC" d="M79 80 L58 28 L51 28 L69 80 Z"/><path fill="#2962FF" d="M41 65 L67 65 L67 70 L41 70 Z"/><path fill="#089981" d="M53 42 L55 42 L55 72 L53 72 Z"/><path fill="#089981" d="M49 48 L59 48 L59 66 L49 66 Z"/></svg>' }),
      h('b', null, `Apotheosis ${VERSION}`),
      h('p', null, 'Technical-analysis charts for Binance, Bybit, Bitget and OKX (spot and perpetual). Market data comes from the public APIs of those exchanges. No account, no API key, no trading.'),
      h('p', null, 'Charts powered by TradingView Lightweight Charts™ (Apache-2.0), © TradingView, Inc. Apotheosis is an independent app and is not affiliated with TradingView, Binance, Bybit, Bitget or OKX.'),
      h('p', { class: 'small' }, 'Icons: Lucide (ISC license), lucide.dev. Video recording: mp4-muxer (MIT license).'),
      h('button', { class: 'btn', onClick: () => void openLicenses() }, 'Third-party licenses'),
      h('p', { class: 'small' }, 'Not financial advice. Market data may be delayed or incomplete.'),
    ),
  );
}

/* --------------------------- indikator --------------------------- */

const LEGACY_IND: Array<{ key: IndKey | 'vol'; name: string; desc: string; group: string }> = [
  { key: 'vol', name: 'Volume', desc: 'Volume bars under the price chart', group: 'Volume' },
  { key: 'ema', name: 'EMA', desc: 'Exponential moving average', group: 'Trend' },
  { key: 'sma', name: 'SMA (Moving Average)', desc: 'Simple moving average of close', group: 'Trend' },
  { key: 'bb', name: 'Bollinger Bands', desc: 'SMA with deviation bands', group: 'Volatility' },
  { key: 'vwap', name: 'VWAP', desc: 'Volume weighted average price, resets daily (UTC)', group: 'Volume' },
  { key: 'rsi', name: 'RSI', desc: 'Relative strength index', group: 'Momentum' },
  { key: 'stoch', name: 'Stochastic', desc: 'Stochastic oscillator %K and %D', group: 'Momentum' },
  { key: 'macd', name: 'MACD', desc: 'Moving average convergence divergence', group: 'Momentum' },
  { key: 'atr', name: 'ATR (Average True Range)', desc: 'Average true range, Wilder smoothing', group: 'Volatility' },
];
const indName = (k: IndKey): string => LEGACY_IND.find(d => d.key === k)?.name || metaOf(k)?.name || k;
const applyInd = (patch: Partial<IndCfg>): void => {
  // Menyalakan indikator yang sedang di-hide/dibatasi TF harus membuatnya benar-benar terlihat.
  for (const [k, v] of Object.entries(patch)) {
    if (v === true && st.ind.hide?.[k as IndKey]) { const hide = { ...st.ind.hide }; delete hide[k as IndKey]; patch = { ...patch, hide }; }
    if (v === true && st.ind.vis?.[k as IndKey]) { const vis = { ...st.ind.vis }; delete vis[k as IndKey]; patch = { ...patch, vis }; }
  }
  st.ind = { ...st.ind, ...patch };
  save();
  view.setIndicators(st.ind);
  applyLegend();
};

interface IndTemplate { name: string; ind: IndCfg; vol: boolean }
const indTemplates = (): IndTemplate[] => cacheGet<IndTemplate[]>('apo.indtpl.v1') || [];
function openIndTemplates(): void {
  const body = h('div', { class: 'settings' });
  let sh: { close: () => void } | null = null;
  const render = (): void => {
    const tpls = indTemplates();
    body.replaceChildren(
      h('button', { class: 'set-row more-row', onClick: () => {
        const name = `Template ${tpls.length + 1}`;
        cacheSet('apo.indtpl.v1', [...tpls, { name, ind: JSON.parse(JSON.stringify(st.ind)) as IndCfg, vol: st.vol }]);
        toast(`Saved indicator template: ${name}`);
        render();
      } }, h('span', { class: 'more-l' }, ico('plus', 18), h('span', null, 'Save current indicators as template'))),
      ...(tpls.length ? tpls.map((t, i) => h('div', { class: 'set-row more-row' },
        h('button', { class: 'more-l grow', onClick: () => {
          st.ind = JSON.parse(JSON.stringify(t.ind)) as IndCfg;
          st.vol = t.vol;
          save(); view.setVolume(st.vol); view.setIndicators(st.ind); applyLegend();
          toast(`Applied template: ${t.name}`);
          sh?.close();
        } }, ico('grid', 18), h('span', null, t.name)),
        h('button', { class: 'del', 'aria-label': `Delete template ${t.name}`, onClick: () => { cacheSet('apo.indtpl.v1', tpls.filter((_, j) => j !== i)); render(); } }, ico('trash', 16)),
      )) : [h('div', { class: 'empty' }, 'No indicator templates yet.')]),
    );
  };
  render();
  sh = openSheet('Indicator templates', body, { tall: true });
}

/** Dialog Indikator dua kolom ala Pravex: kategori kiri, cari + daftar kanan; klik = tambah, dialog tetap terbuka. */
function openIndicators(): void {
  const body = h('div', { class: 'ind2' });
  const favs = new Set<string>(cacheGet<string[]>('apo.indfav.v1') || []);
  const defs = [
    ...LEGACY_IND.map(d => ({ ...d, keys: `${d.name} ${d.desc}`.toLowerCase() })),
    ...IND_META.map(m => ({ key: m.key as IndKey | 'vol', name: m.name, desc: m.desc, group: m.group as string, keys: `${m.name} ${m.desc} ${m.key}`.toLowerCase() })),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const cats = ['Favorites', 'All', 'Trend', 'Momentum', 'Volatility', 'Volume'];
  let cat = 'All';
  let query = '';
  const isOn = (k: IndKey | 'vol'): boolean => (k === 'vol' ? st.vol : !!st.ind[k]);
  const list = h('div', { class: 'ind2-list' });
  const nav = h('div', { class: 'ind2-nav' });
  const renderNav = (): void => nav.replaceChildren(
    h('div', { class: 'ind2-cat-h' }, 'Built-ins'),
    ...cats.map(c => h('button', { class: 'ind2-cat' + (cat === c ? ' on' : ''), 'data-cat': c, onClick: () => { cat = c; renderNav(); render(); } }, c)),
    h('button', { class: 'ind2-cat', onClick: () => openIndTemplates() }, 'Templates'),
  );
  function render(): void {
    const q = query.trim().toLowerCase();
    const shown = defs.filter(d =>
      (cat === 'All' || (cat === 'Favorites' ? favs.has(d.key) : d.group === cat)) &&
      (!q || q.split(/\s+/).every(t => d.keys.includes(t))));
    list.replaceChildren(...(shown.length ? shown.map(d => {
      const on = isOn(d.key);
      return h('div', { class: 'ind2-row' + (on ? ' on' : ''), 'data-ind': d.key },
        h('button', {
          class: 'ind-fav' + (favs.has(d.key) ? ' on' : ''), 'aria-label': `Favorite ${d.name}`, 'aria-pressed': String(favs.has(d.key)),
          onClick: (e: Event) => { e.stopPropagation(); favs.has(d.key) ? favs.delete(d.key) : favs.add(d.key); cacheSet('apo.indfav.v1', [...favs]); render(); },
        }, ico('star', 16)),
        // Tap baris = toggle (audit fitur #10): aktif -> mati (toast + Undo
        // untuk indikator biasa), mati -> nyala. Pengaturan tetap lewat
        // tombol gerigi di baris yang sama, bukan tap baris.
        h('button', { class: 'ind2-main', 'aria-label': d.name, 'aria-pressed': String(on), onClick: () => {
          if (on) {
            if (d.key === 'vol') { st.vol = false; save(); view.setVolume(false); toast('Removed Volume'); }
            else removeIndUndo(d.key);
          } else if (d.key === 'vol') { st.vol = true; save(); view.setVolume(true); toast(`Added to chart: ${d.name}`); }
          else { applyInd({ [d.key]: true } as Partial<IndCfg>); toast(`Added to chart: ${d.name}`); }
          render();
        } }, h('b', null, d.name), h('small', null, d.desc)),
        on ? h('span', { class: 'ind-on-badge' }, 'Active') : null,
        on && d.key !== 'vol' ? h('button', { class: 'ind2-gear', 'aria-label': `Settings ${d.name}`, onClick: () => openIndSettings(d.key as IndKey) }, ico('gear', 16)) : h('span', { class: 'ind2-gear' }),
        on ? h('button', { class: 'ind2-gear', 'aria-label': `Remove ${d.name}`, onClick: () => {
          if (d.key === 'vol') { st.vol = false; save(); view.setVolume(false); }
          else removeIndUndo(d.key);
          render();
        } }, ico('close', 15)) : h('span', { class: 'ind2-gear' }),
      );
    }) : [h('div', { class: 'empty' }, 'No indicators found.')]));
  }
  const input = h('input', {
    class: 'search-in', type: 'text', placeholder: 'Search indicators', 'aria-label': 'Search indicators',
    autocomplete: 'off', spellcheck: 'false',
    onInput: (e: Event) => { query = (e.target as HTMLInputElement).value; render(); },
  }) as HTMLInputElement;
  body.append(nav, h('div', { class: 'ind2-right' }, h('div', { class: 'search-box ind-search' }, ico('search', 18), input), list));
  renderNav();
  render();
  openSheet('Indicators, metrics, and strategies', body, { tall: true, wide: true });
  input.focus();
}

/** Pengaturan satu indikator: Input/Style/Visibility, live-preview, Defaults/Cancel/Ok, tab terakhir diingat. */
function openIndSettings(key: IndKey): void {
  const before = JSON.parse(JSON.stringify(st.ind)) as IndCfg;
  let ok = false;
  const body = h('div', { class: 'settings ind-set' });
  let tab = (cacheGet<string>('apo.indtab.v1') as 'input' | 'style' | 'vis') || 'input';
  if (!['input', 'style', 'vis'].includes(tab)) tab = 'input';
  const meta = metaOf(key);
  const apply = (patch: Partial<IndCfg>, rerender = true): void => { applyInd(patch); if (rerender) render(); };
  const field = (label: string, value: string, patch: (n: number[]) => Partial<IndCfg>, decimal = false) =>
    h('div', { class: 'set-row ind-param' }, h('span', null, label), h('input', {
      class: 'num', type: 'text', inputmode: 'decimal', 'aria-label': label, value,
      onChange: (e: Event) => {
        const raw = (e.target as HTMLInputElement).value;
        if (decimal) {
          const n = parseFloat(raw.replace(',', '.'));
          if (isFinite(n)) apply(patch([n]), false);
          return;
        }
        const n = raw.split(/\D+/).map(Number).filter(x => x >= 1 && x <= 1000);
        if (n.length) apply(patch(n), false);
      },
    }));
  const info = (label: string, value: string) => h('div', { class: 'set-row ind-param' }, h('span', null, label), h('span', null, value));
  const pickRow = (label: string, value: string, opts: Array<[string, string]>, patch: (v: string) => Partial<IndCfg>) => {
    const s = h('select', { class: 'cs-in', 'aria-label': label }, ...opts.map(([v, t]) => h('option', { value: v }, t))) as HTMLSelectElement;
    s.value = value;
    s.onchange = () => apply(patch(s.value));
    return h('div', { class: 'set-row ind-param' }, h('span', null, label), s);
  };
  const toggleRow = (label: string, on: boolean, patch: (v: boolean) => Partial<IndCfg>) =>
    seg(label, [['on', 'On'], ['off', 'Off']] as Array<[string, string]>, on ? 'on' : 'off', v => apply(patch(v === 'on')));
  const inputs = (): HTMLElement[] => {
    const g = st.ind;
    if (meta) {
      const cur = paramsOf(meta, g.p?.[key]);
      return meta.params.map(([label, , , , dec], i) =>
        field(label, String(cur[i]), n => ({ p: { ...st.ind.p, [key]: paramsOf(meta, st.ind.p?.[key]).map((v, j) => (j === i ? n[0] : v)) } }), !!dec));
    }
    switch (key) {
      case 'ema': return [field('EMA lengths', g.emaLens.join(', '), n => ({ emaLens: n.slice(0, 5) })), info('Source', 'Close price')];
      case 'sma': return [field('SMA lengths', g.smaLens.join(', '), n => ({ smaLens: n.slice(0, 5) })), info('Source', 'Close price')];
      case 'bb': return [field('BB length', String(g.bbLen), n => ({ bbLen: n[0] })), info('Basis MA type', 'SMA'), info('Source', 'Close price'), field('BB deviation', String(g.bbMult), n => ({ bbMult: n[0] }), true)];
      case 'vwap': return [info('Anchor', 'Daily (UTC)'), info('Source', 'Typical price')];
      case 'rsi': return [
        field('RSI length', String(g.rsiLen), n => ({ rsiLen: n[0] })),
        pickRow('Source', g.rsiSrc || 'close', [['close', 'Close'], ['open', 'Open'], ['high', 'High'], ['low', 'Low'], ['hl2', 'HL2'], ['hlc3', 'HLC3'], ['ohlc4', 'OHLC4']], v => ({ rsiSrc: v })),
        pickRow('Smoothing MA type', g.rsiMaType || 'SMA', [['SMA', 'SMA'], ['EMA', 'EMA'], ['RMA', 'RMA'], ['WMA', 'WMA']], v => ({ rsiMaType: v })),
        field('Smoothing length', String(g.rsiMaLen ?? 14), n => ({ rsiMaLen: n[0] })),
        field('BB stddev', String(g.rsiBbMult ?? 2), n => ({ rsiBbMult: n[0] }), true),
        info('Bands', '70 / 50 / 30'),
      ];
      case 'stoch': return [field('%K length', String(g.k), n => ({ k: n[0] })), field('%K smoothing', String(g.smooth), n => ({ smooth: n[0] })), field('%D smoothing', String(g.d), n => ({ d: n[0] }))];
      case 'macd': return [field('MACD fast length', String(g.macdFast), n => ({ macdFast: n[0] })), field('MACD slow length', String(g.macdSlow), n => ({ macdSlow: n[0] })), field('MACD signal length', String(g.macdSignal), n => ({ macdSignal: n[0] })), info('Source', 'Close price')];
      case 'atr': return [field('ATR length', String(g.atrLen), n => ({ atrLen: n[0] })), info('Smoothing', 'Wilder')];
      default: return [];
    }
  };
  const COLORS = ['#FFFFFF', '#DBDBDB', '#B8B8B8', '#808080', '#4A4A4A', '#000000', '#F23645', '#FF9800', '#FFEB3B', '#089981', '#00BCD4', '#2962FF', '#673AB7', '#9C27B0', '#E91E63', '#42A5F5', '#26A69A', '#B388FF', '#FF6D00', '#D1D4DC'];
  const styleTab = (): HTMLElement[] => {
    const hex = h('input', { class: 'num', type: 'text', placeholder: '#RRGGBB', 'aria-label': 'Custom color hex',
      onChange: (e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) apply({ col: { ...st.ind.col, [key]: v.toUpperCase() } }); } });
    return [
      h('div', { class: 'set-row ind-param' }, h('span', null, 'Color'),
        h('div', { class: 'pal' }, ...COLORS.map(c => h('button', {
          class: 'pal-b' + (st.ind.col?.[key] === c ? ' on' : ''), style: { background: c }, 'aria-label': `Color ${c}`,
          onClick: () => apply({ col: { ...st.ind.col, [key]: c } }),
        })))),
      h('div', { class: 'set-row ind-param' }, h('span', null, 'Add own color'), hex),
      seg('Line width', [['1', '1px'], ['2', '2px'], ['3', '3px'], ['4', '4px']] as Array<[string, string]>, String(st.ind.wid?.[key] ?? 1), v => apply({ wid: { ...st.ind.wid, [key]: Number(v) } })),
      h('div', { class: 'set-row ind-param' }, h('span', null, 'Pin to scale'),
        h('div', { class: 'seg' }, ...([['on', 'On'], ['off', 'Off']] as Array<[string, string]>).map(([v, t]) =>
          h('button', { class: (!!st.ind.pin?.[key] ? 'on' : 'off') === v ? 'on' : '', onClick: () => apply({ pin: { ...st.ind.pin, [key]: v === 'on' } }) }, t)))),
      ...(key === 'rsi' ? [
        h('div', { class: 'set-row ind-param' }, h('span', null, 'MA color'),
          h('div', { class: 'pal' }, ...COLORS.map(c => h('button', {
            class: 'pal-b' + ((st.ind.rsiMaCol || '#FFCA28') === c ? ' on' : ''), style: { background: c }, 'aria-label': `MA color ${c}`,
            onClick: () => apply({ rsiMaCol: c }),
          })))),
        toggleRow('Show smoothing MA', st.ind.rsiShowMa !== false, v => ({ rsiShowMa: v })),
        toggleRow('Show BB bands', st.ind.rsiShowBb !== false, v => ({ rsiShowBb: v })),
        toggleRow('Background fill', st.ind.rsiFill !== false, v => ({ rsiFill: v })),
        toggleRow('Bands 70/50/30', st.ind.rsiBands !== false, v => ({ rsiBands: v })),
      ] : []),
    ];
  };
  const VIS_GROUPS: Array<[string, string[]]> = [
    ['Minutes', ['1m', '3m', '5m', '15m', '30m', '45m']],
    ['Hours', ['1h', '2h', '4h', '6h', '12h']],
    ['Days', ['1D', '2D', '3D']],
    ['Weeks', ['1W']],
    ['Months', ['1M']],
  ];
  const visTab = (): HTMLElement[] => {
    const cur = st.ind.vis?.[key];
    const row = (label: string, on: boolean, fn: () => void) =>
      h('button', { class: 'set-row more-row', 'aria-pressed': String(on), onClick: fn },
        h('span', { class: 'more-l' }, h('span', null, label)), h('span', { class: 'chk' }, on ? ico('check', 18) : ''));
    const toggleGroup = (ids: string[]): void => {
      const set = new Set(cur || []);
      const allOn = ids.every(id => set.has(id));
      ids.forEach(id => (allOn ? set.delete(id) : set.add(id)));
      const vis = { ...st.ind.vis };
      if (set.size) vis[key] = [...set]; else delete vis[key];
      apply({ vis });
    };
    return [
      row('All timeframes', !cur?.length, () => { const vis = { ...st.ind.vis }; delete vis[key]; apply({ vis }); }),
      ...VIS_GROUPS.flatMap(([gname, ids]) => [
        h('div', { class: 'cs-head' }, gname),
        row(`All ${gname.toLowerCase()}`, ids.every(id => cur?.includes(id)), () => toggleGroup(ids)),
        ...ids.map(id => row(id, !!cur?.includes(id), () => toggleGroup([id]))),
      ]),
    ];
  };
  let sh: { close: () => void } | null = null;
  function render(): void {
    const tabBtn = (id: typeof tab, label: string) => h('button', { class: 'chip' + (tab === id ? ' on' : ''), 'data-tab': id, onClick: () => { tab = id; cacheSet('apo.indtab.v1', tab); render(); } }, label);
    body.replaceChildren(
      h('div', { class: 'chips ind-cats' }, tabBtn('input', 'Inputs'), tabBtn('style', 'Style'), tabBtn('vis', 'Visibility')),
      ...(tab === 'input' ? inputs() : tab === 'style' ? styleTab() : visTab()),
      h('div', { class: 'cs-foot ind-foot' },
        h('button', { class: 'cs-btn', onClick: () => {
          const col = { ...st.ind.col }; const wid = { ...st.ind.wid }; const vis = { ...st.ind.vis }; const p = { ...st.ind.p };
          const hide = { ...st.ind.hide }; const pin = { ...st.ind.pin };
          delete col[key]; delete wid[key]; delete vis[key]; delete p[key]; delete hide[key]; delete pin[key];
          const legacy: Partial<IndCfg> = key === 'ema' ? { emaLens: [20, 50, 200] } : key === 'sma' ? { smaLens: [20] }
            : key === 'bb' ? { bbLen: 20, bbMult: 2 } : key === 'rsi' ? { rsiLen: 14, rsiSrc: 'close', rsiMaType: 'SMA', rsiMaLen: 14, rsiBbMult: 2, rsiShowMa: true, rsiShowBb: true, rsiBands: true, rsiFill: true, rsiMaCol: undefined }
            : key === 'stoch' ? { k: 14, smooth: 1, d: 3 } : key === 'macd' ? { macdFast: 12, macdSlow: 26, macdSignal: 9 }
            : key === 'atr' ? { atrLen: 14 } : {};
          apply({ col, wid, vis, p, hide, pin, ...legacy });
        } }, 'Defaults'),
        h('i'),
        h('button', { class: 'cs-btn', onClick: () => sh?.close() }, 'Cancel'),
        h('button', { class: 'cs-btn ok', onClick: () => { ok = true; sh?.close(); } }, 'Ok'),
      ),
    );
  }
  render();
  sh = openSheet(indName(key), body, { tall: true, onClose: () => { if (!ok) { st.ind = before; save(); view.setIndicators(st.ind); applyLegend(); } } });
}

/* --------------------------- layout tersimpan, panel, jump, timezone --------------------------- */

interface SavedLayout { name: string; symbol: string; tf: string; type: ChartType; ind: IndCfg; vol: boolean; prefs: unknown; candle: unknown }
const savedLayouts = (): SavedLayout[] => cacheGet<SavedLayout[]>('apo.layouts.v1') || [];
function openLayouts(): void {
  const body = h('div', { class: 'settings' });
  let sh: { close: () => void } | null = null;
  const snapshot = (name: string): SavedLayout => ({
    name, symbol: keyOf(market), tf: tf.id, type: st.type,
    ind: JSON.parse(JSON.stringify(st.ind)) as IndCfg, vol: st.vol,
    prefs: JSON.parse(JSON.stringify(st.prefs)), candle: JSON.parse(JSON.stringify(st.candle)),
  });
  const render = (): void => {
    const lays = savedLayouts();
    body.replaceChildren(
      h('button', { class: 'set-row more-row', onClick: () => {
        const name = lays.length ? `Layout ${lays.length + 1}` : 'Main';
        cacheSet('apo.layouts.v1', [...lays, snapshot(name)]);
        toast(`Saved layout: ${name}`);
        render();
      } }, h('span', { class: 'more-l' }, ico('plus', 18), h('span', null, 'Save current as layout'))),
      ...(lays.length ? lays.map((l, i) => h('div', { class: 'set-row more-row' },
        h('button', { class: 'more-l grow', onClick: () => {
          st.ind = JSON.parse(JSON.stringify(l.ind)) as IndCfg;
          st.vol = l.vol;
          st.prefs = l.prefs as typeof st.prefs;
          st.candle = l.candle as typeof st.candle;
          save();
          view.setVolume(st.vol); view.setPrefs(st.prefs); view.setCandle(st.candle); view.setIndicators(st.ind);
          setType(l.type);
          openMarket(resolveMarket(l.symbol), l.tf);
          applyLegend();
          toast(`Opened layout: ${l.name}`);
          sh?.close();
        } }, ico('grid', 18), h('span', null, `${l.name} · ${l.symbol} · ${l.tf}`)),
        h('button', { class: 'del', 'aria-label': `Copy layout ${l.name}`, onClick: () => { cacheSet('apo.layouts.v1', [...lays, { ...l, name: l.name + ' copy' }]); render(); } }, ico('copy', 15)),
        h('button', { class: 'del', 'aria-label': `Rename layout ${l.name}`, onClick: () => {
          const name = prompt('Layout name', l.name);
          if (name) { lays[i] = { ...l, name }; cacheSet('apo.layouts.v1', lays); render(); }
        } }, ico('pen', 15)),
        h('button', { class: 'del', 'aria-label': `Delete layout ${l.name}`, onClick: () => { cacheSet('apo.layouts.v1', lays.filter((_, j) => j !== i)); render(); } }, ico('trash', 15)),
      )) : [h('div', { class: 'empty' }, 'No saved layouts yet. Main layout is the current chart.')]),
    );
  };
  render();
  sh = openSheet('Layouts', body, { tall: true });
}

function openJumpTo(): void {
  const body = h('div', { class: 'settings' });
  const dt = h('input', { class: 'txt-in', type: 'datetime-local', 'aria-label': 'Jump to date and time' }) as HTMLInputElement;
  let sh: { close: () => void } | null = null;
  body.replaceChildren(
    h('div', { class: 'set-row' }, h('span', null, 'Date and time'), dt),
    h('button', { class: 'btn pri', onClick: () => {
      const t = dt.value ? new Date(dt.value).getTime() : NaN;
      if (!isFinite(t)) { toast('Pick a valid date'); return; }
      const cs = feed.candles;
      let idx = cs.findIndex(c => c.time >= t);
      if (idx < 0) idx = cs.length - 1;
      view.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, idx - 60), to: idx + 10 });
      sh?.close();
    } }, 'Jump to'),
  );
  sh = openSheet('Jump to', body);
}

const TZ_CITIES: Array<[string, string]> = [
  ['', 'Device (local)'], ['UTC', 'UTC'], ['Asia/Jakarta', 'Jakarta (UTC+7)'], ['Asia/Makassar', 'Makassar (UTC+8)'],
  ['Asia/Jayapura', 'Jayapura (UTC+9)'], ['Asia/Singapore', 'Singapore (UTC+8)'], ['Asia/Tokyo', 'Tokyo (UTC+9)'],
  ['Asia/Shanghai', 'Shanghai (UTC+8)'], ['Asia/Dubai', 'Dubai (UTC+4)'], ['Europe/London', 'London'],
  ['Europe/Berlin', 'Berlin'], ['America/New_York', 'New York'], ['America/Chicago', 'Chicago'],
  ['America/Los_Angeles', 'Los Angeles'], ['Australia/Sydney', 'Sydney'],
];
function openTimezone(): void {
  const body = h('div', { class: 'settings' });
  const list = h('div', { class: 'list' });
  let sh: { close: () => void } | null = null;
  const input = h('input', { class: 'search-in', type: 'text', placeholder: 'Search timezone', 'aria-label': 'Search timezone',
    onInput: () => render() }) as HTMLInputElement;
  const render = (): void => {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren(...TZ_CITIES.filter(([, label]) => !q || label.toLowerCase().includes(q)).map(([tz, label]) =>
      h('button', { class: 'set-row more-row', onClick: () => {
        st.tzName = tz;
        st.tz = tz === 'UTC' ? 'utc' : 'local';
        save();
        (view as any).setTzName?.(tz);
        view.setTz(st.tz);
        lt.sync();
        toast(`Timezone: ${label}`);
        sh?.close();
        if (page === 'menu') renderSettings();
      } }, h('span', { class: 'more-l' }, h('span', null, label)), h('span', { class: 'chk' }, st.tzName === tz ? ico('check', 18) : ''))));
  };
  body.append(h('div', { class: 'search-box' }, ico('search', 18), input), list);
  render();
  sh = openSheet('Timezone', body, { tall: true });
}

function openShortcuts(): void {
  const rows: Array<[string, string]> = [
    ['Alt+T / Alt+H / Alt+V / Alt+F', 'Trend / horizontal / vertical / Fib tool'],
    ['Esc', 'Cancel tool, drawing, or selection'],
    ['Delete', 'Delete selected drawing'],
    ['Ctrl+Z / Ctrl+Y', 'Undo / redo drawing'],
    ['Space + drag', 'Pan chart (laptop)'],
    ['Ctrl + / - / 0', 'Zoom interface'],
    ['Enter', 'Finish path / polyline'],
  ];
  openSheet('Keyboard shortcuts', h('div', { class: 'settings' },
    ...rows.map(([k, v]) => h('div', { class: 'set-row' }, h('b', null, k), h('span', null, v)))), { tall: true });
}

/** Panel paper trading lokal (bukan order bursa). */
function openPaper(): void {
  interface Paper { cash: number; qty: number; entry: number; sym: string; realized: number }
  const load = (): Paper => cacheGet<Paper>('apo.paper.v1') || { cash: 10000, qty: 0, entry: 0, sym: '', realized: 0 };
  const body = h('div', { class: 'settings' });
  const qtyIn = h('input', { class: 'txt-in', type: 'text', inputmode: 'decimal', value: '0.01', 'aria-label': 'Quantity' }) as HTMLInputElement;
  const render = (): void => {
    const p = load();
    const last = feed.candles[feed.candles.length - 1]?.close ?? 0;
    const upnl = p.qty && p.sym === keyOf(market) ? (last - p.entry) * p.qty : 0;
    const saveP = (x: Paper): void => { cacheSet('apo.paper.v1', x); render(); };
    body.replaceChildren(
      h('div', { class: 'hint' }, 'Paper trading simulation — local only, no real orders.'),
      h('div', { class: 'set-row' }, h('span', null, 'Balance'), h('b', null, `${fmtNum(p.cash, 2)} USDT`)),
      h('div', { class: 'set-row' }, h('span', null, 'Position'), h('b', null, p.qty ? `${fmtNum(p.qty, 6)} ${p.sym} @ ${fmtNum(p.entry, view.dec)}` : 'No position')),
      h('div', { class: 'set-row' }, h('span', null, 'Unrealized PnL'), h('b', { class: upnl >= 0 ? 'up' : 'dn' }, `${fmtNum(upnl, 2)} USDT`)),
      h('div', { class: 'set-row' }, h('span', null, 'Realized PnL'), h('b', null, `${fmtNum(p.realized, 2)} USDT`)),
      h('div', { class: 'set-row' }, h('span', null, 'Quantity'), qtyIn),
      h('div', { class: 'seg' },
        ...([1, -1] as const).map(side => h('button', { onClick: () => {
          const q = Number(qtyIn.value.replace(',', '.'));
          if (!(q > 0 && last)) return;
          if (p.qty && p.sym !== keyOf(market)) { toast(`Flatten ${p.sym} position first`); return; }
          const signed = side * q;
          if (!p.qty || Math.sign(p.qty) === side) {
            const nq = p.qty + signed;
            saveP({ ...p, qty: nq, entry: p.qty ? (p.entry * Math.abs(p.qty) + last * q) / Math.abs(nq) : last, sym: keyOf(market) });
          } else {
            const closed = Math.min(Math.abs(p.qty), q);
            const pnl = Math.sign(p.qty) * (last - p.entry) * closed;
            const rest = q - closed;
            saveP({ cash: p.cash + pnl, realized: p.realized + pnl,
              qty: rest > 1e-12 ? side * rest : p.qty + signed,
              entry: rest > 1e-12 ? last : (Math.abs(p.qty + signed) > 1e-12 ? p.entry : 0),
              sym: Math.abs(p.qty + signed) > 1e-12 ? keyOf(market) : '' });
          }
        } }, side === 1 ? 'Buy' : 'Sell')),
        h('button', { disabled: !!(p.qty && p.sym !== keyOf(market)) || undefined, title: p.qty && p.sym !== keyOf(market) ? `Buka ${p.sym} untuk menutup posisi ini` : undefined, onClick: () => { if (p.qty && p.sym === keyOf(market) && last) saveP({ cash: p.cash + upnl, qty: 0, entry: 0, sym: '', realized: p.realized + upnl }); } }, 'Flatten'),
      ),
      h('button', { class: 'btn', onClick: () => saveP({ cash: 10000, qty: 0, entry: 0, sym: '', realized: 0 }) }, 'Reset paper account'),
    );
  };
  render();
  openSheet('Paper trading', body, { tall: true });
}

function openScript(): void {
  const body = h('div', { class: 'settings' });
  const ta = h('textarea', { class: 'txt-in journal-in', rows: '3', 'aria-label': 'Script expression',
    placeholder: 'ema(close, 20) - ema(close, 50)' }) as HTMLTextAreaElement;
  ta.value = st.ind.script || 'ema(close, 20)';
  const out = h('div', { class: 'hint' }, 'Variables: close open high low volume hl2 hlc3 ohlc4. Functions: sma ema wma rsi highest lowest change abs. Example: sma(close, 20)');
  body.replaceChildren(ta, out, h('div', { class: 'seg' },
    h('button', { onClick: () => {
      try {
        const vals = evalScript(ta.value, feed.candles);
        const last = [...vals].reverse().find(v => v !== undefined);
        applyInd({ script: ta.value, scriptOn: true });
        out.textContent = `Applied to chart. Last value: ${last === undefined ? '–' : fmtNum(last, view.dec)}`;
      } catch (e) {
        out.textContent = String((e as Error).message || e);
      }
    } }, 'Apply to chart'),
    h('button', { onClick: () => { applyInd({ scriptOn: false }); out.textContent = 'Script line removed.'; } }, 'Remove'),
  ));
  openSheet('Script editor', body, { tall: true });
}

function openBacktest(): void {
  const body = h('div', { class: 'settings' });
  const out = h('div', { class: 'hint' }, 'Strategy on loaded candles only. Not financial advice.');
  const run = (kind: 'sma' | 'rsi'): void => {
    const cs = feed.candles;
    if (cs.length < 60) { out.textContent = 'Not enough loaded bars (need 60+).'; return; }
    let cash = 10000, qty = 0, entry = 0, trades = 0, wins = 0, peak = 10000, maxDd = 0;
    const closes = cs.map(c => c.close);
    const smaAt = (i: number, n: number): number => closes.slice(i - n + 1, i + 1).reduce((s, x) => s + x, 0) / n;
    for (let i = 50; i < cs.length; i++) {
      let want = qty > 0;
      if (kind === 'sma') want = smaAt(i, 10) > smaAt(i, 30);
      else {
        const seg = closes.slice(i - 14, i + 1);
        let up = 0, dn = 0;
        for (let j = 1; j < seg.length; j++) { const d = seg[j] - seg[j - 1]; if (d > 0) up += d; else dn -= d; }
        const r = dn === 0 ? 100 : 100 - 100 / (1 + up / dn);
        want = qty > 0 ? r < 70 : r < 30;
      }
      if (want && !qty) { qty = cash / cs[i].close; entry = cs[i].close; cash = 0; }
      else if (!want && qty) {
        cash = qty * cs[i].close;
        trades++;
        if (cs[i].close > entry) wins++;
        qty = 0;
      }
      const eq = cash + qty * cs[i].close;
      peak = Math.max(peak, eq);
      maxDd = Math.max(maxDd, peak ? ((peak - eq) / peak) * 100 : 0);
    }
    const eq = cash + qty * cs[cs.length - 1].close;
    out.textContent = `${kind === 'sma' ? 'SMA 10/30 cross' : 'RSI 30/70'} · bars ${cs.length} · final ${fmtNum(eq, 2)} USDT (${fmtPct(((eq - 10000) / 10000) * 100)}) · trades ${trades} · win rate ${trades ? Math.round((wins / trades) * 100) : 0}% · max drawdown ${fmtNum(maxDd, 2)}%`;
  };
  body.replaceChildren(out, h('div', { class: 'seg' },
    h('button', { onClick: () => run('sma') }, 'SMA cross'),
    h('button', { onClick: () => run('rsi') }, 'RSI 30/70'),
  ));
  openSheet('Backtest', body, { tall: true });
}

function openNotify(): void {
  const raw = cacheGet<{ log?: Array<{ time: number; key: string; message: string; condition: string }> }>('apo.alerts.v2');
  const log = raw?.log || [];
  openSheet('Notifications', h('div', { class: 'settings' },
    ...(log.length ? log.slice(0, 50).map(n => h('div', { class: 'row' },
      h('div', { class: 'row-main' }, h('b', null, n.key || 'Alert'), h('small', null, new Date(n.time).toLocaleString(dateLocale())), h('div', null, n.message || n.condition || ''))))
      : [h('div', { class: 'empty' }, 'No notifications yet. Alert log appears here.')])), { tall: true });
}

function openSupport(): void {
  const body = h('div', { class: 'settings' });
  let sh: { close: () => void } | null = null;
  const row = (label: string, icon: string, fn: () => void) =>
    h('button', { class: 'set-row more-row', onClick: () => { sh?.close(); fn(); } }, h('span', { class: 'more-l' }, ico(icon, 18), h('span', null, label)));
  body.replaceChildren(
    row('How to use', 'help', () => showGuide()),
    row('Keyboard shortcuts', 'menu', () => openShortcuts()),
    row('About Apotheosis', 'chart', () => showPage('menu')),
  );
  sh = openSheet('Support', body);
}


/* --------------------------- tombol Back Android --------------------------- */

(window as any).__apoBack = (): boolean => {
  if (zoom.pending) {
    zoom.revert();
    return true;
  }
  if (closeTopSheet()) return true;
  if (closeMulti()) return true;
  if (fs) {
    toggleFs();
    return true;
  }
  if (page === 'chart') {
    if (draw.cancel()) return true;
    if (replay.active) {
      replay.exit();
      return true;
    }
    if (layoutMode() !== 'laptop' && !draw.tray.classList.contains('hide')) {
      toggleDraw();
      return true;
    }
  }
  if (watchOn() && watchPage.editing) {
    watchPage.setEdit(false);
    return true;
  }
  if (page !== 'chart') {
    showPage('chart');
    return true;
  }
  return false;
};

/* --------------------------- mulai --------------------------- */

view.setMarket(market, tf);
renderStrip();
updateHeader();
uiReady = true;
applyLayoutMode(layoutMode());
showPage('chart');
if (stateNotice) toast(stateNotice, 6000);
bootFallback = { orig: market, queue: (['okx', 'bitget', 'bybit'] as ExId[]).filter(e => e !== market.ex).slice(0, 2), timer: 0 };
void feed.open(market, tf);

void markets
  .load(ex => toast(st.lang === 'id'
    ? `Daftar simbol ${EX_LABEL[ex]} belum bisa dimuat. Chart tetap bisa dipakai; cek koneksi lalu buka lagi pencarian simbol.`
    : `${EX_LABEL[ex]} symbol list could not be loaded. The chart still works; check your connection and reopen symbol search.`, 6000))
  .then(() => {
    const real = markets.byKey.get(keyOf(market));
    if (real && real.tick !== market.tick) {
      market = real;
      view.setMarket(real, tf);
      view.refresh(replay.slice(feed.candles));
      updateHeader();
    }
    if (watchOn()) watchPage.render();
  })
  .catch(() => toast(st.lang === 'id'
    ? 'Daftar simbol gagal dimuat. Chart tetap bisa dipakai; cek koneksi lalu buka lagi pencarian simbol.'
    : 'Symbol list failed to load. The chart still works; check your connection and reopen symbol search.', 6000));
void refreshTickers();

(window as any).__apo = { zoom, replay, feed, view, st, draw, markets, tickers, watch: watchPage, lt, ranges, openMarket, setTf, setType, showPage, setRp, openIndicators, openIndSettings, openLayouts, openPaper, openScript, openBacktest, version: VERSION, toggleFs, layoutMode, setLayout: (p: 'auto' | 'phone' | 'laptop') => { st.layout = p; save(); setLayoutPref(p); } };
