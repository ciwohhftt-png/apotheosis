import { EXCHANGES } from './exchanges';
import { cacheGet, cacheSet } from './store';
import { keyOf, parseKey } from './types';
import type { ExId, Market, MType, Ticker } from './types';

const CK = 'apo.markets.v1';
const FRESH_MS = 6 * 3600e3;
const POPULAR = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'TON', 'AVAX', 'LINK', 'SUI', 'PEPE'];

/** Daftar simbol Bybit + Bitget + Binance (spot dan perpetual), di-cache 6 jam. Cache lama tanpa Binance tetap dipakai bila jaringan gagal. */
export class Markets {
  list: Market[] = [];
  byKey = new Map<string, Market>();

  private set(list: Market[]): void {
    this.list = list;
    this.byKey = new Map(list.map(m => [keyOf(m), m]));
  }

  /** true bila daftar tersedia (dari cache atau jaringan). */
  async load(onFail: (ex: ExId, e: unknown) => void): Promise<boolean> {
    // D-07: cache korup (entri null/bentuk rusak) tidak boleh mematikan
    // load() -- saring entri yang bentuknya sah, sisanya abaikan dan
    // ambil dari jaringan. Cache yang seluruhnya rusak = tidak ada cache.
    const raw = cacheGet<{ t: unknown; list: unknown }>(CK);
    const EXS: ExId[] = ['bybit', 'bitget', 'binance', 'okx'];
    const cleanList = (Array.isArray(raw?.list) ? raw.list : []).filter((m): m is Market => {
      const x = m as Partial<Market> | null;
      return !!x && EXS.includes(x.ex as ExId) && (x.type === 'spot' || x.type === 'perp') &&
        typeof x.id === 'string' && !!x.id && typeof x.base === 'string' && typeof x.quote === 'string' &&
        typeof x.tick === 'number' && isFinite(x.tick) && x.tick > 0;
    });
    const cached = cleanList.length ? { t: typeof raw?.t === 'number' && isFinite(raw.t) ? raw.t : 0, list: cleanList } : null;
    const hasCache = !!cached;
    if (hasCache) this.set(cached!.list);
    if (hasCache && Date.now() - cached!.t < FRESH_MS) return true;

    const exs: ExId[] = ['bybit', 'bitget', 'binance', 'okx'];
    const res = await Promise.allSettled(exs.map(e => EXCHANGES[e].markets()));
    const out: Market[] = [];
    res.forEach((r, i) => {
      if (r.status === 'fulfilled') out.push(...r.value);
      else {
        onFail(exs[i], r.reason);
        if (hasCache) out.push(...cached!.list.filter(m => m.ex === exs[i]));
      }
    });
    if (!out.length) return hasCache;
    this.set(out);
    // Timestamp segar hanya bila SEMUA bursa sukses; kalau ada yang gagal, cache dianggap basi
    // supaya dicoba lagi pada muat berikutnya (bukan mengunci bursa yang hilang selama 6 jam).
    const allOk = res.every(r => r.status === 'fulfilled');
    cacheSet(CK, { t: allOk ? Date.now() : 0, list: out });
    return true;
  }

  search(q: string, f: { ex?: ExId; type?: MType; quote?: string }, limit = 80): Market[] {
    const s = q.toUpperCase().replace(/[\s/\-_.]/g, '');
    const pool = this.list.filter(m => (!f.ex || m.ex === f.ex) && (!f.type || m.type === f.type) && (!f.quote || m.quote === f.quote));
    const quoteRank = (m: Market) => (m.quote === 'USDT' ? 0 : m.quote === 'USDC' ? 1 : 2);
    const scored: Array<[number, Market]> = [];
    for (const m of pool) {
      let sc = -1;
      if (!s) {
        const p = POPULAR.indexOf(m.base);
        sc = p >= 0 ? p : 100;
      } else if (m.id === s) sc = 0;
      else if (m.base === s) sc = 1;
      else if (m.id.startsWith(s)) sc = 2;
      else if (m.base.startsWith(s)) sc = 3;
      else if (m.id.includes(s)) sc = 4;
      if (sc < 0) continue;
      scored.push([sc * 10 + quoteRank(m) * 2 + (m.type === 'perp' ? 0 : 1), m]);
    }
    scored.sort((a, b) => a[0] - b[0] || a[1].id.length - b[1].id.length || (a[1].id < b[1].id ? -1 : 1));
    return scored.slice(0, limit).map(x => x[1]);
  }
}

export const catOf = (m: { ex: ExId; type: MType }): string => `${m.ex}:${m.type}`;

/** Harga 24 jam semua simbol per kategori (dipakai watchlist dan header). */
export class TickerStore {
  map = new Map<string, Ticker>();
  /** Waktu refresh sukses terakhir per kategori; dipakai menandai harga basi. */
  updatedAt = new Map<string, number>();
  /** Waktu refresh gagal terakhir per kategori; > updatedAt = harga tampil adalah sisa lama. */
  failedAt = new Map<string, number>();
  stale(cats: Iterable<string>, maxMs = 60000): boolean {
    const now = Date.now();
    for (const c of cats) if (now - (this.updatedAt.get(c) || 0) > maxMs) return true;
    return false;
  }

  async refresh(cats: Iterable<string>): Promise<void> {
    const uniq = [...new Set(cats)];
    await Promise.allSettled(
      uniq.map(async c => {
        const [ex, type] = c.split(':') as [ExId, MType];
        try {
          const m = await EXCHANGES[ex].tickers(type);
          // D-03: ganti isi kategori secara atomik. Simbol yang hilang dari
          // respons sukses (delisting/halt) dibuang, jadi harga bekunya
          // tidak tampil seolah live. Refresh GAGAL tidak menyentuh map:
          // harga lama tetap ada tapi ditandai basi lewat failedAt.
          for (const k of [...this.map.keys()]) {
            const pk = parseKey(k);
            if (pk && pk.ex === ex && pk.type === type) this.map.delete(k);
          }
          for (const [id, t] of m) if (t.last > 0) this.map.set(keyOf({ ex, type, id }), t);
          this.updatedAt.set(c, Date.now());
          this.failedAt.delete(c);
        } catch {
          this.failedAt.set(c, Date.now());
        }
      }),
    );
  }
}
