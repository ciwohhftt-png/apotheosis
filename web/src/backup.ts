// Backup/restore JSON skema v1 (desain docs/data-design-vol-backup-20261226.md §2).
// Satu file, 4 seksi inti: state, watchui, draw, alerts (tanpa webhook = tanpa rahasia).
// Import tidak pernah menulis mentah: tiap seksi melewati pembersih yang sama dengan
// load normal, laporan pratinjau dulu, restore ganti-semua per seksi + snapshot
// pra-restore (apo.backup.prerestore) sebagai jalan pulang.
import { ALERTS_KEY, migrateAlerts } from './alerts';
import type { AlertLogEntry, PriceAlert } from './alerts';
import { DRAW_KEY, sanitizeDrawings } from './draw';
import type { Drawing } from './draw';
import { cleanWatchPrefs } from './lists';
import type { WatchPrefs } from './lists';
import { STATE_KEY, cleanState } from './store';
import type { State } from './store';
import { parseKey } from './types';

export const BACKUP_SCHEMA = 1;
export const BACKUP_MAX_BYTES = 10 * 1024 * 1024;
export const PRERESTORE_KEY = 'apo.backup.prerestore';
export const WATCHUI_KEY = 'apo.watchui.v1';

export type BackupSection = 'state' | 'watchui' | 'draw' | 'alerts';
export const SECTION_KEYS: Record<BackupSection, string> = {
  state: STATE_KEY,
  watchui: WATCHUI_KEY,
  draw: DRAW_KEY,
  alerts: ALERTS_KEY,
};
const SECTIONS = Object.keys(SECTION_KEYS) as BackupSection[];

