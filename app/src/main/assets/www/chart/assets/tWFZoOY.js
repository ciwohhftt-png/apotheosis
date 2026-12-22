const s=`// Trading Sessions (sessions). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_sessions.
import { indicator, bgcolor, bool, choice, color, int, line, obj, on, rgb, rgba, text, LBL_UPPER_LEFT, LS_DASHED, LS_DOTTED, LS_SOLID } from '../../sdk';
import { asI64, fmax, fmin, irem, iremEuclid, powi, roundAway } from '../../num';
import * as ta from '../../ta';
import type { Bars } from '../../types';
import { civilFromDays, DAY, daysFromCivil, MINUTE, priceDecimals, trim } from '../../util';
import { priceText } from './_lib';
import { SESSIONS, sessionTime, type SessionDef } from '../../../../../shared/sessions';

// The default sessions are the market board's (shared/sessions.ts): one table, one name each.
const [ONE, TWO, THREE] = SESSIONS as readonly [SessionDef, SessionDef, SessionDef];
/** The session times in 15-minute steps ("00:00" to "23:45"), for the fourth session's selects. */
const TIMES = Array.from({ length: 96 }, (_, k) => sessionTime(k / 4));

// DST rules: none; US (second Sunday of March to the first Sunday of November, 02:00 local);
// EU (last Sunday of March to the last Sunday of October, 01:00 UTC); AU (first Sunday of
// October to the first Sunday of April, 02:00 standard); NZ (last Sunday of September to the
// first Sunday of April, 02:00 standard).
const NO_DST = 0;
const US = 1;
const EU = 2;
const AU = 3;
const NZ = 4;

/** ZONES: IANA zones Apotheosis knows: standard offset in minutes and DST rule. */
const ZONES = [
  { id: 'UTC', std: 0, dst: NO_DST },
  { id: 'Etc/UTC', std: 0, dst: NO_DST },
  { id: 'GMT', std: 0, dst: NO_DST },
  { id: 'Europe/London', std: 0, dst: EU },
  { id: 'Europe/Dublin', std: 0, dst: EU },
  { id: 'Europe/Lisbon', std: 0, dst: EU },
  { id: 'Atlantic/Reykjavik', std: 0, dst: NO_DST },
  { id: 'Europe/Paris', std: 60, dst: EU },
  { id: 'Europe/Berlin', std: 60, dst: EU },
  { id: 'Europe/Madrid', std: 60, dst: EU },
  { id: 'Europe/Rome', std: 60, dst: EU },
  { id: 'Europe/Amsterdam', std: 60, dst: EU },
  { id: 'Europe/Brussels', std: 60, dst: EU },
  { id: 'Europe/Zurich', std: 60, dst: EU },
  { id: 'Europe/Vienna', std: 60, dst: EU },
  { id: 'Europe/Stockholm', std: 60, dst: EU },
  { id: 'Europe/Oslo', std: 60, dst: EU },
  { id: 'Europe/Copenhagen', std: 60, dst: EU },
  { id: 'Europe/Warsaw', std: 60, dst: EU },
  { id: 'Europe/Prague', std: 60, dst: EU },
  { id: 'Europe/Budapest', std: 60, dst: EU },
  { id: 'Europe/Luxembourg', std: 60, dst: EU },
  { id: 'Europe/Belgrade', std: 60, dst: EU },
  { id: 'Africa/Lagos', std: 60, dst: NO_DST },
  { id: 'Europe/Athens', std: 120, dst: EU },
  { id: 'Europe/Helsinki', std: 120, dst: EU },
  { id: 'Europe/Kiev', std: 120, dst: EU },
  { id: 'Europe/Kyiv', std: 120, dst: EU },
  { id: 'Europe/Riga', std: 120, dst: EU },
  { id: 'Europe/Tallinn', std: 120, dst: EU },
  { id: 'Europe/Vilnius', std: 120, dst: EU },
  { id: 'Europe/Bucharest', std: 120, dst: EU },
  { id: 'Europe/Sofia', std: 120, dst: EU },
  { id: 'Asia/Nicosia', std: 120, dst: EU },
  { id: 'Africa/Johannesburg', std: 120, dst: NO_DST },
  { id: 'Europe/Moscow', std: 180, dst: NO_DST },
  { id: 'Europe/Istanbul', std: 180, dst: NO_DST },
  { id: 'Asia/Riyadh', std: 180, dst: NO_DST },
  { id: 'Asia/Qatar', std: 180, dst: NO_DST },
  { id: 'Asia/Bahrain', std: 180, dst: NO_DST },
  { id: 'Africa/Nairobi', std: 180, dst: NO_DST },
  { id: 'Asia/Tehran', std: 210, dst: NO_DST },
  { id: 'Asia/Dubai', std: 240, dst: NO_DST },
  { id: 'Asia/Muscat', std: 240, dst: NO_DST },
  { id: 'Asia/Karachi', std: 300, dst: NO_DST },
  { id: 'Asia/Tashkent', std: 300, dst: NO_DST },
  { id: 'Asia/Kolkata', std: 330, dst: NO_DST },
  { id: 'Asia/Calcutta', std: 330, dst: NO_DST },
  { id: 'Asia/Colombo', std: 330, dst: NO_DST },
  { id: 'Asia/Kathmandu', std: 345, dst: NO_DST },
  { id: 'Asia/Dhaka', std: 360, dst: NO_DST },
  { id: 'Asia/Almaty', std: 300, dst: NO_DST },
  { id: 'Asia/Yangon', std: 390, dst: NO_DST },
  { id: 'Asia/Bangkok', std: 420, dst: NO_DST },
  { id: 'Asia/Jakarta', std: 420, dst: NO_DST },
  { id: 'Asia/Ho_Chi_Minh', std: 420, dst: NO_DST },
  { id: 'Asia/Shanghai', std: 480, dst: NO_DST },
  { id: 'Asia/Chongqing', std: 480, dst: NO_DST },
  { id: 'Asia/Hong_Kong', std: 480, dst: NO_DST },
  { id: 'Asia/Taipei', std: 480, dst: NO_DST },
  { id: 'Asia/Singapore', std: 480, dst: NO_DST },
  { id: 'Asia/Kuala_Lumpur', std: 480, dst: NO_DST },
  { id: 'Asia/Manila', std: 480, dst: NO_DST },
  { id: 'Australia/Perth', std: 480, dst: NO_DST },
  { id: 'Asia/Tokyo', std: 540, dst: NO_DST },
  { id: 'Asia/Seoul', std: 540, dst: NO_DST },
  { id: 'Australia/Adelaide', std: 570, dst: AU },
  { id: 'Australia/Darwin', std: 570, dst: NO_DST },
  { id: 'Australia/Brisbane', std: 600, dst: NO_DST },
  { id: 'Australia/Sydney', std: 600, dst: AU },
  { id: 'Australia/Melbourne', std: 600, dst: AU },
  { id: 'Australia/Canberra', std: 600, dst: AU },
  { id: 'Australia/Hobart', std: 600, dst: AU },
  { id: 'Pacific/Auckland', std: 720, dst: NZ },
  { id: 'Pacific/Chatham', std: 765, dst: NZ },
  { id: 'Pacific/Fakaofo', std: 780, dst: NO_DST },
  { id: 'Pacific/Honolulu', std: -600, dst: NO_DST },
  { id: 'America/Anchorage', std: -540, dst: US },
  { id: 'America/Los_Angeles', std: -480, dst: US },
  { id: 'America/Vancouver', std: -480, dst: US },
  { id: 'America/Phoenix', std: -420, dst: NO_DST },
  { id: 'America/Denver', std: -420, dst: US },
  { id: 'America/Chicago', std: -360, dst: US },
  { id: 'America/Mexico_City', std: -360, dst: NO_DST },
  { id: 'America/El_Salvador', std: -360, dst: NO_DST },
  { id: 'America/New_York', std: -300, dst: US },
  { id: 'America/Toronto', std: -300, dst: US },
  { id: 'America/Bogota', std: -300, dst: NO_DST },
  { id: 'America/Lima', std: -300, dst: NO_DST },
  { id: 'America/Panama', std: -300, dst: NO_DST },
  { id: 'America/Caracas', std: -240, dst: NO_DST },
  { id: 'America/Halifax', std: -240, dst: US },
  { id: 'America/Santiago', std: -240, dst: NO_DST },
  { id: 'America/Sao_Paulo', std: -180, dst: NO_DST },
  { id: 'America/Argentina/Buenos_Aires', std: -180, dst: NO_DST },
];

// ASCII-only case changes (Rust's to_ascii_uppercase / to_ascii_lowercase).
const asciiUpper = (s: string) => s.replace(/[a-z]+/g, (w) => w.toUpperCase());
const asciiLower = (s: string) => s.replace(/[A-Z]+/g, (w) => w.toLowerCase());

/** parse_tz: a zone's standard offset (minutes) and DST rule from its text ("" is UTC),
 * null when the text is not a known zone. */
function parseTz(text: string) {
  const tz = trim(text);
  if (tz === '') return { std: 0, dst: NO_DST };
  const up = asciiUpper(tz);
  for (const p of ['GMT', 'UTC']) {
    if (!up.startsWith(p)) continue;
    const rest = up.slice(p.length);
    if (rest === '') return { std: 0, dst: NO_DST };
    const sign = rest[0] === '+' ? 1 : rest[0] === '-' ? -1 : 0;
    if (sign === 0) return null;
    const digits = rest.slice(1).replaceAll(':', '');
    if (digits === '' || !/^[0-9]+$/.test(digits) || digits.length > 4) return null;
    const h = Number(digits.length <= 2 ? digits : digits.slice(0, -2));
    const m = digits.length <= 2 ? 0 : Number(digits.slice(-2));
    return { std: sign * (h * 60 + m) + 0, dst: NO_DST };
  }
  const z = ZONES.find((z) => asciiLower(z.id) === asciiLower(tz));
  return z ? { std: z.std, dst: z.dst } : null;
}

/** sunday: day (since 1970-01-01) of the n-th Sunday of a month (n = 0: the last one). */
function sunday(y: number, m: number, n: number): number {
  if (n === 0) {
    const last = (m === 12 ? daysFromCivil(y + 1, 1, 1) : daysFromCivil(y, m + 1, 1)) - 1;
    return last - iremEuclid(last + 4, 7);
  }
  const first = daysFromCivil(y, m, 1);
  return first + irem(7 - iremEuclid(first + 4, 7), 7) + 7 * (n - 1);
}

/** Zone (the Rust struct): a resolved zone's standard offset (minutes) and DST rule, with the
 * DST window of the last year asked for (from, to; southern rules: DST outside [to, from))
 * and the day number that year was worked out for. */
interface Zone { std: number; dst: number; day: number; year: number; from: number; to: number }
const zone = (std: number, dst: number): Zone => ({ std, dst, day: NaN, year: -Infinity, from: 0, to: 0 });

/** Zone::offset: the zone's UTC offset in minutes at a UTC time (ms). It runs on every bar:
 * the year (civilFromDays allocates) is only worked out when the day number changes, which
 * gives the same years, so the same windows. */
function zoneOffset(z: Zone, t: number): number {
  if (z.dst === NO_DST) return z.std;
  const dn = Math.floor(t / DAY);
  // NaN never equals: a NaN time works its year out again, as before.
  if (dn !== z.day) {
    z.day = dn;
    const y = civilFromDays(asI64(dn))[0];
    if (y !== z.year) {
      const std = z.std;
      z.year = y;
      if (z.dst === US) {
        z.from = sunday(y, 3, 2) * DAY + (120 - std) * MINUTE;
        z.to = sunday(y, 11, 1) * DAY + (120 - std - 60) * MINUTE;
      } else if (z.dst === EU) {
        z.from = sunday(y, 3, 0) * DAY + 60 * MINUTE;
        z.to = sunday(y, 10, 0) * DAY + 60 * MINUTE;
      } else if (z.dst === AU) {
        z.from = sunday(y, 10, 1) * DAY + (120 - std) * MINUTE;
        z.to = sunday(y, 4, 1) * DAY + (120 - std) * MINUTE;
      } else {
        z.from = sunday(y, 9, 0) * DAY + (120 - std) * MINUTE;
        z.to = sunday(y, 4, 1) * DAY + (120 - std) * MINUTE;
      }
    }
  }
  const on = z.dst === US || z.dst === EU ? t >= z.from && t < z.to : t >= z.from || t < z.to;
  return z.std + (on ? 60 : 0);
}

/** The session instance of each bar (its local day), NaN outside the session: \`start\` and
 * \`end\` in minutes of the zone's day (equal: all day; end first: overnight). */
function sessionKeys(t: ArrayLike<number>, z: Zone, start: number, end: number): Float64Array {
  const n = t.length;
  const key = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const off = zoneOffset(z, t[i]!);
    const local = t[i]! / MINUTE + off;
    const day = asI64(Math.floor(local / 1440.0));
    const m = asI64(roundAway(local - day * 1440.0));
    if (start === end) key[i] = day;
    else if (start < end) key[i] = m >= start && m < end ? day : NaN;
    else if (m >= start) key[i] = day;
    else key[i] = m < end ? day - 1 : NaN;
  }
  return key;
}

/** A session instance: its first and last bar, highest high, lowest low and mean close. */
interface Instance { first: number; last: number; hi: number; lo: number; mean: number }

/** The session instances: the runs of bars with the same key (NaN: outside the session). The
 * hot loops live in small functions (sessionKeys, this one) so they get compiled early. */
function instances(d: Bars, key: Float64Array): Instance[] {
  const n = key.length;
  const out: Instance[] = [];
  let i = 0;
  while (i < n) {
    const k = key[i]!;
    if (Number.isNaN(k)) {
      i += 1;
      continue;
    }
    let j = i;
    while (j + 1 < n && key[j + 1] === k) j += 1;
    let hi = -Infinity;
    let lo = Infinity;
    let sum = 0;
    for (let q = i; q <= j; q++) {
      hi = fmax(hi, d.h[q]!);
      lo = fmin(lo, d.l[q]!);
      sum += d.c[q]!;
    }
    out.push({ first: i, last: j, hi, lo, mean: sum / (j - i + 1) });
    i = j + 1;
  }
  return out;
}

export default indicator({
  id: 'sessions', name: 'Trading Sessions', overlay: true, calculation: false,
  inputs: {
    showNames: bool('Show session names', true),
    showLines: bool('Lines at session open and close', true),
    showRange: bool('Tick range of each session', true),
    showAvg: bool('Average price of each session', true),
    show1: bool('Show session', true, { group: 'First Session' }),
    name1: text('Displayed name', ONE.name, { group: 'First Session' }),
    start1: choice('Session time', ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], sessionTime(ONE.from), { legend: false, group: 'First Session', inline: 'time1' }),
    end1: choice('—', ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], sessionTime(ONE.to), { legend: false, group: 'First Session', inline: 'time1' }),
    tz1: text('Session timezone', ONE.tz, { group: 'First Session', tip: 'GMT or UTC offsets ("GMT-5", "UTC+0530") or IANA names ("America/New_York"). Empty: UTC, the time zone of the exchanges Apotheosis shows.' }),
    color1: color('Session color', rgba(0x2962ff, 15), { group: 'First Session' }),
    show2: bool('Show session', true, { group: 'Second session' }),
    name2: text('Displayed name', TWO.name, { group: 'Second session' }),
    start2: choice('Session time', ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], sessionTime(TWO.from), { legend: false, group: 'Second session', inline: 'time2' }),
    end2: choice('—', ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], sessionTime(TWO.to), { legend: false, group: 'Second session', inline: 'time2' }),
    tz2: text('Session timezone', TWO.tz, { group: 'Second session', tip: 'GMT or UTC offsets ("GMT-5", "UTC+0530") or IANA names ("America/New_York"). Empty: UTC, the time zone of the exchanges Apotheosis shows.' }),
    color2: color('Session color', rgba(0xff9800, 15), { group: 'Second session' }),
    show3: bool('Show session', true, { group: 'Third session' }),
    name3: text('Displayed name', THREE.name, { group: 'Third session' }),
    start3: choice('Session time', ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], sessionTime(THREE.from), { legend: false, group: 'Third session', inline: 'time3' }),
    end3: choice('—', ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], sessionTime(THREE.to), { legend: false, group: 'Third session', inline: 'time3' }),
    tz3: text('Session timezone', THREE.tz, { group: 'Third session', tip: 'GMT or UTC offsets ("GMT-5", "UTC+0530") or IANA names ("America/New_York"). Empty: UTC, the time zone of the exchanges Apotheosis shows.' }),
    color3: color('Session color', rgba(0x089981, 15), { group: 'Third session' }),
    // Added 12 Dec 2026, after every older input so saved charts keep their indexes; off by default.
    show4: bool('Show session', false, { group: 'Fourth session' }),
    name4: text('Displayed name', 'Sydney', { group: 'Fourth session' }),
    start4: choice('Session time', TIMES, '07:00', { legend: false, group: 'Fourth session', inline: 'time4' }),
    end4: choice('—', TIMES, '16:00', { legend: false, group: 'Fourth session', inline: 'time4' }),
    tz4: text('Session timezone', 'Australia/Sydney', { group: 'Fourth session', tip: 'GMT or UTC offsets ("GMT-5", "UTC+0530") or IANA names ("America/New_York"). Empty: UTC, the time zone of the exchanges Apotheosis shows.' }),
    color4: color('Session color', rgba(0x00bcd4, 15), { group: 'Fourth session' }),
    showOr: bool('Opening range lines', false, { group: 'Opening range' }),
    orMinutes: int('Opening range minutes', 30, { min: 1, max: 1440, legend: false, group: 'Opening range' }),
    showTint: bool('Tint new session highs and lows', false, { group: 'New highs and lows' }),
    tintHigh: color('New high', rgba(0x089981, 10), { group: 'New highs and lows' }),
    tintLow: color('New low', rgba(0xf23645, 10), { group: 'New highs and lows' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
    // 0/1 events for alerts only: never drawn, no chip, nothing in the legend.
    opens: line('Session opens', rgb(0x2962ff), { pane: false, legend: false, event: true }),
    closes: line('Session closes', rgb(0xff6d00), { pane: false, legend: false, event: true }),
    tint: bgcolor('New session high or low', [rgba(0x089981, 10), rgba(0xf23645, 10)], { colorNames: ['New high', 'New low'], legend: false, chip: false, colorInputs: ['tintHigh', 'tintLow'], when: on('showTint') }),
  },
  objects: {
    boxes: obj('Boxes', 'boxes'),
    labels: obj('Pane labels', 'labels'),
    fills: obj('Line fills', 'fills'),
    lines: obj('Lines', 'lines'),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_sessions.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set(0, ta.nan(n));
    c.set(1, new Float64Array(n));
    c.set(2, new Float64Array(n));
    c.set(3, ta.nan(n));
    if (n === 0 || c.tf <= 0 || c.tf >= DAY) return;
    const orOn = c.b(28);
    const orLen = c.i(29) * MINUTE;
    const tint = c.b(30);
    const opens = new Float64Array(n);
    const closes = new Float64Array(n);
    const bg = ta.nan(n);
    const states = new Uint8Array(n);
    const dec = priceDecimals(d);
    const tick = powi(10, -dec);
    const price = (v: number) => priceText(v, dec);
    const names = c.b('showNames');
    const lines = c.b('showLines');
    const range = c.b('showRange');
    const avg = c.b('showAvg');
    // Per session: (box, fill, line, label) records, drawn group by group.
    const boxes = [];
    const fills = [];
    const segs = [];
    const labels = [];
    for (let s = 0; s < 4; s++) {
      const at = s < 3 ? 4 + s * 6 : 22;
      if (!c.b(at)) continue;
      const name = c.text(at + 1);
      const start = c.e(at + 2) * 15;
      const end = c.e(at + 3) * 15;
      const tz = parseTz(c.text(at + 4)) ?? { std: 0, dst: NO_DST };
      const col = c.color(at + 5);
      const lineC = (col | 0xff) >>> 0;
      const key = sessionKeys(d.t, zone(tz.std, tz.dst), start, end);
      for (const { first: i, last: j, hi, lo, mean } of instances(d, key)) {
        const op = d.o[i]!;
        const cl = d.c[j]!;
        boxes.push({ left: i, top: hi, right: j, bottom: lo, bg: col });
        if (lines) {
          fills.push({ left: i, top: fmax(op, cl), right: j, bottom: fmin(op, cl), bg: col });
          for (const p of [op, cl]) segs.push({ bar1: i, price1: p, bar2: j, price2: p, color: lineC, width: 1, style: LS_DASHED });
        }
        if (avg) segs.push({ bar1: i, price1: mean, bar2: j, price2: mean, color: lineC, width: 1, style: LS_DOTTED });
        if (orOn) {
          const until = d.t[i]! + orLen;
          let w = i;
          let oh = d.h[i]!;
          let ol = d.l[i]!;
          while (w < j && d.t[w + 1]! < until) {
            w += 1;
            oh = fmax(oh, d.h[w]!);
            ol = fmin(ol, d.l[w]!);
          }
          for (const p of [oh, ol]) segs.push({ bar1: w, price1: p, bar2: j, price2: p, color: lineC, width: 1, style: LS_SOLID });
        }
        opens[i] = 1;
        if (j + 1 < n) closes[j + 1] = 1;
        if (tint) {
          let rh = d.h[i]!;
          let rl = d.l[i]!;
          for (let q = i + 1; q <= j; q++) {
            if (d.h[q]! > rh) {
              bg[q] = 1;
              states[q] = 0;
            } else if (d.l[q]! < rl) {
              bg[q] = 1;
              states[q] = 1;
            }
            rh = fmax(rh, d.h[q]!);
            rl = fmin(rl, d.l[q]!);
          }
        }
        const text = [];
        // A count of ticks: a whole number, never with the prices' decimals.
        if (range) text.push('Range: ' + priceText(roundAway((hi - lo) / tick), 0));
        if (avg) text.push('Avg: ' + price(mean));
        if (names && name !== '') text.push(name);
        if (text.length > 0) labels.push({ bar: i, price: lo, style: LBL_UPPER_LEFT, color: 0, text_color: lineC, text: text.join('\\n') });
      }
    }
    c.draw.group(0);
    for (const b of boxes) c.draw.boxed(b);
    c.draw.group(2);
    for (const b of fills) c.draw.boxed(b);
    c.draw.group(3);
    for (const l of segs) c.draw.line(l);
    c.draw.group(1);
    for (const l of labels) c.draw.label(l);
    c.set(1, opens);
    c.set(2, closes);
    c.set(3, bg);
    c.colors(3, states);
  },
});
`;export{s as default};
