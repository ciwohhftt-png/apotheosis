import { ChartView, THEMES } from './chart';
import { Compare } from './compare';
import { openAlerts } from './alerts';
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
import { initLayout, layoutMode, setLayoutPref } from './layout';
import type { LayoutMode } from './layout';
import type { FeedStatus } from './feed';
import { activeSyms } from './lists';
import { Markets, TickerStore, catOf } from './market';
import { DEFAULTS, loadState, saveState } from './store';
import type { IndCfg } from './indicators';
import { TFS, tfById } from './tf';
import { keyOf, nameOf, parseKey, EX_NAME } from './types';
import type { ChartType, Market } from './types';
import { chartSettingsBody } from './chartset';
import { composeShot, saveShot, snap4k } from './shot';
import { ObjTree } from './objtree';
import type { TreeCtx } from './objtree';
import { CHART_TYPES, closeTopSheet, ico, openSearch, openSheet, openTfSheet, openTypeSheet, toast } from './ui';
import { autoDecimals, avatar, decimalsOf, fmtNum, h, setNumFmt, clockText } from './util';
import { WatchPage } from './watchui';
import { initI18n } from './i18n';

const VERSION = '0.1.0';
const st = loadState();
if (!tfById(st.tf)) st.tf = DEFAULTS.tf;
if (!parseKey(st.symbol)) st.symbol = DEFAULTS.symbol;
if (!CHART_TYPES.some(t => t.id === st.type)) st.type = 'candles';

setNumFmt(st.numfmt);
initI18n(st.lang);
const save = () => saveState(st);
const markets = new Markets();
const tickers = new TickerStore();
const feed = new Feed();

/* Jembatan opsional ke Android (warna status bar, buka tautan di browser) */
const droid: any = (window as any).ApoAndroid;
function applyTheme(t: ThemeName): void {
  document.documentElement.setAttribute('data-theme', t);
  try {
    if (droid && droid.setBars) droid.setBars(t === 'dark' ? 0xff000000 | 0 : 0xffffffff | 0, t === 'light');
  } catch {
    /* abaikan */
  }
}
applyTheme(st.theme);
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
const fsBtnBtm = h('button', { class: 'tool', 'aria-label': 'Toggle fullscreen', onClick: () => toggleFs() }, ico('full', 25, 2.2));
const strip = h('div', { class: 'wheel strip' });
const tfw = h('div', { class: 'wheel tfw' });
const shareBtm = h('button', { class: 'tool', 'aria-label': 'Download chart', onClick: () => void downloadChart() }, ico('download', 22, 2));
const sep = () => h('span', { class: 'bsep' });
const btmBar = h('div', { class: 'btm' }, strip, tfw, drawBtn, fxBtn, moreBtn, sep(), undoBtn, redoBtn, fsBtnBtm, sep(), shareBtm);
const chartEl = h('div', { class: 'chart' });
const legendEl = h('div', { class: 'legend' });
const msgEl = h('div', { class: 'chart-msg' });
const jumpBtn = h('button', { class: 'jump hide', 'aria-label': 'Go to latest bar', onClick: () => view.scrollToEnd() }, ico('jump', 18));

const scaleBtns = (['auto', 'log', 'pct'] as const).map(s =>
  h('button', { class: 'sc' + (st.scale === s ? ' on' : ''), 'data-s': s, onClick: () => setScale(s) }, s === 'auto' ? 'Auto' : s === 'log' ? 'Log' : '%'),
);
const scaleBar = h('div', { class: 'scales' }, ...scaleBtns);

