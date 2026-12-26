// Alert harga lengkap (aktif HANYA selama app terbuka; tidak ada service latar).
// Dicek dari ticker bursa tiap 10 dtk, sama seperti sebelumnya (tanpa beban API tambahan).
// Simpan: apo.alerts.v2 {alerts, log}; data lama apo.alerts.v1 dimigrasi tanpa kehilangan alert.
import { EXCHANGES } from './exchanges';
import { parseKey } from './types';
import { openSheet, toast } from './ui';
import { autoDecimals, dateLocale, fmtNum, h } from './util';

export const ALERTS_KEY = 'apo.alerts.v2';
const KEY_V2 = ALERTS_KEY;
const KEY_V1 = 'apo.alerts.v1';
const CHECK_MS = 10000;
const MAX_ALERTS = 50;
const MAX_LOG = 100;
const WEBHOOK_TIMEOUT_MS = 8000;

export type AlertCondKind = 'cross' | 'above' | 'below';

export interface AlertCond {
  kind: AlertCondKind;
  price: number;
  /** Harga saat alert dibuat. Untuk 'cross': arah potong ditentukan dari sisi ini
   *  (ambang di atas base = memotong naik, di bawah base = memotong turun).
   *  Kosong/sama dengan price: memotong ke arah mana pun (transisi sisi). */
  base?: number;
}

export interface PriceAlert {
  id: number;
  key: string; // mis. BYBIT:BTCUSDT.P
  conds: AlertCond[]; // 1 kondisi, atau 2 kondisi AND di simbol yang sama
  trigger: 'once' | 'every';
  expiresAt?: number; // ms epoch; kosong = tidak kedaluwarsa
  createdAt: number;
  notify: { toast: boolean; sound: boolean; vibrate: boolean };
  message?: string; // kosong = pesan otomatis
  webhook?: string; // URL https isian user; kosong = tanpa webhook
  status: 'active' | 'done' | 'expired';
  armed: boolean; // false sesudah bunyi (trigger every) sampai kondisi tidak terpenuhi lagi
  side: number[]; // sisi terakhir per kondisi (-1/0/1), untuk cross tanpa base
  hit?: number; // waktu terakhir terpicu
  count: number; // berapa kali terpicu
}

/** Nama lama tetap diekspor supaya pemanggil lama tidak pecah. */
export type Alert = PriceAlert;

export interface AlertLogEntry {
  id: number;
  time: number;
  key: string;
  kind: 'fired' | 'expired';
  price?: number; // harga saat terpicu
  condition: string;
  message: string;
  webhook?: 'pending' | 'ok' | 'failed';
  webhookDetail?: string;
}

/* ------------------------------ logika murni (dites di /tmp) ------------------------------ */

const sign = (v: number): number => (v > 0 ? 1 : v < 0 ? -1 : 0);

const isCond = (c: any): c is AlertCond =>
  !!c && (c.kind === 'cross' || c.kind === 'above' || c.kind === 'below') && Number(c.price) > 0;

