/**
 * Mode laptop (F5): toolbar atas, rail gambar kiri (kategori + flyout), bar bawah (jam + Auto/Log/%) dan panel kanan.
 * F6: panel kanan = tabel watchlist (watchui.ts) dengan splitter seret lebar (st.rpw) + rail kanan (tombol Watchlist).
 * Dibangun sekali di konstruktor, tetapi HANYA terpasang di DOM selama html[data-layout=laptop] (mount/unmount),
 * jadi DOM mode HP tidak berubah sama sekali. Komponen dipakai ulang, tidak digandakan: tombol simbol, bar skala dan
 * halaman watchlist dipindah ke slot laptop saat mount dan dikembalikan lewat ctx.restore() saat unmount.
 * Logika (gambar, TF, tipe chart, indikator, fullscreen) tetap di main.ts / drawui.ts; modul ini hanya tampilan + pemanggil.
 * F7: bar bawah memuat rentang 1D 5D 1M 3M 6M YTD 1Y 5Y All (logika di rangectl.ts; di sini hanya tombol + sorotan).
 * F8: pintasan alat Alt+T/H/V/F, chip pintasan di flyout + tooltip tombol, menu klik kanan chart (gambar: Clone/Delete; area kosong: reset tampilan,
 * hapus/kunci/sembunyikan semua gambar), navigasi panah di menu. Space+seret dan kursor per alat ada di drawui.ts. Hanya aktif saat mode laptop terpasang.
 * Tombol untuk fitur yang belum ada (Alert, Compare, go-to) sengaja TIDAK digambar.
 */
import { ObjTree } from './objtree';
import type { TreeCtx } from './objtree';
import type { DrawKind, Drawing } from './draw';
import { TOOLS } from './drawui';
import type { DrawController } from './drawui';
import { EXCHANGES } from './exchanges';
import { RANGES } from './ranges';
import type { RangeId } from './ranges';
import { RP_DEF, RP_MAX, RP_MIN, clampRpw } from './store';
import type { State } from './store';
import { TFS } from './tf';
import type { ChartType, Market, TF } from './types';
import { ico } from './ui';
import { clockText, h } from './util';

export interface LaptopCtx {
  tree: TreeCtx;
  st: State;
  draw: DrawController;
  /** Node mode HP yang dipindah ke slot laptop saat mount. */
  symBtn: HTMLElement;
  scaleBar: HTMLElement;
  pgWatch: HTMLElement;
  /** Kembalikan ketiga node itu ke tempat asalnya di mode HP (dipanggil saat unmount). */
  restore: () => void;
  market: () => Market;
  tf: () => TF;
  page: () => 'chart' | 'watch' | 'menu';
  fs: () => boolean;
  /** Status tombol rentang (F7): active = menyala, busy = sedang memuat data. */
  range: () => { active: RangeId | null; busy: RangeId | null };
  act: {
    setTf: (id: string) => void;
    allTf: () => void;
    chartType: () => void;
    indicators: () => void;
    menu: () => void;
    closeMenu: () => void;
    layout: () => void;
    technicals: () => void;
    multi: () => void;
    alerts: () => void;
    compare: () => void;
    guide: () => void;
    chartSettings: () => void;
    screenshot: () => void;
    replay: () => void;
    fullscreen: () => void;
    watch: () => void;
    tree: () => void;
    range: (id: RangeId) => void;
    /** Simpan lebar panel kanan (px) setelah diseret / diatur keyboard / direset. */
    panelWidth: (w: number) => void;
    /** Menu klik kanan: zoom bawaan + gulir ke bar terakhir + sumbu harga otomatis. */
    resetView: () => void;
  };
}

/** Pintasan alat (Alt + huruf; `code` = tombol fisik supaya tidak terpengaruh tata letak / Alt di macOS). */
export const TOOL_KEYS: Partial<Record<DrawKind, { code: string; label: string }>> = {
  trend: { code: 'KeyT', label: 'Alt+T' },
  hline: { code: 'KeyH', label: 'Alt+H' },
  vline: { code: 'KeyV', label: 'Alt+V' },
  fib: { code: 'KeyF', label: 'Alt+F' },
};

