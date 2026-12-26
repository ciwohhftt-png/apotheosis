// Multi-chart: 1..16 chart independen (simbol + TF per panel) dengan opsi sinkron antar panel.
// Ditulis sendiri di atas Lightweight Charts. API publik (openMulti/closeMulti/MultiDeps) tetap sama;
// pilihan layout + sync diatur lewat UI di dalam multi sendiri dan disimpan di kunci localStorage lama.
import { CandlestickSeries, createChart, type IChartApi, type ISeriesApi, type UTCTimestamp } from 'lightweight-charts';
import { DN, THEMES, UP, type ThemeName } from './chart';
import type { CandleColors } from './candle';
import { EXCHANGES } from './exchanges';
import { tfById } from './tf';
import { nameOf, type Candle, type Market } from './types';
import { ico, openSheet, openTfSheet, toast } from './ui';
import { dateLocale, fmtPx, h } from './util';

const KEY = 'apo.multi.v1';
const MAX_PANELS = 16;
export const MULTI_LAYOUTS = [1, 2, 3, 4, 6, 8, 9, 12, 16] as const;

export interface MultiDeps {
  theme: ThemeName;
  /** Warna candle pilihan pengguna (panel tidak lagi hijau/merah sendiri). */
  candle?: CandleColors;
  localTime: boolean;
  start: { key: string; tf: string };
  resolve: (key: string) => Market;
  keyOf: (m: Market) => string;
  pickSymbol: (onPick: (m: Market) => void) => void;
  favTf: () => string[];
  onFavTf: (id: string) => void;
}
interface Slot { key: string; tf: string }
interface SyncOpts { sym: boolean; tf: boolean; cross: boolean; time: boolean }
interface Saved { n: number; slots: Slot[]; sync: SyncOpts }

/** Kolom x baris untuk tiap jumlah panel; layar lebar melebar, layar tegak meninggi. */
export function gridDims(n: number, wide: boolean): { cols: number; rows: number } {
  const w: Record<number, [number, number]> = { 1: [1, 1], 2: [2, 1], 3: [3, 1], 4: [2, 2], 6: [3, 2], 8: [4, 2], 9: [3, 3], 12: [4, 3], 16: [4, 4] };
  const p: Record<number, [number, number]> = { 1: [1, 1], 2: [1, 2], 3: [1, 3], 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 12: [3, 4], 16: [4, 4] };
  const [cols, rows] = (wide ? w : p)[n] || [2, 2];
  return { cols, rows };
}

let closeFn: ((fromPop?: boolean) => void) | null = null;

/** true bila multi-chart sedang terbuka lalu ditutup (tombol Back Android). */
export function closeMulti(fromPop = false): boolean {
  if (!closeFn) return false;
  closeFn(fromPop);
  return true;
}

function load(start: Slot): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* kosong = bawaan */ }
  const tfs = [start.tf, '4h', '1D', '15m', '1h', '30m', '12h', '1W', '5m', '2h', '6h', '3D', '1m', '45m', '2D', '1M'];
  const slots: Slot[] = [];
  for (let i = 0; i < MAX_PANELS; i++) {
    const x = s.slots?.[i];
    slots.push(x && typeof x.key === 'string' && tfById(x.tf) ? { key: x.key, tf: x.tf } : { key: start.key, tf: tfs[i] });
  }
  const sy = (s.sync || {}) as Partial<SyncOpts>;
  return {
    n: (MULTI_LAYOUTS as readonly number[]).includes(s.n as number) ? (s.n as number) : 2,
    slots,
    sync: { sym: !!sy.sym, tf: !!sy.tf, cross: !!sy.cross, time: !!sy.time },
  };
}

interface Hub {
  sym: (c: Cell) => void;
  tf: (c: Cell) => void;
  cross: (c: Cell, time: number | undefined) => void;
  range: (c: Cell, r: { from: number; to: number } | null) => void;
  activate: (c: Cell) => void;
}

