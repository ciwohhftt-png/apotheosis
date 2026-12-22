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
  top: 10, bottom: 20, right: 6,
  grad: false, sep: '', line: '', crossStyle: 3, fs: 14, prec: 0, gridHC: '',
};
export type Prefs = typeof PREF_DEF;
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

export function cleanPrefs(v: unknown): Prefs {
  const o: Record<string, unknown> = { ...PREF_DEF };
  for (const [k, d] of Object.entries(PREF_DEF)) {
    const x = (v as Record<string, unknown> | null)?.[k];
    if (typeof x !== typeof d) continue;
    if (typeof d === 'string' && x !== '' && !HEX.test(x as string)) continue;
    o[k] = typeof x === 'number' ? Math.min(40, Math.max(0, x)) : x;
  }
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
const ICONS: Array<[string, string]> = [
  ['Candle', '<path d="M7 3v4m0 10v4M17 5v3m0 8v3M5 7h4v10H5zM15 8h4v8h-4z"/>'],
  ['Baris status', '<path d="M4 5h16M4 10h16M4 14h11M4 19h11"/>'],
  ['Skala', '<path d="M6 3v15h15M3 6l3-3 3 3M18 15l3 3-3 3"/>'],
  ['Kanvas', '<path d="M4 20l1-4L16 5l3 3L8 19z"/>'],
];

export interface SetEnv {
  prefs(): Prefs;
  setPrefs(p: Prefs): void;
  candle(): CandleColors;
  setCandle(c: CandleColors): void;
  flags(): { vol: boolean; grid: boolean; cd: boolean; tz: string; scale: string };
  setFlag(k: 'vol' | 'grid' | 'cd' | 'tz' | 'scale', v: any): void;
  done(ok: boolean): void;
}

export function chartSettingsBody(env: SetEnv): HTMLElement {
  const root = h('div', { class: 'settings chartset' });
  let tab = 0;
  let open = '';
  let menu = false;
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
  const color = (id: string, k: 'bg' | 'gridC' | 'gridHC' | 'cross' | 'text' | 'sep' | 'line') => sw(id, env.prefs()[k], c => put(k, c));
  const pair = (label: string, k: 'body' | 'border' | 'wick', a: keyof CandleColors, b: keyof CandleColors) =>
    pref(label, k, ...[a, b].map(f => sw(CANDLE_FIELDS.find(x => x[0] === f)![1], env.candle()[f], c => env.setCandle({ ...env.candle(), [f]: c }))));

  const TABS: Array<() => HTMLElement[]> = [
    () => [
      head('CANDLE'),
      pref('Warnai bar berdasarkan penutupan sebelumnya', 'prev'),
      pair('Badan', 'body', 'up', 'dn'),
      pair('Batas-Batas', 'border', 'bUp', 'bDn'),
      pair('Sumbu', 'wick', 'wUp', 'wDn'),
      head('MODIFIKASI DATA'),
      row('Presisi', pick('Presisi', env.prefs().prec, [[0, 'Bawaan'], ...[0, 1, 2, 3, 4, 5, 6].map(n => [n + 1, `${n} desimal`] as [number, string])], v => put('prec', v))),
      row('Zona waktu', pick('Zona waktu', env.flags().tz, [['local', 'Lokal (HP)'], ['utc', 'UTC']], v => env.setFlag('tz', v))),
    ],
    () => [
      head('INSTRUMEN'), pref('Judul', 'title'), pref('Nilai chart', 'ohlc'), flag('Volume', 'vol'),
      head('INDIKATOR'), pref('Judul dan nilai', 'indv'),
      check('Latar', env.prefs().lgBg > 0, v => put('lgBg', v ? 20 : 0)),
    ],
    () => [
      head('SKALA HARGA'),
      row('Mode skala', pick('Mode skala', env.flags().scale, [['auto', 'Otomatis'], ['log', 'Logaritmik'], ['pct', 'Persen']], v => env.setFlag('scale', v))),
      head('LABEL HARGA & GARIS'),
      pref('Label Tertumpuk Tidak Diperbolehkan', 'align'),
      flag('Hitung Mundur Ke Penutupan Bar', 'cd'),
      row('Simbol', pick('Simbol', `${+env.prefs().lastLbl}${+env.prefs().lastLine}`, [['11', 'Nilai, garis'], ['10', 'Nilai'], ['01', 'Garis'], ['00', 'Tersembunyi']],
        v => env.setPrefs({ ...env.prefs(), lastLbl: v[0] === '1', lastLine: v[1] === '1' }))),
    ],
    () => [
      row('Latar', pick('Jenis latar', env.prefs().grad, [[false, 'Solid'], [true, 'Gradasi']], v => put('grad', v)), color('Latar', 'bg')),
      check('Garis grid vertikal', env.flags().grid && env.prefs().gridV, v => (v && env.setFlag('grid', true), put('gridV', v)), color('Grid vertikal', 'gridC')),
      check('Garis grid horizontal', env.flags().grid && env.prefs().gridH, v => (v && env.setFlag('grid', true), put('gridH', v)), color('Grid horizontal', 'gridHC')),
      row('Pemisah panel', color('Pemisah panel', 'sep')),
      row('Garis kursor', color('Garis kursor', 'cross'), pick('Jenis kursor', env.prefs().crossStyle, [[0, 'Penuh'], [1, 'Titik'], [3, 'Putus']], v => put('crossStyle', v))),
      row('Tanda air', pick('Tanda air', env.prefs().mark, [[false, 'Tersembunyi'], [true, 'Simbol']], v => put('mark', v))),
      head('SKALA'),
      row('Teks', color('Teks skala', 'text'), pick('Ukuran teks', env.prefs().fs, [10, 11, 12, 14, 16].map(n => [n, String(n)] as [number, string]), v => put('fs', v))),
      row('Garis', color('Garis skala', 'line')),
      head('MARJIN'), num('Teratas', 'top', '%'), num('Dasar', 'bottom', '%'), num('Kanan', 'right', 'bar'),
    ],
  ];
  const btn = (t: string, cls: string, onClick: () => void) => h('button', { class: cls, onClick }, t);
  function render(): void {
    const y = root.querySelector('.cs-main')?.scrollTop ?? 0;
    const nav = h('div', { class: 'cs-nav' }, ...ICONS.map(([name, d], i) => {
      const b = h('button', { class: i === tab ? 'on' : '', 'aria-label': name, onClick: () => ((tab = i), (open = ''), render()) });
      b.innerHTML = svg(d);
      return b;
    }));
    const main = h('div', { class: 'cs-main' }, ...TABS[tab]());
    const extra = menu
      ? h('div', { class: 'cs-row' }, ...PRESETS.map(p => btn(p.label, 'cs-btn', () => (env.setCandle({ ...p.c }), render()))), btn('Reset', 'cs-btn', () => (env.setPrefs({ ...PREF_DEF }), render())))
      : '';
    root.replaceChildren(
      h('div', { class: 'cs-body' }, nav, main),
      extra,
      h('div', { class: 'cs-foot' }, btn('•••', 'cs-btn', () => ((menu = !menu), render())), h('i'), btn('Batal', 'cs-btn', () => env.done(false)), btn('Ok', 'cs-btn ok', () => env.done(true))),
    );
    main.scrollTop = y;
  }
  render();
  return root;
}
