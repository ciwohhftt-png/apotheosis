/** Panel "Chart settings" bertab ala TradingView. Semua opsi data-driven. */
import { CANDLE_FIELDS, PRESETS } from './candle';
import type { CandleColors } from './candle';
import { h } from './util';

/** Warna '' = ikut tema. */
export const PREF_DEF = {
  prev: false, body: true, border: true, wick: true,
  title: true, ohlc: true, indv: true, lgBg: 0,
  lastLbl: true, lastLine: true, align: true,
  bg: '', gridV: true, gridH: true, gridC: '', cross: '', text: '', mark: false,
  // right/fs bawaan acuan HP (docs/ui-spec-hp-acuan.md): margin kanan 3 bar,
  // font sumbu 11 -> lebar sumbu harga BTC terukur 60px (fs14 lama = 74px).
  top: 10, bottom: 20, right: 3,
  grad: false, sep: '', line: '', crossStyle: 3, fs: 11, prec: 0, gridHC: '',
  // Baris status
  stLogo: true, stInterval: true, stEx: true, stChg: true, lgVol: true,
  indTitle: true, indArgs: true, indVal: true,
  // Tahap 6: titik status pasar + warna teks baris status ('' = ikut tema)
  stDot: true, lgText: '',
  // Skala
  scaleName: false, prevDayLine: false, prevDayLbl: false,
  dateFmt: 0, timeFmt: 0, dow: true, scaleSide: 0, invert: false, lockRatio: false,
  timeLbl: true, priceLbl: true,
  // Kanvas
  crossSnap: false, crossLbl: true, markTf: true, navBtns: false, paneBtns: false,
  // Trading (paper lokal; diwire koordinator di replay/main)
  paperBtns: true, paperLine: true, paperPnl: true,
  // Peristiwa
  dayMark: false, weekMark: false,
};
/** pv = versi migrasi pref (bukan setelan pengguna, tidak ada di panel). */
export type Prefs = typeof PREF_DEF & { pv?: number };
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

export function cleanPrefs(v: unknown): Prefs {
  const o: Record<string, unknown> = { ...PREF_DEF };
  for (const [k, d] of Object.entries(PREF_DEF)) {
    const x = (v as Record<string, unknown> | null)?.[k];
    if (typeof x !== typeof d) continue;
    if (typeof d === 'string' && x !== '' && !HEX.test(x as string)) continue;
    const R: Record<string, number> = { dateFmt: 3, timeFmt: 2, scaleSide: 1, crossStyle: 3, prec: 7 };
    o[k] = typeof x === 'number' && isFinite(x) ? Math.min(R[k] ?? 40, Math.max(0, Math.round(x))) : x;
  }
  /* Migrasi sekali (pv<2, keputusan Leo 2026-12-26: sumbu/spacing rapat ala
     acuan): hanya nilai BAWAAAN LAMA yang diganti (fs14 -> 11, right10 -> 3);
     pilihan pengguna lain (fs12, right6, dst) utuh. Sesudah pv=2 tersimpan,
     pengguna bebas memilih fs14/right10 lagi dan pilihan itu dihormati.
     pv sengaja tidak di PREF_DEF: hanya pref tersimpan lama yang dimigrasi;
     bawaan segar store.ts sudah right=3/fs11. */
  if ((v as Record<string, unknown> | null)?.pv !== 2 && (v as Record<string, unknown> | null)?.pv !== 3) {
    if (o.fs === 14) o.fs = 11;
    if (o.right === 10) o.right = 3;
  }
  /* Migrasi pv<3 (audit fitur #7): bawaan lama memaksa ohlc/stChg/lgVol mati
     bertiga sehingga legend/status line tidak pernah tampil walau pref di
     panel terlihat ada. Kombinasi bertiga-mati itu dinyalakan sekali;
     sesudah pv=3, mematikan bertiga adalah pilihan pemakai dan dihormati. */
  if ((v as Record<string, unknown> | null)?.pv !== 3 && o.ohlc === false && o.stChg === false && o.lgVol === false) {
    o.ohlc = true; o.stChg = true; o.lgVol = true;
  }
  o.pv = 3;
  return o as Prefs;
}

