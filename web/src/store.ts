import { CANDLE_DEF, CANDLE_REF, cleanCandle } from './candle';
import type { CandleColors } from './candle';
import { PREF_DEF, cleanPrefs } from './chartset';
import type { Prefs } from './chartset';
import { IND_DEFAULTS, cleanInd } from './indicators';
import type { IndCfg } from './indicators';
import { cleanSort, normLists, tidy } from './lists';
import type { WList } from './lists';
import type { ChartType } from './types';

export interface State {
  symbol: string;
  tf: string;
  type: ChartType;
  scale: 'auto' | 'log' | 'pct';
  theme: 'ref' | 'dark' | 'light' | 'system';
  accent: string;
  tzName: string;
  tz: 'local' | 'utc';
  vol: boolean;
  grid: boolean;
  /** Daftar pantau (F4; menggantikan `watch` lama, dimigrasi saat load). */
  lists: WList[];
  /** Tab aktif di halaman Watchlist: id daftar atau 'flag' (simbol berbendera). */
  list: string;
  /** Simbol berbendera (kunci), lintas daftar. */
  flags: string[];
  favTf: string[];
  ind: IndCfg;
  /** Magnet alat gambar: titik menempel ke O/H/L/C bar terdekat. */
  magnet: boolean;
  magnetMode: 'weak' | 'strong' | 'indicators';
  keepTool: boolean;
  /** Tata letak: auto (lebar >= 900) | phone | laptop (HP bisa pakai laptop). */
  layout: 'auto' | 'phone' | 'laptop';
  /** Paksa layar landscape (hanya di app Android). */
  landscape: boolean;
  /** Format angka/tanggal: en (1,234.56) | id (1.234,56). */
  numfmt: 'en' | 'id';
  lang: 'en' | 'id';
  /** Hitung mundur tutup bar di bawah label harga terakhir. */
  cd: boolean;
  /** Zoom tampilan dalam persen (10..300). */
  zoom: number;
  candle: CandleColors;
  prefs: Prefs;
  /** Versi tampilan bawaan; naikkan untuk menerapkan sekali ke data lama. */
  look: number;
  /** Posisi toolbar gambar melayang (mode HP), pecahan 0..1 dari area chart; null = bawaan. */
  dbar: { x: number; y: number } | null;
  /** Legend OHLC dilipat (mode HP). */
  lgOff: boolean;
  /** Panel kanan mode laptop terbuka (F5; tombol di rail kanan, F6). */
  rp: boolean;
  /** Isi panel kanan laptop. */
  rpTab: 'watch' | 'tree' | 'alerts' | 'paper' | 'support' | 'script' | 'backtest' | 'notify';
  /** Lebar panel kanan laptop dalam px (F6: diseret lewat splitter; dijepit RP_MIN..RP_MAX). */
  rpw: number;
  /** Urutan tabel watchlist laptop (F6): "sym+" | "sym-" | "last+" | "last-" | "chg+" | "chg-" | "" (urutan daftar). */
  rps: string;
}

export const RP_DEF = 325;
export const RP_MIN = 260;
export const RP_MAX = 560;
/** Jepit lebar panel kanan; `max` = batas efektif (mis. 50% lebar jendela). Bukan angka -> RP_DEF. */
export const clampRpw = (w: unknown, max = RP_MAX): number => (typeof w === 'number' && isFinite(w) ? Math.round(Math.min(Math.max(w, RP_MIN), Math.max(RP_MIN, max))) : RP_DEF);

const DEFAULT_WATCH = ['BYBIT:BTCUSDT.P', 'BYBIT:ETHUSDT.P', 'BYBIT:SOLUSDT.P', 'BITGET:BTCUSDT.P', 'BITGET:ETHUSDT.P', 'BYBIT:BTCUSDT'];

export const DEFAULTS: State = {
  symbol: 'BYBIT:BTCUSDT.P',
  tf: '1h',
  type: 'candles',
  scale: 'auto',
  theme: 'ref',
  accent: '#2962FF',
  tzName: '',
  tz: 'local',
  vol: false,
  grid: true,
  lists: normLists(null, null, DEFAULT_WATCH),
  list: 'l1',
  flags: [],
  favTf: ['5m', '15m', '1h', '4h', '12h', '1D', '2D'],
  ind: IND_DEFAULTS,
  magnet: false,
  magnetMode: 'weak',
  keepTool: false,
  layout: 'auto',
  landscape: false,
  numfmt: 'id',
  lang: 'id',
  cd: true,
  zoom: 100,
  candle: CANDLE_REF,
  prefs: { ...PREF_DEF, prev: true, ohlc: false, stChg: false, lgVol: false, top: 8, bottom: 8, right: 10 },
  look: 2,
  dbar: null,
  lgOff: true,
  rp: true,
  rpTab: 'watch',
  rpw: RP_DEF,
  rps: '',
};

