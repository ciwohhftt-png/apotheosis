import { nameOf, parseKey } from './types';

/** Daftar pantau (F4): satu daftar = nama + kunci simbol (BYBIT:BTCUSDT.P). Bendera = tanda per simbol (lintas daftar). */
export interface WList {
  id: string;
  name: string;
  syms: string[];
}

/** Bagian State yang dipakai fungsi di sini (State penuh ada di store.ts). */
export interface ListSt {
  lists: WList[];
  /** id daftar aktif, atau FLAG_TAB = daftar turunan berisi semua simbol berbendera. */
  list: string;
  flags: string[];
}

export const FLAG_TAB = 'flag';
export const DEFAULT_NAME = 'Watchlist';
export const NAME_MAX = 30;
export const MAX_LISTS = 30;
export const MAX_SYMS = 300;

const validKeys = (a: unknown): string[] => {
  const out: string[] = [];
  if (Array.isArray(a)) for (const k of a) if (typeof k === 'string' && parseKey(k) && !out.includes(k)) out.push(k);
  return out.slice(0, MAX_SYMS);
};

export const cleanName = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

/** Nama unik tanpa membedakan huruf besar/kecil: "Scalp", "Scalp 2", "Scalp 3"... */
export function uniqueName(lists: WList[], want: string, exceptId = ''): string {
  const base = cleanName(want) || 'New list';
  const taken = new Set(lists.filter(l => l.id !== exceptId).map(l => l.name.toLowerCase()));
  let n = base;
  for (let i = 2; taken.has(n.toLowerCase()); i++) n = `${base.slice(0, NAME_MAX - String(i).length - 1)} ${i}`;
  return n;
}

export function newId(lists: WList[]): string {
  let n = lists.length + 1;
  while (lists.some(l => l.id === 'l' + n)) n++;
  return 'l' + n;
}

/** Baca daftar tersimpan. `legacy` = larik `watch` format lama -> satu daftar "Watchlist". Selalu >= 1 daftar, id + nama unik. */
export function normLists(raw: unknown, legacy: unknown, dflt: string[]): WList[] {
  const out: WList[] = [];
  if (Array.isArray(raw)) {
    for (const r of raw as Array<Partial<WList> | null>) {
      if (!r || typeof r !== 'object' || out.length >= MAX_LISTS) continue;
      let id = typeof r.id === 'string' && /^[A-Za-z0-9_-]{1,20}$/.test(r.id) && r.id !== FLAG_TAB ? r.id : '';
      if (!id || out.some(l => l.id === id)) id = newId(out);
      out.push({ id, name: uniqueName(out, cleanName(r.name) || 'List'), syms: validKeys(r.syms) });
    }
  }
  if (!out.length) out.push({ id: 'l1', name: DEFAULT_NAME, syms: validKeys(Array.isArray(legacy) ? legacy : dflt) });
  return out;
}

/** Rapikan: bendera hanya untuk simbol yang masih ada di suatu daftar; daftar aktif harus valid. */
export function tidy(s: ListSt): void {
  s.flags = s.flags.filter((k, i) => s.flags.indexOf(k) === i && s.lists.some(l => l.syms.includes(k)));
  if (s.list === FLAG_TAB ? !s.flags.length : !s.lists.some(l => l.id === s.list)) s.list = s.lists[0].id;
}

/** Daftar aktif; null bila tab bendera yang aktif. */
export function activeList(s: ListSt): WList | null {
  return s.list === FLAG_TAB ? null : s.lists.find(l => l.id === s.list) || s.lists[0];
}

/** Simbol yang tampil di tab aktif (kunci valid saja). */
export function activeSyms(s: ListSt): string[] {
  const l = activeList(s);
  return l ? l.syms : s.flags;
}

/** Buat daftar baru dan jadikan aktif. null bila sudah penuh. */
export function addList(s: ListSt, name: string): WList | null {
  if (s.lists.length >= MAX_LISTS) return null;
  const l: WList = { id: newId(s.lists), name: uniqueName(s.lists, name), syms: [] };
  s.lists.push(l);
  s.list = l.id;
  return l;
}

export function renameList(s: ListSt, id: string, name: string): void {
  const l = s.lists.find(x => x.id === id);
  if (l) l.name = uniqueName(s.lists, name, id);
}

/** Hapus daftar (minimal satu daftar tersisa). true bila terhapus. */
export function deleteList(s: ListSt, id: string): boolean {
  const i = s.lists.findIndex(x => x.id === id);
  if (s.lists.length <= 1 || i < 0) return false;
  s.lists.splice(i, 1);
  if (s.list === id) s.list = s.lists[Math.min(i, s.lists.length - 1)].id;
  tidy(s);
  return true;
}

/** Tambah bila belum ada, buang bila sudah ada. true = kini ada di daftar, false = dibuang, null = ditolak (penuh / kunci tak valid). */
export function toggleSym(s: ListSt, id: string, key: string): boolean | null {
  const l = s.lists.find(x => x.id === id);
  if (!l || !parseKey(key)) return null;
  const i = l.syms.indexOf(key);
  if (i >= 0) {
    l.syms.splice(i, 1);
    tidy(s);
    return false;
  }
  if (l.syms.length >= MAX_SYMS) return null;
  l.syms.push(key);
  return true;
}

