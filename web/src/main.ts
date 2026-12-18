import { ChartView } from './chart';
import type { ThemeName } from './chart';
import { DrawController } from './drawui';
import { EXCHANGES } from './exchanges';
import { Feed } from './feed';
import { initLayout, layoutMode, setLayoutPref } from './layout';
import type { FeedStatus } from './feed';
import { Markets, TickerStore, catOf } from './market';
import { DEFAULTS, loadState, saveState } from './store';
import type { IndCfg } from './indicators';
import { TFS, tfById } from './tf';
import { keyOf, nameOf, parseKey, EX_NAME } from './types';
import type { ChartType, Market } from './types';
import { CHART_TYPES, closeTopSheet, ico, openSearch, openSheet, openTfSheet, openTypeSheet, toast } from './ui';
import { autoDecimals, decimalsOf, fmtCompact, fmtNum, fmtPct, h } from './util';

const VERSION = '0.1.0';
const st = loadState();
if (!tfById(st.tf)) st.tf = DEFAULTS.tf;
if (!parseKey(st.symbol)) st.symbol = DEFAULTS.symbol;
if (!CHART_TYPES.some(t => t.id === st.type)) st.type = 'candles';

const save = () => saveState(st);
const markets = new Markets();
const tickers = new TickerStore();
const feed = new Feed();

/* Jembatan opsional ke Android (warna status bar, buka tautan di browser) */
const droid: any = (window as any).ApoAndroid;
function applyTheme(t: ThemeName): void {
  document.documentElement.setAttribute('data-theme', t);
  try {
    if (droid && droid.setBars) droid.setBars(t === 'dark' ? 0xff131722 | 0 : 0xffffffff | 0, t === 'light');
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
initLayout(st.layout);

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
const priceEl = h('div', { class: 'price' }, '–');
const chgEl = h('div', { class: 'chg' }, '');
const tfBar = h('div', { class: 'tfbar' });
const typeBtn = h('button', { class: 'tool', 'aria-label': 'Chart type', onClick: () => openTypeSheet(st.type, setType) }, ico('candles'));
const drawBtn = h('button', { class: 'tool', 'aria-label': 'Drawing tools', onClick: () => toggleDraw() }, ico('pen'));
const chartEl = h('div', { class: 'chart' });
const legendEl = h('div', { class: 'legend' });
const msgEl = h('div', { class: 'chart-msg' });
const jumpBtn = h('button', { class: 'jump hide', 'aria-label': 'Go to latest bar', onClick: () => view.scrollToEnd() }, ico('jump', 18));

const scaleBtns = (['auto', 'log', 'pct'] as const).map(s =>
  h('button', { class: 'sc' + (st.scale === s ? ' on' : ''), 'data-s': s, onClick: () => setScale(s) }, s === 'auto' ? 'Auto' : s === 'log' ? 'Log' : '%'),
);
const scaleBar = h('div', { class: 'scales' }, ...scaleBtns);

const pgChart = h(
  'section',
  { class: 'page on', id: 'pg-chart' },
  h('header', { class: 'top' }, symBtn, h('div', { class: 'pr' }, priceEl, chgEl)),
  h('div', { class: 'toolbar' }, tfBar, h('button', { class: 'tool fx', 'aria-label': 'Indicators', onClick: () => openIndicators() }, ico('fx')), drawBtn, typeBtn),
  h('div', { class: 'chart-wrap' }, chartEl, legendEl, msgEl, scaleBar, jumpBtn),
);

const watchList = h('div', { class: 'list wl' });
let editMode = false;
const editBtn = h('button', { class: 'tool', 'aria-label': 'Edit watchlist', onClick: () => ((editMode = !editMode), renderWatch()) }, ico('edit'));
const addBtn = h('button', { class: 'tool', 'aria-label': 'Add symbol', onClick: () => addToWatch() }, ico('plus'));
const pgWatch = h(
  'section',
  { class: 'page', id: 'pg-watch' },
  h('header', { class: 'top' }, h('b', { class: 'title' }, 'Watchlist'), h('div', { class: 'grow' }), editBtn, addBtn),
  watchList,
);

const settingsBody = h('div', { class: 'settings' });
const pgMenu = h(
  'section',
  { class: 'page', id: 'pg-menu' },
  h('header', { class: 'top' }, h('b', { class: 'title' }, 'Menu')),
  settingsBody,
);

const navBtn = (id: 'chart' | 'watch' | 'menu', label: string, icon: string) =>
  h('button', { class: 'nav' + (id === 'chart' ? ' on' : ''), 'data-p': id, onClick: () => showPage(id) }, ico(icon, 22), h('span', null, label));
const nav = h('nav', { class: 'bottom' }, navBtn('chart', 'Chart', 'chart'), navBtn('watch', 'Watchlist', 'list'), navBtn('menu', 'Menu', 'gear'));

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
});

