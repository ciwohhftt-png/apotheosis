/** Toolbar melayang untuk gambar terpilih (F9): warna, isi, tebal, jenis garis, kunci, clone, hapus. Hanya tampilan; logika di drawui.ts. */
import type { DStyle } from './draw';
import { ico } from './ui';
import { h } from './util';

export const COLORS: Array<[string, string]> = [
  ['#2962FF', 'Blue'], ['#089981', 'Green'], ['#F23645', 'Red'], ['#FF9800', 'Orange'],
  ['#9C27B0', 'Purple'], ['#00BCD4', 'Cyan'], ['#787B86', 'Gray'], ['#FFFFFF', 'White'],
  ['#131722', 'Black'], ['#FFEB3B', 'Yellow'], ['#E91E63', 'Pink'], ['#795548', 'Brown'],
  ['#4CAF50', 'Light green'], ['#03A9F4', 'Light blue'], ['#FF5722', 'Deep orange'], ['#607D8B', 'Blue gray'],
];
const DASH_NAME = ['Solid', 'Dashed', 'Dotted'];
const DASH_SVG = ['', '7 4', '2 4'];

export interface SelState {
  color: string;
  width: number;
  dash: number;
  fill: boolean;
  lock: boolean;
  /** Warna bisa diubah. */
  stylable: boolean;
  /** Tebal + jenis garis bisa diubah. */
  line: boolean;
  fillable: boolean;
  /** Jumlah TP posisi; 0 = bukan posisi. */
  tps: number;
}

export interface SelActions {
  settings(): void;
  style(patch: DStyle): void;
  lock(): void;
  clone(): void;
  tps(): void;
  del(): void;
}

export class SelBar {
  readonly el: HTMLElement;
  private s: SelState | null = null;
  private pal: HTMLElement;
  private color: HTMLButtonElement;
  private sw: HTMLElement;
  private fill: HTMLButtonElement;
  private width: HTMLButtonElement;
  private dash: HTMLButtonElement;
  private lock: HTMLButtonElement;
  private tp: HTMLButtonElement;

  constructor(a: SelActions) {
    const btn = (label: string, fn: () => void, ...kids: Array<Node | string>) => h('button', { class: 'sb', 'aria-label': label, title: label, onClick: fn }, ...kids);
    this.sw = h('span', { class: 'sw' });
    this.color = btn('Color', () => this.pal.classList.toggle('hide'), this.sw);
    this.fill = btn('Fill', () => a.style({ fill: !this.s?.fill }), 'Fill');
    this.width = btn('Line width', () => a.style({ width: ((this.s?.width ?? 1) % 4) + 1 }));
    this.dash = btn('Line style', () => a.style({ dash: ((this.s?.dash ?? 0) + 1) % 3 }));
    this.lock = btn('Lock drawing', () => a.lock());
    this.tp = btn('Take profit levels', () => a.tps());
    this.pal = h(
      'div',
      { class: 'selpal hide' },
      ...COLORS.map(([hex, name]) => {
        const c = h('span', { class: 'sw' });
        c.style.background = hex;
        return btn(name, () => {
          this.pal.classList.add('hide');
          a.style({ color: hex });
        }, c);
      }),
    );
    const row = h('div', { class: 'selrow' }, btn('Drawing settings', () => a.settings(), ico('gear', 18)), this.color, this.fill, this.width, this.dash, this.tp, this.lock, btn('Clone drawing', () => a.clone(), ico('copy', 18)), btn('Remove selected', () => a.del(), ico('trash', 18)));
    this.el = h('div', { class: 'selbar hide' }, row, this.pal);
  }

  show(s: SelState): void {
    this.s = s;
    this.el.classList.remove('hide');
    this.color.hidden = !s.stylable;
    this.fill.hidden = !s.fillable;
    this.width.hidden = this.dash.hidden = !s.stylable || !s.line;
    for (const b of [this.color, this.fill, this.width, this.dash]) b.disabled = s.lock;
    if (s.lock || !s.stylable) this.pal.classList.add('hide');
    this.tp.hidden = !s.tps;
    this.tp.disabled = s.lock;
    this.tp.textContent = `TP ${s.tps}`;
    this.sw.style.background = s.color;
    this.fill.classList.toggle('on', s.fill);
    this.fill.setAttribute('aria-pressed', String(s.fill));
    this.width.textContent = `${s.width}px`;
    this.dash.innerHTML = `<svg width="24" height="4" aria-hidden="true"><path d="M0 2H24" stroke="currentColor" stroke-width="2" stroke-dasharray="${DASH_SVG[s.dash]}"/></svg>`;
    this.dash.setAttribute('aria-label', `Line style: ${DASH_NAME[s.dash]}`);
    const l = s.lock ? 'Unlock drawing' : 'Lock drawing';
    this.lock.replaceChildren(ico(s.lock ? 'lock' : 'unlock', 18));
    this.lock.setAttribute('aria-label', l);
    this.lock.title = l;
    this.lock.classList.toggle('on', s.lock);
  }

  /**
   * Gambar hanya ada di pane harga, jadi toolbar ditaruh DI BAWAHNYA (di atas pane indikator) supaya tidak menutupi apa pun.
   * Tanpa ruang di bawah (indikator mati): atas atau bawah pane, pilih yang menutupi lebih sedikit pegangan.
   */
  place(pts: Array<{ x: number; y: number }>, chart: HTMLElement, paneH: number): void {
    const el = this.el;
    const barH = el.querySelector<HTMLElement>('.selrow')!.offsetHeight;
    const below = chart.clientHeight - paneH >= barH + 34;
    const low = Math.max(0, paneH - barH - 8);
    const hits = (top: number): number => pts.filter(p => p.y > top - 20 && p.y < top + barH + 20).length;
    const top = below ? paneH + 6 : hits(low) <= hits(52) ? low : 52;
    el.classList.toggle('low', top > paneH / 2);
    el.style.top = `${chart.offsetTop + top}px`;
  }

  hide(): void {
    this.s = null;
    this.el.classList.add('hide');
    this.pal.classList.add('hide');
  }
}