export function removeSym(s: ListSt, id: string, key: string): void {
  const l = s.lists.find(x => x.id === id);
  if (l) l.syms = l.syms.filter(k => k !== key);
  tidy(s);
}

/** Pasang/lepas bendera. true = kini berbendera. Simbol yang tidak ada di daftar mana pun ditolak (false). */
export function toggleFlag(s: ListSt, key: string): boolean {
  const i = s.flags.indexOf(key);
  if (i >= 0) s.flags.splice(i, 1);
  else if (s.lists.some(l => l.syms.includes(key))) s.flags.push(key);
  tidy(s);
  return s.flags.includes(key);
}

/* ---- grup tampilan watchlist: pisah perpetual / spot (urutan di dalam grup dipertahankan) ---- */
export type SymGroup = 'perp' | 'spot';
export function groupKeys(keys: string[]): Array<{ id: SymGroup; label: string; keys: string[] }> {
  const perp = keys.filter(k => parseKey(k)?.type === 'perp');
  const spot = keys.filter(k => parseKey(k)?.type !== 'perp');
  const out: Array<{ id: SymGroup; label: string; keys: string[] }> = [];
  if (perp.length) out.push({ id: 'perp', label: 'Perpetual', keys: perp });
  if (spot.length) out.push({ id: 'spot', label: 'Spot', keys: spot });
  return out;
}

/* ---- setelan tampilan watchlist (apo.watchui.v1): kolom, avatar, grup lipat ----
   Pembersih yang sama dipakai load normal (watchui.ts) dan import backup. */
export interface WatchPrefs {
  last: boolean;
  chg: boolean;
  /** Kolom Vol laptop (bawaan nyala; tetap sembunyi bila panel < 300px). */
  vol: boolean;
  avatar: boolean;
  group: boolean;
  collapsed: Partial<Record<SymGroup, boolean>>;
}

export function cleanWatchPrefs(raw: unknown): WatchPrefs {
  const p = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Partial<WatchPrefs>;
  const collapsed: Partial<Record<SymGroup, boolean>> = {};
  if (p.collapsed && typeof p.collapsed === 'object') {
    for (const g of ['perp', 'spot'] as SymGroup[]) if (typeof p.collapsed[g] === 'boolean') collapsed[g] = p.collapsed[g];
  }
  return {
    last: p.last !== false,
    chg: p.chg !== false,
    vol: p.vol !== false,
    avatar: p.avatar !== false,
    group: !!p.group,
    collapsed,
  };
}

/* ---- urutan tabel watchlist laptop (F6): hanya urutan TAMPILAN, daftar tersimpan tidak berubah ---- */
export type SortCol = 'sym' | 'last' | 'chg' | 'vol';

/** Nilai `st.rps` yang valid: "sym+" "sym-" "last+" "last-" "chg+" "chg-" "vol+" "vol-" (+ = naik) atau "" (urutan daftar apa adanya). */
export const cleanSort = (raw: unknown): string => (typeof raw === 'string' && /^(sym|last|chg|vol)[+-]$/.test(raw) ? raw : '');

/** Klik header kolom: kolom baru = arah pertama (simbol A-Z naik, angka turun); kolom yang sama = arah sebaliknya, lalu kembali ke urutan daftar. */
export function nextSort(cur: string, col: SortCol): string {
  const c = cleanSort(cur);
  const first = col === 'sym' ? '+' : '-';
  if (c.slice(0, -1) !== col) return col + first;
  return c.endsWith(first) ? col + (first === '+' ? '-' : '+') : '';
}

/** Urutkan kunci simbol (salinan). Simbol tanpa ticker selalu di akhir (tak ikut arah); seri tetap urut semula (stabil). */
export function sortKeys(keys: string[], sort: string, val: (k: string) => { last: number; chg: number; vol?: number } | undefined): string[] {
  const s = cleanSort(sort);
  if (!s) return keys.slice();
  const col = s.slice(0, -1) as SortCol;
  const dir = s.endsWith('+') ? 1 : -1;
  const pos = new Map(keys.map((k, i) => [k, i] as const));
  const nm = (k: string): string => {
    const q = parseKey(k);
    return q ? nameOf(q) : k;
  };
  const num = (k: string): number | null => {
    const t = val(k);
    const v = t ? (col === 'last' ? t.last : col === 'chg' ? t.chg : t.vol ?? NaN) : NaN;
    return isFinite(v) ? v : null;
  };
  return keys.slice().sort((a, b) => {
    let c = 0;
    if (col === 'sym') c = nm(a).localeCompare(nm(b), 'en', { numeric: true, sensitivity: 'base' }) * dir;
    else {
      const x = num(a);
      const y = num(b);
      c = x === null || y === null ? (x === y ? 0 : x === null ? 1 : -1) : (x - y) * dir;
    }
    return c || (pos.get(a) as number) - (pos.get(b) as number);
  });
}
