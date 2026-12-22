/** Posisi Long/Short (tanpa order), murni: pts[0] = {waktu mulai, entry}, pts[1] = {waktu akhir, SL}. TPn = entry + n x (entry - SL), jadi jarak antar TP selalu 1R. */
import type { DPt, DrawKind } from './draw';

export const TP_DEF = 3;
export const TP_MAX = 4;
/** Jarak SL bawaan bila dua titik berharga sama (pecahan dari entry). */
const SL_DEF = 0.01;

export const isPos = (k: DrawKind): boolean => k === 'long' || k === 'short';

/** SL selalu di bawah entry (long) / di atas entry (short), berapa pun sisi yang diketuk. */
export function stopPrice(kind: DrawKind, entry: number, stop: number, tick = 0): number {
  const d = Math.max(Math.abs(entry - stop) || Math.abs(entry) * SL_DEF, tick);
  return kind === 'long' ? entry - d : entry + d;
}

export interface PosLv {
  name: string;
  price: number;
  /** Kelipatan R (0 = entry, -1 = SL). */
  r: number;
  /** Persen dari entry: untung positif, rugi negatif (long maupun short). */
  pct: number;
}

/** [SL, Entry, TP1..TPn]; TP berharga <= 0 (short dengan SL sangat jauh) dibuang. */
export function posLevels(pts: DPt[], tps = TP_DEF): PosLv[] {
  const e = pts[0].p;
  const risk = e - pts[1].p;
  const lv = (name: string, r: number): PosLv => ({ name, r, price: e + r * risk, pct: e ? ((r * Math.abs(risk)) / e) * 100 : 0 });
  const out = [lv('SL', -1), lv('Entry', 0)];
  for (let n = 1; n <= tps; n++) out.push(lv(`TP${n}`, n));
  return out.filter(l => l.price > 0);
}