const KEY = 'apo.state.v1';

/** Tampilan sesuai setelan TradingView milik user (screenshot 2026-12-22). */
function applyLook(o: State): void {
  // S65 acuan Gehe: chart terang + bar hitam (landscape), portrait hitam pekat, bahasa+angka Indonesia, candle putih/pink.
  o.look = 2;
  o.theme = 'ref';
  o.lang = 'id';
  o.numfmt = 'id';
  o.candle = CANDLE_REF;
  o.vol = false;
  o.grid = true;
  o.favTf = ['5m', '15m', '1h', '4h', '12h', '1D', '2D'];
  o.prefs = { ...o.prefs, prev: true, ohlc: false, stChg: false, lgVol: false, bg: '', text: '', cross: '', gridC: '', gridHC: '', top: 8, bottom: 8, right: 10 };
}

export function loadState(): State {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || '{}');
    const o: State = { ...DEFAULTS, ...j };
    // F4: daftar pantau; `watch` format lama (larik kunci) -> satu daftar "Watchlist"
    o.lists = normLists(j.lists, j.watch, DEFAULT_WATCH);
    o.list = typeof j.list === 'string' ? j.list : o.lists[0].id;
    o.flags = Array.isArray(j.flags) ? j.flags.filter((k: unknown) => typeof k === 'string') : [];
    delete (o as unknown as Record<string, unknown>).watch;
    if (!Array.isArray(o.favTf) || !o.favTf.every(x => typeof x === 'string')) o.favTf = [...DEFAULTS.favTf];
    if (!['auto', 'log', 'pct'].includes(o.scale)) o.scale = 'auto';
    o.vol = o.vol === true;
    o.grid = o.grid !== false;
    o.magnet = o.magnet === true;
    if (typeof o.symbol !== 'string' || !o.symbol) o.symbol = DEFAULTS.symbol;
    if (typeof o.tf !== 'string' || !o.tf) o.tf = DEFAULTS.tf;
    tidy(o);
    if (!['auto', 'phone', 'laptop'].includes(o.layout)) o.layout = 'auto';
    o.landscape = o.landscape === true;
    if (!['en', 'id'].includes(o.numfmt)) o.numfmt = 'en';
    if (!['en', 'id'].includes(o.lang)) o.lang = 'en';
    o.cd = o.cd !== false;
    o.ind = cleanInd(j.ind); // state lama: field indikator baru diisi bawaan (mati), setelan lama utuh
    o.candle = cleanCandle(o.candle);
    o.prefs = cleanPrefs(o.prefs);
    if (o.look !== 2) applyLook(o);
    o.lgOff = o.lgOff === true;
    o.rp = o.rp !== false;
    if (!['watch','tree','alerts','paper','support','script','backtest','notify'].includes(o.rpTab)) o.rpTab = 'watch';
    if (!['ref','dark','light','system'].includes(o.theme)) o.theme = 'ref';
    if (typeof o.accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(o.accent)) o.accent = '#2962FF';
    if (typeof o.tzName !== 'string') o.tzName = '';
    if (!['weak','strong','indicators'].includes(o.magnetMode)) o.magnetMode = 'weak';
    o.keepTool = o.keepTool === true;
    o.rpw = clampRpw(j.rpw);
    o.rps = cleanSort(j.rps);
    const d = o.dbar as { x?: unknown; y?: unknown } | null;
    o.dbar = d && typeof d.x === 'number' && typeof d.y === 'number' && isFinite(d.x) && isFinite(d.y) ? { x: Math.min(1, Math.max(0, d.x)), y: Math.min(1, Math.max(0, d.y)) } : null;
    return o;
  } catch {
    return { ...DEFAULTS, ind: cleanInd(null), lists: normLists(null, null, DEFAULT_WATCH), flags: [] };
  }
}

export function saveState(s: State): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* penyimpanan penuh / diblok: abaikan */
  }
}

export function cacheGet<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

export function cacheSet(k: string, v: unknown): void {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* abaikan */
  }
}
