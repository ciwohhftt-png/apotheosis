import type { IChartApi } from 'lightweight-charts';
import { BRUSH_MAX, MAX_DRAW, NEED, PATH_MAX, isVarPts, newId } from './draw';
import type { DPt, DStyle, DrawKind, Drawing, DrawStore } from './draw';
import { FILLABLE, PATTERN_LABELS, STYLABLE, handlePts, styleOf } from './drawview';
import type { Cur, DrawLayer, MagnetMode, S } from './drawview';
export type { MagnetMode };
import { TP_DEF, TP_MAX, isPos, stopPrice } from './position';
import { COLORS, SelBar } from './selbar';
import type { SelTemplate } from './selbar';
import { cacheGet, cacheSet } from './store';
import { TFS } from './tf';
import { askConfirm, askText, dismissToastHint, ico, openSheet, toast, toastAction, toastHint } from './ui';
import { dateLocale, h } from './util';

/** Alat yang tampil di tray (tiap item Tahap D menambah satu entri).
 * Urutan rail HP mengikuti acuan (docs/ui-spec-hp-acuan.md): garis horizontal,
 * garis tren, fib, segitiga, posisi, garis, kanal, persegi, Elliot, pola
 * harmonik, teks, ukur, kuas, garis tren miring; alat sekeluarga menempel di
 * jangkarnya, sisa alat sesudahnya berkelompok. Magnet tetap dipin di bawah
 * rail (dfix) agar selalu terlihat tanpa scroll seperti acuan, bukan terkubur
 * di tengah daftar 70 alat. Flyout laptop punya pengelompokan sendiri. */
export const TOOLS: Array<{ kind: DrawKind; icon: string; label: string; hint: string }> = [
  { kind: 'hline', icon: 'hline', label: 'H-line', hint: 'Horizontal line: tap or drag, release to place' },
  { kind: 'trend', icon: 'trend', label: 'Trend', hint: 'Trend line: tap two points, or drag' },
  { kind: 'fib', icon: 'fib', label: 'Fib', hint: 'Fib retracement: tap two points, or drag' },
  { kind: 'fibext', icon: 'fibext', label: 'Fib ext', hint: 'Fib extension: tap 3 points (start, end of the move, end of the pullback)' },
  { kind: 'triangle', icon: 'triangle', label: 'Triangle', hint: 'Triangle: tap 3 corners' },
  { kind: 'long', icon: 'long', label: 'Long', hint: 'Long position: tap entry then stop loss, or drag from entry to stop. TP levels are 1R apart' },
  { kind: 'short', icon: 'short', label: 'Short', hint: 'Short position: tap entry then stop loss, or drag from entry to stop. TP levels are 1R apart' },
  { kind: 'extended', icon: 'extended', label: 'Extended', hint: 'Extended line: tap two points, or drag' },
  { kind: 'ray', icon: 'ray', label: 'Ray', hint: 'Ray: tap two points, or drag' },
  { kind: 'arrow', icon: 'arrow', label: 'Arrow', hint: 'Arrow: tap two points, or drag' },
  { kind: 'hray', icon: 'hray', label: 'H-ray', hint: 'Horizontal ray: tap or drag, release to place' },
  { kind: 'vline', icon: 'vline', label: 'V-line', hint: 'Vertical line: tap or drag, release to place' },
  { kind: 'crossline', icon: 'crossline', label: 'Cross line', hint: 'Cross line: tap or drag, release to place' },
  { kind: 'path', icon: 'path', label: 'Path', hint: 'Path: tap each point, tap the last point again or press Done to finish' },
  { kind: 'polyline', icon: 'polyline', label: 'Polyline', hint: 'Polyline: tap each point, tap the last point again or press Done to finish' },
  { kind: 'curve', icon: 'curve', label: 'Curve', hint: 'Curve: tap both ends, then the control point' },
  { kind: 'doublecurve', icon: 'doublecurve', label: 'Double curve', hint: 'Double curve: tap both ends, then the two control points' },
  { kind: 'channel', icon: 'channel', label: 'Channel', hint: 'Parallel channel: tap 3 points (2 for the base line, 1 for the width)' },
  { kind: 'fibchannel', icon: 'fibchannel', label: 'Fib channel', hint: 'Fibonacci channel: tap 3 points (2 for the base line, 1 for the width)' },
  { kind: 'regression', icon: 'regression', label: 'Regression', hint: 'Regression channel: tap two points to set the time range' },
  { kind: 'flattopbottom', icon: 'flattopbottom', label: 'Flat top/bottom', hint: 'Flat top/bottom channel: tap 2 points for the sloped side, 1 for the flat side' },
  { kind: 'disjointchannel', icon: 'disjointchannel', label: 'Disjoint channel', hint: 'Disjoint channel: tap 4 points (two separate lines)' },
  { kind: 'pitchfork', icon: 'pitchfork', label: 'Pitchfork', hint: 'Pitchfork: tap the pivot, then the two swing points' },
  { kind: 'pitchfan', icon: 'pitchfan', label: 'Pitchfan', hint: 'Pitchfan: tap the pivot, then the two swing points' },
  { kind: 'rect', icon: 'rect', label: 'Rect', hint: 'Rectangle: tap two corners, or drag' },
  { kind: 'rotatedrect', icon: 'rotatedrect', label: 'Rotated rect', hint: 'Rotated rectangle: tap two points for one side, then a point for the width' },
  { kind: 'circle', icon: 'circle', label: 'Circle', hint: 'Circle: tap the center then the edge, or drag' },
  { kind: 'ellipse', icon: 'ellipse', label: 'Ellipse', hint: 'Ellipse: tap two opposite corners, or drag' },
  { kind: 'elliott', icon: 'elliott', label: 'Elliott', hint: 'Elliott impulse: tap waves 1 to 5' },
  { kind: 'elliottabc', icon: 'elliottabc', label: 'Elliott ABC', hint: 'Elliott correction: tap A, B, C' },
  { kind: 'xabcd', icon: 'xabcd', label: 'XABCD', hint: 'XABCD pattern: tap X, A, B, C, D' },
  { kind: 'abcd', icon: 'abcd', label: 'ABCD', hint: 'ABCD pattern: tap A, B, C, D' },
  { kind: 'cypher', icon: 'cypher', label: 'Cypher', hint: 'Cypher pattern: tap X, A, B, C, D' },
  { kind: 'headshoulders', icon: 'headshoulders', label: 'H&S', hint: 'Head and shoulders: tap left shoulder, neck, head, neck, right shoulder' },
  { kind: 'threedrives', icon: 'threedrives', label: 'Three drives', hint: 'Three drives pattern: tap 7 points (start, drive 1, valley, drive 2, valley, drive 3, end)' },
  { kind: 'text', icon: 'text', label: 'Text', hint: 'Text: tap where it goes, then type. Tap the selected text again to edit it' },
  { kind: 'note', icon: 'note', label: 'Note', hint: 'Note: tap where it goes, then type. Tap the selected note again to edit it' },
  { kind: 'anchoredtext', icon: 'anchoredtext', label: 'Anchored text', hint: 'Anchored text: tap the anchor, then where the text goes, then type' },
  { kind: 'anchorednote', icon: 'anchorednote', label: 'Anchored note', hint: 'Anchored note: tap the anchor, then where the note goes, then type' },
  { kind: 'callout', icon: 'callout', label: 'Callout', hint: 'Callout: tap the anchor, then where the box goes, then type' },
  { kind: 'balloon', icon: 'balloon', label: 'Balloon', hint: 'Balloon: tap the anchor, then where the balloon goes, then type' },
  { kind: 'signpost', icon: 'signpost', label: 'Signpost', hint: 'Signpost: tap where it goes, then type' },
  { kind: 'flag', icon: 'flagtool', label: 'Flag', hint: 'Flag: tap where it goes, then type a label (clear it later in settings for a plain flag)' },
  { kind: 'table', icon: 'table', label: 'Table', hint: 'Table: tap where it goes, then type cells separated by a bar and rows by semicolons' },
  { kind: 'sticker', icon: 'sticker', label: 'Sticker', hint: 'Sticker: pick an emoji, then tap where it goes' },
  { kind: 'pricelabel', icon: 'pricelabel', label: 'Price label', hint: 'Price label: tap a price to label it' },
  { kind: 'arrowup', icon: 'arrowup', label: 'Arrow up', hint: 'Arrow up marker: tap where it goes' },
  { kind: 'arrowdown', icon: 'arrowdown', label: 'Arrow down', hint: 'Arrow down marker: tap where it goes' },
  { kind: 'measure', icon: 'measure', label: 'Measure', hint: 'Measure: tap two points, or drag' },
  { kind: 'pricerange', icon: 'pricerange', label: 'Price range', hint: 'Price range: tap two prices' },
  { kind: 'daterange', icon: 'daterange', label: 'Date range', hint: 'Date range: tap two times' },
  { kind: 'datepricerange', icon: 'datepricerange', label: 'Date & price range', hint: 'Date and price range: tap two corners' },
  { kind: 'zoom', icon: 'zoombox', label: 'Zoom', hint: 'Zoom: drag a box over the bars to enlarge' },
  { kind: 'brush', icon: 'brush', label: 'Brush', hint: 'Brush: drag to draw freehand' },
  { kind: 'highlighter', icon: 'highlighter', label: 'Highlighter', hint: 'Highlighter: drag to highlight' },
  { kind: 'trendangle', icon: 'trendangle', label: 'Trend angle', hint: 'Trend angle: tap two points, or drag' },
  { kind: 'fibtimezone', icon: 'fibtimezone', label: 'Fib time zone', hint: 'Fibonacci time zone: tap two points to set the unit' },
  { kind: 'fibspeedfan', icon: 'fibspeedfan', label: 'Fib speed fan', hint: 'Fibonacci speed resistance fan: tap two points' },
  { kind: 'fibcircles', icon: 'fibcircles', label: 'Fib circles', hint: 'Fibonacci circles: tap the center then a point on the base circle' },
  { kind: 'fibarcs', icon: 'fibarcs', label: 'Fib arcs', hint: 'Fibonacci arcs: tap the center then a point on the base arc' },
  { kind: 'fibwedge', icon: 'fibwedge', label: 'Fib wedge', hint: 'Fibonacci wedge: tap the apex, then the two wedge sides' },
  { kind: 'gannbox', icon: 'gannbox', label: 'Gann box', hint: 'Gann box: tap two opposite corners' },
  { kind: 'gannfan', icon: 'gannfan', label: 'Gann fan', hint: 'Gann fan: tap two points to set the 1x1 line' },
  { kind: 'cycliclines', icon: 'cycliclines', label: 'Cyclic lines', hint: 'Cyclic lines: tap two points to set the spacing' },
  { kind: 'timecycles', icon: 'timecycles', label: 'Time cycles', hint: 'Time cycles: tap two points to set one cycle' },
  { kind: 'sine', icon: 'sine', label: 'Sine line', hint: 'Sine line: tap two points (one full period, height is the amplitude)' },
  { kind: 'forecast', icon: 'forecast', label: 'Forecast', hint: 'Forecast: tap the start, then the target price and time' },
  { kind: 'projection', icon: 'projection', label: 'Projection', hint: 'Projection: tap the start and end of a move, then where it projects from' },
  { kind: 'anchoredvwap', icon: 'anchoredvwap', label: 'Anchored VWAP', hint: 'Anchored VWAP: tap the anchor bar; the line runs to the last bar' },
  { kind: 'anchoredvolprofile', icon: 'anchoredvolprofile', label: 'Anchored vol profile', hint: 'Anchored volume profile: tap the anchor bar; profile runs to the last bar' },
  { kind: 'volprofile', icon: 'volprofile', label: 'Vol profile', hint: 'Fixed range volume profile: tap two points to set the time range' },
];