/** Migrasi/sanitasi data tersimpan. Menerima: array v1 lama, objek v2, atau sampah -> kosong. */
export function migrateAlerts(raw: unknown): { alerts: PriceAlert[]; log: AlertLogEntry[] } {
  const out: PriceAlert[] = [];
  let log: AlertLogEntry[] = [];
  const rows: any[] = Array.isArray(raw) ? raw : Array.isArray((raw as any)?.alerts) ? (raw as any).alerts : [];
  if (!Array.isArray(raw) && Array.isArray((raw as any)?.log)) {
    log = (raw as any).log
      .filter((e: any) => e && typeof e.key === 'string' && Number(e.time) > 0)
      .slice(0, MAX_LOG)
      .map((e: any) => ({
        id: Number(e.id) || Number(e.time),
        time: Number(e.time),
        key: e.key,
        kind: e.kind === 'expired' ? 'expired' : 'fired',
        price: Number(e.price) > 0 ? Number(e.price) : undefined,
        condition: String(e.condition || ''),
        message: String(e.message || ''),
        webhook: e.webhook === 'ok' || e.webhook === 'failed' || e.webhook === 'pending' ? e.webhook : undefined,
        webhookDetail: typeof e.webhookDetail === 'string' ? e.webhookDetail : undefined,
      }));
  }
  for (const a of rows) {
    if (!a || typeof a.key !== 'string' || !parseKey(a.key)) continue;
    if (Array.isArray(a.conds)) {
      // format v2
      const conds = a.conds.filter(isCond).slice(0, 2).map((c: AlertCond) => ({
        kind: c.kind,
        price: Number(c.price),
        base: Number(c.base) > 0 ? Number(c.base) : undefined,
      }));
      if (!conds.length) continue;
      out.push({
        id: Number(a.id) || Date.now(),
        key: a.key,
        conds,
        trigger: a.trigger === 'every' ? 'every' : 'once',
        expiresAt: Number(a.expiresAt) > 0 ? Number(a.expiresAt) : undefined,
        createdAt: Number(a.createdAt) || Number(a.id) || Date.now(),
        notify: {
          toast: a.notify?.toast !== false,
          sound: a.notify?.sound !== false,
          vibrate: a.notify?.vibrate !== false,
        },
        message: typeof a.message === 'string' && a.message ? a.message : undefined,
        webhook: typeof a.webhook === 'string' && isValidWebhook(a.webhook) ? a.webhook : undefined,
        status: a.status === 'done' || a.status === 'expired' ? a.status : 'active',
        armed: a.armed !== false,
        side: conds.map((_c: AlertCond, i: number) => sign(Number(Array.isArray(a.side) ? a.side[i] : 0))),
        hit: Number(a.hit) > 0 ? Number(a.hit) : undefined,
        count: Math.max(0, Math.floor(Number(a.count) || 0)),
      });
    } else if (Number(a.price) > 0) {
      // format v1 lama {id,key,price,up,hit}: up = di atas/di sama, selain itu di bawah/di sama
      const hit = Number(a.hit) > 0 ? Number(a.hit) : undefined;
      out.push({
        id: Number(a.id) || Date.now(),
        key: a.key,
        conds: [{ kind: a.up ? 'above' : 'below', price: Number(a.price) }],
        trigger: 'once',
        createdAt: Number(a.id) || Date.now(),
        notify: { toast: true, sound: true, vibrate: true },
        status: hit ? 'done' : 'active',
        armed: true,
        side: [0],
        hit,
        count: hit ? 1 : 0,
      });
    }
  }
  // D-11: id duplikat (file restore buatan tangan) diberi id baru supaya
  // hapus-satu tidak menghapus keduanya; batas 50 mempertahankan yang aktif
  // dan terbaru, bukan 50 pertama (yang terbaru justru terbuang).
  const seen = new Set<number>();
  let bump = 0;
  for (const a of out) {
    while (seen.has(a.id)) a.id = Date.now() + ++bump;
    seen.add(a.id);
  }
  const kept = out.length <= MAX_ALERTS ? out
    : [...out].sort((x, y) => Number(y.status === 'active') - Number(x.status === 'active') || y.createdAt - x.createdAt)
        .slice(0, MAX_ALERTS)
        .sort((x, y) => out.indexOf(x) - out.indexOf(y));
  return { alerts: kept, log };
}

/** Apakah satu kondisi terpenuhi pada harga `last`. Memperbarui a.side[i] untuk cross tanpa base. */
export function condActive(a: PriceAlert, i: number, last: number): boolean {
  const c = a.conds[i];
  if (c.kind === 'above') return last >= c.price;
  if (c.kind === 'below') return last <= c.price;
  // cross
  if (c.base !== undefined && c.base !== c.price) {
    // sudah berada di sisi seberang ambang dari harga saat dibuat = sudah memotong
    return c.base < c.price ? last >= c.price : last <= c.price;
  }
  // tanpa base (atau base == ambang): memotong ke arah mana pun = sisi berubah.
  // Tick pertama hanya mencatat sisi, tidak bunyi. Berhenti tepat di ambang (sisi 0)
  // dihitung memotong sekali; bergerak menjauh sesudahnya tidak bunyi lagi.
  const now = sign(last - c.price);
  const prev = a.side[i] || 0;
  a.side[i] = now;
  return prev !== 0 && now !== prev;
}

