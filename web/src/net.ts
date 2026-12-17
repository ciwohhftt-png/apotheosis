import { sleep } from './util';

/**
 * GET JSON lewat jalur /x/<exchange>/... milik sisi Android (proxy native, tanpa masalah CORS).
 * Di browser uji, jalur yang sama dilayani server tiruan.
 */
export async function getJSON(path: string, tries = 2): Promise<any> {
  let err: any;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(path, { cache: 'no-store' });
      const text = await r.text();
      if (!r.ok) throw new Error(`HTTP ${r.status} ${text.slice(0, 160)}`);
      return JSON.parse(text);
    } catch (e) {
      err = e;
      if (i < tries - 1) await sleep(500 * (i + 1));
    }
  }
  throw err;
}