const chartWrap = h('div', { class: 'chart-wrap' }, chartEl, legendEl, tvHead, msgEl, scaleBar, jumpBtn);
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
  changed: (fetch = true) => {
    renderStrip();
    if (fetch) void refreshTickers();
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

const navBtn = (id: 'chart' | 'watch' | 'menu', label: string, icon: string) =>
  h('button', { class: 'nav' + (id === 'chart' ? ' on' : ''), 'data-p': id, onClick: () => showPage(id) }, ico(icon, 24, 2), h('span', null, label));
const nav = h('nav', { class: 'bottom' }, navBtn('watch', 'Watchlist', 'tvwatch'), navBtn('chart', 'Chart', 'tvchart'), navBtn('menu', 'Menu', 'menu'));

app.append(pgChart, pgWatch, pgMenu, nav);

/* --------------------------- chart --------------------------- */

const view = new ChartView(chartEl, legendEl, {
  theme: st.theme,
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
view.setGrid(st.grid);

const draw = new DrawController(view.drawLayer, view.drawStore, chartEl, view.chart);
draw.setSymbol(st.symbol);
draw.onMagnet = on => {
  st.magnet = on;
  save();
};
draw.setMagnet(!!st.magnet);
chartWrap.append(draw.tray);
draw.tray.classList.add('float');

/* Mode laptop (F5): UI laptop.ts hanya terpasang di DOM saat html[data-layout=laptop]; simpul HP yang dipakai ulang dikembalikan lewat restore(). */
const treeCtx: TreeCtx = {
  draw,
  dec: () => view.dec,
  ind: () => st.ind,
  removeInd: key => {
    st.ind = { ...st.ind, [key]: false };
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
    range: id => void ranges.go(id),
    resetView: () => {
      view.resetView();
      view.setScale(st.scale);
      syncAuto();
    },
    panelWidth: w => {
      st.rpw = w;
      save();
    },
  },
});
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

/* Legend: ketuk panah di baris judul untuk melipat/membuka (mode HP). Di laptop selalu terbuka. */
function applyLegend(): void {
  legendEl.classList.toggle('lg-off', st.lgOff && layoutMode() !== 'laptop');
  lgTg.classList.toggle('off', st.lgOff);
  lgN.textContent = String((st.ind.ema ? 1 : 0) + (st.ind.rsi ? 1 : 0) + (st.ind.stoch ? 1 : 0));
}
applyLegend();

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
    st.dbar = { x: W > 0 ? x / W : 0, y: H > 0 ? y / H : 0 };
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
});

feed.onReset = cs => {
  ranges.cancel();
  replay.exit(false);
  view.setData(cs, true);
  msgEl.textContent = '';
  updateHeader();
};
feed.onRefresh = cs => view.refresh(replay.slice(cs));
feed.onPrepend = (cs, added) => view.prepend(replay.slice(cs), added);
feed.onUpdate = c => {
  if (!replay.active) view.update(c);
  updateHeader();
};
feed.onStatus = (s: FeedStatus, msg?: string) => {
  view.setStatus(s);
  pdot.className = 'pdot ' + s;
  if (s === 'error') msgEl.textContent = msg ? `Connection problem: ${msg}` : 'Connection problem';
  else if (s === 'loading') msgEl.textContent = 'Loading…';
  else msgEl.textContent = '';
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
    const t = THEMES[st.theme];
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
  });
  sheet = openSheet('Pengaturan', body, {
    tall: true,
    onClose: () => {
      if (ok) return;
      Object.assign(st, before);
      apply();
    },
  });
}

function openMore(): void {
  const body = h('div', { class: 'settings' });
  let sh: { close: () => void } | null = null;
  const row = (label: string, icon: string, fn: () => void) =>
    h('button', { class: 'set-row more-row', onClick: () => { sh?.close(); fn(); } }, h('span', { class: 'more-l' }, ico(icon, 18), h('span', null, label)));
  const onOff: Array<['on' | 'off', string]> = [['on', 'On'], ['off', 'Off']];
  const render = (): void =>
    body.replaceChildren(
      row('Chart type', 'candles', () => openTypeSheet(st.type, setType)),
      seg<'auto' | 'log' | 'pct'>('Price scale', [['auto', 'Auto'], ['log', 'Log'], ['pct', '%']], st.scale, v => (setScale(v), render())),
      seg('Volume', onOff, st.vol ? 'on' : 'off', v => {
        st.vol = v === 'on';
        save();
        view.setVolume(st.vol);
        render();
      }),
      seg<'auto' | 'phone' | 'laptop'>('Layout', [['auto', 'Auto'], ['phone', 'Phone'], ['laptop', 'Laptop']], st.layout, v => {
        st.layout = v;
        save();
        setLayoutPref(v);
        render();
      }),
      row('Bar Replay', 'replay', () => replay.toggle()),
      zoomRow(),
      row('Chart Pro', 'chart', () => (window as any).__apoOpenChart?.()),
      row('Technicals', 'chart', () => showTechnicals()),
      row('Multi-chart', 'chart', () => showMulti()),
      row('Price alert', 'chart', () => showAlerts()),
      row('Compare', 'chart', () => showCompare()),
      row('Object tree', 'tree', () => openTree()),
      row('Chart settings', 'gear', () => openChartSettings()),
      row('Screenshot', 'camera', () => void downloadChart()),
      row('Fullscreen', 'full', () => toggleFs()),
      row('How to use', 'help', () => showGuide()),
      row('App settings', 'menu', () => showPage('menu')),
    );
  render();
  sh = openSheet('More', body);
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
    seg<'auto' | 'phone' | 'laptop'>('Layout', [['auto', 'Auto'], ['phone', 'Phone'], ['laptop', 'Laptop']], st.layout, v => {
      st.layout = v;
      save();
      setLayoutPref(v);
      sh.close();
    }),
  );
}