/** Sedang mengetik di kolom isian: pintasan huruf tidak boleh mencuri tombol. */
const typing = (t: EventTarget | null): boolean => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** Nama lengkap alat di flyout (TOOLS.label hanya untuk tray HP yang sempit). */
export const TOOL_NAME: Record<DrawKind, string> = {
  trend: 'Trend line',
  ray: 'Ray',
  extended: 'Extended line',
  arrow: 'Arrow',
  hline: 'Horizontal line',
  vline: 'Vertical line',
  channel: 'Parallel channel',
  fib: 'Fib retracement',
  fibext: 'Fib extension',
  rect: 'Rectangle',
  measure: 'Measure',
  text: 'Text',
  long: 'Long position',
  short: 'Short position',
  brush: 'Brush',
  circle: 'Circle',
  zoom: 'Zoom box',
};

/**
 * Kategori rail kiri, urutan mengikuti NOTES.md "Referensi TradingView": Trend, Fibonacci, bentuk, anotasi, ukur.
 * Kategori berisi 1 alat = tombol langsung (tanpa flyout); >= 2 alat = flyout. Alat baru Tahap E cukup masuk ke sini.
 */
export const CATS: Array<{ id: string; label: string; kinds: DrawKind[] }> = [
  { id: 'trend', label: 'Trend lines', kinds: ['trend', 'extended', 'arrow', 'ray', 'brush', 'hline', 'vline', 'channel'] },
  { id: 'fib', label: 'Fibonacci', kinds: ['fib', 'fibext'] },
  { id: 'position', label: 'Positions', kinds: ['long', 'short'] },
  { id: 'shapes', label: 'Shapes', kinds: ['rect', 'circle'] },
  { id: 'annot', label: 'Annotation', kinds: ['text'] },
  { id: 'measure', label: 'Measure', kinds: ['measure', 'zoom'] },
];

const TYPE_ICON: Record<ChartType, string> = { candles: 'candles', hollow: 'candles', bars: 'bars', line: 'chart', area: 'area', baseline: 'spline', ha: 'candles' };
const iconOf = (k: DrawKind): string => TOOLS.find(t => t.kind === k)?.icon ?? 'trend';

interface FlyItem {
  icon: string;
  label: string;
  k?: string;
  /** Chip pintasan di kanan (mis. Alt+T). */
  kb?: string;
  /** Garis pemisah di atas item. */
  sep?: boolean;
  on?: boolean;
  disabled?: boolean;
  run: () => void;
}

interface CatBtn {
  id: string;
  label: string;
  kinds: DrawKind[];
  btn: HTMLButtonElement;
  /** Alat terakhir yang dipilih di kategori ini (ikon tombol mengikutinya). */
  last: DrawKind;
  shown: DrawKind | null;
}

export class LaptopUi {
  readonly top: HTMLElement;
  readonly left: HTMLElement;
  readonly right: HTMLElement;
  readonly rail: HTMLElement;
  readonly bottom: HTMLElement;
  readonly scrim: HTMLElement;
  readonly fsx: HTMLElement;
  mounted = false;

  private symSlot: HTMLElement;
  private tfs: HTMLElement;
  private typeBtn: HTMLButtonElement;
  private undoBtn: HTMLButtonElement;
  private redoBtn: HTMLButtonElement;
  private menuBtn: HTMLButtonElement;
  private railWatch: HTMLButtonElement;
  private railTree: HTMLButtonElement;
  private tree: ObjTree;
  private split: HTMLElement;
  private drag: { id: number; x0: number; w0: number } | null = null;
  private fsBtn: HTMLButtonElement;
  private cursorBtn: HTMLButtonElement;
  private magBtn: HTMLButtonElement;
  private lockBtn: HTMLButtonElement;
  private hideBtn: HTMLButtonElement;
  private clock: HTMLElement;
  private rangeBtns: HTMLButtonElement[] = [];
  private cats: CatBtn[] = [];
  private tfSig = '';
  private fly: { el: HTMLElement; owner: HTMLElement | null } | null = null;
  private timer = 0;

