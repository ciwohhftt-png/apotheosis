/**
 * Ikon Lucide (ISC, open-source). Hanya ikon yang dipakai yang masuk bundel (tree-shaking esbuild,
 * `sideEffects:false`). Tidak ada ikon TradingView. Lisensi disalin build ke `www/licenses/`.
 * Tambah ikon: impor di sini + satu entri di LUCIDE (F3+ menambah: Maximize, Menu, Flag, dst).
 */
import { ArrowUp, ChartArea, ChartCandlestick, ChartNoAxesColumn, ChartSpline, ChartLine, Check, ChevronDown, ChevronsRight, Camera, Ellipsis, Eye, EyeOff, Laptop, List, GripVertical, Lock, LockOpen, Magnet, Maximize, Menu, Minimize, MousePointer2, PenLine, Pencil, Plus, Redo2, Ruler, Search, Settings, Share, Smartphone, Square, Trash2, Type, Undo2, X, AlarmClock, LayoutGrid } from 'lucide';
import { Brush, Circle, CircleHelp, Gauge, ZoomIn, Copy, Download, RotateCcw } from 'lucide';
import { History, LocateFixed, Pause, Play, Scissors, SkipBack, SkipForward, Star } from 'lucide';
import { BringToFront, ChartBarBig, Layers, Route, SendToBack, Spline, Sticker, StickyNote, Tag, Triangle, Waypoints } from 'lucide';
import type { IconNode } from 'lucide';