export interface StepResult {
  fire: boolean;
  expired: boolean;
  changed: boolean; // state berubah -> perlu disimpan
}

/**
 * Satu langkah mesin cek untuk satu alert pada harga `last` waktu `now`.
 * - Kedaluwarsa menang atas terpicu pada tick yang sama.
 * - once: bunyi sekali lalu status done.
 * - every: sesudah bunyi, tidak bunyi lagi sampai kondisi TIDAK terpenuhi
 *   (harga kembali melewati ambang / salah satu kondisi AND lepas), baru terpicu lagi.
 * - above/below yang sudah terpenuhi saat dibuat bunyi pada cek pertama;
 *   cross menunggu harga benar-benar memotong ambang.
 */
export function stepAlert(a: PriceAlert, last: number, now: number): StepResult {
  if (a.status !== 'active') return { fire: false, expired: false, changed: false };
  if (a.expiresAt !== undefined && now >= a.expiresAt) {
    a.status = 'expired';
    return { fire: false, expired: true, changed: true };
  }
  if (!(last > 0)) return { fire: false, expired: false, changed: false };
  const sideBefore = a.side.join(',');
  const all = a.conds.map((_, i) => condActive(a, i, last)).every(Boolean); // evaluasi semua: side cross tidak basi
  let changed = a.side.join(',') !== sideBefore;
  if (all && a.armed) {
    a.armed = false;
    a.hit = now;
    a.count += 1;
    if (a.trigger === 'once') a.status = 'done';
    return { fire: true, expired: false, changed: true };
  }
  if (!all && !a.armed) {
    a.armed = true; // re-arm
    changed = true;
  }
  return { fire: false, expired: false, changed };
}

/** Parse input harga: menerima "1.234,56", "1,234.56", "0,5", "65000". NaN bila tidak valid. */
export function parsePriceInput(s: string): number {
  let t = String(s).trim().replace(/\s+/g, '');
  if (!t) return NaN;
  const comma = t.lastIndexOf(',');
  const dot = t.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    t = comma > dot ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (comma >= 0) {
    t = t.replace(',', '.');
  }
  if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN; // tolak 1e999, 0x10, Infinity
  const v = Number(t);
  return isFinite(v) ? v : NaN;
}

/** Webhook hanya boleh https (tanpa kredensial di URL). */
export function isValidWebhook(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password;
  } catch {
    return false;
  }
}

const fmtPx = (v: number): string => fmtNum(v, autoDecimals(v));

export function alertCondText(a: Pick<PriceAlert, 'conds'>): string {
  const word = { cross: 'crossing', above: 'above', below: 'below' } as const;
  return a.conds.map(c => `Price ${word[c.kind]} ${fmtPx(c.price)}`).join(' AND ');
}

export function alertMessage(a: PriceAlert, last: number): string {
  return a.message || `${a.key}: ${alertCondText(a)} (now ${fmtPx(last)})`;
}

/* ------------------------------ simpan / muat ------------------------------ */

let list: PriceAlert[] = [];
let log: AlertLogEntry[] = [];
const listeners = new Set<() => void>();
const notifyChanged = (): void => listeners.forEach(f => { try { f(); } catch { /* panel lepas */ } });