/** Kelompok alat spec untuk flyout HP (tekan lama tombol rail). */
export const TOOL_GROUPS: Array<{ label: string; kinds: DrawKind[] }> = [
  { label: 'Cursors', kinds: ['measure', 'zoom'] },
  { label: 'Trend lines', kinds: ['trend', 'ray', 'extended', 'arrow', 'trendangle', 'hline', 'hray', 'vline', 'crossline', 'channel', 'flattopbottom', 'disjointchannel', 'regression', 'pitchfork', 'pitchfan', 'path', 'polyline'] },
  { label: 'Gann and Fibonacci', kinds: ['fib', 'fibext', 'fibchannel', 'fibtimezone', 'fibspeedfan', 'fibcircles', 'fibarcs', 'fibwedge', 'gannbox', 'gannfan'] },
  { label: 'Patterns', kinds: ['xabcd', 'cypher', 'headshoulders', 'abcd', 'triangle', 'threedrives', 'elliott', 'elliottabc', 'cycliclines', 'timecycles', 'sine'] },
  { label: 'Forecasting', kinds: ['long', 'short', 'forecast', 'projection', 'anchoredvwap', 'anchoredvolprofile', 'volprofile', 'pricerange', 'daterange', 'datepricerange'] },
  { label: 'Geometric', kinds: ['brush', 'highlighter', 'rect', 'rotatedrect', 'circle', 'ellipse', 'curve', 'doublecurve'] },
  { label: 'Annotation', kinds: ['text', 'anchoredtext', 'note', 'anchorednote', 'callout', 'balloon', 'pricelabel', 'signpost', 'flag', 'arrowup', 'arrowdown', 'table', 'sticker'] },
];

/** Emoji stiker yang bisa dipilih. */
/** Glif ikon teks untuk tab Icons di picker stiker (dirender sebagai teks berwarna gaya stiker). */
export const ICON_GLYPHS = ['★', '♥', '▲', '▼', '●', '◆', '■', '✚', '⚑', '☀', '☾', '♞', '♜', '⚖', '⚡', '✈', '⚓', '♻', '☂', '✂', '✎', '⚙', '⌛', '♨'];

export const EMOJIS = ['🔥', '🚀', '📈', '📉', '💰', '💎', '🐂', '🐻', '⭐', '❤️', '👍', '👎', '⚠️', '🎯', '💡', '🧠', '👀', '🙏', '😀', '😎', '🤔', '😱', '🥳', '💪', '✅', '❌', '🔔', '📌', '🏆', '🌙', '☀️', '⚡'];

/** Seretan gambar terpilih: idx >= 0 = satu titik, -1 = seluruh gambar (S0 = posisi layar awal semua titik). */
interface Edit {
  d: Drawing;
  idx: number;
  S0: S[];
  /** Posisi layar handle awal (offset pegangan dipertahankan, termasuk sudut maya/tepi rect). */
  H0: S[];
  /** Titik data awal (untuk mengunci sumbu: hline hanya harga, vline hanya waktu). */
  P0: DPt[];
}

interface Gest {
  x0: number;
  y0: number;
  moved: boolean;
  first: boolean;
  edit?: Edit;
}

/** Calon ketukan: gestur yang tidak diambil alih (LWC tetap menerimanya); jadi ketukan kalau dilepas dekat + cepat. */
interface Tap {
  x: number;
  y: number;
  t: number;
}

const MOVE_PX = 4; // seret pendek pun langsung jadi gambar (rasa Pravex), bukan menunggu 10px
/** Toleransi sentuh (px): target sentuh minimum 44px (rasa iPhone/TV) = radius 22 di sekitar
 *  pegangan; badan garis 16, pilih lewat ketukan 16. Mouse memakai toleransi yang sama
 *  (lebih pemaaf, tidak mengubah hasil gambar). Geser <= DRAG_PX masih ketukan. */
const GRAB_PT = 24;
const GRAB_BODY = 16;
const PICK_PX = 16;
const DRAG_PX = 3;
/** Ketukan = bergeser <= TAP_PX dan dilepas dalam TAP_MS. Dideteksi sendiri: LWC membuang ketukan kedua yang <500 ms dan >= 5 px (mouse) / 30 px (sentuh) dari yang pertama, jadi subscribeClick tidak andal. */
const TAP_PX = 10;
const TAP_MS = 600;
const LP_MS = 380; // tekan-tahan HP -> crosshair inspeksi (gambar: menu); TV terasa ~segera, 500ms terasa lambat
const DT_MS = 350; // ketuk dua kali HP -> zoom masuk di titik ketukan
/** Inersia pan sentuh sendiri: kecepatan lepas minimum (px/ms) dan konstanta redaman
 *  eksponensial (ms). LWC kinetik ambangnya 0,2px/ms + redaman 0,997/ms (glide pendek,
 *  flick pelan berhenti mendadak); rasa iOS/TV: ambang rendah, glide lebih panjang. */
const INERTIA_MIN_V = 0.08;
const INERTIA_TAU = 380;
/** Mouse sintetis yang datang tepat setelah sentuhan diabaikan. */
const MOUSE_GUARD = 450;

/** Garis horizontal hanya bergeser di sumbu harga, garis vertikal hanya di sumbu waktu. */
const isLine = (k: DrawKind): boolean => k === 'trend' || k === 'extended' || k === 'arrow' || k === 'ray';
function snap45(a: { x: number; y: number }, x: number, y: number): { x: number; y: number } {
  const step = Math.PI / 4;
  const ang = Math.round(Math.atan2(y - a.y, x - a.x) / step) * step;
  const len = Math.hypot(x - a.x, y - a.y);
  return { x: a.x + len * Math.cos(ang), y: a.y + len * Math.sin(ang) };
}
const lock = (k: DrawKind, old: DPt, q: DPt): DPt => (k === 'hline' ? { t: old.t, p: q.p } : k === 'vline' ? { t: q.t, p: old.p } : q);

/**
 * Input gambar. Listener CAPTURE touch+mouse di chartEl (LWC memakai touch/mouse, bukan pointer):
 * event diambil alih hanya saat alat aktif (atau menyentuh pegangan/badan gambar terpilih), sisanya
 * lolos ke LWC. Sentuhan 2 jari selalu lolos (cubit-zoom).
 */
export class DrawController {
  tool: DrawKind | null = null;
  readonly tray: HTMLElement;
  private g: Gest | null = null;
  private lastTouch = -1e9;
  private btn = new Map<DrawKind, HTMLElement>();
  private delBtn!: HTMLButtonElement;
  private clrBtn!: HTMLButtonElement;
  private tap: Tap | null = null;
  /** true selama sheet isi teks terbuka (modal): pratinjau tidak boleh bergerak, Escape ditangani sheet. */
  private busy = false;
  /** Magnet: titik yang ditaruh / diseret ditarik ke O/H/L/C bar terdekat (<= SNAP_PX). Disimpan lewat onMagnet (main.ts -> st.magnet). */
  magnet = false;
  onMagnet: (on: boolean) => void = () => {};
  /** Mode magnet: weak = menempel hanya bila dekat, strong = selalu ke O/H/L/C terdekat. Berlaku saat magnet menyala. */
  magnetMode: MagnetMode = 'weak';
  onMagnetMode: (m: MagnetMode) => void = () => {};
  /** Keep tool on: alat tetap aktif setelah gambar selesai (gambar berikutnya langsung bisa dibuat). */
  keepTool = false;
  onKeepTool: (on: boolean) => void = () => {};
  /** Dipanggil tiap status tombol berubah (undo/redo tersedia, dst.): toolbar bawah ikut menyelaraskan diri. */
  onSync: () => void = () => {};
  private magBtn!: HTMLButtonElement;
  /** Pegangan seret toolbar melayang (disembunyikan CSS di luar mode HP). */
  grip!: HTMLElement;
  private on = false;
  /** Space ditahan (laptop): seret mouse = geser chart, alat / pegangan gambar tidak mengambil alih. */
  panKey = false;
  /** Shift ditahan: garis dikunci ke kelipatan 45 derajat. */
  private shift = false;
  private panDown = false;
  private curCls = '';
  /** Toolbar gaya gambar terpilih (F9). */
  private selbar: SelBar;
  /** Klik kanan mouse di pane harga (hanya mode laptop, tanpa alat aktif): d = gambar di bawah kursor (sudah terpilih) atau null. */
  onContext: (cx: number, cy: number, d: Drawing | null) => void = () => {};
  /** Tekan-tahan sentuh di pane harga (HP, tanpa alat aktif): d = gambar di bawah jari (sudah terpilih) atau null, price = harga di titik tekan. */
  onLongPress: (cx: number, cy: number, d: Drawing | null, price: number | null) => void = () => {};
  /** Add alert dari toolbar objek: harga titik pertama gambar terpilih. */
  onAlert: (price: number) => void = () => {};
  /** Crosshair inspeksi tekan-tahan: (x,y) px pane selama jari menempel, null saat dilepas. */
  onCrosshair: (x: number, y: number | null) => void = () => {};
  /** Pan vertikal sentuh: main menyediakan penggeser rentang harga (ChartView.beginPricePan). */
  beginPricePan: () => ((dyPx: number) => void) | null = () => null;
  /* Gestur sentuh sendiri (pan 1:1 + inersia, pinch 1:1 berpusat titik tengah jari,
     crosshair tekan-tahan): LWC pinch teredam (rasio jari 2x -> zoom 1,65x terukur)
     dan pan-nya mulai dari event gerak pertama (dead zone) + kinetik ambang tinggi. */
  private pinch: { d0: number; mx0: number; from0: number; span0: number; w: number } | null = null;
  private pan: { x0: number; y0: number; from0: number; span0: number; w: number; moved: boolean; lock: '' | 'h' | 'v'; price: ((dy: number) => void) | null; hist: Array<{ x: number; t: number }> } | null = null;
  private inspect = false;
  private swallow = false; // sisa jari sesudah pinch: abaikan sampai semua terangkat (anti lompat)
  private inertiaRaf = 0;
  private zoomRaf = 0;
  /* Event sentuh pan/pinch/inspect TIDAK ditelan: LWC tetap memprosesnya (state
     sentuh + klik berikutnya bersih), lalu rentang absolut kita menimpa hasil LWC
     di rAF sebelum paint. Menelan touchmove/touchend terbukti membuat klik
     ketukan berikutnya hilang (handler akhir-sentuh LWC di document). */
  private pendingApply: (() => void) | null = null;
  private applyRaf = 0;
  private swallowRange: { from: number; to: number } | null = null;
  private inspectRange: { from: number; to: number } | null = null;
  private queueApply(fn: () => void): void {
    this.pendingApply = fn;
    if (!this.applyRaf) this.applyRaf = requestAnimationFrame(() => {
      this.applyRaf = 0;
      const f = this.pendingApply;
      this.pendingApply = null;
      f?.();
    });
  }
  private lpT = 0;
  private lpAt: { cx: number; cy: number; x: number; y: number } | null = null;
  private lastTapAt: { x: number; y: number; t: number } | null = null;
  /** Kunci semua gambar: tidak bisa dipilih/digeser lewat chart (alat gambar tetap bisa menaruh gambar baru). Hanya tampilan, tidak disimpan. */
  locked = false;
  /** Semua gambar disembunyikan (layer.hideAll). Memilih alat gambar menampilkannya lagi, seperti TV. Tidak disimpan. */
  hideAll = false;
  /** Emoji stiker terpilih (menunggu titik ditaruh). */
  private pendingEmoji = '🔥';
  /** Tombol selesai path/polyline (melayang di atas chart). */
  private finishBtn: HTMLElement;

  /** true = toolbar gambar dianggap selalu terbuka (mode laptop: rail kiri selalu ada; tray HP disembunyikan CSS, kelasnya tidak disentuh). Juga menyalakan fitur mouse/keyboard laptop (F8). */
  get alwaysOn(): boolean {
    return this.on;
  }
  set alwaysOn(v: boolean) {
    this.on = v;
    if (!v) {
      this.panKey = false;
      this.panDown = false;
    }
    this.setCur(this.baseCur());
  }