/** Penyimpanan kunci-nilai (localStorage di app, tiruan di tes). */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface BackupFile {
  app: 'apotheosis';
  schema: number;
  exportedAt: string;
  appVersion: string;
  sections: {
    state?: State;
    watchui?: WatchPrefs;
    draw?: Record<string, Drawing[]>;
    alerts?: { alerts: PriceAlert[]; log: AlertLogEntry[] };
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const parseRaw = (raw: string | null): unknown => {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

/** Alert tanpa webhook: URL webhook bisa mengandung token, tidak pernah ikut backup/restore. */
const stripWebhook = (a: PriceAlert): PriceAlert => {
  const { webhook: _drop, ...rest } = a;
  return rest;
};

function cleanDrawSection(raw: unknown): Record<string, Drawing[]> {
  const out: Record<string, Drawing[]> = {};
  if (!isObj(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!parseKey(k)) continue;
    const ds = sanitizeDrawings(v);
    if (ds.length) out[k] = ds;
  }
  return out;
}

const drawCount = (d: Record<string, Drawing[]>): number => Object.values(d).reduce((n, a) => n + a.length, 0);

/* ------------------------------ export ------------------------------ */

export interface BuiltBackup {
  file: BackupFile;
  text: string;
  filename: string;
  /** Baris ringkasan isi (untuk layar export). */
  summary: string[];
  warnings: string[];
}

const p2 = (n: number): string => String(n).padStart(2, '0');

/** ISO lokal dengan offset, mis. 2026-12-26T15:30:00+07:00. */
export function isoLocal(d: Date): string {
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const a = Math.abs(off);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}${sign}${p2(Math.floor(a / 60))}:${p2(a % 60)}`;
}

export const backupFilename = (d: Date): string =>
  `apotheosis-backup-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.json`;

/** Baca keadaan sekarang (dibersihkan seperti load normal) jadi satu file backup v1. Murni baca. */
export function buildBackup(kv: KV, appVersion: string, now = new Date()): BuiltBackup {
  const warnings: string[] = [];
  const read = (sec: BackupSection): unknown => {
    const raw = kv.getItem(SECTION_KEYS[sec]);
    if (raw && parseRaw(raw) === null) warnings.push(`Data ${sec} tersimpan rusak; versi bersih/bawaan yang diekspor.`);
    return parseRaw(raw);
  };
  const stateRaw = read('state');
  const state = cleanState(isObj(stateRaw) ? stateRaw : {});
  const watchui = cleanWatchPrefs(read('watchui'));
  const draw = cleanDrawSection(read('draw'));
  const alertsM = migrateAlerts(read('alerts'));
  const webhookN = alertsM.alerts.filter(a => a.webhook).length;
  const alerts = { alerts: alertsM.alerts.map(stripWebhook), log: alertsM.log };
  const file: BackupFile = {
    app: 'apotheosis',
    schema: BACKUP_SCHEMA,
    exportedAt: isoLocal(now),
    appVersion: appVersion || 'unknown',
    sections: { state, watchui, draw, alerts },
  };
  // D-05: data buatan pengguna di luar 4 seksi inti TIDAK ikut file ini.
  // Disebut eksplisit di ringkasan (dengan jumlah nyata bila ada isinya)
  // supaya pindah HP tidak kehilangan diam-diam.
  const extra: Array<[string, string]> = [
    ['apo.journal.v1', 'catatan jurnal'],
    ['apo.layouts.v1', 'tata letak tersimpan'],
    ['apo.charttpl.v1', 'templat grafik'],
    ['apo.indtpl.v1', 'templat indikator'],
    ['apo.indfav.v1', 'indikator favorit'],
    ['apo.multi.v1', 'tata letak multi-grafik'],
    ['apo.tf.custom.v1', 'interval kustom'],
    ['apo.paper.v1', 'akun paper'],
    ['apo.draw.templates', 'templat gaya gambar'],
    ['apo.replay.v1', 'pilihan replay'],
  ];
  const notIncluded = extra.flatMap(([k, label]) => {
    const v = parseRaw(kv.getItem(k));
    if (v === null || v === undefined) return [];
    const n = Array.isArray(v) ? v.length : typeof v === 'object' ? Object.keys(v as object).length : 1;
    return n > 0 ? [`${label} (${n})`] : [];
  });
  if (notIncluded.length) {
    warnings.push(`TIDAK ikut backup ini: ${notIncluded.join(', ')}. Data itu tetap di perangkat ini dan tidak pindah lewat file ini.`);
  }
  const symN = state.lists.reduce((n, l) => n + l.syms.length, 0);
  const summary = [
    `Daftar pantau: ${state.lists.length} daftar, ${symN} simbol, ${state.flags.length} berbendera`,
    `Pengaturan: tema, indikator, candle, panel, dan setelan watchlist`,
    `Gambar: ${drawCount(draw)} gambar di ${Object.keys(draw).length} simbol`,
    `Alert: ${alerts.alerts.length} alert, ${alerts.log.length} log${webhookN ? ` (${webhookN} webhook TIDAK ikut)` : ' (tanpa webhook)'}`,
    'Cakupan: hanya 4 seksi di atas. Jurnal, tata letak/templat tersimpan, multi-grafik, interval kustom, dan paper tidak ikut.',
  ];
  return { file, text: JSON.stringify(file, null, 2), filename: backupFilename(now), summary, warnings };
}

/* ------------------------------ import: validasi + pratinjau ------------------------------ */

export interface PreparedRestore {
  /** Seksi bersih siap tulis (JSON per kunci localStorage). */
  writes: Partial<Record<BackupSection, string>>;
  exportedAt: string;
  appVersion: string;
  /** Laporan pratinjau: yang masuk + yang dibuang/dipotong, angka persis. */
  report: string[];
}

export type ParseResult = { ok: true; prepared: PreparedRestore } | { ok: false; error: string };

const countRawSyms = (j: Record<string, unknown>): number => {
  if (Array.isArray(j.lists)) {
    return j.lists.reduce((n: number, l: any) => n + (Array.isArray(l?.syms) ? l.syms.length : 0), 0);
  }
  return Array.isArray(j.watch) ? j.watch.length : 0;
};

/**
 * Validasi file + bersihkan semua seksi + hitung laporan pratinjau. TIDAK menulis apa pun.
 * File rusak / app lain / skema lebih baru ditolak utuh.
 * priceOf: harga terakhir per kunci simbol (untuk hitung ulang armed/side alert); boleh kosong.
 */
export function parseBackup(
  text: string,
  opts: {
    sizeBytes?: number;
    now?: number;
    priceOf?: (key: string) => number | undefined;
    /** Keadaan sekarang (localStorage): field state yang absen di file
     *  dipertahankan dari sini, bukan diganti bawaan diam-diam (D-06). */
    current?: KV;
  } = {},
): ParseResult {
  const size = opts.sizeBytes ?? new TextEncoder().encode(text).length;
  if (size > BACKUP_MAX_BYTES) return { ok: false, error: `File terlalu besar (${(size / 1048576).toFixed(1)} MB, batas 10 MB).` };
  let j: unknown;
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'File bukan JSON yang valid.' }; }
  if (!isObj(j)) return { ok: false, error: 'Isi file bukan objek backup.' };
  if (j.app !== 'apotheosis') return { ok: false, error: 'File ini bukan backup Apotheosis.' };
  if (typeof j.schema !== 'number' || !Number.isInteger(j.schema) || j.schema < 1) {
    return { ok: false, error: 'Versi skema backup tidak valid.' };
  }
  if (j.schema > BACKUP_SCHEMA) {
    return { ok: false, error: 'Backup dari versi aplikasi yang lebih baru. Perbarui aplikasi dulu; tidak ada yang diubah.' };
  }
  if (!isObj(j.sections)) return { ok: false, error: 'Backup tidak punya seksi data.' };
  const present = SECTIONS.filter(s => s in (j.sections as Record<string, unknown>));
  if (!present.length) return { ok: false, error: 'Backup tidak berisi seksi yang dikenal (state/watchui/draw/alerts).' };
  for (const s of present) {
    if (!isObj((j.sections as Record<string, unknown>)[s])) {
      return { ok: false, error: `Seksi "${s}" rusak (bukan objek). File ditolak utuh, tidak ada yang diubah.` };
    }
  }
  const sec = j.sections as Record<string, Record<string, unknown>>;
  const report: string[] = [];
  const unknown = Object.keys(sec).filter(k => !SECTIONS.includes(k as BackupSection));
  if (unknown.length) report.push(`Seksi tidak dikenal diabaikan: ${unknown.join(', ')}`);
  const writes: PreparedRestore['writes'] = {};
  const now = opts.now ?? Date.now();

  if (present.includes('state')) {
    const raw = sec.state;
    // D-06: file parsial/buatan tangan tanpa lists/watch tidak boleh
    // menyisipkan watchlist bawaan 6 simbol menimpa milik pengguna.
    // Field yang absen dipertahankan dari keadaan sekarang; tanpa
    // keadaan sekarang, daftar kosong (bukan bawaan) yang dipakai.
    const curRaw = opts.current ? parseRaw(opts.current.getItem(STATE_KEY)) : null;
    const cur = isObj(curRaw) ? curRaw : null;
    const hasLists = Array.isArray(raw.lists) || Array.isArray(raw.watch);
    const merged: Record<string, unknown> = cur ? { ...cur, ...raw } : { ...raw };
    if (!hasLists && cur && !Array.isArray(cur.lists) && !Array.isArray(cur.watch)) delete merged.lists;
    const absent = Object.keys(cur ?? {}).filter(k => !(k in raw));
    const st = cleanState(merged, hasLists || (cur && (Array.isArray(cur.lists) || Array.isArray(cur.watch))) ? {} : { listsFallback: [] });
    const rawLists = Array.isArray(raw.lists) ? raw.lists.length : Array.isArray(raw.watch) ? 1 : 0;
    const rawSyms = countRawSyms(raw);
    const symN = st.lists.reduce((n, l) => n + l.syms.length, 0);
    const droppedLists = Math.max(0, rawLists - st.lists.length);
    const droppedSyms = Math.max(0, rawSyms - symN);
    const unknownFields = Object.keys(raw).filter(k => !(k in st) && k !== 'watch').length;
    report.push(
      `Pengaturan + daftar pantau: ${st.lists.length} daftar, ${symN} simbol, ${st.flags.length} berbendera masuk` +
        (droppedLists || droppedSyms ? `; dibuang ${droppedLists} daftar / ${droppedSyms} simbol (limit 30 daftar, 300 simbol/daftar, duplikat, atau kunci rusak)` : '') +
        (unknownFields ? `; ${unknownFields} field tidak dikenal dibuang` : '') +
        (!hasLists
          ? cur
            ? '; file tidak berisi daftar pantau: daftar pantau sekarang dipertahankan, tidak diganti bawaan'
            : '; file tidak berisi daftar pantau: daftar kosong dipakai, bukan watchlist bawaan'
          : '') +
        (absent.length && hasLists ? `; ${absent.length} field absen dipertahankan dari keadaan sekarang` : ''),
    );
    writes.state = JSON.stringify(st);
  }
  if (present.includes('watchui')) {
    const prefs = cleanWatchPrefs(sec.watchui);
    report.push(`Setelan watchlist: kolom Terakhir ${prefs.last ? 'nyala' : 'mati'}, Perub% ${prefs.chg ? 'nyala' : 'mati'}, Vol ${prefs.vol ? 'nyala' : 'mati'}, avatar ${prefs.avatar ? 'nyala' : 'mati'}, grup ${prefs.group ? 'nyala' : 'mati'}`);
    writes.watchui = JSON.stringify(prefs);
  }
  if (present.includes('draw')) {
    const raw = sec.draw;
    const rawN = Object.values(raw).reduce((n: number, v) => n + (Array.isArray(v) ? v.length : 0), 0);
    const badKeys = Object.keys(raw).filter(k => !parseKey(k)).length;
    const draw = cleanDrawSection(raw);
    const kept = drawCount(draw);
    report.push(
      `Gambar: ${kept} gambar di ${Object.keys(draw).length} simbol masuk` +
        (rawN > kept ? `; dibuang ${rawN - kept} (maks 200/simbol, bentuk rusak${badKeys ? `, ${badKeys} kunci simbol tidak dikenal` : ''})` : ''),
    );
    writes.draw = JSON.stringify(draw);
  }
  if (present.includes('alerts')) {
    const raw = sec.alerts;
    const rawAlerts = Array.isArray(raw.alerts) ? raw.alerts.length : 0;
    const rawLog = Array.isArray(raw.log) ? raw.log.length : 0;
    const m = migrateAlerts(raw);
    const webhookN = m.alerts.filter(a => a.webhook).length;
    let expiredN = 0;
    let rearmedN = 0;
    const alerts = m.alerts.map(a0 => {
      const a = stripWebhook(a0);
      if (a.status !== 'active') return a;
      if (a.expiresAt !== undefined && now >= a.expiresAt) {
        expiredN++;
        return { ...a, status: 'expired' as const };
      }
      // Hitung ulang armed/side dari harga sekarang supaya alert tidak langsung
      // bunyi karena keadaan lama. Kondisi sudah terpenuhi = belum bersenjata
      // sampai kondisi lepas lalu terpenuhi lagi (pola stepAlert 'every').
      const last = opts.priceOf?.(a.key);
      if (last !== undefined && last > 0) {
        const side = a.conds.map(c => (last > c.price ? 1 : last < c.price ? -1 : 0));
        const all = a.conds.every(c =>
          c.kind === 'above' ? last >= c.price
          : c.kind === 'below' ? last <= c.price
          : c.base !== undefined && c.base !== c.price ? (c.base < c.price ? last >= c.price : last <= c.price)
          : false, // cross tanpa base: sisi baru dicatat, belum memotong
        );
        if (all) rearmedN++;
        return { ...a, side, armed: !all };
      }
      // Harga belum diketahui: jangan bersenjata dulu (cegah bunyi seketika saat
      // harga pertama masuk dalam keadaan sudah terpenuhi).
      rearmedN++;
      return { ...a, side: a.conds.map(() => 0), armed: false };
    });
    report.push(
      `Alert: ${alerts.length} alert, ${m.log.length} log masuk` +
        (rawAlerts > alerts.length ? `; dibuang ${rawAlerts - alerts.length} alert (maks 50 / rusak)` : '') +
        (rawLog > m.log.length ? `; log dipotong ${rawLog - m.log.length} (maks 100)` : '') +
        (webhookN ? `; ${webhookN} webhook di file dibuang (tidak pernah direstore)` : '') +
        (expiredN ? `; ${expiredN} sudah kedaluwarsa` : '') +
        (rearmedN ? `; ${rearmedN} alert dihitung ulang supaya tidak langsung bunyi` : ''),
    );
    writes.alerts = JSON.stringify({ v: 2, alerts, log: m.log });
  }
  const missing = SECTIONS.filter(s => !present.includes(s));
  if (missing.length) report.push(`Seksi tidak ada di file (tidak diubah): ${missing.join(', ')}`);
  return {
    ok: true,
    prepared: {
      writes,
      exportedAt: typeof j.exportedAt === 'string' ? j.exportedAt : '(tidak diketahui)',
      appVersion: typeof j.appVersion === 'string' ? j.appVersion : '(tidak diketahui)',
      report,
    },
  };
}

/* ------------------------------ restore: snapshot + ganti-semua ------------------------------ */

type RawSnapshot = Record<BackupSection, string | null>;

const snapshotRaw = (kv: KV): RawSnapshot =>
  Object.fromEntries(SECTIONS.map(s => [s, kv.getItem(SECTION_KEYS[s])])) as RawSnapshot;

/** Tulis semua kunci snapshot; best-effort per kunci. true bila semua berhasil. */
function writeRaw(kv: KV, snap: RawSnapshot): boolean {
  let all = true;
  for (const s of SECTIONS) {
    try {
      const v = snap[s];
      if (v === null) kv.removeItem(SECTION_KEYS[s]);
      else kv.setItem(SECTION_KEYS[s], v);
    } catch {
      all = false;
    }
  }
  return all;
}

export interface RestoreResult {
  ok: boolean;
  error?: string;
  /** true bila gagal tulis dan keadaan lama berhasil dipulihkan dari snapshot. */
  rolledBack?: boolean;
}

/**
 * Ganti-semua per seksi yang ada di file. Snapshot keadaan sekarang disimpan dulu ke
 * apo.backup.prerestore; gagal tulis di tengah -> pulihkan snapshot, jangan setengah jadi.
 */
export function applyRestore(kv: KV, prepared: PreparedRestore): RestoreResult {
  const snap = snapshotRaw(kv);
  try {
    kv.setItem(PRERESTORE_KEY, JSON.stringify({ savedAt: Date.now(), raw: snap }));
  } catch {
    return { ok: false, error: 'Snapshot pra-restore tidak bisa disimpan (penyimpanan penuh?). Restore dibatalkan, tidak ada yang diubah.' };
  }
  try {
    for (const s of SECTIONS) {
      const v = prepared.writes[s];
      if (v !== undefined) kv.setItem(SECTION_KEYS[s], v);
    }
    return { ok: true };
  } catch {
    const rolledBack = writeRaw(kv, snap);
    return rolledBack
      ? { ok: false, rolledBack, error: 'Gagal menulis saat restore (penyimpanan penuh?). Keadaan sebelum restore sudah dipulihkan.' }
      : { ok: false, rolledBack, error: 'Gagal menulis saat restore dan pemulihan snapshot juga gagal. Coba lagi dari menu Backup & restore.' };
  }
}

export function prerestoreInfo(kv: KV): { savedAt: number } | null {
  const j = parseRaw(kv.getItem(PRERESTORE_KEY));
  if (!isObj(j) || !isObj(j.raw)) return null;
  return { savedAt: typeof j.savedAt === 'number' ? j.savedAt : 0 };
}

/** Jalan pulang: tukar keadaan sekarang dengan snapshot pra-restore (bisa dibalik lagi). */
export function restorePrerestore(kv: KV): RestoreResult {
  const j = parseRaw(kv.getItem(PRERESTORE_KEY));
  if (!isObj(j) || !isObj(j.raw)) return { ok: false, error: 'Tidak ada snapshot pra-restore.' };
  const target = {} as RawSnapshot;
  for (const s of SECTIONS) {
    const v = (j.raw as Record<string, unknown>)[s];
    if (v !== null && typeof v !== 'string') return { ok: false, error: 'Snapshot pra-restore rusak. Tidak ada yang diubah.' };
    target[s] = v as string | null;
  }
  const current = snapshotRaw(kv);
  if (!writeRaw(kv, target)) {
    const rolledBack = writeRaw(kv, current);
    return rolledBack
      ? { ok: false, rolledBack, error: 'Gagal memulihkan snapshot; keadaan sekarang dipertahankan.' }
      : { ok: false, rolledBack, error: 'Gagal memulihkan snapshot dan pemulihan keadaan sekarang juga gagal.' };
  }
  // Tukar: keadaan sebelum jalan-pulang ini jadi snapshot baru (bisa dibalik lagi).
  try {
    kv.setItem(PRERESTORE_KEY, JSON.stringify({ savedAt: Date.now(), raw: current }));
  } catch {
    return { ok: true, error: 'Snapshot dipulihkan, tapi snapshot balikan tidak bisa disimpan.' };
  }
  return { ok: true };
}