/** Berlangganan perubahan alert/log (untuk badge dsb). Mengembalikan fungsi berhenti. */
export function onAlertsChanged(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Jumlah alert yang masih aktif (untuk badge). */
export const activeAlertCount = (): number => list.filter(a => a.status === 'active').length;

/** Salinan daftar alert (tab "Alerts on drawings" di pengaturan chart). */
export const listAlerts = (): PriceAlert[] => [...list];

/** Hapus satu alert dari mana pun; tersimpan + panel lain ikut segar. */
export function deleteAlert(id: number): void {
  list = list.filter(x => x.id !== id);
  save();
  notifyChanged();
}

let saveWarned = false;
function save(): boolean {
  try {
    localStorage.setItem(KEY_V2, JSON.stringify({ v: 2, alerts: list, log }));
    saveWarned = false;
    return true;
  } catch {
    // D-11: kuota penuh jangan spam toast tiap cek; peringatkan sekali
    // sampai penyimpanan berhasil lagi.
    if (!saveWarned) { saveWarned = true; toast('Alert could not be saved'); }
    return false;
  }
}

try {
  const raw2 = localStorage.getItem(KEY_V2);
  if (raw2) {
    const m = migrateAlerts(JSON.parse(raw2));
    list = m.alerts;
    log = m.log;
  } else {
    const raw1 = localStorage.getItem(KEY_V1);
    if (raw1) {
      list = migrateAlerts(JSON.parse(raw1)).alerts;
      // v1 hanya dihapus sesudah v2 berhasil ditulis, supaya alert lama tidak hilang
      // dan tidak bangkit lagi sesudah user menghapus semuanya di v2.
      if (save()) localStorage.removeItem(KEY_V1);
    }
  }
} catch { /* kosong */ }

function addLog(e: Omit<AlertLogEntry, 'id'>): AlertLogEntry {
  const entry: AlertLogEntry = { ...e, id: Date.now() + Math.random() };
  log.unshift(entry);
  log = log.slice(0, MAX_LOG);
  return entry;
}

/* ------------------------------ bunyi / getar / webhook ------------------------------ */

function beep(): void {
  try {
    const ac = new AudioContext();
    void ac.resume?.();
    const o = ac.createOscillator();
    o.frequency.value = 880;
    o.connect(ac.destination);
    o.onended = () => void ac.close();
    o.start();
    o.stop(ac.currentTime + 0.4);
  } catch { /* suara opsional */ }
}

/** POST JSON ke webhook user. Hasil jujur dicatat di log; CORS/gagal jaringan = failed. */
async function sendWebhook(a: PriceAlert, last: number, message: string, entry: AlertLogEntry): Promise<void> {
  const url = a.webhook;
  if (!url) return;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), WEBHOOK_TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: a.key,
        price: last,
        condition: alertCondText(a),
        message,
        time: new Date(entry.time).toISOString(),
      }),
      signal: ctl.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    entry.webhook = r.ok ? 'ok' : 'failed';
    entry.webhookDetail = `HTTP ${r.status}`;
  } catch (e) {
    entry.webhook = 'failed';
    entry.webhookDetail = ctl.signal.aborted
      ? `timeout after ${WEBHOOK_TIMEOUT_MS / 1000}s`
      : `network/CORS error: ${e instanceof Error ? e.message : String(e)}`;
  } finally {
    clearTimeout(timer);
    save();
    notifyChanged();
  }
}

function fire(a: PriceAlert, last: number, now: number): void {
  const message = alertMessage(a, last);
  const entry = addLog({
    time: now,
    key: a.key,
    kind: 'fired',
    price: last,
    condition: alertCondText(a),
    message,
    webhook: a.webhook ? 'pending' : undefined,
  });
  if (a.notify.toast) toast(message, 8000);
  if (a.notify.sound) beep();
  if (a.notify.vibrate) { try { navigator.vibrate?.([200, 100, 200]); } catch { /* opsional */ } }
  if (a.webhook) void sendWebhook(a, last, message, entry);
}

function expire(a: PriceAlert, now: number): void {
  addLog({
    time: now,
    key: a.key,
    kind: 'expired',
    condition: alertCondText(a),
    message: `${a.key}: alert expired (${alertCondText(a)})`,
  });
}

/* ------------------------------ mesin cek (ticker 10 dtk) ------------------------------ */

