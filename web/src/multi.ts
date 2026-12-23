// Multi-chart: 2 atau 4 chart independen (simbol + TF per panel). Ditulis sendiri di atas Lightweight Charts.
import { CandlestickSeries, createChart, type IChartApi, type UTCTimestamp } from 'lightweight-charts';
import { DN, THEMES, UP, type ThemeName } from './chart';
import { EXCHANGES } from './exchanges';
import { tfById } from './tf';
import { nameOf, type Candle, type Market } from './types';
import { openTfSheet, toast } from './ui';
import { h } from './util';

const KEY = 'apo.multi.v1';
const POLL_MS = 5000;

export interface MultiDeps {
  theme: ThemeName;
  localTime: boolean;
  start: { key: string; tf: string };
  resolve: (key: string) => Market;
  keyOf: (m: Market) => string;
  pickSymbol: (onPick: (m: Market) => void) => void;
}
interface Slot { key: string; tf: string }
interface Saved { n: 2 | 4; slots: Slot[] }

let closeFn: (() => void) | null = null;

/** true bila multi-chart sedang terbuka lalu ditutup (tombol Back Android). */
export function closeMulti(): boolean {
  if (!closeFn) return false;
  closeFn();
  return true;
}

function load(start: Slot): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* kosong = bawaan */ }
  const tfs = [...new Set([start.tf, '4h', '1D', '15m', '1h'])];
  const slots = tfs.map((tf, i) => {
    const x = s.slots?.[i];
    return x && typeof x.key === 'string' && tfById(x.tf) ? { key: x.key, tf: x.tf } : { key: start.key, tf };
  });
  return { n: s.n === 4 ? 4 : 2, slots: slots.slice(0, 4) };
}

function cell(slot: Slot, d: MultiDeps, save: () => void) {
  const symBtn = h('button', { class: 'mc-b' });
  const tfBtn = h('button', { class: 'mc-b' });
  const last = h('span', { class: 'mc-px' });
  const box = h('div', { class: 'mc-chart' });
  const el = h('div', { class: 'mc-cell' }, h('div', { class: 'mc-h' }, symBtn, tfBtn, last), box);
  const th = THEMES[d.theme];
  let chart: IChartApi | null = null;
  let timer = 0;
  let gen = 0;

  const bar = (c: Candle) => ({
    time: Math.floor((c.time - (d.localTime ? new Date(c.time).getTimezoneOffset() * 60000 : 0)) / 1000) as UTCTimestamp,
    open: c.open, high: c.high, low: c.low, close: c.close,
  });

  async function open(): Promise<void> {
    const my = ++gen;
    clearTimeout(timer);
    chart?.remove();
    const m = d.resolve(slot.key);
    const tf = tfById(slot.tf)!;
    symBtn.textContent = nameOf(m);
    tfBtn.textContent = tf.id;
    last.textContent = '…';
    chart = createChart(box, {
      autoSize: true,
      layout: { background: { color: th.bg }, textColor: th.mut, attributionLogo: true },
      grid: { vertLines: { color: th.grid }, horzLines: { color: th.grid } },
      rightPriceScale: { borderColor: th.border },
      timeScale: { borderColor: th.border, timeVisible: tf.ms < 86400000 },
    });
    const prec = Math.max(0, Math.min(10, Math.ceil(-Math.log10(m.tick || 0.01) - 1e-9)));
    const s = chart.addSeries(CandlestickSeries, {
      upColor: UP, downColor: DN, wickUpColor: UP, wickDownColor: DN, borderVisible: false,
      priceFormat: { type: 'price', precision: prec, minMove: m.tick || 0.01 },
    });
    const show = (c: Candle) => { last.textContent = c.close.toFixed(prec); last.style.color = c.close >= c.open ? UP : DN; };
    let lastT = 0;

    const tick = async (): Promise<void> => {
      if (my !== gen) return;
      try {
        if (!document.hidden) {
          const cs = await EXCHANGES[m.ex].candles(m, tf, lastT ? { limit: 2 } : {});
          if (my !== gen) return;
          if (lastT && cs.length && cs[0].time > lastT) { lastT = 0; return void tick(); } // ada celah: muat ulang
          if (!lastT) s.setData(cs.map(bar));
          else for (const c of cs) s.update(bar(c), c.time < lastT);
          if (cs.length) { lastT = cs[cs.length - 1].time; show(cs[cs.length - 1]); }
          else if (!lastT) last.textContent = 'No data';
        }
      } catch {
        if (my !== gen) return;
        if (!lastT) last.textContent = 'Error, retrying…';
      }
      timer = window.setTimeout(() => void tick(), POLL_MS);
    };
    if (!EXCHANGES[m.ex].supports(m, tf)) { last.textContent = 'TF not supported'; return; }
    await tick();
  }

  symBtn.addEventListener('click', () => d.pickSymbol(m => { slot.key = d.keyOf(m); save(); void open(); }));
  tfBtn.addEventListener('click', () => {
    const m = d.resolve(slot.key);
    openTfSheet(slot.tf, id => EXCHANGES[m.ex].supports(m, tfById(id)!), [], id => { slot.tf = id; save(); void open(); }, () => {});
  });
  const stop = (): void => { gen++; clearTimeout(timer); chart?.remove(); chart = null; };
  return { el, open, stop };
}

export function openMulti(d: MultiDeps): void {
  closeMulti();
  const st = load(d.start);
  const save = (): void => {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { toast('Layout could not be saved'); }
  };
  const grid = h('div', { class: 'mc-grid' });
  const nBtn = h('button', { class: 'mc-b' });
  const root = h('div', { class: 'mc' },
    h('div', { class: 'mc-top' }, h('b', null, 'Multi-chart'), nBtn, h('button', { class: 'mc-b', onClick: () => closeMulti() }, 'Close')),
    grid);
  let cells: ReturnType<typeof cell>[] = [];
  const build = (): void => {
    cells.forEach(c => c.stop());
    cells = st.slots.slice(0, st.n).map(s => cell(s, d, save));
    grid.className = `mc-grid n${st.n}`;
    grid.replaceChildren(...cells.map(c => c.el));
    nBtn.textContent = st.n === 2 ? '4 charts' : '2 charts';
    cells.forEach(c => void c.open());
  };
  nBtn.addEventListener('click', () => { st.n = st.n === 2 ? 4 : 2; save(); build(); });
  document.body.append(root);
  closeFn = () => { closeFn = null; cells.forEach(c => c.stop()); root.remove(); };
  build();
}