interface Cell {
  el: HTMLElement;
  slot: Slot;
  open: () => Promise<void>;
  stop: () => void;
  chart: () => IChartApi | null;
  series: () => ISeriesApi<'Candlestick'> | null;
  /** Harga penutup bar terakhir pada/sebelum waktu chart (detik), null bila belum ada data. */
  closeAt: (time: number) => number | null;
}

function cell(slot: Slot, d: MultiDeps, hub: Hub, pollMs: number, firstDelay: number): Cell {
  const symBtn = h('button', { class: 'mc-b mc-sym', title: 'Change symbol' });
  const tfBtn = h('button', { class: 'mc-b mc-tf', title: 'Change interval' });
  const last = h('span', { class: 'mc-px' });
  const box = h('div', { class: 'mc-chart' });
  // Panel tidak hitam kosong saat data belum datang: latar tema + label muat.
  const loading = h('div', { class: 'mc-loading' }, 'Loading chart…');
  const el = h('div', { class: 'mc-cell' }, h('div', { class: 'mc-h' }, symBtn, tfBtn, last), box, loading);
  const th = THEMES[d.theme];
  let chart: IChartApi | null = null;
  let series: ISeriesApi<'Candlestick'> | null = null;
  let timer = 0;
  let gen = 0;
  let bars: Array<{ t: number; c: number }> = [];

  const bar = (c: Candle) => ({
    time: Math.floor((c.time - (d.localTime ? new Date(c.time).getTimezoneOffset() * 60000 : 0)) / 1000) as UTCTimestamp,
    open: c.open, high: c.high, low: c.low, close: c.close,
  });

  async function open(): Promise<void> {
    const my = ++gen;
    clearTimeout(timer);
    chart?.remove();
    chart = null;
    series = null;
    bars = [];
    const m = d.resolve(slot.key);
    const tf = tfById(slot.tf)!;
    symBtn.textContent = nameOf(m);
    tfBtn.textContent = tf.id;
    last.textContent = '…';
    loading.classList.remove('hide');
    chart = createChart(box, {
      autoSize: true,
      layout: { background: { color: th.bg }, textColor: th.mut, attributionLogo: false /* atribusi lisensi Lightweight Charts tetap di Tentang (main.ts) */ },
      grid: { vertLines: { color: th.grid }, horzLines: { color: th.grid } },
      rightPriceScale: { borderColor: th.border },
      timeScale: {
        borderColor: th.border, timeVisible: tf.ms < 86400000,
        // Format waktu sendiri: bawaan LWC mengikuti locale browser
        // ("18.00" titik di id-ID), bukan titik dua + nama bulan app.
        // TickMarkType LWC: 0 tahun, 1 bulan, 2 hari, 3 jam, 4 jam+detik.
        tickMarkFormatter: (time: number, type: number) => {
          const d = new Date(time * 1000);
          const p2 = (n: number) => String(n).padStart(2, '0');
          if (type >= 3) return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
          if (type === 1) return d.toLocaleDateString(dateLocale(), { month: 'short' });
          if (type === 0) return String(d.getFullYear());
          return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
        },
      },
      localization: {
        locale: dateLocale(),
        timeFormatter: (time: number) => {
          const d = new Date(time * 1000);
          const p2 = (n: number) => String(n).padStart(2, '0');
          const day = d.toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: '2-digit' });
          return tf.ms < 86400000 ? `${day} ${p2(d.getHours())}:${p2(d.getMinutes())}` : day;
        },
      },
    });
    const prec = Math.max(0, Math.min(10, Math.ceil(-Math.log10(m.tick || 0.01) - 1e-9)));
    const k = d.candle;
    const s = chart.addSeries(CandlestickSeries, {
      upColor: k?.up ?? UP, downColor: k?.dn ?? DN,
      wickUpColor: k?.wUp ?? UP, wickDownColor: k?.wDn ?? DN,
      borderUpColor: k?.bUp ?? UP, borderDownColor: k?.bDn ?? DN, borderVisible: !!k,
      priceFormat: { type: 'custom', minMove: m.tick || 0.01, formatter: (v: number) => fmtPx(v, prec) },
    });
    series = s;
    chart.subscribeCrosshairMove(p => hub.cross(api, typeof p.time === 'number' ? p.time : undefined));
    chart.timeScale().subscribeVisibleTimeRangeChange(r => hub.range(api, r ? { from: r.from as number, to: r.to as number } : null));
    const show = (c: Candle) => { loading.classList.add('hide'); last.textContent = fmtPx(c.close, prec); last.style.color = c.close >= c.open ? (k?.bUp ?? UP) : (k?.bDn ?? DN); };
    let lastT = 0;

    const tick = async (): Promise<void> => {
      if (my !== gen) return;
      try {
        if (!document.hidden) {
          const cs = await EXCHANGES[m.ex].candles(m, tf, lastT ? { limit: 2 } : {});
          if (my !== gen) return;
          if (lastT && cs.length && cs[0].time > lastT) { lastT = 0; return void tick(); } // ada celah: muat ulang
          if (!lastT) {
            s.setData(cs.map(bar));
            bars = cs.map(c => ({ t: bar(c).time as number, c: c.close }));
          } else {
            for (const c of cs) {
              s.update(bar(c), c.time < lastT);
              const t = bar(c).time as number;
              if (bars.length && bars[bars.length - 1].t === t) bars[bars.length - 1].c = c.close;
              else if (!bars.length || t > bars[bars.length - 1].t) bars.push({ t, c: c.close });
            }
          }
          if (cs.length) { lastT = cs[cs.length - 1].time; show(cs[cs.length - 1]); }
          else if (!lastT) { loading.classList.add('hide'); last.textContent = 'No data'; }
        }
      } catch {
        if (my !== gen) return;
        if (!lastT) { loading.classList.add('hide'); last.textContent = 'Error, retrying…'; }
      }
      timer = window.setTimeout(() => void tick(), pollMs);
    };
    if (!EXCHANGES[m.ex].supports(m, tf)) { loading.classList.add('hide'); last.textContent = 'TF not supported'; return; }
    if (firstDelay > 0) {
      timer = window.setTimeout(() => { if (my === gen) void tick(); }, firstDelay);
      firstDelay = 0;
    } else await tick();
  }

  symBtn.addEventListener('click', () => d.pickSymbol(m => { slot.key = d.keyOf(m); hub.sym(api); }));
  tfBtn.addEventListener('click', () => {
    const m = d.resolve(slot.key);
    openTfSheet(slot.tf, id => EXCHANGES[m.ex].supports(m, tfById(id)!), d.favTf(), id => { slot.tf = id; hub.tf(api); }, id => d.onFavTf(id));
  });
  el.addEventListener('pointerdown', () => hub.activate(api));
  const api: Cell = {
    el,
    slot,
    open,
    stop: () => { gen++; clearTimeout(timer); chart?.remove(); chart = null; series = null; },
    chart: () => chart,
    series: () => series,
    closeAt: time => {
      if (!bars.length) return null;
      let lo = 0;
      let hi = bars.length - 1;
      if (time <= bars[0].t) return bars[0].c;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (bars[mid].t <= time) lo = mid;
        else hi = mid - 1;
      }
      return bars[lo].c;
    },
  };
  return api;
}