const draw = new DrawController(view.drawLayer, view.drawStore, chartEl, view.chart);
draw.setSymbol(st.symbol);
draw.onMagnet = on => {
  st.magnet = on;
  save();
};
draw.setMagnet(!!st.magnet);
pgChart.querySelector('.toolbar')!.after(draw.tray);

/* Tombol Auto padam setelah sumbu harga digeser manual; ketuk lagi untuk kembali otomatis. */
const syncAuto = () => void setTimeout(() => scaleBtns[0].classList.toggle('on', st.scale === 'auto' && view.isAuto()), 50);
chartEl.addEventListener('touchend', syncAuto);
chartEl.addEventListener('pointerup', syncAuto);

feed.onReset = cs => {
  view.setData(cs, true);
  msgEl.textContent = '';
  updateHeader();
};
feed.onRefresh = cs => view.refresh(cs);
feed.onPrepend = (cs, added) => view.prepend(cs, added);
feed.onUpdate = c => {
  view.update(c);
  updateHeader();
};
feed.onStatus = (s: FeedStatus, msg?: string) => {
  view.setStatus(s);
  if (s === 'error') msgEl.textContent = msg ? `Connection problem: ${msg}` : 'Connection problem';
  else if (s === 'loading') msgEl.textContent = 'Loading…';
  else msgEl.textContent = '';
};
view.onNeedOlder = () => void feed.loadOlder();
view.onAtEnd = atEnd => jumpBtn.classList.toggle('hide', atEnd);

function renderTfBar(): void {
  const ids = st.favTf.filter(id => tfById(id) && EXCHANGES[market.ex].supports(market, tfById(id)!));
  if (!ids.includes(tf.id)) ids.push(tf.id);
  ids.sort((a, b) => TFS.findIndex(t => t.id === a) - TFS.findIndex(t => t.id === b));
  tfBar.replaceChildren(
    ...ids.map(id => h('button', { class: 'tf' + (id === tf.id ? ' on' : ''), 'data-tf': id, onClick: () => setTf(id) }, id)),
    h('button', { class: 'tf more', 'aria-label': 'All timeframes', onClick: openAllTf }, ico('down', 16)),
  );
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
      renderTfBar();
    },
  );
}

function updateHeader(): void {
  symBtn.replaceChildren(h('b', null, nameOf(market)), h('small', null, `${EX_NAME[market.ex]} · ${market.type === 'perp' ? 'Perpetual' : 'Spot'}`), ico('down', 14));
  const last = feed.candles[feed.candles.length - 1];
  const dec = markets.byKey.has(keyOf(market)) ? decimalsOf(market.tick) : last ? autoDecimals(last.close) : 2;
  if (last) {
    priceEl.textContent = fmtNum(last.close, dec);
    priceEl.className = 'price ' + (last.close >= last.open ? 'up' : 'dn');
  }
  const t = tickers.map.get(keyOf(market));
  if (t && isFinite(t.chg)) {
    chgEl.textContent = `${fmtPct(t.chg)} · 24h`;
    chgEl.className = 'chg ' + (t.chg >= 0 ? 'up' : 'dn');
  } else {
    chgEl.textContent = '';
  }
}

function openMarket(m: Market, nextTf?: string): void {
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
  renderTfBar();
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
}

function pickSymbol(): void {
  openSearch({
    markets,
    mode: 'chart',
    inWatch: k => st.watch.includes(k),
    keyOfMarket: keyOf,
    onPick: m => {
      showPage('chart');
      openMarket(m);
    },
  });
}

/* --------------------------- watchlist --------------------------- */

function addToWatch(): void {
  openSearch({
    markets,
    mode: 'watch',
    inWatch: k => st.watch.includes(k),
    keyOfMarket: keyOf,
    onPick: m => {
      const k = keyOf(m);
      st.watch = st.watch.includes(k) ? st.watch.filter(x => x !== k) : [...st.watch, k];
      save();
      renderWatch();
      void refreshTickers(st.watch.map(catFromKey));
    },
  });
}

function catFromKey(k: string): string {
  const p = parseKey(k)!;
  return catOf(p);
}

