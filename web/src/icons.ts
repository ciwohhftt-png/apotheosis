/**
 * Ikon Lucide (ISC, open-source). Hanya ikon yang dipakai yang masuk bundel (tree-shaking esbuild,
 * `sideEffects:false`). Tidak ada ikon TradingView. Lisensi disalin build ke `www/licenses/`.
 * Tambah ikon: impor di sini + satu entri di LUCIDE (F3+ menambah: Maximize, Menu, Flag, dst).
 */
import { ArrowUp, ChartArea, ChartCandlestick, ChartNoAxesColumn, ChartSpline, ChartLine, Check, ChevronDown, ChevronsRight, Camera, Ellipsis, Eye, EyeOff, Laptop, List, GripVertical, Lock, LockOpen, Magnet, Maximize, Menu, Minimize, MousePointer2, PenLine, Pencil, Plus, Redo2, Ruler, Search, Settings, Share, Smartphone, Square, Trash2, Type, Undo2, X, AlarmClock, LayoutGrid } from 'lucide';
import { Brush, Circle, CircleHelp, ZoomIn, Copy, Download, RotateCcw } from 'lucide';
import { History, LocateFixed, Pause, Play, Scissors, SkipBack, SkipForward } from 'lucide';
import type { IconNode } from 'lucide';

export const LUCIDE: Record<string, IconNode> = {
  brush: Brush,
  circle: Circle,
  zoombox: ZoomIn,
  help: CircleHelp,
  search: Search,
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
