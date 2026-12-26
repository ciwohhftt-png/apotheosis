type Kid = Node | string | number | null | undefined | false;

/** Pembuat elemen DOM ringkas. Atribut: class, html, style(objek), onXxx(fungsi), sisanya setAttribute. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, any> | null,
  ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const c of kids) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : String(c));
  }
  return e;
}

export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** Jumlah desimal dari langkah harga (0.01 -> 2, 0.5 -> 1, 1 -> 0). */
export function decimalsOf(tick: number): number {
  if (!(tick > 0)) return 2;
  const s = tick.toFixed(14).replace(/0+$/, '');
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

/** Desimal wajar untuk harga bila langkah harga tidak diketahui. */
export function autoDecimals(price: number): number {
  const a = Math.abs(price);
  if (a >= 1000) return 2;
  if (a >= 100) return 3;
  if (a >= 1) return 4;
  if (a >= 0.01) return 5;
  if (a >= 0.0001) return 8;
  if (a >= 0.000001) return 10;
  return 12;
}

/** Format angka: 'en' = 1,234.56 ; 'id' = 1.234,56 (Intl id-ID, koma desimal seperti TradingView Indonesia). */
export type NumFmt = 'en' | 'id';
let NF: NumFmt = 'en';
const nfCache = new Map<string, Intl.NumberFormat>();
export function setNumFmt(f: NumFmt): void {
  NF = f === 'id' ? 'id' : 'en';
  nfCache.clear();
}
export const getNumFmt = (): NumFmt => NF;
/** Kode locale untuk Intl angka (ikut pref format angka). */
export const numLocale = (): string => (NF === 'id' ? 'id-ID' : 'en-US');
/* Bahasa app (bukan format angka) menentukan nama bulan/hari: mode Indonesia
   selalu "Des"/"Kam" walau format angka dipilih Inggris, dan sebaliknya.
   Sebelumnya tanggal ikut numfmt sehingga satu sumbu bisa campur Dec/Des. */
let APP_LANG: NumFmt = 'id';
export function setAppLang(l: NumFmt): void {
  APP_LANG = l === 'id' ? 'id' : 'en';
}
export const getAppLang = (): NumFmt => APP_LANG;
/** Kode locale untuk Intl tanggal (ikut bahasa app). */
export const dateLocale = (): string => (APP_LANG === 'id' ? 'id-ID' : 'en-GB');
const nf = (dec: number, group: boolean): Intl.NumberFormat => {
  const k = `${NF}|${dec}|${group ? 1 : 0}`;
  let f = nfCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(numLocale(), { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: group });
    nfCache.set(k, f);
  }
  return f;
};
const dp = (s: string): string => (NF === 'id' ? s.replace('.', ',') : s);

/** Angka dengan pemisah ribuan (legend, watchlist). */
export function fmtNum(v: number, dec: number): string {
  if (!isFinite(v)) return '–';
  return nf(dec, true).format(v);
}

/** Angka harga TANPA pemisah ribuan (sama dengan label sumbu LWC): tag harga, format seri harga. */
export function fmtPx(v: number, dec: number): string {
  if (!isFinite(v)) return '–';
  return NF === 'id' ? nf(dec, false).format(v) : v.toFixed(dec);
}

export function fmtCompact(v: number): string {
  if (!isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a >= 1e12) return dp((v / 1e12).toFixed(2)) + 'T';
  if (a >= 1e9) return dp((v / 1e9).toFixed(2)) + 'B';
  if (a >= 1e6) return dp((v / 1e6).toFixed(2)) + 'M';
  if (a >= 1e3) return dp((v / 1e3).toFixed(2)) + 'K';
  return dp(v.toFixed(2));
}

export function fmtPct(v: number): string {
  if (!isFinite(v)) return '–';
  return (v >= 0 ? '+' : '') + dp(v.toFixed(2)) + '%';
}

/** Sisa waktu tutup bar: MM:SS, HH:MM:SS, atau "Nd HHh" (>= 1 hari). */
export function fmtCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p2 = (n: number): string => String(n).padStart(2, '0');
  const d = Math.floor(s / 86400);
  const hh = Math.floor((s % 86400) / 3600);
  const mm = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${p2(hh)}h`;
  if (hh > 0) return `${p2(hh)}:${p2(mm)}:${p2(s % 60)}`;
  return `${p2(mm)}:${p2(s % 60)}`;
}

/** Jam dinding bar bawah mode laptop: `HH:MM:SS UTC+7` (tz 'utc' atau selisih 0 -> `UTC`; setengah jam -> `UTC+5:30`). */
export function clockText(tz: 'local' | 'utc', now: Date = new Date()): string {
  const off = tz === 'utc' ? 0 : -now.getTimezoneOffset(); // menit di timur UTC
  const t = new Date(now.getTime() + off * 60000);
  const p2 = (n: number): string => String(n).padStart(2, '0');
  const a = Math.abs(off);
  const label = off === 0 ? 'UTC' : `UTC${off > 0 ? '+' : '-'}${Math.floor(a / 60)}${a % 60 ? ':' + p2(a % 60) : ''}`;
  return `${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}:${p2(t.getUTCSeconds())} ${label}`;
}

/** Avatar bulat: huruf pertama simbol + warna dari hash (tanpa unduh logo). */
export function avatar(base: string, size = 28): HTMLElement {
  let hs = 0;
  for (let i = 0; i < base.length; i++) hs = (hs * 31 + base.charCodeAt(i)) >>> 0;
  const el = h('span', { class: 'avatar' }, (base[0] || '?').toUpperCase());
  el.style.cssText = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.46)}px;background:hsl(${hs % 360} 55% 42%)`;
  return el;
}
