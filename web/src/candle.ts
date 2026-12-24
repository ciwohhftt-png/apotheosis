/** Warna candle (F11), murni: badan / garis tepi / sumbu, naik dan turun. */
export interface CandleColors {
  up: string;
  dn: string;
  bUp: string;
  bDn: string;
  wUp: string;
  wDn: string;
}

const two = (up: string, dn: string): CandleColors => ({ up, dn, bUp: up, bDn: dn, wUp: up, wDn: dn });

export const CANDLE_DEF = two('#089981', '#F23645');
export const CANDLE_TV: CandleColors = { up: '#089981', dn: '#F23645', bUp: '#089981', bDn: '#F23645', wUp: '#089981', wDn: '#F23645' };
export const CANDLE_REF: CandleColors = { up: '#FFFFFF', dn: '#E75480', bUp: '#131722', bDn: '#E75480', wUp: '#131722', wDn: '#E75480' };
export const PRESETS: Array<{ id: string; label: string; c: CandleColors }> = [
  { id: 'ref', label: 'White / Pink', c: CANDLE_REF },
  { id: 'tv', label: 'White / Blue', c: CANDLE_TV },
  { id: 'classic', label: 'Classic', c: CANDLE_DEF },
  { id: 'magenta', label: 'White / Magenta', c: two('#FFFFFF', '#FF00B8') },
  { id: 'mono', label: 'Mono', c: two('#FFFFFF', '#787B86') },
];
export const CANDLE_PALETTE = ['#089981', '#F23645', '#FFFFFF', '#000000', '#787B86', '#2962FF', '#FF00B8', '#FF9800', '#00BCD4', '#9C27B0'];
export const CANDLE_FIELDS: Array<[keyof CandleColors, string]> = [
  ['up', 'Body up'], ['dn', 'Body down'], ['bUp', 'Border up'], ['bDn', 'Border down'], ['wUp', 'Wick up'], ['wDn', 'Wick down'],
];

export function cleanCandle(v: unknown): CandleColors {
  const o = { ...CANDLE_DEF };
  if (v && typeof v === 'object')
    for (const [k] of CANDLE_FIELDS) {
      const c = (v as CandleColors)[k];
      if (typeof c === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c)) o[k] = c.toUpperCase();
    }
  return o;
}

export const alpha = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