  constructor(private c: LaptopCtx) {
    const { act, draw } = c;
    const tb = (label: string, icon: string, text: string, fn: () => void, cls = '', isz = 18, tip = label): HTMLButtonElement =>
      h('button', { class: ('lb ' + cls).trim(), 'aria-label': label, title: tip, onClick: fn }, ico(icon, isz, 2), text ? h('span', null, text) : null);
    const sep = (): HTMLElement => h('span', { class: 'lt-sep' });

    /* ---- toolbar atas ---- */
    this.menuBtn = tb('Menu', 'menu', '', act.menu, 'lb-i', 20);
    this.symSlot = h('span', { class: 'lt-symslot' });
    this.tfs = h('div', { class: 'lt-tfs' });
    const allTf = tb('All timeframes', 'down', '', act.allTf, 'lb-i lb-s', 14);
    this.typeBtn = tb('Chart type', 'candles', '', act.chartType, 'lb-ty');
    const indBtn = tb('Indicators', 'tvind', 'Indicators', act.indicators);
    const rpBtn = tb('Bar Replay', 'replay', 'Replay', act.replay);
    this.undoBtn = tb('Undo last change', 'tvundo', '', () => draw.undo(true), 'lb-i', 16, 'Undo (Ctrl+Z)');
    this.redoBtn = tb('Redo last change', 'tvredo', '', () => draw.redo(true), 'lb-i', 16, 'Redo (Ctrl+Y)');
    this.undoBtn.disabled = true;
    this.redoBtn.disabled = true;
    this.fsBtn = tb('Toggle fullscreen', 'full', '', act.fullscreen, 'lb-i');
    const layBtn = tb('Layout', 'phone', '', act.layout, 'lb-i');
    const proBtn = tb('Chart Pro', 'chart', '', () => (window as any).__apoOpenChart?.(), 'lb-i');
    const alBtn = tb('Price alert', 'alarm', 'Alert', act.alerts);
    const cmpBtn = tb('Compare', 'plus', '', act.compare, 'lb-i');
    const mcBtn = tb('Multi-chart', 'grid', '', act.multi, 'lb-i');
    const taBtn = tb('Technicals', 'chart', '', act.technicals, 'lb-i');
    const gearBtn = tb('Chart settings', 'gear', '', act.chartSettings, 'lb-i');
    const helpBtn = tb('How to use', 'help', '', act.guide, 'lb-i');
    const camBtn = tb('Screenshot', 'camera', '', act.screenshot, 'lb-i');
    this.top = h(
      'div',
      { class: 'lt-top', role: 'toolbar', 'aria-label': 'Chart toolbar' },
      this.menuBtn,
      sep(),
      this.symSlot,
      cmpBtn,
      sep(),
      this.tfs,
      allTf,
      sep(),
      this.typeBtn,
      sep(),
      indBtn,
      mcBtn,
      alBtn,
      rpBtn,
      sep(),
      this.undoBtn,
      this.redoBtn,
      h('span', { class: 'grow' }),
      taBtn, proBtn, gearBtn, helpBtn,
      this.fsBtn,
      camBtn,
      layBtn,
    );

    /* ---- rail kiri ---- */
    const rb = (label: string, icon: string, fn: () => void, extra: Record<string, string> = {}, cls = '', tip = label): HTMLButtonElement =>
      h('button', { class: ('rb ' + cls).trim(), 'aria-label': label, title: tip, ...extra, onClick: fn }, ico(icon, 20, 1.8));
    this.cursorBtn = rb('Cursor', 'cursor', () => draw.cursor(), { 'data-cat': 'cursor' }, '', 'Cursor (Esc)');
    this.left = h('div', { class: 'lt-left', role: 'toolbar', 'aria-orientation': 'vertical', 'aria-label': 'Drawing tools' }, this.cursorBtn);
    for (const cat of CATS) {
      const direct = cat.kinds.length === 1;
      const btn: HTMLButtonElement = rb(
        cat.label,
        iconOf(cat.kinds[0]),
        () => (direct ? draw.pick(cat.kinds[0]) : this.openCat(cat.id)),
        direct ? { 'data-cat': cat.id, 'data-k': cat.kinds[0] } : { 'data-cat': cat.id },
        direct ? '' : 'fly',
      );
      this.cats.push({ ...cat, btn, last: cat.kinds[0], shown: cat.kinds[0] });
      this.left.append(btn);
    }
    this.left.append(h('span', { class: 'lt-hsep' }));
    this.magBtn = rb('Magnet', 'magnet', () => draw.setMagnet(!draw.magnet, true), { 'data-act': 'magnet', 'aria-pressed': 'false' });
    this.lockBtn = rb('Lock all drawings', 'unlock', () => draw.setLock(!draw.locked, true), { 'data-act': 'lock', 'aria-pressed': 'false' });
    this.hideBtn = rb('Hide all drawings', 'eye', () => draw.setHide(!draw.hideAll, true), { 'data-act': 'hide', 'aria-pressed': 'false' });
    const trash: HTMLButtonElement = rb('Remove drawings', 'trash', () => this.openTrash(trash), { 'data-act': 'trash' }, 'fly');
    this.left.append(this.magBtn, this.lockBtn, this.hideBtn, trash);

    /* ---- bar bawah: rentang 1D..All (F7) | jam | bar skala (dipasang saat mount) ---- */
    this.rangeBtns = RANGES.map(r =>
      h('button', { class: 'rg', 'data-r': r.id, title: r.title, 'aria-label': 'Range: ' + r.title, 'aria-pressed': 'false', 'aria-busy': 'false', onClick: () => act.range(r.id) }, r.id),
    );
    this.clock = h('span', { class: 'lt-clock', title: 'Chart time' });
    this.bottom = h('div', { class: 'lt-bottom' }, h('div', { class: 'lt-ranges', role: 'group', 'aria-label': 'Date range' }, ...this.rangeBtns), h('span', { class: 'grow' }), this.clock);

    /* ---- panel kanan (tabel watchlist) + splitter seret lebar + rail kanan (F6; hanya ikon yang benar-benar berfungsi) ---- */
    this.split = h('div', { class: 'lt-split', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Resize panel', title: 'Drag to resize (double-click to reset)', tabindex: '0', 'aria-valuemin': RP_MIN });
    this.split.addEventListener('pointerdown', this.onSplitDown);
    this.split.addEventListener('pointermove', this.onSplitMove);
    this.split.addEventListener('pointerup', this.onSplitUp);
    this.split.addEventListener('pointercancel', this.onSplitUp);
    this.split.addEventListener('dblclick', () => this.setPanelW(RP_DEF, true));
    this.split.addEventListener('keydown', this.onSplitKey);
    this.right = h('div', { class: 'lt-right' }, this.split);
    this.railWatch = rb('Watchlist', 'tvwatch', act.watch, { 'data-act': 'watch', 'aria-pressed': 'true' });
    this.rail = h('div', { class: 'lt-rail', role: 'toolbar', 'aria-orientation': 'vertical', 'aria-label': 'Side panels' }, this.railWatch);
    this.railTree = rb('Object tree', 'tree', act.tree, { 'data-act': 'tree', 'aria-pressed': 'false' });
    this.rail.append(this.railTree);
    this.tree = new ObjTree(c.tree);
    this.right.append(this.tree.el);
    this.scrim = h('div', { class: 'lt-scrim', onClick: () => act.closeMenu() });
    this.fsx = h('button', { class: 'lt-fsx', 'aria-label': 'Exit fullscreen', title: 'Exit fullscreen', onClick: () => act.fullscreen() }, ico('unfull', 16, 2));
    draw.onContext = (x, y, d) => this.openCtx(x, y, d);
  }

  /* ---------------- pasang / lepas ---------------- */

  mount(pgChart: HTMLElement, chartWrap: HTMLElement, app: HTMLElement): void {
    if (this.mounted) return;
    this.mounted = true;
    const c = this.c;
    this.symSlot.append(c.symBtn);
    this.bottom.append(c.scaleBar);
    this.right.append(c.pgWatch);
    pgChart.append(this.top, this.left, this.right, this.rail, this.bottom);
    this.setPanelW(c.st.rpw, false);
    chartWrap.append(this.fsx);
    app.append(this.scrim);
    document.addEventListener('pointerdown', this.onDoc, true);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.onResize);
    this.timer = window.setInterval(() => this.tick(), 1000);
    this.tfSig = '';
    this.sync();
  }

  unmount(): void {
    if (!this.mounted) return;
    this.mounted = false;
    this.closeFly();
    this.endDrag();
    window.clearInterval(this.timer);
    document.removeEventListener('pointerdown', this.onDoc, true);
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('resize', this.onResize);
    for (const e of [this.top, this.left, this.right, this.rail, this.bottom, this.fsx, this.scrim]) e.remove();
    this.c.restore();
  }

  /* ---------------- sinkron status ---------------- */

  /** Selaraskan semua tombol dengan state (dipanggil main.ts tiap TF / simbol / tipe / alat / undo / fullscreen / panel berubah). */
  sync(): void {
    if (!this.mounted) return;
    const { st, draw } = this.c;
    this.syncTfs();

    const ty = st.type;
    if (this.typeBtn.getAttribute('data-type') !== ty) {
      this.typeBtn.setAttribute('data-type', ty);
      this.typeBtn.replaceChildren(ico(TYPE_ICON[ty], 18, 2), ico('down', 12, 2.4));
    }
    this.undoBtn.disabled = !draw.canUndo;
    this.redoBtn.disabled = !draw.canRedo;

    const tool = draw.tool;
    this.cursorBtn.classList.toggle('on', !tool);
    for (const e of this.cats) {
      const on = !!tool && e.kinds.includes(tool);
      if (on && tool) e.last = tool;
      e.btn.classList.toggle('on', on);
      if (e.shown !== e.last) {
        e.shown = e.last;
        e.btn.replaceChildren(ico(iconOf(e.last), 20, 1.8));
      }
    }
    this.flip(this.magBtn, draw.magnet, 'magnet', 'magnet');
    this.flip(this.lockBtn, draw.locked, 'lock', 'unlock');
    this.flip(this.hideBtn, draw.hideAll, 'eyeoff', 'eye');

    this.right.classList.toggle('off', !st.rp);
    const tree = st.rp && st.rpTab === 'tree';
    const watch = st.rp && !tree;
    this.c.pgWatch.classList.toggle('on', watch);
    this.tree.el.classList.toggle('hide', !tree);
    if (tree) this.tree.render();
    this.flip(this.railWatch, watch, 'tvwatch', 'tvwatch');
    this.flip(this.railTree, tree, 'tree', 'tree');
    this.flip(this.fsBtn, this.c.fs(), 'unfull', 'full');
    this.menuBtn.classList.toggle('on', this.c.page() === 'menu');
    const rs = this.c.range();
    for (const b of this.rangeBtns) {
      const id = b.getAttribute('data-r');
      const on = rs.active === id;
      const busy = rs.busy === id;
      b.classList.toggle('on', on);
      b.classList.toggle('busy', busy);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-busy', String(busy));
    }
    this.tick();
  }

  /** Tombol toggle: kelas `on` + aria-pressed + ikon (ikonOn / ikonOff) bila berubah. */
  private flip(b: HTMLButtonElement, on: boolean, iconOn: string, iconOff: string, size = 20): void {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    const want = on ? iconOn : iconOff;
    if (b.getAttribute('data-i') !== want) {
      b.setAttribute('data-i', want);
      b.replaceChildren(ico(want, size, size === 20 ? 1.8 : 2));
    }
  }

  /** TF cepat = favorit yang didukung bursa simbol aktif, urut seperti daftar TF, ditambah TF aktif bila bukan favorit. */
  private syncTfs(): void {
    const { st } = this.c;
    const m = this.c.market();
    const cur = this.c.tf();
    const sig = `${m.ex}|${m.type}|${cur.id}|${st.favTf.join(',')}`;
    if (sig === this.tfSig) return;
    this.tfSig = sig;
    const ids = TFS.filter(t => (st.favTf.includes(t.id) && EXCHANGES[m.ex].supports(m, t)) || t.id === cur.id).map(t => t.id);
    this.tfs.replaceChildren(
      ...ids.map(id => h('button', { class: 'lb tfb' + (id === cur.id ? ' on' : ''), 'data-tf': id, title: id, 'aria-label': 'Timeframe ' + id, onClick: () => this.c.act.setTf(id) }, id)),
    );
  }

  private tick(): void {
    const t = clockText(this.c.st.tz);
    if (this.clock.textContent !== t) this.clock.textContent = t;
  }

  /* ---------------- panel kanan: lebar + splitter (F6) ---------------- */

  /** Lebar panel kanan (px), dijepit ke RP_MIN..min(RP_MAX, 50% lebar jendela). persist = simpan ke state lewat main.ts. */
  private setPanelW(w: number, persist: boolean): void {
    const max = Math.min(RP_MAX, Math.floor(window.innerWidth * 0.5));
    const v = clampRpw(w, max);
    this.right.style.width = v + 'px';
    this.split.setAttribute('aria-valuenow', String(v));
    this.split.setAttribute('aria-valuemax', String(Math.max(RP_MIN, max)));
    if (persist) this.c.act.panelWidth(v);
  }

  private endDrag(): void {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    try {
      this.split.releasePointerCapture(d.id);
    } catch {
      /* sudah lepas */
    }
    this.split.classList.remove('drag');
    document.documentElement.classList.remove('lt-dragging');
  }

  private onSplitDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    this.closeFly();
    this.split.setPointerCapture(e.pointerId);
    this.drag = { id: e.pointerId, x0: e.clientX, w0: this.right.getBoundingClientRect().width };
    this.split.classList.add('drag');
    document.documentElement.classList.add('lt-dragging');
  };