export const LUCIDE: Record<string, IconNode> = {
  brush: Brush,
  circle: Circle,
  zoombox: ZoomIn,
  help: CircleHelp,
  gauge: Gauge,
  search: Search,
  star: Star,
  chart: ChartLine,
  list: List,
  gear: Settings,
  camera: Camera,
  download: Download,
  plus: Plus,
  close: X,
  down: ChevronDown,
  check: Check,
  candles: ChartCandlestick,
  more: Ellipsis,
  jump: ChevronsRight,
  edit: Pencil,
  pen: PenLine,
  rect: Square,
  measure: Ruler,
  text: Type,
  magnet: Magnet,
  undo: Undo2,
  redo: Redo2,
  trash: Trash2,
  grip: GripVertical,
  full: Maximize,
  unfull: Minimize,
  menu: Menu,
  arrowup: ArrowUp,
  spline: ChartSpline,
  share: Share,
  // F5: rail gambar + toolbar laptop
  area: ChartArea,
  bars: ChartNoAxesColumn,
  cursor: MousePointer2,
  lock: Lock,
  unlock: LockOpen,
  eye: Eye,
  eyeoff: EyeOff,
  phone: Smartphone,
  alarm: AlarmClock,
  grid: LayoutGrid,
  laptop: Laptop,
  // F8: menu klik kanan
  copy: Copy,
  // Bar Replay
  replay: History,
  play: Play,
  pause: Pause,
  scissors: Scissors,
  stepback: SkipBack,
  stepfwd: SkipForward,
  reset: RotateCcw,
  follow: LocateFixed,
  record: [['circle', { cx: 12, cy: 12, r: 9 }], ['circle', { cx: 12, cy: 12, r: 4.5, fill: 'currentColor' }]] as unknown as IconNode,
  stop: [['rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor' }]] as unknown as IconNode,
  // 3 lingkaran kosong (tombol More ala TV)
  more3: [['circle', { cx: 4.95, cy: 12, r: 2.15 }], ['circle', { cx: 12, cy: 12, r: 2.15 }], ['circle', { cx: 19.05, cy: 12, r: 2.15 }]] as unknown as IconNode,
  // F3d: ikon menu ala TV (digambar sendiri, kotak 24, garis tebal ~2.2): pensil+coretan, indikator (dua zigzag), undo/redo ringkas, daftar-pantau, chart
  tvpen: [['path', { d: 'M15.95 2.95 21.05 8.05 11.05 18.05 3.5 20.5 5.95 12.95Z' }], ['path', { d: 'M13.5 5.5l5 5' }], ['path', { d: 'M1 22.6c3-2 5.5-2 8-.6s4.5 1 6.5-.4' }]] as unknown as IconNode,
  tvind: [['path', { d: 'M2 10.5l5-5 4.5 4.5L17 4.5l5 5' }], ['path', { d: 'M2 19l5-5 4.5 4.5L17 13l5 5' }]] as unknown as IconNode,
  tvundo: [['path', { d: 'M9.6 4.8L4.2 10.2l5.4 5.4' }], ['path', { d: 'M4.6 10.2H14a4.6 4.6 0 0 1 4.6 4.6V16.4' }]] as unknown as IconNode,
  tvredo: [['path', { d: 'M14.4 4.8l5.4 5.4-5.4 5.4' }], ['path', { d: 'M19.4 10.2H10a4.6 4.6 0 0 0-4.6 4.6V16.4' }]] as unknown as IconNode,
  tvwatch: [['path', { d: 'M4.5 2.5h15V22l-7.5-4.6L4.5 22z' }], ['path', { d: 'M8.5 7.5h7M8.5 11.5h7' }]] as unknown as IconNode,
  // F4: bendera daftar-pantau (tiang + panji berlekuk, isi penuh; warna = currentColor)
  tvflag: [['path', { d: 'M5 3.5h14l-4.4 5.7 4.4 5.7H5z', fill: 'currentColor' }], ['path', { d: 'M5 3v18.5' }]] as unknown as IconNode,
  tvchart: [['rect', { x: 2, y: 2, width: 20, height: 20, rx: 5, class: 'r' }], ['path', { d: 'M6 12.6c1.8-2.8 3.6-2.8 6 0s4.2 2.8 6 0', class: 'w' }]] as unknown as IconNode,
  // Alat gambar baru: Lucide bila ada, sisanya path gambar sendiri (kotak 24)
  path: Route,
  polyline: Waypoints,
  triangle: Triangle,
  curve: Spline,
  sticker: Sticker,
  note: StickyNote,
  pricelabel: Tag,
  volprofile: ChartBarBig,
  layers: Layers,
  tofront: BringToFront,
  toback: SendToBack,
  hray: [['path', { d: 'M3 12h18' }], ['circle', { cx: 5, cy: 12, r: 1.7 }], ['path', { d: 'M17 8l4 4-4 4' }]] as unknown as IconNode,
  ellipse: [['ellipse', { cx: 12, cy: 12, rx: 9, ry: 6 }], ['circle', { cx: 3, cy: 12, r: 1.4 }], ['circle', { cx: 21, cy: 12, r: 1.4 }]] as unknown as IconNode,
  pitchfork: [['path', { d: 'M3 21L14 10M6 15L19 5M9 21L21 12' }], ['path', { d: 'M6 15l3 6' }]] as unknown as IconNode,
  xabcd: [['path', { d: 'M3 18l5-9 4 5 4-8 5 7' }], ['circle', { cx: 3, cy: 18, r: 1.4 }], ['circle', { cx: 21, cy: 13, r: 1.4 }]] as unknown as IconNode,
  abcd: [['path', { d: 'M3 17l6-10 5 7 7-9' }], ['circle', { cx: 3, cy: 17, r: 1.4 }], ['circle', { cx: 21, cy: 5, r: 1.4 }]] as unknown as IconNode,
  cypher: [['path', { d: 'M3 8l6 9 4-6 4 6 4-10' }], ['circle', { cx: 3, cy: 8, r: 1.4 }], ['circle', { cx: 21, cy: 7, r: 1.4 }]] as unknown as IconNode,
  headshoulders: [['path', { d: 'M2 16l4-5 3 4 3-9 3 9 3-4 4 5' }], ['path', { d: 'M2 19h20', 'stroke-dasharray': '3 2' }]] as unknown as IconNode,
  elliott: [['path', { d: 'M2 19l4-6 3 3 4-8 3 4 6-8' }]] as unknown as IconNode,
  elliottabc: [['path', { d: 'M3 6l7 11 5-7 6 8' }]] as unknown as IconNode,
  fibchannel: [['path', { d: 'M3 17L17 5M5.5 20L19.5 8M8 22.5L21 11' }], ['path', { d: 'M3 17l5 5.5M17 5l4 6', 'stroke-dasharray': '2 2' }]] as unknown as IconNode,
  regression: [['path', { d: 'M3 18L21 7' }], ['path', { d: 'M3 13L21 3M3 22l18-9', 'stroke-dasharray': '3 2' }]] as unknown as IconNode,
  trendangle: [['path', { d: 'M3 20h18M3 20L19 6M8 20a5 5 0 0 1 3-4.5' }]] as unknown as IconNode,
  crossline: [['path', { d: 'M12 3v18M3 12h18' }]] as unknown as IconNode,
  flattopbottom: [['path', { d: 'M3 18L21 8M3 5h18M3 18v-13M21 8V5' }]] as unknown as IconNode,
  disjointchannel: [['path', { d: 'M3 16L15 6M9 21L21 11M3 16l6 5M15 6l6 5' }]] as unknown as IconNode,
  fibtimezone: [['path', { d: 'M4 4v16M8 4v16M12 4v16M19 4v16' }]] as unknown as IconNode,
  fibspeedfan: [['path', { d: 'M4 20L20 4M4 20L20 10M4 20L20 15M4 20h16' }]] as unknown as IconNode,
  fibcircles: [['path', { d: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12L19 5' }]] as unknown as IconNode,
  fibarcs: [['path', { d: 'M5 19a10 10 0 0 1 14-10M8 19a6 6 0 0 1 8-6M5 19L19 9' }]] as unknown as IconNode,
  fibwedge: [['path', { d: 'M4 20L20 6M4 20h16M4 20L18 12M16 8a12 12 0 0 1 2 8' }]] as unknown as IconNode,
  pitchfan: [['path', { d: 'M3 21L18 5M3 21L21 10M3 21L14 4M14 4l7 6' }]] as unknown as IconNode,
  gannbox: [['path', { d: 'M4 4h16v16H4zM4 4l16 16M20 4L4 20M12 4v16M4 12h16' }]] as unknown as IconNode,
  gannfan: [['path', { d: 'M4 20L20 4M4 20L20 12M4 20L12 4M4 20h16' }]] as unknown as IconNode,
  threedrives: [['path', { d: 'M2 18l4-8 3 5 4-9 3 6 4-8 2 6' }]] as unknown as IconNode,
  cycliclines: [['path', { d: 'M5 4v16M11 4v16M17 4v16M22 4v16' }]] as unknown as IconNode,
  timecycles: [['path', { d: 'M2 17a5 5 0 0 1 10 0a5 5 0 0 1 10 0M2 20h20' }]] as unknown as IconNode,
  sine: [['path', { d: 'M2 12c3-8 6-8 10 0s7 8 10 0' }]] as unknown as IconNode,
  forecast: [['path', { d: 'M3 19c6 0 8-2 11-7l4-6M14 5h5v5M3 21h18' }]] as unknown as IconNode,
  projection: [['path', { d: 'M3 17l6-7M13 20l6-7M16 12h4v4' }]] as unknown as IconNode,
  anchoredvwap: [['path', { d: 'M3 15c4-6 7 3 11-3l4-5M6 4v16' }]] as unknown as IconNode,
  anchoredvolprofile: [['path', { d: 'M6 4v16M6 7h12M6 12h8M6 17h14' }]] as unknown as IconNode,
  pricerange: [['path', { d: 'M3 7h18M3 17h18M7 7v10M17 7v10' }]] as unknown as IconNode,
  daterange: [['path', { d: 'M7 3v18M17 3v18M7 8h10M7 16h10' }]] as unknown as IconNode,
  datepricerange: [['path', { d: 'M5 5h14v14H5zM5 12h14M12 5v14' }]] as unknown as IconNode,
  rotatedrect: [['path', { d: 'M7 3l14 7-7 11L0 14z' }]] as unknown as IconNode,
  doublecurve: [['path', { d: 'M3 17c6-10 12-10 18 0M3 17c6 4 12 4 18 0' }]] as unknown as IconNode,
  highlighter: [['path', { d: 'M4 20h16M6 15l7-9 4 4-7 9H6z' }]] as unknown as IconNode,
  arrowdown2: [['path', { d: 'M12 3v13M6 11l6 6 6-6' }]] as unknown as IconNode,
  anchoredtext: [['path', { d: 'M4 20l5-6M11 6h9M15.5 6v9' }]] as unknown as IconNode,
  anchorednote: [['path', { d: 'M4 20l5-7M12 4h8v9h-8zM14 8h4M14 11h4' }]] as unknown as IconNode,
  callout: [['path', { d: 'M5 4h14v10H11l-5 5v-5H5zM8 8h8M8 11h5' }]] as unknown as IconNode,
  balloon: [['path', { d: 'M12 3a7 6 0 1 1 0 12a7 6 0 0 1 0-12M10 15l2 4 2-4' }]] as unknown as IconNode,
  signpost: [['path', { d: 'M12 10v11M6 4h12v6H6zM9 7h6' }]] as unknown as IconNode,
  flagtool: [['path', { d: 'M6 21V4M6 4h12l-3 4 3 4H6' }]] as unknown as IconNode,
  table: [['path', { d: 'M4 5h16v14H4zM4 10h16M4 15h16M12 5v14' }]] as unknown as IconNode,
  arrowdown: [['path', { d: 'M12 3v13M6 11l6 6 6-6' }]] as unknown as IconNode,
};

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** IconNode Lucide -> isi <svg> (string). */
export function nodeToSvg(n: IconNode): string {
  return n
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs as Record<string, unknown>)
        .filter(([k, v]) => k !== 'key' && v !== undefined && v !== null)
        .map(([k, v]) => `${k}="${esc(String(v))}"`)
        .join(' ');
      return `<${tag} ${a}/>`;
    })
    .join('');
}