const COLORS = [
  '#FFFFFF,#DBDBDB,#B8B8B8,#9C9C9C,#808080,#636363,#4A4A4A,#2E2E2E,#0F0F0F,#000000',
  '#F23645,#FF9800,#FFEB3B,#4CAF50,#089981,#00BCD4,#2962FF,#673AB7,#9C27B0,#E91E63',
  '#FCCBCD,#FFE0B2,#FFF9C4,#C8E6C9,#ACE5DC,#B2EBF2,#BBD9FB,#D1C4E9,#E1BEE7,#F8BBD0',
  '#F77C80,#FFB74D,#FFF176,#81C784,#42BDA8,#4DD0E1,#5B9CF6,#9575CD,#BA68C8,#F06292',
  '#B22833,#F57C00,#FBC02D,#388E3C,#056656,#0097A7,#1848CC,#512DA8,#7B1FA2,#C2185B',
].join(',').split(',');

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">${d}</svg>`;
/* 7 tab spec (docs/spec-tradingview-mendalam-20261226.md): Symbol / Status line /
   Scales and lines / Canvas / Trading / Alerts on drawings / Events. */
const ICONS: Array<[string, string]> = [
  ['Symbol', '<path d="M7 3v4m0 10v4M17 5v3m0 8v3M5 7h4v10H5zM15 8h4v8h-4z"/>'],
  ['Status line', '<path d="M4 5h16M4 10h16M4 14h11M4 19h11"/>'],
  ['Scales and lines', '<path d="M6 3v15h15M3 6l3-3 3 3M18 15l3 3-3 3"/>'],
  ['Canvas', '<path d="M4 20l1-4L16 5l3 3L8 19z"/>'],
  ['Trading', '<path d="M4 17l5-6 4 3 7-8M15 6h5v5"/>'],
  ['Alerts on drawings', '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>'],
  ['Events', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'],
];

export interface SetEnv {
  prefs(): Prefs;
  setPrefs(p: Prefs): void;
  candle(): CandleColors;
  setCandle(c: CandleColors): void;
  flags(): { vol: boolean; grid: boolean; cd: boolean; tz: string; scale: string };
  setFlag(k: 'vol' | 'grid' | 'cd' | 'tz' | 'scale', v: any): void;
  done(ok: boolean): void;
  /** Tab Alerts on drawings: backend alert harga nyata (alerts.ts). */
  alerts: {
    list(): Array<{ id: number; key: string; text: string; status: string }>;
    remove(id: number): void;
    add(): void;
  };
  /** Footer Template: template pengaturan lokal nyata (simpan/terapkan/hapus/bawaan). */
  templates: {
    list(): string[];
    save(): void;
    apply(i: number): void;
    remove(i: number): void;
    defaults(): void;
  };
}

export function chartSettingsBody(env: SetEnv): HTMLElement {
  const root = h('div', { class: 'settings chartset' });
  let tab = 0;
  let open = '';
  const onKey = (e: KeyboardEvent): void => {
    if (!root.isConnected) { window.removeEventListener('keydown', onKey, true); return; }
    if (e.key === 'Escape' && open) { e.stopPropagation(); open = ''; render(); }
  };
  window.addEventListener('keydown', onKey, true);
  const redo = <T>(f: (v: T) => void) => (v: T) => (f(v), render());
  const put = (k: keyof Prefs, v: unknown) => env.setPrefs({ ...env.prefs(), [k]: v });
  const head = (t: string) => h('div', { class: 'cs-head' }, t);
  const row = (label: string, ...kids: HTMLElement[]) => h('div', { class: 'cs-row' }, h('span', null, label), ...kids);
  const check = (label: string, on: boolean, set: (v: boolean) => void, ...extra: HTMLElement[]) => {
    const c = h('input', { type: 'checkbox', 'aria-label': label }) as HTMLInputElement;
    c.checked = on;
    c.onchange = () => redo(set)(c.checked);
    return h('div', { class: 'cs-row' }, h('label', null, c, h('span', null, label)), ...extra);
  };
  const pref = (label: string, k: keyof Prefs, ...x: HTMLElement[]) => check(label, env.prefs()[k] as boolean, v => put(k, v), ...x);
  const flag = (label: string, k: 'vol' | 'grid' | 'cd') => check(label, env.flags()[k], v => env.setFlag(k, v));
  const pick = (label: string, value: unknown, opts: Array<[unknown, string]>, set: (v: any) => void) => {
    const s = h('select', { class: 'cs-in', 'aria-label': label }, ...opts.map(([v, t], i) => h('option', { value: String(i) }, t))) as HTMLSelectElement;
    s.value = String(opts.findIndex(o => o[0] === value));
    s.onchange = () => redo(set)(opts[+s.value][0]);
    return s;
  };
  const num = (label: string, k: 'top' | 'bottom' | 'right', unit: string) => {
    const i = h('input', { type: 'number', class: 'cs-in cs-num', 'aria-label': label }) as HTMLInputElement;
    i.value = String(env.prefs()[k]);
    i.onchange = () => redo((v: number) => put(k, v))(Math.min(40, Math.max(0, +i.value || 0)));
    return row(label, i, h('em', null, unit));
  };
  const sw = (id: string, value: string, set: (c: string) => void) => {
    const b = h('button', { class: 'cs-sw' + (value ? '' : ' auto'), 'aria-label': id, onClick: () => ((open = open === id ? '' : id), render()) });
    b.style.background = value;
    if (open !== id) return b;
    const alphaOf = value.length === 9 ? Math.round(parseInt(value.slice(7), 16) / 2.55) : 100;
    const custom = h('input', { class: 'cs-in cs-num', value, placeholder: '#RRGGBB', 'aria-label': id + ' hex' }) as HTMLInputElement;
    custom.onchange = () => HEX.test(custom.value) && redo(set)(custom.value.toUpperCase());
    const op = h('input', { type: 'range', min: '10', max: '100', 'aria-label': id + ' opacity' }) as HTMLInputElement;
    op.value = String(alphaOf);
    op.onchange = () => value && redo(set)(value.slice(0, 7) + (+op.value < 100 ? Math.round(+op.value * 2.55).toString(16).padStart(2, '0').toUpperCase() : ''));
    const pal = COLORS.map(c => {
      const p = h('button', { class: 'cs-c' + (c === value ? ' on' : ''), 'aria-label': `${id} ${c}`, onClick: () => ((open = ''), redo(set)(c)) });
      p.style.background = c;
      return p;
    });
    return h('span', { class: 'cs-pick' }, b, h('div', { class: 'cs-pop' }, h('div', { class: 'cs-grid' }, ...pal), custom, h('small', null, 'Transparansi'), op));
  };
  const color = (id: string, k: 'bg' | 'gridC' | 'gridHC' | 'cross' | 'text' | 'sep' | 'line' | 'lgText') => sw(id, env.prefs()[k], c => put(k, c));
  const pair = (label: string, k: 'body' | 'border' | 'wick', a: keyof CandleColors, b: keyof CandleColors) =>
    pref(label, k, ...[a, b].map(f => sw(CANDLE_FIELDS.find(x => x[0] === f)![1], env.candle()[f], c => env.setCandle({ ...env.candle(), [f]: c }))));

  const note = (t: string) => h('div', { class: 'cs-note' }, t);
  const scaleMode = () => row('Scale mode', pick('Scale mode', env.flags().scale, [['auto', 'Regular'], ['log', 'Logarithmic'], ['pct', 'Percentage'], ['idx', 'Indexed to 100']], v => env.setFlag('scale', v)));
  const TABS: Array<() => HTMLElement[]> = [
    () => [
      head('CANDLES'),
      pref('Color bars based on previous close', 'prev'),
      pair('Body', 'body', 'up', 'dn'),
      pair('Borders', 'border', 'bUp', 'bDn'),
      pair('Wick', 'wick', 'wUp', 'wDn'),
      row('Candle preset', ...PRESETS.map(pr => btn(pr.label, 'cs-btn', () => (env.setCandle({ ...pr.c }), render())))),
      head('DATA MODIFICATION'),
      row('Precision', pick('Precision', env.prefs().prec, [[0, 'Default'], ...[0, 1, 2, 3, 4, 5, 6].map(n => [n + 1, `${n} decimals`] as [number, string])], v => put('prec', v))),
      row('Timezone', pick('Timezone', env.flags().tz, [['local', 'Local (device)'], ['utc', 'UTC']], v => env.setFlag('tz', v))),
      row('Date format', pick('Date format', env.prefs().dateFmt, [[0, '12 Jan \'26'], [1, '12 Jan 2026'], [2, '2026-01-12'], [3, '12/01/2026']], v => put('dateFmt', v))),
      row('Time format', pick('Time format', env.prefs().timeFmt, [[0, '14:30 (24h)'], [1, '14:30:05 (seconds)'], [2, '2:30 PM (12h)']], v => put('timeFmt', v))),
      head('SCALE'),
      scaleMode(),
      pref('Lock price/bar ratio', 'lockRatio'),
    ],
    () => [
      head('INSTRUMENT'),
      pref('Logo', 'stLogo'),
      pref('Title (symbol & description)', 'title'),
      pref('Interval', 'stInterval'),
      pref('Exchange', 'stEx'),
      pref('Market status', 'stDot'),
      pref('Chart values (OHLC)', 'ohlc'),
      pref('Bar change values', 'stChg'),
      pref('Volume', 'lgVol'),
      flag('Volume series on chart', 'vol'),
      head('INDICATORS'),
      pref('Show indicators', 'indv'),
      pref('Indicator titles', 'indTitle'),
      pref('Indicator arguments', 'indArgs'),
      pref('Indicator values', 'indVal'),
      head('APPEARANCE'),
      check('Background', env.prefs().lgBg > 0, v => put('lgBg', v ? 20 : 0)),
      row('Text color', color('Status line text', 'lgText')),
    ],
    () => [
      head('PRICE SCALE'),
      scaleMode(),
      row('Scale placement', pick('Scale placement', env.prefs().scaleSide, [[0, 'Right'], [1, 'Left']], v => put('scaleSide', v))),
      pref('Invert scale', 'invert'),
      pref('Lock price/bar ratio', 'lockRatio'),
      pref('Price scale labels', 'priceLbl'),
      head('LABELS & LINES'),
      flag('Countdown to bar close', 'cd'),
      pref('Symbol name on last price label', 'scaleName'),
      pref('Previous day close line', 'prevDayLine'),
      pref('Previous day close label', 'prevDayLbl'),
      pref('No overlapping labels', 'align'),
      row('Symbol', pick('Symbol label', `${+env.prefs().lastLbl}${+env.prefs().lastLine}`, [['11', 'Value, line'], ['10', 'Value'], ['01', 'Line'], ['00', 'Hidden']],
        v => env.setPrefs({ ...env.prefs(), lastLbl: v[0] === '1', lastLine: v[1] === '1' }))),
      head('TIME SCALE'),
      pref('Time scale labels', 'timeLbl'),
      pref('Day of week (crosshair label)', 'dow'),
    ],
    () => [
      head('BACKGROUND & GRID'),
      row('Background', pick('Background type', env.prefs().grad, [[false, 'Solid'], [true, 'Gradient']], v => put('grad', v)), color('Background', 'bg')),
      check('Vertical grid lines', env.flags().grid && env.prefs().gridV, v => (v && env.setFlag('grid', true), put('gridV', v)), color('Vertical grid', 'gridC')),
      check('Horizontal grid lines', env.flags().grid && env.prefs().gridH, v => (v && env.setFlag('grid', true), put('gridH', v)), color('Horizontal grid', 'gridHC')),
      row('Pane separators', color('Pane separators', 'sep')),
      head('CROSSHAIR'),
      row('Crosshair line', color('Crosshair line', 'cross'), pick('Crosshair style', env.prefs().crossStyle, [[0, 'Solid'], [1, 'Dotted'], [3, 'Dashed']], v => put('crossStyle', v))),
      pref('Crosshair snaps to bar (magnet)', 'crossSnap'),
      pref('Crosshair axis labels', 'crossLbl'),
      head('WATERMARK & BUTTONS'),
      row('Watermark', pick('Watermark', env.prefs().mark, [[false, 'Hidden'], [true, 'Symbol']], v => put('mark', v))),
      pref('Watermark includes timeframe', 'markTf'),
      pref('Chart navigation buttons', 'navBtns'),
      pref('Indicator pane fold buttons', 'paneBtns'),
      head('SCALES'),
      row('Text', color('Scale text', 'text'), pick('Text size', env.prefs().fs, [10, 11, 12, 14, 16].map(n => [n, String(n)] as [number, string]), v => put('fs', v))),
      row('Line', color('Scale line', 'line')),
      head('MARGINS'), num('Top', 'top', '%'), num('Bottom', 'bottom', '%'), num('Right', 'right', 'bars'),
    ],
    () => [
      head('PAPER TRADING (LOCAL)'),
      note('Local simulation in Replay only. No real orders and no API key.'),
      pref('Buy/Sell buttons in Replay', 'paperBtns'),
      pref('Paper position lines on chart', 'paperLine'),
      pref('Show paper PnL', 'paperPnl'),
    ],
    () => {
      const items = env.alerts.list();
      return [
        head('ALERTS ON DRAWINGS'),
        note('Alerts created from a drawing or price level fire at that fixed price while the app is open. They do not follow a moving trendline yet.'),
        row('New alert on this symbol', btn('Add alert', 'cs-btn', () => env.alerts.add())),
        ...(items.length
          ? items.map(a => h('div', { class: 'cs-row cs-alert' },
              h('span', null, h('b', null, a.key), h('small', null, `${a.text} · ${a.status}`)),
              btn('Delete', 'cs-btn', () => (env.alerts.remove(a.id), render()))))
          : [note('No alerts yet. Add one here, or from a selected drawing (Add alert).')]),
      ];
    },
    () => [
      head('EVENTS'),
      note('Company/news event data is not available for crypto markets in this app, so it is not shown. What can be marked from candle data itself: UTC day/week changes.'),
      pref('Mark UTC day changes', 'dayMark'),
      pref('Mark UTC week starts (Monday)', 'weekMark'),
    ],
  ];
  const btn = (t: string, cls: string, onClick: () => void) => h('button', { class: cls, onClick }, t);
  let tplOpen = false;
  function render(): void {
    const y = root.querySelector('.cs-main')?.scrollTop ?? 0;
    const nav = h('div', { class: 'cs-nav' }, ...ICONS.map(([name, d], i) => {
      const b = h('button', { class: i === tab ? 'on' : '', 'aria-label': name, 'data-tab': name, onClick: () => ((tab = i), (open = ''), (tplOpen = false), render()) });
      b.innerHTML = svg(d) + `<span>${name}</span>`;
      return b;
    }));
    const main = h('div', { class: 'cs-main' }, ...TABS[tab]());
    const tpls = env.templates.list();
    const tplMenu = tplOpen
      ? h('div', { class: 'cs-tplmenu' },
          btn('Save as template', 'cs-tplrow', () => (env.templates.save(), render())),
          ...tpls.map((name, i) => h('div', { class: 'cs-tplitem' },
            btn(name, 'cs-tplrow grow', () => ((tplOpen = false), env.templates.apply(i), render())),
            h('button', { class: 'cs-tpldel', 'aria-label': `Delete template ${name}`, onClick: () => (env.templates.remove(i), render()) }, '×'))),
          btn('Defaults', 'cs-tplrow', () => ((tplOpen = false), env.templates.defaults(), render())),
        )
      : null;
    root.replaceChildren(
      h('div', { class: 'cs-body' }, nav, main),
      ...(tplMenu ? [tplMenu] : []),
      h('div', { class: 'cs-foot' },
        btn('Template', 'cs-btn', () => ((tplOpen = !tplOpen), render())),
        h('i'), btn('Cancel', 'cs-btn', () => env.done(false)), btn('Ok', 'cs-btn ok', () => env.done(true))),
    );
    main.scrollTop = y;
  }
  render();
  return root;
}