let busy = false;
async function check(): Promise<void> {
  const now = Date.now();
  // Kedaluwarsa disapu walau tab tersembunyi (tanpa fetch).
  let dirty = false;
  for (const a of list) {
    if (a.status === 'active' && a.expiresAt !== undefined && now >= a.expiresAt) {
      a.status = 'expired';
      expire(a, now);
      dirty = true;
    }
  }
  if (dirty) { save(); notifyChanged(); }

  const live = list.filter(a => a.status === 'active');
  if (busy || !live.length || document.hidden) return;
  busy = true;
  try {
    const groups = new Set(live.map(a => { const k = parseKey(a.key); return k ? `${k.ex} ${k.type}` : ''; }));
    for (const g of groups) {
      if (!g) continue;
      const [ex, type] = g.split(' ') as ['bybit' | 'bitget' | 'binance' | 'okx', 'spot' | 'perp'];
      try {
        const tk = await EXCHANGES[ex].tickers(type);
        for (const a of list) {
          const k = parseKey(a.key);
          if (a.status !== 'active' || !k || k.ex !== ex || k.type !== type) continue;
          const last = tk.get(k.id)?.last;
          if (last === undefined || !(last > 0)) continue;
          const r = stepAlert(a, last, Date.now());
          if (r.changed) dirty = true;
          if (r.fire) fire(a, last, a.hit || Date.now());
          else if (r.expired) expire(a, Date.now());
        }
      } catch { /* bursa gagal: coba lagi di putaran berikutnya */ }
    }
  } finally {
    busy = false;
    if (dirty) { save(); notifyChanged(); }
  }
}
setInterval(() => void check(), CHECK_MS);

/* ------------------------------ UI: potongan kecil ------------------------------ */

function seg<T extends string>(opts: Array<[T, string]>, val: T, onPick?: (v: T) => void): { el: HTMLElement; get: () => T } {
  let cur = val;
  const btns = opts.map(([v, label]) =>
    h('button', {
      type: 'button',
      class: v === cur ? 'on' : '',
      onClick: () => {
        cur = v;
        btns.forEach((b, i) => b.classList.toggle('on', opts[i][0] === cur));
        onPick?.(cur);
      },
    }, label));
  return { el: h('div', { class: 'seg al-seg' }, ...btns), get: () => cur };
}

function checkRow(label: string, on: boolean): { el: HTMLElement; input: HTMLInputElement } {
  const input = h('input', { type: 'checkbox', 'aria-label': label }) as HTMLInputElement;
  input.checked = on;
  return { el: h('label', { class: 'al-check' }, input, h('span', null, label)), input };
}

interface CondEditor {
  el: HTMLElement;
  read: () => { kind: AlertCondKind; price: number } | null;
}

function condEditor(last: () => number | undefined, presetPrice: number | undefined, onChange: () => void): CondEditor {
  const kind = seg<AlertCondKind>([['cross', 'Crossing'], ['above', 'Above'], ['below', 'Below']], 'cross', onChange);
  const input = h('input', {
    class: 'txt-in al-price', type: 'text', inputmode: 'decimal', placeholder: 'Value',
    autocomplete: 'off', 'aria-label': 'Value',
  }) as HTMLInputElement;
  if (presetPrice !== undefined && presetPrice > 0) input.value = String(presetPrice);
  input.addEventListener('input', onChange);

  const setFromLast = (factor: number): void => {
    const now = last();
    if (!now || !(now > 0)) return toast('Price not loaded yet');
    input.value = (now * factor).toFixed(autoDecimals(now));
    onChange();
  };
  const lastBtn = h('button', { type: 'button', class: 'chip', title: 'Last price', onClick: () => setFromLast(1) }, 'Last');
  const refreshLast = (): void => {
    const now = last();
    lastBtn.textContent = now && now > 0 ? fmtPx(now) : 'Last';
  };
  refreshLast();
  const quick = h('div', { class: 'al-quick' },
    h('button', { type: 'button', class: 'chip', onClick: () => setFromLast(0.99) }, '-1%'),
    h('button', { type: 'button', class: 'chip', onClick: () => setFromLast(0.995) }, '-0.5%'),
    lastBtn,
    h('button', { type: 'button', class: 'chip', onClick: () => setFromLast(1.005) }, '+0.5%'),
    h('button', { type: 'button', class: 'chip', onClick: () => setFromLast(1.01) }, '+1%'));

  const el = h('div', { class: 'al-cond' },
    h('div', { class: 'al-row2' }, h('span', { class: 'al-label' }, 'Price'), kind.el),
    input,
    quick);
  return {
    el,
    read: () => {
      const price = parsePriceInput(input.value);
      return price > 0 ? { kind: kind.get(), price } : null;
    },
  };
}