  constructor(readonly layer: DrawLayer, readonly store: DrawStore, private el: HTMLElement, private chart: IChartApi) {
    this.watchShift();
    const cap = { capture: true, passive: false } as const;
    el.addEventListener('touchstart', this.onTs, cap);
    el.addEventListener('touchmove', this.onTm, cap);
    el.addEventListener('touchend', this.onTe, cap);
    el.addEventListener('touchcancel', this.onTc, cap);
    el.addEventListener('mousedown', this.onMd, true);
    window.addEventListener('mousemove', this.onMm, true);
    window.addEventListener('mouseup', this.onMu, true);
    el.addEventListener('contextmenu', this.onCtx);
    el.addEventListener('mouseleave', () => {
      if (!this.g && !this.panDown) this.setCur(this.baseCur());
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space') this.spaceKey(null, false);
    });
    window.addEventListener('blur', () => this.spaceKey(null, false));
    window.addEventListener('keydown', e => {
      if (this.busy) return;
      const tg = e.target as HTMLElement | null;
      if (tg && (tg instanceof HTMLInputElement || tg instanceof HTMLTextAreaElement || tg instanceof HTMLSelectElement || tg.isContentEditable)) return; // mengetik: jangan bajak Backspace/Ctrl+Z
      if (e.code === 'Space') return this.spaceKey(e, true);
      if (e.key === 'Escape') this.cancel();
      else if (e.key === 'Enter' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) this.finishPath();
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLInputElement)) this.del();
      else if ((e.ctrlKey || e.metaKey) && !(e.target instanceof HTMLInputElement)) {
        const k = e.key.toLowerCase();
        if (k === 'z' || k === 'y') {
          e.preventDefault();
          if (k === 'y' || e.shiftKey) this.redo();
          else this.undo();
        }
      }
    });
    store.onChange = () => {
      layer.refresh();
      this.sync();
    };
    this.selbar = new SelBar({
      settings: () => this.openSettings(),
      style: patch => this.setStyle(patch),
      lock: () => this.toggleLockSel(),
      clone: () => this.clone(),
      tps: () => this.cycleTps(),
      del: () => this.del(),
      alert: () => { const d = this.selected(); if (d?.pts[0]) this.onAlert(d.pts[0].p); },
      more: () => this.openGroupMenu(),
      templates: () => this.templates(),
      templateApply: t => this.setStyle({ ...t.style }),
      templateSave: () => this.saveTemplate(),
      templateDelete: name => cacheSet('apo.draw.templates', this.templates().filter(t => t.name !== name)),
    });
    el.parentElement?.append(this.selbar.el);
    this.finishBtn = h('button', { class: 'drawfinish hide', onClick: () => this.finishPath() }, ico('check', 18), 'Done');
    el.parentElement?.append(this.finishBtn);
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => this.syncSel()).observe(el);
    this.tray = this.build();
  }

  /* ---------------- status ---------------- */

  setSymbol(key: string): void {
    if (key === this.store.key) return;
    this.reset();
    this.store.setSymbol(key);
  }

  pick(kind: DrawKind): void {
    if (this.hideAll) this.setHide(false);
    this.layer.cur = null;
    this.g = null;
    this.layer.sel = null;
    if (this.tool === kind) this.tool = null;
    else if (kind === 'sticker') {
      this.tool = null;
      this.openEmoji(e => {
        this.pendingEmoji = e;
        this.tool = 'sticker';
        toastHint(TOOLS.find(t => t.kind === kind)?.hint ?? '');
        this.layer.refresh();
        this.sync();
      });
    } else {
      this.tool = kind;
      toastHint(TOOLS.find(t => t.kind === kind)?.hint ?? '');
    }
    this.layer.refresh();
    this.sync();
  }

  /** Picker emoji stiker (grid). */
  openEmoji(onPick: (emoji: string) => void): void {
    const grid = h('div', { class: 'emoji-grid' });
    const fill = (items: string[], cls: string): void => {
      grid.replaceChildren(...items.map(e => h('button', { class: 'emoji-b ' + cls, 'aria-label': `Sticker ${e}`, onClick: () => { sheet.close(); onPick(e); } }, e)));
    };
    const tabs = h('div', { class: 'emoji-tabs', role: 'tablist' },
      ...([['Emoji', EMOJIS, ''], ['Icons', ICON_GLYPHS, 'icon-glyph']] as Array<[string, string[], string]>).map(([name, items, cls], i) =>
        h('button', { class: 'emoji-tab' + (i === 0 ? ' on' : ''), role: 'tab', onClick: (e: Event) => {
          tabs.querySelectorAll('.emoji-tab').forEach(x => x.classList.toggle('on', x === e.currentTarget));
          fill(items, cls);
        } }, name)));
    const sheet = openSheet('Sticker', h('div', null, tabs, grid));
    fill(EMOJIS, '');
  }

  /** Selesaikan path/polyline yang sedang dibuat (tombol Done / Enter); titik < 2 = batal. */
  finishPath(): void {
    const cur = this.layer.cur;
    if (!cur || (cur.kind !== 'path' && cur.kind !== 'polyline')) return;
    this.g = null;
    cur.float = null;
    if (cur.pts.length >= 2) this.finish(cur);
    else { this.layer.cur = null; this.layer.refresh(); this.sync(); }
  }

  /** Back/Escape: batalkan gambar yang sedang dibuat, lalu alat aktif, lalu pilihan. true bila ada yang dibatalkan. */
  cancel(): boolean {
    if (this.layer.cur) {
      this.layer.cur = null;
      this.g = null;
    } else if (this.tool) this.tool = null;
    else if (this.layer.sel) this.layer.sel = null;
    else return false;
    this.layer.refresh();
    this.sync();
    return true;
  }

  /** Kembali ke kursor (rail laptop): alat aktif dan gambar yang sedang dibuat dibatalkan; pilihan gambar tetap. */
  cursor(): void {
    this.layer.cur = null;
    this.g = null;
    this.tool = null;
    this.layer.refresh();
    this.sync();
  }

  /** Kunci / buka kunci semua gambar. `user` = dari tombol (toast). */
  setLock(on: boolean, user = false): void {
    this.locked = on;
    if (on) this.layer.sel = null;
    this.layer.refresh();
    this.sync();
    if (user) toast(on ? 'Drawings locked: they can no longer be selected or moved' : 'Drawings unlocked');
  }

  /** Sembunyikan / tampilkan semua gambar. Menyembunyikan membatalkan alat aktif + pilihan. */
  setHide(on: boolean, user = false): void {
    this.hideAll = on;
    this.layer.hideAll = on;
    if (on) {
      this.layer.cur = null;
      this.g = null;
      this.tool = null;
      this.layer.sel = null;
    }
    this.layer.refresh();
    this.sync();
    if (user) toast(on ? 'Drawings hidden' : 'Drawings visible');
  }

  /** Tray ditutup / simbol ganti: batalkan semuanya. */
  reset(): void {
    this.layer.cur = null;
    this.g = null;
    this.tool = null;
    this.layer.sel = null;
    this.layer.refresh();
    this.sync();
  }

  /* ---------------- tray ---------------- */

  private fly: HTMLElement | null = null;
  private flySuppress = false;

  /** Tekan lama tombol rail = flyout kelompok; ketukan biasa tetap memilih alat. */
  private longPress(b: HTMLElement, fn: () => void): void {
    let timer = 0;
    let x0 = 0, y0 = 0;
    b.addEventListener('pointerdown', e => {
      x0 = e.clientX; y0 = e.clientY;
      timer = window.setTimeout(() => { this.flySuppress = true; fn(); }, 450);
    });
    b.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(timer); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => clearTimeout(timer));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }

  private closeFly(): void { this.fly?.remove(); this.fly = null; }

  /** Panel flyout kaca di kiri rail: lebar 300 (spec 270-330), radius 16, baris 44, judul seksi uppercase. */
  private openFly(anchor: HTMLElement, title: string, rows: Array<{ icon: string; label: string; on?: boolean; disabled?: boolean; run: () => void }>): void {
    this.closeFly();
    const parent = this.el.parentElement;
    if (!parent) return;
    const fly = h('div', { class: 'dfly', role: 'menu', 'aria-label': title },
      h('div', { class: 'dfly-title' }, title),
      ...rows.map(r => h('button', { class: 'dfly-row' + (r.on ? ' on' : ''), disabled: !!r.disabled, onClick: () => { this.closeFly(); r.run(); } },
        ico(r.icon, 20), h('span', null, r.label), r.on ? ico('check', 18) : null)));
    parent.append(fly);
    const pr = parent.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    const w = fly.offsetWidth, hh = fly.offsetHeight;
    fly.style.left = `${Math.max(8, Math.min(ar.left - pr.left - w - 8, pr.width - w - 8))}px`;
    fly.style.top = `${Math.max(8, Math.min(ar.top - pr.top, pr.height - hh - 8))}px`;
    this.fly = fly;
    const outside = (e: PointerEvent): void => {
      if (!fly.contains(e.target as Node)) { this.closeFly(); document.removeEventListener('pointerdown', outside, true); }
    };
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  }

  private openToolFly(kind: DrawKind, anchor: HTMLElement): void {
    const g = TOOL_GROUPS.find(x => x.kinds.includes(kind));
    if (!g) return;
    this.openFly(anchor, g.label, g.kinds.map(k => {
      const t = TOOLS.find(x => x.kind === k)!;
      return { icon: t.icon, label: t.hint.split(':')[0], on: this.tool === k, run: () => { if (this.tool !== k) this.pick(k); } };
    }));
  }

  private openMagnetFly(anchor: HTMLElement): void {
    const mode = (m: MagnetMode, label: string) => ({
      icon: 'magnet', label, on: this.magnet && this.magnetMode === m,
      run: () => { this.setMagnetMode(m, true); this.setMagnet(true, true); },
    });
    this.openFly(anchor, 'Magnet', [
      mode('weak', 'Weak magnet'),
      mode('strong', 'Strong magnet'),
      mode('indicators', 'Snap to indicators'),
      { icon: 'close', label: 'Magnet off', on: !this.magnet, run: () => this.setMagnet(false, true) },
      { icon: 'pen', label: this.keepTool ? 'Keep drawing: on' : 'Keep drawing: off', on: this.keepTool, run: () => this.setKeepTool(!this.keepTool, true) },
    ]);
  }

  private build(): HTMLElement {
    const strip = h(
      'div',
      { class: 'dtools' },
      ...TOOLS.map(t => {
        const b = h('button', { class: 'dt', 'data-k': t.kind, 'aria-label': t.hint, onClick: () => { if (this.flySuppress) { this.flySuppress = false; return; } this.pick(t.kind); } }, ico(t.icon, 20), h('span', null, t.label));
        this.longPress(b, () => this.openToolFly(t.kind, b));
        this.btn.set(t.kind, b);
        return b;
      }),
    );
    const act = (label: string, icon: string, text: string, fn: () => void) =>
      h('button', { class: 'dt', 'aria-label': label, disabled: true, onClick: fn }, ico(icon, 20), h('span', null, text));
    // undo/redo ada di bar bawah HP; Delete/Clear ikut di ujung geser supaya alat gambar dapat tempat
    this.delBtn = act('Delete drawing', 'trash', 'Delete', () => this.del());
    this.clrBtn = act('Clear all drawings', 'clear', 'Clear', () => this.clearAllConfirm());
    strip.append(h('i', { class: 'bsep' }), this.delBtn, this.clrBtn,
      h('button', { class: 'dt', 'aria-label': 'Drawing menu', onClick: () => this.openGroupMenu() }, ico('more', 20), h('span', null, 'Menu')));
    this.magBtn = h('button', { class: 'dt', 'aria-label': 'Magnet', 'aria-pressed': 'false', onClick: () => { if (this.flySuppress) { this.flySuppress = false; return; } this.setMagnet(!this.magnet, true); } }, ico('magnet', 20), h('span', null, 'Magnet'));
    this.longPress(this.magBtn, () => this.openMagnetFly(this.magBtn));
    this.grip = h('button', { class: 'dgrip', 'aria-label': 'Move toolbar' }, ico('grip', 18));
    return h('div', { class: 'drawbar hide' }, this.grip, strip, h('div', { class: 'dfix' }, this.magBtn));
  }

  private sync(): void {
    this.setCur(this.baseCur());
    for (const [k, b] of this.btn) b.classList.toggle('on', this.tool === k);
    this.delBtn.disabled = !this.layer.sel;
    this.clrBtn.disabled = !this.store.items.length;
    this.magBtn.classList.toggle('on', this.magnet);
    this.magBtn.setAttribute('aria-pressed', String(this.magnet));
    const cur = this.layer.cur;
    this.finishBtn?.classList.toggle('hide', !(cur && (cur.kind === 'path' || cur.kind === 'polyline') && cur.pts.length >= 2));
    this.syncSel();
    this.onSync();
  }

  private selected(): Drawing | undefined {
    const id = this.layer.sel;
    return id ? this.store.items.find(d => d.id === id) : undefined;
  }

  private syncSel(): void {
    if (!this.tray) return; // observer bisa jalan sebelum konstruktor selesai
    const d = this.selected();
    if (!d || d.hide || this.tool || this.locked || this.hideAll || this.hidden()) return this.selbar.hide();
    dismissToastHint(); // QA-16: gambar jadi/terpilih, hint alat tutup
    const s = styleOf(d.kind, d.style);
    this.selbar.show({ color: s.color, tcolor: s.tcolor, opacity: s.opacity, width: s.w, dash: d.style?.dash ?? 0, fill: s.fill !== undefined, lock: !!d.lock, stylable: STYLABLE.has(d.kind), line: !['text', 'sticker', 'note', 'pricelabel', 'anchoredtext', 'anchorednote', 'callout', 'balloon', 'signpost', 'flag', 'table', 'arrowup', 'arrowdown'].includes(d.kind), fillable: FILLABLE.has(d.kind), tps: isPos(d.kind) ? (d.tps ?? TP_DEF) : 0 });
    const P = this.layer.screenPts(d.pts);
    const pane = this.layer.pane();
    if (P && pane) this.selbar.place(handlePts(d.kind, P), this.el, pane.h);
  }

  /** Ubah gaya gambar terpilih (bisa di-undo). */
  private styleCoalesce = 0;
  setStyle(patch: DStyle): void {
    const d = this.selected();
    if (!d || d.lock || !STYLABLE.has(d.kind)) return;
    // Slider opasitas: satu checkpoint undo per geseran (800ms), bukan per tick.
    const now = performance.now();
    const coalesce = Object.keys(patch).length === 1 && 'opacity' in patch && now - this.styleCoalesce < 800;
    if (!coalesce) this.store.checkpoint();
    if ('opacity' in patch) this.styleCoalesce = now;
    d.style = { ...d.style, ...patch };
    this.store.commit();
  }

  /* ---- Templates gaya gambar (tersimpan lokal, tanpa rahasia) ---- */
  templates(): SelTemplate[] {
    const v = cacheGet<SelTemplate[]>('apo.draw.templates');
    return Array.isArray(v) ? v.filter(t => t && typeof t.name === 'string' && t.style && typeof t.style === 'object') : [];
  }

  saveTemplate(of?: Drawing): void {
    const d = of ?? this.selected();
    if (!d) return;
    const sty = styleOf(d.kind, d.style);
    askText('Save as template', '', name => {
      const n = name.trim().slice(0, 40);
      if (!n) return;
      const style: DStyle = { color: sty.color, tcolor: sty.tcolor, width: sty.w, dash: d.style?.dash ?? 0, opacity: sty.opacity, fill: d.style?.fill, size: d.style?.size };
      cacheSet('apo.draw.templates', [...this.templates().filter(t => t.name !== n), { name: n, style }].slice(-20));
      toast(`Template "${n}" saved`);
    }, () => {}, { placeholder: 'Template name', max: 40 });
  }

  /** Kunci / buka kunci gambar terpilih (bisa di-undo). */
  toggleLockSel(): void {
    const d = this.selected();
    if (!d) return;
    this.store.checkpoint();
    if (d.lock) delete d.lock;
    else d.lock = true;
    this.store.commit();
  }

  /** Jumlah TP posisi terpilih: 1 -> 2 -> 3 -> 4 -> 1 (jarak tetap 1R). */
  cycleTps(): void {
    const d = this.selected();
    if (!d || d.lock || !isPos(d.kind)) return;
    this.store.checkpoint();
    d.tps = ((d.tps ?? TP_DEF) % TP_MAX) + 1;
    this.store.commit();
  }

  /* ---- menu konteks / kelompok (dipakai tray + menu klik kanan laptop) ---- */

  bringToFront(): void { if (this.layer.sel) this.store.reorder(this.layer.sel, 'front'); }
  sendToBack(): void { if (this.layer.sel) this.store.reorder(this.layer.sel, 'back'); }
  /** Duplikat gambar terpilih (= clone). */
  duplicate(): void { this.clone(); }
  hideSelected(): void { if (this.layer.sel) this.toggle(this.layer.sel, 'hide'); }

  /** Kunci/buka kunci SEMUA gambar satu per satu (model lock per gambar; bisa di-undo sekali). */
  lockAllDrawings(on: boolean): void {
    if (!this.store.items.length || this.store.items.every(d => !!d.lock === on)) return;
    this.store.checkpoint();
    for (const d of this.store.items) { if (on) d.lock = true; else delete d.lock; }
    this.store.commit();
    toast(on ? 'All drawings locked' : 'All drawings unlocked');
  }

  /**
   * Hapus semua gambar WAJIB konfirmasi dulu (Tahap A KRITIS: satu salah tap di
   * rail tidak boleh menghapus seluruh analisa). `after` = aksi tambahan yang
   * ikut dikonfirmasi (mis. hapus indikator sekalian dari menu laptop).
   * Sesudah terhapus tetap bisa di-undo: toast Urungkan + tombol Undo toolbar.
   */
  clearAllConfirm(after?: () => void): void {
    const n = this.store.items.length;
    if (!n && !after) return;
    const id = document.documentElement.lang === 'id';
    askConfirm(
      id ? 'Hapus semua gambar' : 'Remove all drawings',
      id
        ? `Hapus ${n} gambar di simbol ini?${after ? ' Indikator juga akan dihapus.' : ''} Masih bisa diurungkan dengan tombol Urungkan.`
        : `Remove ${n} drawing${n === 1 ? '' : 's'} on this symbol?${after ? ' Indicators will also be removed.' : ''} You can still undo this.`,
      id ? 'Hapus semua' : 'Remove all',
      () => { this.clearAll(); after?.(); },
    );
  }

  /** Menu kunci/sembunyi/hapus berkelompok terhitung (hapus semua: konfirmasi + bisa undo). */
  openGroupMenu(): void {
    const sel = this.selected();
    const n = this.store.items.length;
    const nLock = this.store.items.filter(d => d.lock).length;
    const nHide = this.store.items.filter(d => d.hide).length;
    const items: Array<[string, string, boolean, () => void]> = [
      ['gear', 'Drawing settings', !sel, () => this.openSettings()],
      ['tofront', 'Bring to front', !sel, () => this.bringToFront()],
      ['toback', 'Send to back', !sel, () => this.sendToBack()],
      ['copy', 'Duplicate', !sel, () => this.duplicate()],
      ['eyeoff', 'Hide selected drawing', !sel, () => this.hideSelected()],
      [sel?.lock ? 'unlock' : 'lock', sel?.lock ? 'Unlock selected drawing' : 'Lock selected drawing', !sel, () => this.toggleLockSel()],
      ['pen', this.keepTool ? 'Keep drawing: on' : 'Keep drawing: off', false, () => this.setKeepTool(!this.keepTool, true)],
      ['lock', `Lock all drawings (${n})`, !n || nLock === n, () => this.lockAllDrawings(true)],
      ['unlock', `Unlock all drawings (${nLock})`, !nLock, () => this.lockAllDrawings(false)],
      [this.hideAll ? 'eye' : 'eyeoff', this.hideAll ? `Show all drawings (${n})` : `Hide all drawings (${n})`, !n && !this.hideAll, () => this.setHide(!this.hideAll, true)],
      ['trash', 'Delete selected drawing', !sel, () => this.del()],
      ['clear', `Remove all drawings (${n})`, !n, () => this.clearAllConfirm()],
    ];
    void nHide;
    const sheet = openSheet('Drawings', h('div', { class: 'dmenu' },
      ...items.map(([icon, label, disabled, fn]) =>
        h('button', { class: 'dmenu-b', disabled, onClick: () => { sheet.close(); fn(); } }, ico(icon, 18), label))));
  }

  /**
   * Dialog pengaturan gambar terpilih: tab Style / Text / Coordinates / Visibility.
   * Perubahan langsung diterapkan; satu checkpoint undo untuk seluruh sesi dialog.
   */
  private dsetTab = 0;
  openSettings(id?: string): void {
    const d = id ? this.store.items.find(i => i.id === id) : this.selected();
    if (!d) return;
    const locked = !!d.lock;
    // Pratinjau langsung; Cancel/X/backdrop mengembalikan snapshot persis (spec).
    const snap = JSON.stringify({ style: d.style, txt: d.txt, pts: d.pts, vis: d.vis });
    let decided = false;
    const revert = (): void => {
      if (decided) return;
      decided = true;
      const o = JSON.parse(snap) as Partial<Drawing>;
      if (o.style) d.style = o.style; else delete d.style;
      if (o.txt !== undefined) d.txt = o.txt; else delete d.txt;
      d.pts = o.pts ?? d.pts;
      if (o.vis) d.vis = o.vis; else delete d.vis;
      this.store.commit();
    };
    let checked = false;
    const apply = (fn: () => void): void => {
      if (locked || !this.store.items.includes(d)) return;
      if (!checked) { this.store.checkpoint(); checked = true; }
      fn();
      this.store.commit();
    };
    const setSt = (patch: DStyle): void => apply(() => { d.style = { ...d.style, ...patch }; });
    const sty = styleOf(d.kind, d.style);
    const row = (label: string, ...kids: Array<Node | string>) => h('div', { class: 'dset-row' }, h('span', { class: 'dset-lab' }, label), ...kids);

    /* Style */
    const swatches = h('div', { class: 'dset-pal' }, ...COLORS.map(([hex, name]) => {
      const b = h('button', { class: 'dset-sw' + (sty.color === hex ? ' on' : ''), 'aria-label': name, title: name, disabled: locked || !STYLABLE.has(d.kind),
        onClick: () => { setSt({ color: hex }); swatches.querySelectorAll('.dset-sw').forEach(x => x.classList.toggle('on', x === b)); } });
      b.style.background = hex;
      return b;
    }));
    const opVal = h('span', { class: 'dset-val' }, `${Math.round(sty.opacity * 100)}%`);
    const opIn = h('input', { class: 'dset-range', type: 'range', min: '5', max: '100', step: '5', value: String(Math.round(sty.opacity * 100)), disabled: locked, 'aria-label': 'Opacity' }) as HTMLInputElement;
    opIn.addEventListener('input', () => { opVal.textContent = `${opIn.value}%`; setSt({ opacity: Number(opIn.value) / 100 }); });
    const seg = (vals: string[], cur: number, fn: (i: number) => void, dis = false) => {
      const wrap = h('div', { class: 'dset-seg' }, ...vals.map((v, i) =>
        h('button', { class: 'dset-seg-b' + (i === cur ? ' on' : ''), disabled: locked || dis,
          onClick: (e: Event) => { fn(i); wrap.querySelectorAll('.dset-seg-b').forEach((x, j) => x.classList.toggle('on', j === i)); (e.currentTarget as HTMLElement).blur(); } }, v)));
      return wrap;
    };
    const fillIn = h('input', { type: 'checkbox', checked: sty.fill !== undefined, disabled: locked, 'aria-label': 'Fill' }) as HTMLInputElement;
    fillIn.addEventListener('change', () => setSt({ fill: fillIn.checked }));
    const styleTab = h('div', { class: 'dset-tab' },
      row('Color', swatches),
      row('Opacity', opIn, opVal),
      row('Line width', seg(['1', '2', '3', '4'], sty.w - 1, i => setSt({ width: i + 1 }), !STYLABLE.has(d.kind))),
      row('Line style', seg(['Solid', 'Dashed', 'Dotted'], d.style?.dash ?? 0, i => setSt({ dash: i }), !STYLABLE.has(d.kind))),
      ...(FILLABLE.has(d.kind) ? [row('Fill', h('label', { class: 'dset-check' }, fillIn, 'Fill background'))] : []),
      ...(['trend', 'ray'].includes(d.kind) ? [row('Extend', seg(['None', 'Left', 'Right', 'Both'],
        d.style?.extendL && d.style?.extendR ? 3 : d.style?.extendL ? 1 : d.style?.extendR ? 2 : 0,
        i => setSt({ extendL: i === 1 || i === 3, extendR: i === 2 || i === 3 })))] : []),
      ...(['trend', 'hline', 'ray'].includes(d.kind) ? [row('Price label', (() => {
        const cb = h('input', { type: 'checkbox', checked: !!d.style?.priceLabel, disabled: locked, 'aria-label': 'Price label' }) as HTMLInputElement;
        cb.addEventListener('change', () => setSt({ priceLabel: cb.checked }));
        return h('label', { class: 'dset-check' }, cb, 'Show price label');
      })())] : []),
      ...(locked ? [h('p', { class: 'dset-note' }, 'This drawing is locked. Unlock it to change its settings.')] : []),
    );

    /* Text */
    const textKinds: DrawKind[] = ['text', 'note', 'pricelabel', 'sticker', 'anchoredtext', 'anchorednote', 'callout', 'balloon', 'signpost', 'flag', 'table'];
    const sizeVal = h('span', { class: 'dset-val' }, `${d.style?.size ?? (d.kind === 'sticker' ? 28 : 14)}px`);
    const sizeIn = h('input', { class: 'dset-range', type: 'range', min: '10', max: '48', step: '1', value: String(d.style?.size ?? (d.kind === 'sticker' ? 28 : 14)), disabled: locked, 'aria-label': 'Text size' }) as HTMLInputElement;
    sizeIn.addEventListener('input', () => { sizeVal.textContent = `${sizeIn.value}px`; setSt({ size: Number(sizeIn.value) }); });
    let textTab: HTMLElement;
    if (!textKinds.includes(d.kind)) {
      textTab = h('div', { class: 'dset-tab' }, h('p', { class: 'dset-note' }, 'This drawing has no text.'));
    } else if (d.kind === 'sticker') {
      const cur = h('span', { class: 'dset-emoji' }, d.txt || '🔥');
      textTab = h('div', { class: 'dset-tab' },
        row('Sticker', cur, h('button', { class: 'btn', disabled: locked, onClick: () => this.openEmoji(e => apply(() => { d.txt = e; cur.textContent = e; })) }, 'Change emoji')),
        row('Size', sizeIn, sizeVal));
    } else {
      const ta = h('textarea', { class: 'dset-text', rows: ['note', 'anchorednote', 'callout', 'balloon', 'table'].includes(d.kind) ? '3' : '1', maxlength: '200', disabled: locked, 'aria-label': 'Text', placeholder: d.kind === 'pricelabel' || d.kind === 'flag' ? 'Optional label' : d.kind === 'table' ? 'A|B;C|D' : 'Type text' }) as HTMLTextAreaElement;
      ta.value = d.txt ?? '';
      ta.addEventListener('change', () => apply(() => { const v = ta.value.trim(); if (v) d.txt = v; else delete d.txt; }));
      const mkCheck = (label: string, cur: boolean, fn: (on: boolean) => void) => {
        const cb = h('input', { type: 'checkbox', checked: cur, disabled: locked, 'aria-label': label }) as HTMLInputElement;
        cb.addEventListener('change', () => fn(cb.checked));
        return h('label', { class: 'dset-check' }, cb, label);
      };
      textTab = h('div', { class: 'dset-tab' }, row('Text', ta), row('Text size', sizeIn, sizeVal),
        row('Format', mkCheck('Bold', sty.bold, on => setSt({ bold: on })), mkCheck('Italic', sty.italic, on => setSt({ italic: on })), mkCheck('Background', sty.tbg, on => setSt({ tbg: on }))));
    }

    /* Coordinates */
    const labels = PATTERN_LABELS[d.kind];
    const coordTab = h('div', { class: 'dset-tab' }, ...d.pts.map((p, i) => {
      const inp = h('input', { class: 'dset-num', type: 'number', step: 'any', value: String(p.p), disabled: locked, 'aria-label': `Price ${i + 1}` }) as HTMLInputElement;
      inp.addEventListener('change', () => {
        const v = Number(inp.value);
        if (Number.isFinite(v) && v > 0) apply(() => { d.pts[i] = { t: d.pts[i].t, p: v }; });
        else inp.value = String(d.pts[i].p);
      });
      const when = new Date(p.t * 1000).toLocaleString(dateLocale(), { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      return row(labels?.[i] ? `Point ${labels[i]}` : `Point ${i + 1}`, inp, h('span', { class: 'dset-when' }, when));
    }));

    /* Visibility */
    const tfIds = [...new Set([...TFS.map(t => t.id), ...(d.vis ?? [])])];
    const only = !!d.vis?.length;
    const boxes = new Map<string, HTMLInputElement>();
    const tfGrid = h('div', { class: 'dset-tfs' }, ...tfIds.map(id => {
      const cb = h('input', { type: 'checkbox', checked: only && d.vis!.includes(id), disabled: locked || !only, 'aria-label': id }) as HTMLInputElement;
      boxes.set(id, cb);
      cb.addEventListener('change', () => {
        const picked = tfIds.filter(x => boxes.get(x)!.checked);
        if (!picked.length) { cb.checked = true; toast('Pick at least one timeframe'); return; }
        apply(() => { d.vis = picked; });
      });
      return h('label', { class: 'dset-check' }, cb, id);
    }));
    const visSeg = seg(['All timeframes', 'Only selected'], only ? 1 : 0, i => {
      const on = i === 1;
      boxes.forEach(cb => { cb.disabled = locked || !on; });
      apply(() => {
        if (!on) delete d.vis;
        else d.vis = tfIds.filter(x => boxes.get(x)!.checked).length ? tfIds.filter(x => boxes.get(x)!.checked) : [this.layer.tfId() ?? '15m'];
      });
      if (on && d.vis) boxes.forEach((cb, id) => { cb.checked = d.vis!.includes(id); });
    });
    const visTab = h('div', { class: 'dset-tab' }, row('Show on', visSeg), tfGrid,
      h('p', { class: 'dset-note' }, 'Drawings set to specific timeframes only appear on those timeframes.'));

    const tabs: Array<[string, HTMLElement]> = [['Style', styleTab], ['Text', textTab], ['Coordinates', coordTab], ['Visibility', visTab]];
    const body = h('div', { class: 'dset' });
    const start = Math.min(this.dsetTab, tabs.length - 1);
    const bar = h('div', { class: 'dset-tabs', role: 'tablist' }, ...tabs.map(([name, panel], i) =>
      h('button', { class: 'dset-tab-b' + (i === start ? ' on' : ''), role: 'tab', onClick: () => {
        this.dsetTab = i;
        bar.querySelectorAll('.dset-tab-b').forEach((x, j) => x.classList.toggle('on', j === i));
        tabs.forEach(([, p], j) => { p.style.display = j === i ? '' : 'none'; });
      } }, name)));
    tabs.forEach(([, p], i) => { p.style.display = i === start ? '' : 'none'; });
    const foot = h('div', { class: 'dset-foot' },
      h('button', { class: 'btn', 'aria-label': 'Save as template', disabled: locked, onClick: () => this.saveTemplate(d) }, 'Template'),
      h('span', { class: 'dset-foot-sp' }),
      h('button', { class: 'btn', 'aria-label': 'Cancel', onClick: () => { revert(); sheet.close(); } }, 'Cancel'),
      h('button', { class: 'btn pri', 'aria-label': 'Ok', onClick: () => { decided = true; sheet.close(); } }, 'Ok'));
    body.append(bar, ...tabs.map(([, p]) => p), foot);
    const name = TOOLS.find(t => t.kind === d.kind)?.label ?? d.kind;
    const sheet = openSheet(`${name} settings`, body, { tall: true, onClose: () => revert() });
  }

  /* ---- Object Tree: aksi per gambar (tanpa syarat tray terbuka) ---- */
  select(id: string): void {
    if (this.locked) return;
    if (this.hideAll) this.setHide(false);
    this.tool = null;
    this.layer.cur = null;
    this.layer.sel = id;
    this.layer.refresh();
    this.sync();
  }

  toggle(id: string, key: 'lock' | 'hide'): void {
    const d = this.store.items.find(i => i.id === id);
    if (!d) return;
    this.store.checkpoint();
    if (d[key]) delete d[key];
    else d[key] = true;
    if (d.hide && this.layer.sel === id) this.layer.sel = null;
    this.store.commit();
  }

  removeById(id: string): void {
    if (this.layer.sel === id) this.layer.sel = null;
    this.store.remove(id);
  }

  get canUndo(): boolean {
    return this.store.canUndo;
  }
  get canRedo(): boolean {
    return this.store.canRedo;
  }

  /** Nyalakan/matikan magnet. `user` = dari ketukan tombol (simpan + toast); dari pemuat state cukup menyelaraskan tombol. */
  setMagnet(on: boolean, user = false): void {
    this.magnet = on;
    this.layer.setMagnetMode(this.magnetMode);
    this.sync();
    if (!user) return;
    this.onMagnet(on);
    toast(on ? 'Magnet on: points snap to open, high, low, close' : 'Magnet off');
  }

  /** Ganti mode magnet weak/strong (tidak menyalakan/mematikan magnet). `user` = dari UI (callback + toast). */
  setMagnetMode(m: MagnetMode, user = false): void {
    this.magnetMode = m;
    this.layer.setMagnetMode(m);
    this.sync();
    if (!user) return;
    this.onMagnetMode(m);
    toast(m === 'strong' ? 'Magnet strong: points always snap to the nearest open, high, low or close' : m === 'indicators' ? 'Snap to indicators: points snap to indicator lines and open, high, low or close' : 'Magnet weak: points snap only when close to open, high, low or close');
  }

  /** Keep tool on/off. `user` = dari UI (callback + toast). */
  setKeepTool(on: boolean, user = false): void {
    this.keepTool = on;
    this.sync();
    if (!user) return;
    this.onKeepTool(on);
    toast(on ? 'Keep tool on: the drawing tool stays active' : 'Keep tool off');
  }

  private hidden(): boolean {
    return !this.alwaysOn && this.tray.classList.contains('hide');
  }

  /** Hapus gambar terpilih. */
  del(): void {
    const id = this.layer.sel;
    if (!id || this.hidden()) return;
    this.layer.sel = null;
    this.store.remove(id);
  }

  /** Gandakan gambar terpilih (digeser 14 px ke kanan-bawah supaya terlihat); salinan menjadi pilihan. Bisa di-undo. */
  clone(): void {
    const L = this.layer;
    const d = L.sel ? this.store.items.find(i => i.id === L.sel) : undefined;
    if (!d || this.hidden() || this.locked || this.hideAll) return;
    const S0 = L.screenPts(d.pts);
    const moved = S0 ? S0.map((s, i) => { const q = L.fromScreen(s.x + 14, s.y + 14); return q ? lock(d.kind, d.pts[i], q) : null; }) : null;
    const pts = moved && moved.every(p => p) ? (moved as DPt[]) : d.pts.map(p => ({ ...p }));
    const n: Drawing = { id: newId(), kind: d.kind, pts };
    if (d.txt !== undefined) n.txt = d.txt;
    if (d.style) n.style = { ...d.style };
    if (d.tps) n.tps = d.tps;
    if (d.vis) n.vis = [...d.vis];
    if (!this.store.add(n)) return void toast(`Limit reached: ${MAX_DRAW} drawings per symbol`);
    L.sel = n.id;
    L.refresh();
    this.sync();
  }

  /** Kelas kursor dasar: Space = geser (grab/grabbing), alat aktif = crosshair, selain itu '' (bawaan chart). */
  private baseCur(): string {
    return this.panKey ? (this.panDown ? 'grabbing' : 'grab') : this.tool ? 'cross' : '';
  }

  /** Pasang kelas kursor `cur-*` di elemen chart (hanya mode laptop). */
  private setCur(c: string): void {
    if (!this.on) c = '';
    if (c === this.curCls) return;
    if (this.curCls) this.el.classList.remove('cur-' + this.curCls);
    this.curCls = c;
    if (c) this.el.classList.add('cur-' + c);
  }

  /** Kursor saat mouse bergerak tanpa alat / Space: move = pegangan / badan gambar terpilih, pick = gambar lain yang bisa dipilih. */
  private hoverCur(x: number, y: number): void {
    let c = this.baseCur();
    if (!c && this.on && !this.busy && !this.locked && !this.hideAll && this.inPane(x, y)) {
      const L = this.layer;
      const q = { x, y };
      const sel = L.sel ? this.store.items.find(i => i.id === L.sel) : undefined;
      if (sel && !sel.lock && (L.hitPoint(sel, q, GRAB_PT) >= 0 || L.dist(sel, q) <= GRAB_BODY)) c = 'move';
      else if (L.hitBody(q, PICK_PX)) c = 'pick';
    }
    this.setCur(c);
  }

  /** Space ditekan / dilepas. Diabaikan saat mengetik atau fokus di tombol (Space = klik tombol). */
  private spaceKey(e: KeyboardEvent | null, down: boolean): void {
    if (down) {
      const t = e?.target;
      if (!e || !this.on || (t instanceof Element && t.closest('input, textarea, select, button, a, [contenteditable=""], [contenteditable="true"], [role="button"], [role="menuitem"]'))) return;
      e.preventDefault();
      if (this.panKey) return;
      this.panKey = true;
    } else {
      if (!this.panKey) return;
      this.panKey = false;
      this.panDown = false;
    }
    this.setCur(this.baseCur());
  }

  /** Klik kanan mouse (laptop): tanpa alat aktif, pilih gambar di bawah kursor lalu minta menu lewat onContext. Sentuhan tekan-tahan diabaikan. */
  private onCtx = (e: MouseEvent): void => {
    if (!this.on) return;
    if ((e as PointerEvent).pointerType === 'touch' || performance.now() - this.lastTouch < 1500) return;
    e.preventDefault();
    if (this.busy || this.tool || this.layer.cur || this.g) return;
    const q = this.local(e.clientX, e.clientY);
    if (!this.inPane(q.x, q.y)) return;
    let hit: Drawing | null = null;
    if (!this.locked && !this.hideAll) {
      hit = this.layer.hitBody(q, PICK_PX);
      if (hit && this.layer.sel !== hit.id) {
        this.layer.sel = hit.id;
        this.layer.refresh();
        this.sync();
      }
    }
    this.onContext(e.clientX, e.clientY, hit);
  };

  /** Undo: gambar yang sedang dibuat dibuang dulu; kalau tidak ada, kembalikan satu perubahan. */
  undo(force = false): void {
    if ((this.hidden() && !force) || this.drop()) return;
    if (this.store.undo()) this.after();
  }

  redo(force = false): void {
    if ((this.hidden() && !force) || this.drop()) return;
    if (this.store.redo()) this.after();
  }

  /** Hapus semua gambar simbol aktif. Pemanggil UI wajib lewat clearAllConfirm(); di sini undo disiapkan (checkpoint store) + toast Urungkan. */
  clearAll(): void {
    if (this.hidden()) return;
    this.drop();
    if (this.store.clear()) {
      this.after();
      const id = document.documentElement.lang === 'id';
      toastAction(id ? 'Semua gambar dihapus' : 'All drawings removed', id ? 'Urungkan' : 'Undo', () => this.undo(true), 8000);
    }
  }

  /** Buang gambar yang sedang dibuat; true bila ada. */
  private drop(): boolean {
    if (!this.layer.cur) return false;
    this.layer.cur = null;
    this.g = null;
    this.layer.refresh();
    this.sync();
    return true;
  }

  /** Setelah undo/redo/clear: lepas pilihan yang gambarnya sudah tidak ada. */
  private after(): void {
    const L = this.layer;
    if (L.sel && !this.store.items.some(d => d.id === L.sel)) L.sel = null;
    L.refresh();
    this.sync();
  }

  /* ---------------- koordinat ---------------- */

  private local(cx: number, cy: number): S {
    const r = this.el.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top };
  }

  /** Titik hanya boleh di pane harga (bukan sumbu / pane indikator). */
  private inPane(x: number, y: number): boolean {
    const p = this.layer.pane();
    return !!p && x >= 0 && y >= 0 && x <= p.w && y <= p.h;
  }

  private pt(x: number, y: number): DPt | null {
    return this.layer.fromScreen(x, y);
  }

  /** Titik data untuk menaruh/menyeret SATU titik: dengan magnet menyala ditarik ke O/H/L/C. (Menggeser seluruh gambar memakai pt() mentah: bentuk harus tetap.) */
  private watchShift(): void {
    for (const t of ['keydown', 'keyup', 'mousedown', 'mousemove', 'mouseup'] as const) window.addEventListener(t, e => (this.shift = e.shiftKey), true);
  }

  private spt(x: number, y: number, kind: DrawKind): DPt | null {
    return this.magnet ? this.layer.snap(x, y, kind) : this.pt(x, y);
  }

  /* ---------------- gestur ---------------- */

  /** true = gestur ini diambil alih (jangan sampai ke LWC). */
  private begin(x: number, y: number): boolean {
    if (!this.inPane(x, y)) return false;
    if (!this.tool) return this.grab(x, y);
    const pt = this.spt(x, y, this.tool);
    if (!pt) return false;
    const layer = this.layer;
    const first = !layer.cur;
    if (!layer.cur) layer.cur = { kind: this.tool, pts: [pt], float: pt, txt: this.tool === 'sticker' ? this.pendingEmoji : undefined };
    else layer.cur.float = pt;
    this.g = { x0: x, y0: y, moved: false, first };
    layer.refresh();
    return true;
  }

  /** Tanpa alat: sentuh pegangan / badan gambar terpilih = mulai seret (selain itu lolos ke LWC). */
  private grab(x: number, y: number): boolean {
    const L = this.layer;
    if (this.hidden() || this.locked || this.hideAll) return false;
    const q = { x, y };
    const free = (i: Drawing): boolean => !i.lock && !i.hide;
    let d = this.store.items.find(i => i.id === L.sel && free(i) && (L.hitPoint(i, q, GRAB_PT) >= 0 || L.dist(i, q) <= GRAB_BODY));
    // seperti TradingView: garis / tepi gambar yang belum dipilih bisa langsung diseret (isi bangun tetap menggeser chart).
    // Toleransi belum-terpilih lebih kecil (10px): pan yang mulai dekat garis tetap pan, bukan menyeret garis.
    if (!d) {
      d = [...this.store.items].reverse().find(i => i.kind !== 'text' && free(i) && L.dist(i, q, false) <= 10);
      if (d) {
        L.sel = d.id;
        L.refresh();
        this.sync();
      }
    }
    if (!d) return false; // terkunci / kosong: biarkan LWC menggeser chart
    let idx = L.hitPoint(d, q, GRAB_PT);
    if (d.kind === 'circle' && idx === 0) idx = -1; // pusat = geser utuh
    if (idx < 0 && L.dist(d, q) > GRAB_BODY) return false;
    const S0 = L.screenPts(d.pts);
    if (!S0) return false;
    this.g = { x0: x, y0: y, moved: false, first: false, edit: { d, idx, S0, H0: handlePts(d.kind, S0), P0: d.pts.map(p => ({ ...p })) } };
    return true;
  }

  /** Seret titik/badan; checkpoint undo diambil sekali, saat geseran pertama. Posisi dijepit ke pane harga. */
  private drag(g: Gest, e: Edit, x: number, y: number): void {
    const p = this.layer.pane();
    if (!p) return;
    if (!g.moved) {
      if (Math.hypot(x - g.x0, y - g.y0) <= DRAG_PX) return;
      g.moved = true;
      this.store.checkpoint();
    }
    // Pegangan ditangkap dari jarak sampai 24px (target sentuh 44): titik tidak boleh
    // lompat ke jari/kursor — offset pegangan awal dipertahankan selama seret.
    if (e.idx >= 0 && e.idx < e.H0.length) {
      x = e.H0[e.idx].x + (x - g.x0);
      y = e.H0[e.idx].y + (y - g.y0);
    }
    let cx = Math.max(0, Math.min(p.w, x));
    let cy = Math.max(0, Math.min(p.h, y));
    if (this.shift && (e.idx === 0 || e.idx === 1) && isLine(e.d.kind)) ({ x: cx, y: cy } = snap45(e.S0[1 - e.idx], cx, cy));
    if (isPos(e.d.kind) && e.idx >= 0) {
      // 0 = entry (+ waktu mulai), 1 = SL (harga saja), 2 = lebar (waktu akhir saja)
      const pt = this.spt(cx, cy, e.d.kind);
      if (!pt) return;
      const [a, b] = e.P0;
      const tick = this.layer.tick();
      if (e.idx === 0) e.d.pts = [{ t: Math.min(pt.t, b.t), p: pt.p }, { t: b.t, p: stopPrice(e.d.kind, pt.p, b.p, tick) }];
      else if (e.idx === 1) {
        const long = e.d.kind === 'long';
        const min = tick || Math.abs(a.p) * 1e-6;
        e.d.pts = [a, { t: b.t, p: long ? Math.min(pt.p, a.p - min) : Math.max(pt.p, a.p + min) }];
      } else e.d.pts = [a, { t: Math.max(pt.t, a.t), p: b.p }];
    } else if (e.idx >= NEED[e.d.kind]) {
      // rect: idx 2,3 sudut maya; 4 atas/5 bawah = harga saja; 6 kiri/7 kanan = waktu saja
      const pt = this.spt(cx, cy, e.d.kind);
      if (!pt) return;
      const [a, b] = e.P0;
      const topIsA = a.p >= b.p, leftIsA = a.t <= b.t;
      if (e.idx === 2) e.d.pts = [{ t: pt.t, p: a.p }, { t: b.t, p: pt.p }];
      else if (e.idx === 3) e.d.pts = [{ t: a.t, p: pt.p }, { t: pt.t, p: b.p }];
      else if (e.idx === 4) e.d.pts = topIsA ? [{ t: a.t, p: pt.p }, b] : [a, { t: b.t, p: pt.p }];
      else if (e.idx === 5) e.d.pts = topIsA ? [a, { t: b.t, p: pt.p }] : [{ t: a.t, p: pt.p }, b];
      else if (e.idx === 6) e.d.pts = leftIsA ? [{ t: pt.t, p: a.p }, b] : [a, { t: pt.t, p: b.p }];
      else e.d.pts = leftIsA ? [a, { t: pt.t, p: b.p }] : [{ t: pt.t, p: a.p }, b];
    } else if (e.idx >= 0) {
      const pt = this.spt(cx, cy, e.d.kind);
      if (!pt) return;
      e.d.pts[e.idx] = lock(e.d.kind, e.P0[e.idx], pt);
    } else {
      const out: DPt[] = [];
      for (const s of e.S0) {
        const q = this.pt(s.x + cx - g.x0, s.y + cy - g.y0);
        if (!q) return;
        out.push(lock(e.d.kind, e.P0[out.length], q));
      }
      e.d.pts = out;
    }
    this.layer.refresh();
  }

  private move(x: number, y: number): void {
    const g = this.g;
    if (g?.edit) return this.drag(g, g.edit, x, y);
    const cur = this.layer.cur;
    if (!g || !cur) return;
    if (Math.hypot(x - g.x0, y - g.y0) > MOVE_PX) g.moved = true;
    if (cur.kind === 'brush' || cur.kind === 'highlighter') return this.stroke(cur, x, y);
    ({ x, y } = this.angle(cur, x, y));
    const pt = this.spt(x, y, cur.kind);
    if (pt) {
      cur.float = pt;
      this.layer.refresh();
    }
  }

  /** Brush: tambah titik tiap >= 4 px (mentah, tanpa magnet); penuh = buang titik selang-seling. */
  private stroke(cur: Cur, x: number, y: number): void {
    const p = this.layer.pane();
    if (!p) return;
    x = Math.max(0, Math.min(p.w, x));
    y = Math.max(0, Math.min(p.h, y));
    const last = this.layer.screenPts(cur.pts.slice(-1))?.[0];
    if (last && Math.hypot(x - last.x, y - last.y) < 4) return;
    const pt = this.pt(x, y);
    if (!pt) return;
    cur.pts.push(pt);
    if (cur.pts.length > BRUSH_MAX) cur.pts = cur.pts.filter((_, i) => i % 2 === 0 || i === cur.pts.length - 1);
    cur.float = null;
    this.layer.refresh();
  }

  private end(x: number, y: number): void {
    const g = this.g;
    if (g?.edit) {
      this.drag(g, g.edit, x, y);
      this.g = null;
      if (g.moved) this.store.commit();
      else if ([...['text', 'note', 'anchoredtext', 'anchorednote', 'callout', 'balloon', 'signpost', 'flag', 'table'], 'pricelabel'].includes(g.edit.d.kind)) this.editText(g.edit.d);
      else if (g.edit.d.kind === 'sticker' && !g.edit.d.lock) {
        const d = g.edit.d;
        this.openEmoji(e => { this.store.checkpoint(); d.txt = e; this.store.commit(); });
      }
      return;
    }
    const cur = this.layer.cur;
    this.g = null;
    if (!g || !cur) return;
    if (cur.kind === 'brush' || cur.kind === 'highlighter') {
      this.stroke(cur, x, y);
      cur.float = null;
      if (cur.pts.length >= NEED[cur.kind]) return this.finish(cur);
      this.layer.cur = null; // ketukan tanpa seret: alat tetap aktif
      return this.layer.refresh();
    }
    if (cur.kind === 'path' || cur.kind === 'polyline') {
      const up0 = this.spt(x, y, cur.kind);
      if (g.first) {
        if (g.moved && up0) cur.pts.push(up0);
      } else if (!g.moved && cur.pts.length >= 2) {
        // ketuk titik terakhir lagi (termasuk ketuk ganda) = selesai, tanpa titik baru
        const last = this.layer.screenPts(cur.pts.slice(-1))?.[0];
        if (last && Math.hypot(x - last.x, y - last.y) <= 20) { cur.float = null; return this.finish(cur); }
        if (up0) cur.pts.push(up0);
      } else if (up0) cur.pts.push(up0);
      cur.float = null;
      if (cur.pts.length >= PATH_MAX) return this.finish(cur);
      this.layer.refresh();
      this.sync();
      return;
    }
    const need = NEED[cur.kind];
    if (!g.first || g.moved) ({ x, y } = this.angle(cur, x, y));
    const up = this.spt(x, y, cur.kind);
    if (g.first) {
      // ketuk: titik 1 di posisi sentuh; seret: titik 1 di awal, titik 2 di akhir seretan
      if (need === 1) {
        if (up) cur.pts[0] = up;
      } else if (g.moved && up) cur.pts.push(up);
    } else if (up) cur.pts.push(up);
    cur.float = null;
    if (cur.pts.length < need) this.layer.refresh();
    else if (['text', 'note', 'anchoredtext', 'anchorednote', 'callout', 'balloon', 'signpost', 'flag', 'table'].includes(cur.kind)) this.askNew(cur);
    else this.finish(cur);
  }

  /** Gestur dibatalkan (sentuhan 2 jari / touchcancel): gambar yang baru mulai dibuang. */
  private abort(): void {
    const g = this.g;
    this.g = null;
    if (g?.edit) {
      if (g.moved) this.store.commit();
      return;
    }
    const cur = this.layer.cur;
    if (!g || !cur) return;
    if (g.first) this.layer.cur = null;
    else cur.float = null;
    this.layer.refresh();
  }

  /** Alat Teks: titik sudah ditaruh -> tanya isinya; Cancel / kosong = tidak jadi, alat kembali ke kursor. */
  private askNew(cur: Cur): void {
    this.busy = true;
    this.layer.refresh();
    askText(
      TOOLS.find(t => t.kind === cur.kind)?.label ?? 'Text',
      cur.kind === 'table' ? 'A|B;1|2' : '',
      t => {
        this.busy = false;
        this.finish(cur, t);
      },
      () => {
        this.busy = false;
        this.layer.cur = null;
        if (!this.keepTool) this.tool = null;
        this.layer.refresh();
        this.sync();
      },
      { placeholder: cur.kind === 'table' ? 'A|B;C|D' : cur.kind === 'flag' ? 'Optional label' : 'Type text' },
    );
  }

  /** Ketuk teks yang sudah terpilih = ubah isinya (bisa di-undo). */
  private editText(d: Drawing): void {
    if (d.lock) return;
    this.busy = true;
    askText(
      `Edit ${(TOOLS.find(t => t.kind === d.kind)?.label ?? 'text').toLowerCase()}`,
      d.txt ?? '',
      t => {
        this.busy = false;
        if (t === d.txt || !this.store.items.includes(d)) return;
        this.store.checkpoint();
        d.txt = t;
        this.store.commit();
      },
      () => {
        this.busy = false;
      },
    );
  }

  private finish(cur: Cur, txt?: string): void {
    if (cur.kind === 'zoom') return this.zoomTo(cur.pts);
    const d: Drawing = { id: newId(), kind: cur.kind, pts: isVarPts(cur.kind) ? cur.pts : cur.pts.slice(0, NEED[cur.kind]) };
    if (txt !== undefined) d.txt = txt;
    else if (cur.txt !== undefined) d.txt = cur.txt;
    if (isPos(d.kind)) d.pts = this.layer.posNorm(d.kind, d.pts);
    this.layer.cur = null;
    if (!this.keepTool) this.tool = null;
    if (!this.store.add(d)) toast(`Limit reached: ${MAX_DRAW} drawings per symbol`);
    else if (!this.locked && !this.keepTool) this.layer.sel = d.id;
    this.layer.refresh();
    this.sync();
  }

  /** Zoom kotak: perbesar rentang waktu yang dipilih (harga ikut skala otomatis); tidak disimpan. */
  private zoomTo(pts: DPt[]): void {
    const ts = this.chart.timeScale();
    const P = this.layer.screenPts(pts);
    const a = P && ts.coordinateToLogical(Math.min(P[0].x, P[1].x));
    const b = P && ts.coordinateToLogical(Math.max(P[0].x, P[1].x));
    this.layer.cur = null;
    if (!this.keepTool) this.tool = null;
    if (a != null && b != null && b - a >= 3) ts.setVisibleLogicalRange({ from: a, to: b });
    else toast('Zoom box is too narrow');
    this.layer.refresh();
    this.sync();
  }

  private angle(cur: Cur, x: number, y: number): { x: number; y: number } {
    const a = this.shift && isLine(cur.kind) && cur.pts.length === 1 ? this.layer.screenPts(cur.pts)?.[0] : undefined;
    return a ? snap45(a, x, y) : { x, y };
  }

  private hover(x: number, y: number): void {
    const cur = this.layer.cur;
    if (!cur || !cur.pts.length || this.g || this.busy || !this.inPane(x, y)) return;
    ({ x, y } = this.angle(cur, x, y));
    const pt = this.spt(x, y, cur.kind);
    if (!pt) return;
    cur.float = pt;
    this.layer.refresh();
  }

  /* ---------------- event ---------------- */

  private far(cx: number, cy: number, tp: Tap): boolean {
    const q = this.local(cx, cy);
    return Math.hypot(q.x - tp.x, q.y - tp.y) > TAP_PX;
  }

  /** Jari/kursor dilepas: dekat + cepat = ketukan. */
  private endTap(cx: number, cy: number): void {
    const tp = this.tap;
    this.tap = null;
    if (!tp || !isFinite(cx) || performance.now() - tp.t > TAP_MS || this.far(cx, cy, tp)) return;
    // Ketuk dua kali (sentuh, tanpa alat): zoom masuk berpusat di titik ketukan, seperti TV/Pravex HP.
    const now = performance.now();
    const lt = this.lastTapAt;
    this.lastTapAt = { x: tp.x, y: tp.y, t: now };
    if (!this.tool && lt && now - lt.t <= DT_MS && Math.hypot(tp.x - lt.x, tp.y - lt.y) <= 48 && this.inPane(tp.x, tp.y)) {
      this.lastTapAt = null;
      this.zoomAt(tp.x);
      return;
    }
    this.pickAt(tp.x, tp.y);
  }

  /** Zoom masuk ~1,8x rentang waktu, titik logical di x tetap di tempatnya.
   *  Dianimasikan 220ms ease-out (spring hemat rasa iPhone); pan/pinch tetap instan ikut jari. */
  private zoomAt(x: number): void {
    const ts = this.chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    const p = this.layer.pane();
    if (!r || !p || p.w <= 0) return;
    const c = r.from + (x / p.w) * (r.to - r.from);
    const half = ((r.to - r.from) / 2) * 0.55;
    if (half < 4) return; // sudah sangat dekat
    const from0 = r.from, span0 = r.to - r.from, from1 = c - half, span1 = half * 2;
    this.stopAnim();
    const t0 = performance.now(), dur = 220;
    const step = (now: number): void => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const from = from0 + (from1 - from0) * e;
      ts.setVisibleLogicalRange({ from, to: from + span0 + (span1 - span0) * e });
      this.zoomRaf = k < 1 ? requestAnimationFrame(step) : 0;
    };
    this.zoomRaf = requestAnimationFrame(step);
  }

  private stopAnim(): void {
    if (this.inertiaRaf) cancelAnimationFrame(this.inertiaRaf);
    if (this.zoomRaf) cancelAnimationFrame(this.zoomRaf);
    this.inertiaRaf = 0;
    this.zoomRaf = 0;
  }

  /** Glide sesudah flick: kecepatan px/ms diteruskan, redaman eksponensial tau INERTIA_TAU.
   *  Rentang digeser incremental dari posisi terakhir (bukan dari awal gestur). */
  private startInertia(v0: number, span: number, w: number, fromStart: number): void {
    const ts = this.chart.timeScale();
    let v = Math.max(-3.5, Math.min(3.5, v0));
    let from = fromStart;
    let last = performance.now();
    const step = (now: number): void => {
      const dt = Math.min(50, now - last);
      last = now;
      if (Math.abs(v) < 0.02) { this.inertiaRaf = 0; return; }
      from += (-v * dt / w) * span;
      // setVisibleLogicalRange juga menghentikan animasi kinetik LWC sendiri
      ts.setVisibleLogicalRange({ from, to: from + span });
      v *= Math.exp(-dt / INERTIA_TAU);
      this.inertiaRaf = requestAnimationFrame(step);
    };
    this.inertiaRaf = requestAnimationFrame(step);
  }

  private cancelLongPress(): void {
    if (this.lpT) clearTimeout(this.lpT);
    this.lpT = 0;
    this.lpAt = null;
  }

  /** Mulai hitung tekan-tahan: hanya sentuh 1 jari, tanpa alat, di pane harga, bukan saat modal teks. */
  private armLongPress(cx: number, cy: number, x: number, y: number): void {
    this.cancelLongPress();
    if (this.tool || this.busy || this.layer.cur || !this.inPane(x, y)) return;
    this.lpAt = { cx, cy, x, y };
    this.lpT = window.setTimeout(() => {
      const at = this.lpAt;
      this.lpT = 0;
      this.lpAt = null;
      if (!at || this.tool || this.busy) return;
      // Seret yang sudah bergerak bukan tekan-tahan: pegangan/badan gambar mulai
      // bergerak di >DRAG_PX (3px) dan pan juga, sedangkan batal-LP di onTm baru di
      // >12px — seret pelan/presisi (atau langkah sentuh lambat di bawah beban)
      // bisa melewati LP_MS di celah 3-12px itu. Tanpa penjaga ini menu membuka
      // di tengah seret dan backdrop-nya menelan sentuhan berikutnya.
      if (this.g?.moved || this.pan?.moved) return;
      this.tap = null;
      this.lastTapAt = null;
      if (this.g && !this.g.moved) this.abort(); // pegangan gambar yang belum digeser: batalkan seret, buka menu
      let hit: Drawing | null = null;
      if (!this.locked && !this.hideAll) {
        hit = this.layer.hitBody({ x: at.x, y: at.y }, PICK_PX);
        if (hit && this.layer.sel !== hit.id) {
          this.layer.sel = hit.id;
          this.layer.refresh();
          this.sync();
        }
      }
      const pt = this.pt(at.x, at.y);
      try { navigator.vibrate?.(12); } catch { /* abaikan */ }
      if (hit) {
        this.onLongPress(at.cx, at.cy, hit, pt ? pt.p : null);
      } else {
        // Area kosong: crosshair inspeksi seperti TV HP — seret untuk memeriksa bar,
        // lepas untuk hilang. Menu chart tetap ada di Lainnya (termasuk Reset tampilan).
        this.pan = null;
        this.inspect = true;
        const r = this.chart.timeScale().getVisibleLogicalRange();
        this.inspectRange = r ? { from: r.from, to: r.to } : null;
        this.onCrosshair(at.x, at.y);
      }
    }, LP_MS);
  }

  /** Ketukan tanpa alat: pilih gambar di bawah jari (<= PICK_PX), ketuk ruang kosong melepas pilihan. Hanya saat tray terbuka dan di pane harga. */
  private pickAt(x: number, y: number): void {
    if (this.tool || this.hidden() || this.locked || this.hideAll || !this.inPane(x, y)) return;
    const hit = this.layer.hitBody({ x, y }, PICK_PX);
    const id = hit ? hit.id : null;
    if (id === this.layer.sel) return;
    this.layer.sel = id;
    this.layer.refresh();
    this.sync();
  }

  private onTs = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    this.tap = null;
    this.stopAnim(); // sentuhan baru menghentikan glide/zoom animasi seketika (ikut jari)
    if (e.touches.length > 1) {
      this.cancelLongPress();
      this.lastTapAt = null;
      this.abort();
      this.pan = null;
      if (this.inspect) { this.inspect = false; this.onCrosshair(0, null); }
      const [a, b] = [e.touches[0], e.touches[1]];
      const qa = this.local(a.clientX, a.clientY), qb = this.local(b.clientX, b.clientY);
      const mx = (qa.x + qb.x) / 2, my = (qa.y + qb.y) / 2;
      const ts = this.chart.timeScale();
      const r = ts.getVisibleLogicalRange();
      const p = this.layer.pane();
      if (r && p && p.w > 0 && this.inPane(mx, my)) {
        this.pinch = { d0: Math.max(10, Math.hypot(qb.x - qa.x, qb.y - qa.y)), mx0: mx, from0: r.from, span0: r.to - r.from, w: p.w };
      }
      return; // pinch di sumbu harga/waktu: lolos ke LWC (skala sumbu)
    }
    if (this.swallow) return;
    const t = e.touches[0];
    if (!t) return;
    const q = this.local(t.clientX, t.clientY);
    this.armLongPress(t.clientX, t.clientY, q.x, q.y);
    if (!this.begin(q.x, q.y)) {
      this.tap = { x: q.x, y: q.y, t: performance.now() };
      // Kandidat pan sendiri: tanpa alat, tidak memegang gambar, di pane harga.
      // touchstart + ketukan tetap lolos ke LWC (klik replay pilih bar harus hidup);
      // pan mengambil alih sejak gerak melewati ambang dan menimpa rentang absolut
      // tiap gerak, jadi geseran awal LWC tidak terasa.
      const ts = this.chart.timeScale();
      const r = ts.getVisibleLogicalRange();
      const p = this.layer.pane();
      if (!this.tool && !this.busy && r && p && p.w > 0 && this.inPane(q.x, q.y)) {
        this.pan = { x0: q.x, y0: q.y, from0: r.from, span0: r.to - r.from, w: p.w, moved: false, lock: '', price: null, hist: [{ x: q.x, t: performance.now() }] };
      }
      return;
    }
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };

  private onTm = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    const t = e.touches[0];
    // Batal tekan-tahan begitu gestur terbukti seret/pan (moved, >DRAG_PX), bukan
    // menunggu >12px: seret pelan di celah itu tidak boleh berubah jadi menu.
    if (this.lpAt && (e.touches.length > 1 || !t || this.g?.moved || this.pan?.moved || Math.hypot(t.clientX - this.lpAt.cx, t.clientY - this.lpAt.cy) > 12)) this.cancelLongPress();
    if (this.tap && (e.touches.length > 1 || !t || this.far(t.clientX, t.clientY, this.tap))) this.tap = null;
    if (this.pinch && e.touches.length >= 2) {
      const qa = this.local(e.touches[0].clientX, e.touches[0].clientY);
      const qb = this.local(e.touches[1].clientX, e.touches[1].clientY);
      const d = Math.max(10, Math.hypot(qb.x - qa.x, qb.y - qa.y));
      const mx = (qa.x + qb.x) / 2;
      const P = this.pinch;
      // 1:1 kontinu: rentang menyusut persis rasio jarak jari, titik logical di titik
      // tengah jari tetap di bawah titik tengah (termasuk titik tengah ikut bergeser = pan).
      const span = Math.min(P.w / 0.3, Math.max(P.w / 50, P.span0 * (P.d0 / d)));
      const anchor = P.from0 + (P.mx0 / P.w) * P.span0;
      const from = anchor - (mx / P.w) * span;
      this.queueApply(() => this.chart.timeScale().setVisibleLogicalRange({ from, to: from + span }));
      return;
    }
    if (this.swallow) {
      const r = this.swallowRange;
      if (r) this.queueApply(() => this.chart.timeScale().setVisibleLogicalRange(r));
      return;
    }
    if (this.inspect && t) {
      const q = this.local(t.clientX, t.clientY);
      const p = this.layer.pane();
      if (p) {
        const cx = Math.max(0, Math.min(p.w, q.x)), cy = Math.max(0, Math.min(p.h, q.y));
        const r = this.inspectRange;
        this.queueApply(() => {
          if (r) this.chart.timeScale().setVisibleLogicalRange(r); // chart tidak ikut pan saat inspeksi
          this.onCrosshair(cx, cy);
        });
      }
      return;
    }
    if (this.pan && t) {
      const q = this.local(t.clientX, t.clientY);
      const P = this.pan;
      const dx = q.x - P.x0, dy = q.y - P.y0;
      if (!P.moved && Math.hypot(dx, dy) <= DRAG_PX) return;
      P.moved = true;
      if (!P.lock && Math.hypot(dx, dy) > 10) P.lock = Math.abs(dy) > Math.abs(dx) * 1.4 ? 'v' : 'h';
      const now = performance.now();
      P.hist.push({ x: q.x, t: now });
      while (P.hist.length > 2 && now - P.hist[0].t > 120) P.hist.shift();
      // 1:1 dari titik sentuh awal (tanpa dead zone event gerak pertama LWC)
      const shift = (-dx / P.w) * P.span0;
      const from = P.from0 + shift;
      if (P.lock === 'v' && !P.price) P.price = this.beginPricePan();
      const price = P.lock === 'v' ? P.price : null;
      this.queueApply(() => {
        this.chart.timeScale().setVisibleLogicalRange({ from, to: from + P.span0 });
        price?.(dy);
      });
      return;
    }
    if (!this.g) return;
    if (t) {
      const q = this.local(t.clientX, t.clientY);
      this.move(q.x, q.y);
    }
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };

  private onTe = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    this.cancelLongPress();
    const t = e.changedTouches[0];
    if (this.pinch) {
      if (e.touches.length < 2) {
        this.pinch = null;
        this.swallow = e.touches.length > 0;
        const r = this.chart.timeScale().getVisibleLogicalRange();
        this.swallowRange = r ? { from: r.from, to: r.to } : null;
      }
      return;
    }
    if (this.swallow) {
      if (e.touches.length === 0) { this.swallow = false; this.swallowRange = null; }
      return;
    }
    if (this.inspect) {
      this.inspect = false;
      this.inspectRange = null;
      this.onCrosshair(0, null);
      if (e.cancelable) e.preventDefault();
      return;
    }
    if (this.pan) {
      const P = this.pan;
      this.pan = null;
      this.endTap(t ? t.clientX : NaN, t ? t.clientY : NaN);
      if (P.moved && P.lock !== 'v' && P.hist.length >= 2) {
        const a = P.hist[0], b = P.hist[P.hist.length - 1];
        const v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
        const fromStart = P.from0 + (-(b.x - P.x0) / P.w) * P.span0;
        if (Math.abs(v) > INERTIA_MIN_V) this.startInertia(v, P.span0, P.w, fromStart);
      }
      return;
    }
    this.endTap(t ? t.clientX : NaN, t ? t.clientY : NaN);
    if (!this.g) return;
    if (t) {
      const q = this.local(t.clientX, t.clientY);
      this.end(q.x, q.y);
    } else this.abort();
    if (e.cancelable) e.preventDefault(); // touchend tetap lolos (state LWC bersih, klik berikutnya hidup)
  };

  private onTc = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    this.cancelLongPress();
    this.tap = null;
    this.pinch = null;
    this.pan = null;
    this.swallow = false;
    if (this.inspect) { this.inspect = false; this.onCrosshair(0, null); }
    if (!this.g) return;
    this.abort();
    e.stopPropagation();
  };

  private onMd = (e: MouseEvent): void => {
    if (e.button !== 0 || performance.now() - this.lastTouch < MOUSE_GUARD) return;
    this.stopAnim();
    const q = this.local(e.clientX, e.clientY);
    this.tap = null;
    if (this.panKey) {
      this.panDown = true; // Space + seret: LWC menggeser chart; alat / pegangan gambar tidak mengambil alih
      this.setCur('grabbing');
      return;
    }
    if (!this.begin(q.x, q.y)) {
      this.tap = { x: q.x, y: q.y, t: performance.now() };
      return;
    }
    e.stopPropagation();
    e.preventDefault();
  };

  private onMm = (e: MouseEvent): void => {
    if (performance.now() - this.lastTouch < MOUSE_GUARD) return;
    const q = this.local(e.clientX, e.clientY);
    if (this.tap && Math.hypot(q.x - this.tap.x, q.y - this.tap.y) > TAP_PX) this.tap = null;
    if (this.g) {
      this.setCur(this.g.edit ? 'move' : this.baseCur());
      this.move(q.x, q.y);
      e.stopPropagation();
      e.preventDefault();
    } else {
      this.hover(q.x, q.y);
      if (!this.panDown) this.hoverCur(q.x, q.y);
    }
  };

  private onMu = (e: MouseEvent): void => {
    if (this.panDown) {
      this.panDown = false;
      this.setCur(this.baseCur());
    }
    if (performance.now() - this.lastTouch < MOUSE_GUARD) return;
    this.endTap(e.clientX, e.clientY);
    if (!this.g) return;
    const q = this.local(e.clientX, e.clientY);
    this.end(q.x, q.y);
    e.stopPropagation();
    e.preventDefault();
  };
}
