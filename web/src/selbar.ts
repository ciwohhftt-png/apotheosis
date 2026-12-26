/** Toolbar melayang gambar terpilih (Tahap 5): gagang, Templates, warna garis/teks
 *  (popover grid swatch + opasitas), ketebalan 1-4, gaya garis, isian, Settings,
 *  Add alert, Lock, Remove, More. Hanya tampilan; logika di drawui.ts. */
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
  tcolor: string;
  opacity: number;
  width: number;
  dash: number;
  fill: boolean;
  lock: boolean;
  stylable: boolean;
  line: boolean;
  fillable: boolean;
  tps: number;
}

export interface SelTemplate { name: string; style: DStyle }

export interface SelActions {
  settings(): void;
  style(patch: DStyle): void;
  lock(): void;
  clone(): void;
  tps(): void;
  del(): void;
  alert(): void;
  more(): void;
  templates(): SelTemplate[];
  templateApply(t: SelTemplate): void;
  templateSave(): void;
  templateDelete(name: string): void;
}

type PopKind = 'color' | 'tcolor' | 'width' | 'dash' | 'templates' | null;

export class SelBar {
  readonly el: HTMLElement;
  private s: SelState | null = null;
  private pop: HTMLElement;
  private popKind: PopKind = null;
  private btns = new Map<string, HTMLButtonElement>();
  private swLine: HTMLElement;
  private swText: HTMLElement;
  private userTop: number | null = null;

  constructor(private a: SelActions) {
    // Fitur19: tiap tombol berlabel teks kecil (dulu ikon saja tanpa label).
    const btn = (key: string, label: string, short: string, fn: () => void, ...kids: Array<Node | string>) => {
      const b = h('button', { class: 'sb', 'data-sb': key, 'aria-label': label, title: label, onClick: fn },
        h('span', { class: 'sb-ic' }, ...kids), h('small', null, short)) as HTMLButtonElement;
      this.btns.set(key, b);
      return b;
    };
    const grip = h('button', { class: 'sb sb-grip', 'aria-label': 'Move toolbar', title: 'Move toolbar' }, ico('grip', 18)) as HTMLButtonElement;
    this.dragGrip(grip);
    this.swLine = h('span', { class: 'sw' });
    this.swText = h('span', { class: 'sw sw-text' }, 'A');
    // Fitur19: urutan yang paling sering dipakai di depan; sisanya bisa
    // digeser horizontal dalam SATU baris (dulu 13 tombol membungkus jadi
    // 2 baris 290x101 menutupi chart).
    const row = h('div', { class: 'selrow' },
      grip,
      btn('color', 'Color', 'Color', () => this.togglePop('color'), this.swLine),
      btn('width', 'Line width', 'Width', () => this.togglePop('width'), h('span', { class: 'sb-val' }, '1px')),
      btn('dash', 'Line style', 'Style', () => this.togglePop('dash'), h('span', { class: 'sb-val' })),
      btn('settings', 'Drawing settings', 'Setup', () => { this.closePop(); a.settings(); }, ico('gear', 18)),
      btn('alert', 'Add alert', 'Alarm', () => { this.closePop(); a.alert(); }, ico('alarm', 18)),
      btn('lock', 'Lock drawing', 'Lock', () => a.lock(), ico('unlock', 18)),
      btn('del', 'Remove selected', 'Remove', () => a.del(), ico('trash', 18)),
      btn('more', 'More drawing actions', 'More', () => { this.closePop(); a.more(); }, ico('more', 18)),
      btn('templates', 'Templates', 'Templates', () => this.togglePop('templates'), ico('grid', 18)),
      btn('tcolor', 'Text color', 'Text', () => this.togglePop('tcolor'), this.swText),
      btn('fill', 'Fill', 'Fill', () => a.style({ fill: !this.s?.fill }), ico('area', 18)),
      btn('tps', 'Take profit levels', 'TP', () => a.tps(), h('span', { class: 'sb-val' }, 'TP')),
    );
    this.pop = h('div', { class: 'selpop hide' });
    this.el = h('div', { class: 'selbar hide' }, row, this.pop);
  }