/* ------------------------------ dialog alert baru ------------------------------ */

/**
 * Dialog "New alert on <SIMBOL>". presetPrice untuk alert dari level gambar/Fib.
 * last = harga terakhir simbol itu (untuk tombol %/harga sekarang dan arah cross).
 */
export function openAlertDialog(key: string, last: () => number | undefined, presetPrice?: number): void {
  const msgInput = h('input', {
    class: 'txt-in', type: 'text', maxlength: 200, placeholder: 'Message (optional)',
    autocomplete: 'off', 'aria-label': 'Message',
  }) as HTMLInputElement;
  const autoMsg = h('small', { class: 'al-note' });

  let cond2: CondEditor | null = null;
  const cond2Host = h('div', { class: 'al-cond2' });
  const refreshAuto = (): void => {
    const c1 = cond1.read();
    const parts = c1 ? [{ ...c1 }] : [];
    const c2 = cond2?.read();
    if (c2) parts.push({ ...c2 });
    autoMsg.textContent = parts.length
      ? `${key}: ${alertCondText({ conds: parts })}`
      : 'Set a value to preview the automatic message.';
  };
  const cond1 = condEditor(last, presetPrice, refreshAuto);

  const addCondBtn = h('button', {
    type: 'button', class: 'btn al-addcond',
    onClick: () => {
      if (cond2) return;
      cond2 = condEditor(last, undefined, refreshAuto);
      const remove = h('button', {
        type: 'button', class: 'btn',
        onClick: () => { cond2 = null; cond2Host.replaceChildren(); addCondBtn.style.display = ''; refreshAuto(); },
      }, 'Remove condition');
      cond2Host.replaceChildren(
        h('small', { class: 'al-note' }, 'Both conditions must be true at the same time (AND).'),
        cond2.el,
        remove);
      addCondBtn.style.display = 'none';
      refreshAuto();
    },
  }, '+ Add condition');

  const trigger = seg<'once' | 'every'>([['once', 'Once'], ['every', 'Every time']], 'once');
  const expirySel = h('select', { class: 'cs-in al-expiry', 'aria-label': 'Expiration' },
    h('option', { value: 'none' }, 'No expiration'),
    h('option', { value: '1h' }, '1 hour'),
    h('option', { value: '1d' }, '1 day'),
    h('option', { value: '1w' }, '1 week'),
    h('option', { value: 'custom' }, 'Custom date…')) as HTMLSelectElement;
  const expiryDate = h('input', { class: 'txt-in', type: 'datetime-local', 'aria-label': 'Expiration date' }) as HTMLInputElement;
  expiryDate.style.display = 'none';
  expirySel.addEventListener('change', () => {
    expiryDate.style.display = expirySel.value === 'custom' ? '' : 'none';
  });

  const nToast = checkRow('Toast', true);
  const nSound = checkRow('Sound', true);
  const nVibrate = checkRow('Vibrate', true);
  const webhookInput = h('input', {
    class: 'txt-in', type: 'url', inputmode: 'url', placeholder: 'Webhook URL (https, optional)',
    autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Webhook URL',
  }) as HTMLInputElement;

  const submit = (): void => {
    const c1 = cond1.read();
    if (!c1) return toast('Enter a valid price');
    const conds: AlertCond[] = [{ ...c1, base: last() }];
    if (cond2) {
      const c2 = cond2.read();
      if (!c2) return toast('Enter a valid price for the second condition');
      conds.push({ ...c2, base: last() });
    }
    let expiresAt: number | undefined;
    const nowMs = Date.now();
    if (expirySel.value === '1h') expiresAt = nowMs + 3600_000;
    else if (expirySel.value === '1d') expiresAt = nowMs + 86400_000;
    else if (expirySel.value === '1w') expiresAt = nowMs + 7 * 86400_000;
    else if (expirySel.value === 'custom') {
      const t = new Date(expiryDate.value).getTime();
      if (!(t > nowMs)) return toast('Expiration must be in the future');
      expiresAt = t;
    }
    const webhook = webhookInput.value.trim();
    if (webhook && !isValidWebhook(webhook)) return toast('Webhook must be an https URL without credentials');
    if (list.filter(a => a.status === 'active').length >= MAX_ALERTS) return toast('Too many alerts');
    const base = last();
    list.unshift({
      id: nowMs + Math.random(),
      key,
      conds,
      trigger: trigger.get(),
      expiresAt,
      createdAt: nowMs,
      notify: { toast: nToast.input.checked, sound: nSound.input.checked, vibrate: nVibrate.input.checked },
      message: msgInput.value.trim() || undefined,
      webhook: webhook || undefined,
      status: 'active',
      armed: true,
      side: conds.map(c => (base !== undefined && base > 0 ? sign(base - c.price) : 0)),
      count: 0,
    });
    if (!save()) { list.shift(); return; } // gagal simpan: jangan bilang sukses
    notifyChanged();
    sheet.close();
    toast('Alert set');
  };

  refreshAuto();
  const sheet = openSheet(`New alert on ${key}`, h('div', { class: 'txt al-body' },
    h('div', { class: 'al-sec' }, h('div', { class: 'al-label' }, 'Condition'), cond1.el, addCondBtn, cond2Host),
    h('div', { class: 'al-sec' },
      h('div', { class: 'al-row2' }, h('span', { class: 'al-label' }, 'Trigger'), trigger.el),
      h('small', { class: 'al-note' }, 'Every time: re-arms after the condition stops being true, so it cannot spam.')),
    h('div', { class: 'al-sec' },
      h('div', { class: 'al-row2' }, h('span', { class: 'al-label' }, 'Expiration'), expirySel),
      expiryDate),
    h('div', { class: 'al-sec' },
      h('div', { class: 'al-label' }, 'Notifications'),
      h('div', { class: 'al-checks' }, nToast.el, nSound.el, nVibrate.el),
      webhookInput,
      h('small', { class: 'al-note' },
        'Webhook sends a JSON POST {symbol, price, condition, message, time}. The receiver must allow CORS from this app; failures are recorded in the log.')),
    h('div', { class: 'al-sec' },
      h('div', { class: 'al-label' }, 'Message'),
      msgInput,
      autoMsg),
    // Footer lengket (audit fitur #11): catatan jujur + tombol pasang
    // selalu terlihat tanpa scroll, form bisa diselesaikan dari mana pun.
    h('div', { class: 'al-foot sheet-foot' },
      h('small', { class: 'al-note al-honest' }, 'Alerts only fire while the app is open.'),
      h('div', { class: 'txt-btns' },
        h('button', { type: 'button', class: 'btn', onClick: () => sheet.close() }, 'Cancel'),
        h('button', { type: 'button', class: 'btn pri', onClick: submit }, 'Set alert')))),
    { tall: true });
}