function updateHeader(): void {
  const title = market.type === 'perp' ? `${market.id} Perpetual Contract` : market.quote ? `${market.base} / ${market.quote}` : market.id;
  // .tvname (judul panjang) tampil di HP, .tvshort (BTCUSDT.P) di toolbar laptop: satu tombol, dua tampilan (CSS)
  symBtn.replaceChildren(avatar(market.base || market.id, 18), h('span', { class: 'tvname' }, title), h('span', { class: 'tvshort' }, nameOf(market)));
}

function openMarket(m: Market, nextTf?: string): void {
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
}

function toggleDraw(): void {
  const open = draw.tray.classList.contains('hide');
  draw.tray.classList.toggle('hide', !open);
  drawBtn.classList.toggle('on', open);
  if (!open) draw.reset();
  else placeBar();
}

function pickSymbol(): void {
  openSearch({
    markets,
    mode: 'chart',
    inWatch: k => activeSyms(st).includes(k),
    keyOfMarket: keyOf,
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
let page: 'chart' | 'watch' | 'menu' = 'chart';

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

function showPage(p: 'chart' | 'watch' | 'menu'): void {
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
  nav.querySelectorAll('.nav').forEach(b => b.classList.toggle('on', b.getAttribute('data-p') === p));
  if (p !== 'watch' && !lap) watchPage.setEdit(false);
  if (p === 'watch') {
    watchPage.render();
    void refreshTickers();
  }
  if (p === 'menu') renderSettings();
  lt.sync();
  scheduleTickers();
}

/** Tombol rail kanan: buka tab itu, atau tutup panel bila tab yang sama sudah terbuka. */
function setPanel(tab: 'watch' | 'tree'): void {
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
  openSearch({ markets, mode: 'chart', title: 'Compare with', inWatch: () => false, keyOfMarket: keyOf, onPick: m => compare!.add(m) });
}

function showAlerts(): void {
  openAlerts(keyOf(market), () => feed.candles[feed.candles.length - 1]?.close);
}

function showMulti(): void {
  openMulti({
    theme: st.theme,
    localTime: st.tz === 'local',
    start: { key: keyOf(market), tf: tf.id },
    resolve: resolveMarket,
    keyOf,
    pickSymbol: onPick => openSearch({ markets, mode: 'chart', inWatch: () => false, keyOfMarket: keyOf, onPick }),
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

/** Ganti tata letak: pasang/lepas UI laptop, selaraskan toolbar gambar, legend dan halaman. */
function applyLayoutMode(m: LayoutMode): void {
  const lap = m === 'laptop';
  draw.alwaysOn = lap;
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
    if (draw.tray.classList.contains('hide')) draw.reset();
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

function renderSettings(): void {
  settingsBody.replaceChildren(
    seg<'dark' | 'light'>('Theme', [['dark', 'Dark'], ['light', 'Light']], st.theme, v => {
      st.theme = v;
      save();
      applyTheme(v);
      view.setTheme(v);
      renderSettings();
    }),
    seg<'auto' | 'phone' | 'laptop'>('Layout', [['auto', 'Auto'], ['phone', 'Phone'], ['laptop', 'Laptop']], st.layout, v => {
      st.layout = v;
      save();
      setLayoutPref(st.layout);
      renderSettings();
    }),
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
    seg<'local' | 'utc'>('Time zone', [['local', 'Device'], ['utc', 'UTC']], st.tz, v => {
      st.tz = v;
      save();
      view.setTz(v);
      lt.sync();
      renderSettings();
    }),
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
      h('b', null, `Apotheosis ${VERSION}`),
      h('p', null, 'Technical-analysis charts for Bybit and Bitget (spot and perpetual). Market data comes from the public APIs of both exchanges. No account, no API key, no trading.'),
      h('p', null, 'Charts powered by TradingView Lightweight Charts™ (Apache-2.0), © TradingView, Inc. Apotheosis is an independent app and is not affiliated with TradingView, Bybit or Bitget.'),
      h('p', { class: 'small' }, 'Icons: Lucide (ISC license), lucide.dev.'),
      h('p', { class: 'small' }, 'Not financial advice. Market data may be delayed or incomplete.'),
    ),
  );
}

/* --------------------------- indikator --------------------------- */

function openIndicators(): void {
  const body = h('div', { class: 'settings ind' });
  const onOff: Array<['on' | 'off', string]> = [['on', 'On'], ['off', 'Off']];
  const apply = (patch: Partial<IndCfg>) => {
    st.ind = { ...st.ind, ...patch };
    save();
    view.setIndicators(st.ind);
    applyLegend();
    render();
  };
  const toggle = (label: string, key: 'ema' | 'rsi' | 'stoch') => seg(label, onOff, st.ind[key] ? 'on' : 'off', v => apply({ [key]: v === 'on' }));
  const field = (label: string, value: string, patch: (n: number[]) => Partial<IndCfg>) =>
    h(
      'div',
      { class: 'set-row' },
      h('span', null, label),
      h('input', {
        class: 'num',
        type: 'text',
        inputmode: 'decimal',
        'aria-label': label,
        value,
        onChange: (e: Event) => {
          const n = (e.target as HTMLInputElement).value.split(/\D+/).map(Number).filter(x => x >= 1 && x <= 1000);
          apply(n.length ? patch(n) : {});
        },
      }),
    );
  function render(): void {
    body.replaceChildren(
      seg('Volume', onOff, st.vol ? 'on' : 'off', v => {
        st.vol = v === 'on';
        save();
        view.setVolume(st.vol);
        render();
      }),
      toggle('EMA', 'ema'),
      field('EMA lengths', st.ind.emaLens.join(', '), n => ({ emaLens: n.slice(0, 5) })),
      toggle('RSI', 'rsi'),
      field('RSI length', String(st.ind.rsiLen), n => ({ rsiLen: n[0] })),
      toggle('Stochastic', 'stoch'),
      field('%K length', String(st.ind.k), n => ({ k: n[0] })),
      field('%K smoothing', String(st.ind.smooth), n => ({ smooth: n[0] })),
      field('%D smoothing', String(st.ind.d), n => ({ d: n[0] })),
    );
  }
  render();
  openSheet('Indicators', body);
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
void feed.open(market, tf);

void markets
  .load((ex, e) => toast(`${EX_NAME[ex]} symbol list unavailable: ${String((e as Error)?.message || e).slice(0, 80)}`))
  .then(() => {
    const real = markets.byKey.get(keyOf(market));
    if (real && real.tick !== market.tick) {
      market = real;
      view.setMarket(real, tf);
      view.refresh(replay.slice(feed.candles));
      updateHeader();
    }
    if (watchOn()) watchPage.render();
  });
void refreshTickers();

(window as any).__apo = { zoom, replay, feed, view, st, draw, markets, tickers, watch: watchPage, lt, ranges, openMarket, setTf, setType, showPage, setRp, version: VERSION, toggleFs, layoutMode, setLayout: (p: 'auto' | 'phone' | 'laptop') => { st.layout = p; save(); setLayoutPref(p); } };
