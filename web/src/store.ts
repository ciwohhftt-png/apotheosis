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
  /** Posisi toolbar gambar melayang (mode HP), pecahan 0..1 dari area chart; null = bawaan.
   *  v=2: posisi dipilih saat bentuk rail vertikal; tanpa v = era tray horizontal
   *  (pecahan x-nya tidak bermakna untuk rail, dimigrasi placeBar di main.ts). */
  dbar: { x: number; y: number; v?: number } | null;
  /** Legend OHLC dilipat (mode HP). */
  lgOff: boolean;
  /** Panel kanan mode laptop terbuka (F5; tombol di rail kanan, F6). */
  rp: boolean;
  /** Isi panel kanan laptop. */
  rpTab: 'watch' | 'tree' | 'alerts' | 'paper' | 'support' | 'script' | 'backtest' | 'notify';
  /** Lebar panel kanan laptop dalam px (F6: diseret lewat splitter; dijepit RP_MIN..RP_MAX). */
  rpw: number;
  /** Urutan tabel watchlist laptop (F6): "sym+" | "sym-" | "last+" | "last-" | "chg+" | "chg-" | "vol+" | "vol-" | "" (urutan daftar). */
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
  favTf: ['15m', '1h', '4h', '1D'], // bawaan ramping (Fitur23): bintang lain ditambah pemakai sendiri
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
  prefs: { ...PREF_DEF, prev: true, top: 8, bottom: 8, right: 3 }, // OHLC/%/Vol legend nyala bawaan (PREF_DEF); audit fitur #7
  look: 2,
  dbar: null,
  lgOff: false, // legend terbuka bawaan: OHLC/%/Vol langsung terlihat (audit fitur #7)
  rp: true,
  rpTab: 'watch',
  rpw: RP_DEF,
  rps: '',
};

export const STATE_KEY = 'apo.state.v1';
const KEY = STATE_KEY;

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
  o.favTf = ['15m', '1h', '4h', '1D'];
  // right tidak ditimpa: cleanPrefs sudah memigrasi bawaan lama right10 -> 3
  // (pv, chartset.ts) dan pilihan custom pengguna harus tetap utuh.
  o.prefs = { ...o.prefs, prev: true, ohlc: true, stChg: true, lgVol: true, bg: '', text: '', cross: '', gridC: '', gridHC: '', top: 8, bottom: 8 };
}

/** Pesan jujur soal data rusak saat load (ditampilkan main.ts sebagai toast); null = sehat. */
export let stateNotice: string | null = null;

/** Salin state mentah yang rusak ke karantina. D-12: hanya salinan TERBARU
 *  yang disimpan — karantina lama dibuang supaya tidak menumpuk makan kuota
 *  (justru saat kuota penuh karantina paling dibutuhkan). Salinan identik
 *  yang sudah ada dipakai ulang dan yang lain tetap dibersihkan. */
function quarantine(raw: string): boolean {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('apo.state.corrupt.')) keys.push(k);
    }
    const same = keys.find(k => localStorage.getItem(k) === raw);
    for (const k of keys) if (k !== same) localStorage.removeItem(k);
    if (same) return true;
    try {
      localStorage.setItem('apo.state.corrupt.' + Date.now(), raw);
    } catch {
      // Kuota penuh: karantina lama sudah dibuang di atas, coba sekali lagi.
      localStorage.setItem('apo.state.corrupt.' + Date.now(), raw);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Pembersih state yang sama untuk load normal dan import backup: field tak dikenal
 * dibuang, nilai rusak diganti bawaan per field, limit daftar ditegakkan normLists.
 * `j` harus objek (pemanggil memvalidasi); `watch` format lama dimigrasi normLists.
 */
export function cleanState(j: Record<string, unknown>, opts: { listsFallback?: string[] } = {}): State {
  const o: State = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS) as Array<keyof State>) {
    if (k in j) (o as unknown as Record<string, unknown>)[k] = j[k];
  }
  {
    // F4: daftar pantau; `watch` format lama (larik kunci) -> satu daftar "Watchlist"
    o.lists = normLists(j.lists, j.watch, opts.listsFallback ?? DEFAULT_WATCH);
    o.list = typeof j.list === 'string' ? j.list : o.lists[0].id;
    o.flags = Array.isArray(j.flags) ? j.flags.filter((k: unknown) => typeof k === 'string') : [];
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
    // D-14: zoom non-angka/tak hingga tidak boleh lolos cleanState (clampZoom di main hanya penahan terakhir).
    o.zoom = typeof o.zoom === 'number' && isFinite(o.zoom) ? Math.min(300, Math.max(10, o.zoom)) : 100;
    o.ind = cleanInd(j.ind); // state lama: field indikator baru diisi bawaan (mati), setelan lama utuh
    o.candle = cleanCandle(o.candle);
    const rawPrefs = (j.prefs ?? {}) as Record<string, unknown>;
    o.prefs = cleanPrefs(o.prefs);
    // Migrasi pv<3 (audit fitur #7): trio OHLC/%/Vol dulu dipaksa mati oleh
    // bawaan/applyLook, bukan pilihan pemakai; cleanPrefs menyalakannya lagi
    // dan legend yang terlipat bawaan dibuka sekali. Sesudah pv=3 tersimpan,
    // pilihan pemakai (termasuk mematikan semuanya) dihormati.
    if (rawPrefs.pv !== 3 && rawPrefs.ohlc === false && rawPrefs.stChg === false && rawPrefs.lgVol === false) o.lgOff = false;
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
    const d = o.dbar as { x?: unknown; y?: unknown; v?: unknown } | null;
    o.dbar = d && typeof d.x === 'number' && typeof d.y === 'number' && isFinite(d.x) && isFinite(d.y) ? { x: Math.min(1, Math.max(0, d.x)), y: Math.min(1, Math.max(0, d.y)), ...(d.v === 2 ? { v: 2 } : {}) } : null;
    return o;
  }
}

export function loadState(): State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null; // penyimpanan diblokir: bawaan dipakai, saveState akan memberi peringatan
  }
  try {
    const j = JSON.parse(raw || '{}');
    if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('state bukan objek');
    return cleanState(j as Record<string, unknown>);
  } catch {
    // Jangan timpa diam-diam: karantina salinan mentah dulu, baru bawaan dipakai.
    if (raw) {
      stateNotice = quarantine(raw)
        ? 'Data tersimpan rusak; salinannya disimpan dan pengaturan bawaan dipakai'
        : 'Data tersimpan rusak dan salinannya tidak bisa disimpan; pengaturan bawaan dipakai';
    }
    return { ...DEFAULTS, ind: cleanInd(null), lists: normLists(null, null, DEFAULT_WATCH), flags: [] };
  }
}

/** false bila gagal (kuota penuh/diblokir) agar pemanggil bisa memperingatkan, bukan diam. */
export function saveState(s: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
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