function renderWatch(): void {
  editBtn.classList.toggle('on', editMode);
  if (!st.watch.length) {
    watchList.replaceChildren(h('div', { class: 'empty' }, 'Your watchlist is empty. Tap + to add symbols.'));
    return;
  }
  watchList.replaceChildren(
    ...st.watch.map(k => {
      const p = parseKey(k);
      if (!p) return h('div');
      const t = tickers.map.get(k);
      const m = markets.byKey.get(k);
      const dec = m ? decimalsOf(m.tick) : t ? autoDecimals(t.last) : 2;
      const right = editMode
        ? h(
            'button',
            {
              class: 'del',
              'aria-label': 'Remove',
              onClick: (e: Event) => {
                e.stopPropagation();
                st.watch = st.watch.filter(x => x !== k);
                save();
                renderWatch();
              },
            },
            ico('close', 18),
          )
        : h(
            'div',
            { class: 'wl-r' },
            h('div', { class: 'wl-p' }, t ? fmtNum(t.last, dec) : '–'),
            h('div', { class: 'wl-c ' + (t ? (t.chg >= 0 ? 'up' : 'dn') : '') }, t ? fmtPct(t.chg) : ''),
          );
      return h(
        'div',
        {
          class: 'row',
          'data-key': k,
          onClick: () => {
            if (editMode) return;
            showPage('chart');
            openMarket(m || resolveMarket(k));
          },
        },
        h('div', { class: 'row-main' }, h('b', null, nameOf(p)), h('small', null, `${EX_NAME[p.ex]} · ${p.type === 'perp' ? 'Perpetual' : 'Spot'}${t ? ' · Vol ' + fmtCompact(t.vol) : ''}`)),
        right,
      );
    }),
  );
}

let tickT = 0;
let page: 'chart' | 'watch' | 'menu' = 'chart';

async function refreshTickers(extra: string[] = []): Promise<void> {
  const cats = new Set<string>(extra);
  cats.add(catOf(market));
  if (page === 'watch') st.watch.forEach(k => cats.add(catFromKey(k)));
  await tickers.refresh(cats);
  updateHeader();
  if (page === 'watch') renderWatch();
}

function scheduleTickers(): void {
  clearTimeout(tickT);
  tickT = window.setTimeout(async () => {
    if (!document.hidden) await refreshTickers();
    scheduleTickers();
  }, page === 'watch' ? 15000 : 60000);
}

/* --------------------------- halaman --------------------------- */

function showPage(p: 'chart' | 'watch' | 'menu'): void {
  page = p;
  pgChart.classList.toggle('on', p === 'chart');
  pgWatch.classList.toggle('on', p === 'watch');
  pgMenu.classList.toggle('on', p === 'menu');
  nav.querySelectorAll('.nav').forEach(b => b.classList.toggle('on', b.getAttribute('data-p') === p));
  if (p === 'watch') {
    renderWatch();
    void refreshTickers();
  }
  if (p === 'menu') renderSettings();
  scheduleTickers();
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
    seg<'local' | 'utc'>('Time zone', [['local', 'Device'], ['utc', 'UTC']], st.tz, v => {
      st.tz = v;
      save();
      view.setTz(v);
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
    h(
      'div',
      { class: 'about' },
      h('b', null, `Apotheosis ${VERSION}`),
      h('p', null, 'Technical-analysis charts for Bybit and Bitget (spot and perpetual). Market data comes from the public APIs of both exchanges. No account, no API key, no trading.'),
      h('p', null, 'Charts powered by TradingView Lightweight Charts™ (Apache-2.0), © TradingView, Inc. Apotheosis is an independent app and is not affiliated with TradingView, Bybit or Bitget.'),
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
  if (closeTopSheet()) return true;
  if (page === 'chart') {
    if (draw.cancel()) return true;
    if (!draw.tray.classList.contains('hide')) {
      toggleDraw();
      return true;
    }
  }
  if (page !== 'chart') {
    showPage('chart');
    return true;
  }
  return false;
};

/* --------------------------- mulai --------------------------- */

view.setMarket(market, tf);
renderTfBar();
updateHeader();
showPage('chart');
void feed.open(market, tf);

void markets
  .load((ex, e) => toast(`${EX_NAME[ex]} symbol list unavailable: ${String((e as Error)?.message || e).slice(0, 80)}`))
  .then(() => {
    const real = markets.byKey.get(keyOf(market));
    if (real && real.tick !== market.tick) {
      market = real;
      view.setMarket(real, tf);
      view.refresh(feed.candles);
      updateHeader();
    }
    if (page === 'watch') renderWatch();
  });
void refreshTickers();

(window as any).__apo = { feed, view, st, draw, markets, tickers, openMarket, setTf, setType, showPage, version: VERSION, layoutMode, setLayout: (p: 'auto' | 'phone' | 'laptop') => { st.layout = p; save(); setLayoutPref(p); } };
