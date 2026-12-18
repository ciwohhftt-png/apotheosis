/**
 * Tata letak: html[data-layout="phone"|"laptop"]. `st.layout` = auto | phone | laptop.
 * Laptop di HP = viewport lebar virtual 1280 CSS px lewat <meta viewport width=1280> (di Android butuh
 * WebSettings.setUseWideViewPort(true)). CSS zoom (cadangan B) DIBUANG: teruji sentuh meleset karena
 * clientX/getBoundingClientRect memakai piksel layar sedangkan LWC memakai ukuran layout.
 */
export type LayoutPref = 'auto' | 'phone' | 'laptop';
export type LayoutMode = 'phone' | 'laptop';

export const LAPTOP_W = 1280;
const AUTO_MIN = 900; // lebar fisik (CSS px) mulai dianggap laptop pada mode auto
const VP_PHONE = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
const VP_LAPTOP = `width=${LAPTOP_W}, user-scalable=no, viewport-fit=cover`;

const root = document.documentElement;
const meta = (): HTMLMetaElement | null => document.querySelector('meta[name=viewport]');

/** Perangkat sentuh utama (HP/tablet): lebar fisik dari screen, bukan innerWidth (yang ikut viewport virtual). */
const touchPrimary = (): boolean => matchMedia('(pointer: coarse)').matches;

/** Lebar fisik layar dalam CSS px pada orientasi saat ini. */
export function physicalWidth(): number {
  if (!touchPrimary()) return window.innerWidth;
  const a = screen.width || window.innerWidth;
  const b = screen.height || a;
  return matchMedia('(orientation: landscape)').matches ? Math.max(a, b) : Math.min(a, b);
}

export function resolveLayout(pref: LayoutPref): LayoutMode {
  if (pref === 'phone' || pref === 'laptop') return pref;
  return physicalWidth() >= AUTO_MIN ? 'laptop' : 'phone';
}

let timer = 0;
let pref: LayoutPref = 'auto';
let curMode: LayoutMode | '' = '';
let onChange: ((m: LayoutMode) => void) | null = null;

export const layoutMode = (): LayoutMode => (curMode || 'phone');

function apply(): void {
  const mode = resolveLayout(pref);
  if (mode === curMode) return;
  curMode = mode;
  root.setAttribute('data-layout', mode);
  const m = meta();
  if (m) m.setAttribute('content', mode === 'laptop' ? VP_LAPTOP : VP_PHONE);
  // LWC memakai ResizeObserver; resize eksplisit membantu komponen lain.
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  if (onChange) onChange(mode);
}

export function initLayout(p: LayoutPref, cb?: (m: LayoutMode) => void): void {
  pref = p;
  onChange = cb || null;
  apply();
  const again = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(apply, 200);
  };
  window.addEventListener('resize', again);
  window.addEventListener('orientationchange', again);
}

export function setLayoutPref(p: LayoutPref): void {
  pref = p;
  apply();
}