  private dragGrip(grip: HTMLButtonElement): void {
    grip.addEventListener('pointerdown', e => {
      e.preventDefault();
      const y0 = e.clientY;
      const top0 = this.el.offsetTop;
      grip.setPointerCapture(e.pointerId);
      const mv = (ev: PointerEvent): void => {
        this.userTop = Math.max(0, top0 + ev.clientY - y0);
        this.el.style.top = `${this.userTop}px`;
      };
      const up = (): void => {
        grip.removeEventListener('pointermove', mv);
        grip.removeEventListener('pointerup', up);
      };
      grip.addEventListener('pointermove', mv);
      grip.addEventListener('pointerup', up);
    });
  }

  private closePop(): void {
    this.popKind = null;
    this.pop.classList.add('hide');
    this.pop.replaceChildren();
  }

  private togglePop(kind: Exclude<PopKind, null>): void {
    if (this.popKind === kind) return this.closePop();
    this.popKind = kind;
    this.pop.classList.remove('hide');
    this.pop.replaceChildren(...this.popBody(kind));
  }

  private colorGrid(cur: string, apply: (hex: string) => void): HTMLElement {
    return h('div', { class: 'selpal' }, ...COLORS.map(([hex, name]) => {
      const c = h('span', { class: 'sw' + (hex === cur ? ' on' : '') });
      c.style.background = hex;
      return h('button', { class: 'sb-sw', 'aria-label': name, title: name, onClick: () => { apply(hex); this.closePop(); } }, c);
    }));
  }

  private popBody(kind: Exclude<PopKind, null>): Node[] {
    const s = this.s;
    if (!s) return [];
    if (kind === 'color' || kind === 'tcolor') {
      const isLine = kind === 'color';
      const val = h('span', { class: 'selpop-val' }, `${Math.round(s.opacity * 100)}%`);
      const slider = h('input', { class: 'selpop-range', type: 'range', min: '5', max: '100', step: '5', value: String(Math.round(s.opacity * 100)), 'aria-label': 'Opacity' }) as HTMLInputElement;
      slider.addEventListener('input', () => {
        val.textContent = `${slider.value}%`;
        this.a.style({ opacity: Number(slider.value) / 100 });
      });
      const checker = h('div', { class: 'selpop-checker' }, slider);
      checker.style.setProperty('--c', isLine ? s.color : s.tcolor);
      return [
        h('div', { class: 'selpop-title' }, isLine ? 'Line color' : 'Text color'),
        this.colorGrid(isLine ? s.color : s.tcolor, hex => this.a.style(isLine ? { color: hex } : { tcolor: hex })),
        h('div', { class: 'selpop-op' }, h('span', null, 'Opacity'), checker, val),
      ];
    }
    if (kind === 'width') {
      return [h('div', { class: 'selpop-title' }, 'Line width'),
        h('div', { class: 'selpop-list' }, ...[1, 2, 3, 4].map(w =>
          h('button', { class: 'selpop-row' + (w === s.width ? ' on' : ''), 'aria-label': `${w}px`, onClick: () => { this.a.style({ width: w }); this.closePop(); } },
            h('span', { class: 'selpop-line', style: `height:${w}px` }), `${w}px`)))];
    }
    if (kind === 'dash') {
      return [h('div', { class: 'selpop-title' }, 'Line style'),
        h('div', { class: 'selpop-list' }, ...DASH_NAME.map((name, i) =>
          h('button', { class: 'selpop-row' + (i === s.dash ? ' on' : ''), 'aria-label': name, onClick: () => { this.a.style({ dash: i }); this.closePop(); } },
            h('span', { class: 'selpop-dash', html: `<svg width="44" height="4" aria-hidden="true"><path d="M0 2H44" stroke="currentColor" stroke-width="2" stroke-dasharray="${DASH_SVG[i]}"/></svg>` }), name)))];
    }
    const tpls = this.a.templates();
    return [h('div', { class: 'selpop-title' }, 'Templates'),
      h('div', { class: 'selpop-list' },
        ...(tpls.length ? tpls.map(t => h('div', { class: 'selpop-tpl' },
          h('button', { class: 'selpop-row', 'aria-label': `Apply template ${t.name}`, onClick: () => { this.a.templateApply(t); this.closePop(); } },
            h('span', { class: 'sw', style: `background:${t.style.color ?? '#2962FF'}` }), t.name),
          h('button', { class: 'selpop-del', 'aria-label': `Delete template ${t.name}`, onClick: () => { this.a.templateDelete(t.name); this.pop.replaceChildren(...this.popBody('templates')); } }, ico('trash', 16)),
        )) : [h('p', { class: 'selpop-note' }, 'No templates yet. Save the current style as one.')]),
        h('button', { class: 'selpop-row selpop-save', 'aria-label': 'Save as template', onClick: () => { this.closePop(); this.a.templateSave(); } }, ico('plus', 16), 'Save current style'),
      )];
  }