/* ------------------------------ panel Peringatan / Log ------------------------------ */

const when = (t: number): string => new Date(t).toLocaleString(dateLocale());

function alertRow(a: PriceAlert, onPickSymbol?: (key: string) => void): HTMLElement {
  const status = a.status === 'active' ? 'Active' : a.status === 'done' ? 'Done' : 'Expired';
  const bits = [
    status,
    a.trigger === 'every' ? 'Every time' : 'Once',
    a.expiresAt && a.status === 'active' ? `expires ${when(a.expiresAt)}` : '',
    a.hit ? `last fired ${when(a.hit)}${a.count > 1 ? ` (${a.count}x)` : ''}` : '',
    a.webhook ? 'webhook' : '',
  ].filter(Boolean).join(' · ');
  return h('div', { class: 'al-item' },
    h('button', {
      type: 'button', class: 'al-main', title: a.key,
      onClick: () => onPickSymbol?.(a.key),
    },
      h('b', null, a.key),
      h('span', null, alertCondText(a)),
      h('small', null, bits)),
    h('button', {
      type: 'button', class: 'btn',
      onClick: () => { list = list.filter(x => x.id !== a.id); save(); notifyChanged(); },
    }, 'Delete'));
}

function logRow(e: AlertLogEntry): HTMLElement {
  const wh = e.webhook
    ? `Webhook ${e.webhook}${e.webhookDetail ? ` (${e.webhookDetail})` : ''}`
    : '';
  return h('div', { class: 'al-item' },
    h('div', { class: 'al-main' },
      h('b', null, e.key),
      h('span', null, e.message),
      h('small', null, [when(e.time), e.kind === 'expired' ? 'Expired' : 'Fired', wh].filter(Boolean).join(' · '))));
}