export function openMulti(d: MultiDeps): void {
  closeMulti();
  const st = load(d.start);
  const save = (): void => {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { toast('Layout could not be saved'); }
  };
  const grid = h('div', { class: 'mc-grid' });
  const layoutBtn = h('button', { class: 'mc-b mc-layout', title: 'Layout', 'aria-label': 'Layout' });
  const syncBtn = h('button', { class: 'mc-b mc-sync', title: 'Sync panels', 'aria-label': 'Sync panels' });
  const root = h('div', { class: 'mc' },
    h('div', { class: 'mc-top' }, h('b', null, 'Multi-chart'), layoutBtn, syncBtn, h('button', { class: 'mc-b', onClick: () => closeMulti() }, 'Close')),
    grid);
  let cells: Cell[] = [];
  let active = 0;
  let applyingCross = false;
  let applyingRange = false;

  const paintTop = (): void => {
    layoutBtn.replaceChildren(ico('grid', 15, 2), h('span', null, String(st.n)));
    const any = st.sync.sym || st.sync.tf || st.sync.cross || st.sync.time;
    syncBtn.classList.toggle('on', any);
    syncBtn.replaceChildren(h('span', null, 'Sync'), any ? h('span', { class: 'mc-dot' }) : '');
  };
  const paintActive = (): void => cells.forEach((c, i) => c.el.classList.toggle('act', i === active));
  const wide = (): boolean => (grid.clientWidth || window.innerWidth) >= (grid.clientHeight || window.innerHeight);
  const applyDims = (): void => {
    const { cols, rows } = gridDims(st.n, wide());
    grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0,1fr))`;
    grid.style.gridTemplateRows = `repeat(${rows}, minmax(0,1fr))`;
  };
  const pollMs = (): number => (st.n <= 4 ? 5000 : st.n <= 9 ? 8000 : 12000);

  const hub: Hub = {
    activate: c => {
      const i = cells.indexOf(c);
      if (i >= 0 && i !== active) { active = i; paintActive(); }
    },
    sym: src => {
      if (st.sync.sym) {
        for (const c of cells) c.slot.key = src.slot.key;
        save();
        cells.forEach(c => void c.open());
      } else {
        save();
        void src.open();
      }
    },
    tf: src => {
      if (st.sync.tf) {
        let skipped = 0;
        for (const c of cells) {
          if (c === src) continue;
          const m = d.resolve(c.slot.key);
          if (EXCHANGES[m.ex].supports(m, tfById(src.slot.tf)!)) c.slot.tf = src.slot.tf;
          else skipped++;
        }
        save();
        cells.forEach(c => void c.open());
        if (skipped) toast(`Interval not supported on ${skipped} panel${skipped === 1 ? '' : 's'}`);
      } else {
        save();
        void src.open();
      }
    },
    cross: (src, time) => {
      if (!st.sync.cross || applyingCross) return;
      applyingCross = true;
      try {
        for (const c of cells) {
          if (c === src) continue;
          const ch = c.chart();
          const se = c.series();
          if (!ch || !se) continue;
          const px = time === undefined ? null : c.closeAt(time);
          if (time === undefined || px === null) ch.clearCrosshairPosition();
          else ch.setCrosshairPosition(px, time as UTCTimestamp, se);
        }
      } catch { /* panel sedang dimuat ulang */ }
      applyingCross = false;
    },
    range: (src, r) => {
      if (!st.sync.time || applyingRange || !r || !(r.to > r.from)) return;
      applyingRange = true;
      try {
        for (const c of cells) {
          if (c === src) continue;
          try { c.chart()?.timeScale().setVisibleRange({ from: r.from as UTCTimestamp, to: r.to as UTCTimestamp }); } catch { /* di luar data panel itu */ }
        }
      } finally {
        applyingRange = false;
      }
    },
  };

  const build = (): void => {
    cells.forEach(c => c.stop());
    if (active >= st.n) active = 0;
    cells = st.slots.slice(0, st.n).map((s, i) => cell(s, d, hub, pollMs(), i * 250));
    grid.className = `mc-grid n${st.n}` + (st.n >= 6 ? ' dense' : '');
    grid.replaceChildren(...cells.map(c => c.el));
    paintTop();
    paintActive();
    applyDims();
    cells.forEach(c => void c.open());
  };

  layoutBtn.addEventListener('click', () => {
    let sh: { close: () => void } | null = null;
    const isWide = wide();
    const btns = MULTI_LAYOUTS.map(n => {
      const { cols, rows } = gridDims(n, isWide);
      const prev = h('span', { class: 'mc-prev', style: { gridTemplateColumns: `repeat(${cols},1fr)`, gridTemplateRows: `repeat(${rows},1fr)` } },
        ...Array.from({ length: n }, () => h('i')));
      return h('button', {
        class: 'mc-lay' + (n === st.n ? ' on' : ''),
        'aria-label': `${n} charts, ${cols} by ${rows}`,
        onClick: () => { sh?.close(); if (n !== st.n) { st.n = n; save(); build(); } },
      }, prev, h('span', null, `${n} · ${cols}×${rows}`));
    });
    sh = openSheet('Layout', h('div', { class: 'mc-lays' }, ...btns));
  });

  syncBtn.addEventListener('click', () => {
    const rows: Array<[keyof SyncOpts, string, string]> = [
      ['sym', 'Sync symbol', 'Changing the symbol in one panel changes every panel'],
      ['tf', 'Sync interval', 'Changing the interval in one panel changes every panel'],
      ['cross', 'Sync crosshair', 'Crosshair follows the same time in every panel'],
      ['time', 'Sync time range', 'Pan and zoom keep every panel on the same time window'],
    ];
    const body = h('div', { class: 'settings' }, ...rows.map(([id, label, sub]) => {
      const input = h('input', { type: 'checkbox', class: 'mc-chk' }) as HTMLInputElement;
      input.checked = st.sync[id];
      input.addEventListener('change', () => {
        st.sync[id] = input.checked;
        save();
        paintTop();
        if (!input.checked || !cells.length) return;
        // Menyalakan sync langsung menyelaraskan panel lain ke panel aktif.
        const src = cells[Math.min(active, cells.length - 1)];
        if (id === 'sym') hub.sym(src);
        else if (id === 'tf') hub.tf(src);
        else if (id === 'time') {
          const r = src.chart()?.timeScale().getVisibleRange();
          if (r) hub.range(src, { from: r.from as number, to: r.to as number });
        }
      });
      return h('label', { class: 'set-row mc-sync-row' },
        h('span', { class: 'mc-sync-tx' }, h('b', null, label), h('small', null, sub)), input);
    }));
    openSheet('Sync panels', body);
  });

  const onResize = (): void => applyDims();
  window.addEventListener('resize', onResize);
  // Escape menutup overlay (sheet di atasnya didahulukan: backdrop ada =
  // Escape milik sheet). Back web: entri history sendiri, popstate menutup;
  // tutup lewat tombol/Escape/Back Android membuang entri itu lagi supaya
  // Back berikutnya tidak tertelan entri basi.
  let suppressPop = false;
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || document.querySelector('.backdrop')) return;
    e.preventDefault();
    closeMulti();
  };
  const onPop = (): void => {
    if (suppressPop) { suppressPop = false; return; }
    // QA-13: sheet di atas multi (mis. Sinkron panel) yang ditutup Back
    // lebih dulu; multi tetap terbuka, Back berikutnya baru menutupnya.
    if (document.querySelector('.backdrop')) return;
    closeMulti(true);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('popstate', onPop);
  try { history.pushState({ apoMulti: 1 }, ''); } catch { /* WebView tanpa history: Back Android tetap lewat bridge */ }
  document.body.append(root);
  closeFn = (fromPop?: boolean) => {
    closeFn = null;
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('popstate', onPop);
    cells.forEach(c => c.stop());
    root.remove();
    if (!fromPop && (history.state as { apoMulti?: number } | null)?.apoMulti) {
      suppressPop = true;
      try { history.back(); } catch { suppressPop = false; }
    }
  };
  build();
}