  private onSplitMove = (e: PointerEvent): void => {
    const d = this.drag;
    if (d && e.pointerId === d.id) this.setPanelW(d.w0 + d.x0 - e.clientX, false);
  };

  private onSplitUp = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.endDrag();
    this.setPanelW(this.right.getBoundingClientRect().width, true);
  };

  private onSplitKey = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.shiftKey ? 48 : 16;
    const w = this.right.getBoundingClientRect().width;
    this.setPanelW(e.key === 'ArrowLeft' ? w + step : w - step, true);
  };

  /* ---------------- flyout ---------------- */

  private openCat(id: string): void {
    const e = this.cats.find(x => x.id === id);
    if (!e) return;
    const draw = this.c.draw;
    this.openFly(
      e.btn,
      e.kinds.map(k => ({
        icon: iconOf(k),
        label: TOOL_NAME[k],
        k,
        kb: TOOL_KEYS[k]?.label,
        on: draw.tool === k,
        run: () => {
          if (draw.tool !== k) draw.pick(k);
        },
      })),
    );
  }

  private openTrash(btn: HTMLElement): void {
    const draw = this.c.draw;
    this.openFly(btn, [
      { icon: 'trash', label: 'Delete selected drawing', k: 'del', kb: 'Del', disabled: !draw.layer.sel, run: () => draw.del() },
      { icon: 'clear', label: 'Remove all drawings', k: 'clear', disabled: !draw.store.items.length, run: () => draw.clearAll() },
    ]);
  }

  private buildFly(items: FlyItem[]): HTMLElement {
    const kids: Array<HTMLElement | null> = [];
    for (const it of items) {
      if (it.sep) kids.push(h('div', { class: 'fsep', role: 'separator' }));
      kids.push(
        h(
          'button',
          {
            class: 'fi' + (it.on ? ' on' : ''),
            role: 'menuitem',
            'data-k': it.k,
            disabled: it.disabled,
            onClick: () => {
              this.closeFly();
              it.run();
            },
          },
          ico(it.icon, 18, 1.8),
          h('span', { class: 'fl' }, it.label),
          it.kb ? h('span', { class: 'fk' }, it.kb) : null,
          it.on ? ico('check', 16, 2.2) : null,
        ),
      );
    }
    return h('div', { class: 'lt-fly', role: 'menu' }, ...kids);
  }

  private openFly(owner: HTMLElement, items: FlyItem[]): void {
    const again = this.fly?.owner === owner;
    this.closeFly();
    if (again) return; // ketuk tombol yang sama = tutup
    const el = this.buildFly(items);
    document.body.append(el);
    const r = owner.getBoundingClientRect();
    el.style.left = Math.round(r.right + 4) + 'px';
    el.style.top = Math.max(4, Math.min(Math.round(r.top), window.innerHeight - el.offsetHeight - 6)) + 'px';
    owner.classList.add('open');
    this.fly = { el, owner };
  }

  /** Menu di titik kursor (klik kanan chart), dijepit ke dalam jendela; fokus ke item pertama supaya panah/Enter langsung bekerja. */
  private openMenuAt(x: number, y: number, items: FlyItem[]): void {
    this.closeFly();
    const el = this.buildFly(items);
    document.body.append(el);
    el.style.left = Math.max(4, Math.min(Math.round(x) + 2, window.innerWidth - el.offsetWidth - 6)) + 'px';
    el.style.top = Math.max(4, Math.min(Math.round(y) + 2, window.innerHeight - el.offsetHeight - 6)) + 'px';
    this.fly = { el, owner: null };
    el.querySelector<HTMLElement>('.fi:not(:disabled)')?.focus();
  }

  /** Menu klik kanan chart: pada gambar = Clone / Delete; pada area kosong = reset tampilan + hapus / kunci / sembunyikan semua gambar. */
  private openCtx(x: number, y: number, d: Drawing | null): void {
    if (!this.mounted) return;
    const { draw, act } = this.c;
    if (d) {
      this.openMenuAt(x, y, [
        { icon: 'copy', label: 'Clone', k: 'clone', run: () => draw.clone() },
        { icon: d.lock ? 'unlock' : 'lock', label: d.lock ? 'Unlock drawing' : 'Lock drawing', k: 'lock1', run: () => draw.toggleLockSel() },
        { icon: 'trash', label: 'Delete', k: 'del', kb: 'Del', run: () => draw.del() },
      ]);
      return;
    }
    this.openMenuAt(x, y, [
      { icon: 'reset', label: 'Reset chart view', k: 'reset', run: () => act.resetView() },
      { icon: 'clear', label: 'Remove all drawings', k: 'clear', sep: true, disabled: !draw.store.items.length, run: () => draw.clearAll() },
      { icon: draw.locked ? 'unlock' : 'lock', label: draw.locked ? 'Unlock all drawings' : 'Lock all drawings', k: 'lock', run: () => draw.setLock(!draw.locked, true) },
      { icon: draw.hideAll ? 'eye' : 'eyeoff', label: draw.hideAll ? 'Show all drawings' : 'Hide all drawings', k: 'hide', run: () => draw.setHide(!draw.hideAll, true) },
    ]);
  }

  closeFly(): void {
    if (!this.fly) return;
    this.fly.el.remove();
    this.fly.owner?.classList.remove('open');
    this.fly = null;
  }

  private onDoc = (e: PointerEvent): void => {
    if (!this.fly) return;
    const t = e.target as Node | null;
    if (t && (this.fly.el.contains(t) || this.fly.owner?.contains(t))) return;
    this.closeFly();
  };

  /** Panah atas/bawah, Home, End memindahkan fokus antar item menu yang terbuka. */
  private flyNav(e: KeyboardEvent): boolean {
    if (!this.fly || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return false;
    const items = [...this.fly.el.querySelectorAll<HTMLElement>('.fi:not(:disabled)')];
    if (!items.length) return false;
    const i = items.indexOf(document.activeElement as HTMLElement);
    const n = items.length;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowDown' ? (i + 1) % n : (i - 1 + n) % n;
    e.preventDefault();
    e.stopPropagation();
    items[to].focus();
    return true;
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.fly) {
      e.stopPropagation();
      this.closeFly();
      return;
    }
    if (this.flyNav(e)) return;
    // Alt+T/H/V/F = pilih alat (seperti memilih dari flyout; Esc / tombol kursor melepas). Tidak saat mengetik, ada dialog, atau halaman Menu.
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || typing(e.target) || this.c.page() !== 'chart' || document.querySelector('.backdrop')) return;
    const k = (Object.keys(TOOL_KEYS) as DrawKind[]).find(x => TOOL_KEYS[x]?.code === e.code);
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    this.closeFly();
    if (this.c.draw.tool !== k) this.c.draw.pick(k);
  };

  private onResize = (): void => {
    this.closeFly();
    this.setPanelW(this.c.st.rpw, false); // jendela menyempit: jepit tampilan saja, pilihan tersimpan tidak ditimpa
  };
}