  show(s: SelState): void {
    this.s = s;
    this.el.classList.remove('hide');
    const b = (k: string) => this.btns.get(k)!;
    b('color').hidden = !s.stylable;
    b('tcolor').hidden = !s.stylable;
    b('fill').hidden = !s.fillable;
    b('width').hidden = b('dash').hidden = !s.stylable || !s.line;
    for (const k of ['templates', 'color', 'tcolor', 'fill', 'width', 'dash']) b(k).disabled = s.lock;
    if (s.lock || !s.stylable) this.closePop();
    b('tps').hidden = !s.tps;
    b('tps').disabled = s.lock;
    b('tps').querySelector('.sb-val')!.textContent = `TP ${s.tps}`;
    this.swLine.style.background = s.color;
    this.swLine.style.opacity = String(s.opacity);
    this.swText.style.color = s.tcolor;
    this.swText.style.borderColor = s.tcolor;
    b('fill').classList.toggle('on', s.fill);
    b('fill').setAttribute('aria-pressed', String(s.fill));
    b('width').querySelector('.sb-val')!.textContent = `${s.width}px`;
    b('dash').querySelector('.sb-val')!.innerHTML = `<svg width="24" height="4" aria-hidden="true"><path d="M0 2H24" stroke="currentColor" stroke-width="2" stroke-dasharray="${DASH_SVG[s.dash]}"/></svg>`;
    b('dash').setAttribute('aria-label', `Line style: ${DASH_NAME[s.dash]}`);
    const l = s.lock ? 'Unlock drawing' : 'Lock drawing';
    b('lock').querySelector('.sb-ic')!.replaceChildren(ico(s.lock ? 'lock' : 'unlock', 18));
    b('lock').querySelector('small')!.textContent = s.lock ? 'Unlock' : 'Lock';
    b('lock').setAttribute('aria-label', l);
    b('lock').title = l;
    b('lock').classList.toggle('on', s.lock);
  }

  place(pts: Array<{ x: number; y: number }>, chart: HTMLElement, paneH: number): void {
    if (this.userTop !== null) { this.el.style.top = `${this.userTop}px`; return; }
    const el = this.el;
    const barH = el.offsetHeight || 56;
    // Dekat objek (spec toolbar melayang): di bawah handle terbawah, atau di
    // atas handle teratas bila tidak muat; tidak menimpa header/legend.
    const ys = pts.map(p => p.y);
    const belowTop = (ys.length ? Math.max(...ys) : paneH / 2) + 14;
    const aboveTop = (ys.length ? Math.min(...ys) : paneH / 2) - barH - 14;
    let top = belowTop + barH <= paneH - 4 ? belowTop : aboveTop >= 56 ? aboveTop : Math.max(56, paneH - barH - 8);
    top = Math.max(56, Math.min(top, Math.max(56, paneH - barH - 4)));
    el.classList.toggle('low', top > paneH / 2);
    el.style.top = `${chart.offsetTop + top}px`;
  }

  hide(): void {
    this.s = null;
    this.userTop = null;
    this.el.classList.add('hide');
    this.closePop();
  }
}