/**
 * Panel tab Alerts/Log untuk panel kanan atau sheet. Mengembalikan fungsi bersih-bersih
 * (parent boleh mengabaikannya; panel juga berhenti memperbarui diri saat lepas dari DOM).
 * onNew (opsional): tombol "New alert" di atas panel.
 */
export function renderAlertsPanel(
  el: HTMLElement,
  onPickSymbol?: (key: string) => void,
  onNew?: () => void,
): () => void {
  let tab: 'alerts' | 'log' = 'alerts';
  const body = h('div', { class: 'al-list list' });
  const tabs = seg<'alerts' | 'log'>([['alerts', 'Alerts'], ['log', 'Log']], 'alerts', v => { tab = v; render(); });

  const render = (): void => {
    const tabBtns = tabs.el.querySelectorAll('button');
    if (tabBtns[0]) tabBtns[0].textContent = `Alerts (${list.length})`;
    if (tabBtns[1]) tabBtns[1].textContent = `Log (${log.length})`;
    if (tab === 'alerts') {
      body.replaceChildren(...(list.length
        ? list.map(a => alertRow(a, onPickSymbol))
        : [h('div', { class: 'al-empty' }, 'No alerts yet.')]));
    } else {
      body.replaceChildren(
        ...(log.length
          ? [h('div', { class: 'al-clear' },
              h('button', {
                type: 'button', class: 'btn',
                onClick: () => { log = []; save(); notifyChanged(); },
              }, 'Clear log')),
            ...log.map(logRow)]
          : [h('div', { class: 'al-empty' }, 'No alert log yet.')]));
    }
  };
  const off = onAlertsChanged(() => { if (el.isConnected) render(); else off(); });
  el.replaceChildren(h('div', { class: 'al-panel' },
    h('div', { class: 'al-tabs' },
      tabs.el,
      onNew ? h('button', { type: 'button', class: 'btn pri', onClick: onNew }, 'New alert') : null),
    h('small', { class: 'al-note al-honest' }, 'Alerts only fire while the app is open.'),
    body));
  render();
  return off;
}

/** Sheet daftar alert + log untuk simbol sekarang, dengan tombol buat alert baru. (API lama main.ts.) */
export function openAlerts(key: string, last: () => number | undefined): void {
  const host = h('div', { class: 'al-sheet' });
  let off: (() => void) | undefined;
  const sheet = openSheet(`Alerts · ${key}`, host, { tall: true, onClose: () => off?.() });
  void sheet;
  off = renderAlertsPanel(host, undefined, () => openAlertDialog(key, last));
}
