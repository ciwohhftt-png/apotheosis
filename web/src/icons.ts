/**
 * Ikon Lucide (ISC, open-source). Hanya ikon yang dipakai yang masuk bundel (tree-shaking esbuild,
 * `sideEffects:false`). Tidak ada ikon TradingView. Lisensi disalin build ke `www/licenses/`.
 * Tambah ikon: impor di sini + satu entri di LUCIDE (F3+ menambah: Maximize, Menu, Flag, dst).
 */
import { ArrowUp, ChartCandlestick, ChartSpline, ChartLine, Check, ChevronDown, ChevronsRight, Ellipsis, List, GripVertical, Magnet, Maximize, Menu, Minimize, PenLine, Pencil, Plus, Redo2, Ruler, Search, Settings, Share, Square, Trash2, Type, Undo2, X } from 'lucide';
import type { IconNode } from 'lucide';

export const LUCIDE: Record<string, IconNode> = {
  search: Search,
  chart: ChartLine,
  list: List,
  gear: Settings,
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
  // 3 lingkaran kosong (tombol More ala TV)
  more3: [['circle', { cx: 5, cy: 12, r: 2 }], ['circle', { cx: 12, cy: 12, r: 2 }], ['circle', { cx: 19, cy: 12, r: 2 }]] as unknown as IconNode,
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
