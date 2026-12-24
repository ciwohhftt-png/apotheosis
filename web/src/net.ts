import { sleep } from './util';

/**
 * GET JSON lewat jalur /x/<exchange>/... milik sisi Android (proxy native, tanpa masalah CORS).
 * Di browser uji, jalur yang sama dilayani server tiruan.
 * Timeout 15 dtk, hormati Retry-After, backoff+jitter, 4xx deterministik tidak di-retry
 * (menghindari ban IP karena menghantam rate-limit).
 */
export async function getJSON(path: string, tries = 2): Promise<any> {
  let err: any;
  for (let i = 0; i < tries; i++) {
    try {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 15000);
      let r: Response;
      try {
        r = await fetch(path, { cache: 'no-store', signal: ctl.signal });
      } finally {
        clearTimeout(to);
      }
      const text = await r.text();
      if (!r.ok) {
        const e: any = new Error(`HTTP ${r.status} ${text.slice(0, 360)}`);
        e.status = r.status;
        const ra = Number(r.headers.get('retry-after'));
        if (isFinite(ra) && ra > 0) e.retryAfterMs = Math.min(ra * 1000, 30000);
        throw e;
      }
      return JSON.parse(text);
    } catch (e: any) {
      err = e;
      const st = e && e.status;
      if (st && st >= 400 && st < 500 && st !== 429 && st !== 418) break;
      if (i < tries - 1) await sleep((e && e.retryAfterMs) || 500 * Math.pow(2, i) + Math.random() * 250);
    }
  }
  throw err;
}
