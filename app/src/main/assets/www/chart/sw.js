// Apotheosis Service Worker. Hashed assets cache-first; the app's page opens on the copy kept
// from the last visit when that copy's build is in the cache (the network's copy replaces it
// for the next visit), other navigations network-first with cache fallback so the app opens
// offline. Push: server alerts (PLAN P31, architecture/SERVER-ALERTS.md §5) arrive here while
// Apotheosis is closed and show as system notifications.
const CACHE = 'apotheosis-chart-v6'; // bump when the icons or the manifest change
// The alerts client keeps the feed URL and device key here (ui/alerts/remote.ts),
// so a renewed push subscription reaches the server without a page open.
const CFG = 'pravex-alerts';
const CFG_KEY = '/__pravex-alerts.json';

// The installed app's manifest and home-screen icons (archive/UI/capture/mobile/MOBILE.md
// §4.3): fetched once, served cache-first so an offline start keeps its icon.
// The app's base path, where this file sits: '/' locally, '/chart/' on pravex.app (scripts/pages.ts).
const BASE = new URL('./', location.href).pathname;
const STATIC = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/chart-mark.svg', 'icons/tide.svg', 'icons/favicon-32.png', 'icons/favicon.ico', 'icons/favicon-192.png'].map((f) => BASE + f);
const isStatic = (p) => p === `${BASE}manifest.webmanifest` || p.startsWith(`${BASE}icons/`);
/** How long a page waits on the network before its kept copy opens (the fetch handler below). */
const NAV_WAIT_MS = 3000;

// ---------- the app's page from the last visit ----------
// Ledger, 15 to 20 Nov 2026: 70% of chart loads were by returning visitors, and each one waited
// on the network for this page (443 ms at the median, 856 at p75, 1.8 s at p90) before anything
// could start, while every file the page then runs already came from this cache. So the app's
// page (/chart/ and a layout link /chart/<10-letter id>/, the same page: scripts/pages.ts) opens on
// the copy the last visit brought, and the network's copy replaces it for the next visit. Only a
// copy whose build is at hand: at most SHELL_MS old, and its entry script in this cache (a page
// ran it here), so it never starts on files that are missing. That build's other files stay on
// the server for the two deploys after it (scripts/pages.ts carryAssets), and a page on a replaced
// build loads again by itself at a free moment (ui/stale.ts keepFresh). A reload, and every
// other way a page loads again to recover (ui/stale.ts, heal.ts), asks the network first.
const SHELL_KEY = BASE;
const SHELL_MS = 3 * 86_400_000;
/** The network's copy is asked for after the page has had its first data (the same line carries both). */
const SHELL_REFRESH_MS = 5000;
const SHELL_ENTRY = 'x-pravex-entry';
const SHELL_AT = 'x-pravex-kept';
/** The kept page came by its 5 s refresh, with its files, and this cache was cleaned for its build. */
const SHELL_PRUNED = 'x-pravex-pruned';
const LAYOUT = new RegExp('^' + BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[A-Za-z0-9]{10}/?$');
const isShell = (p) => p === BASE || LAYOUT.test(p);
/** The entry script a page starts (its module script), as an address in this cache. */
function entryOf(html) {
  const tag = /<script\b[^>]*\btype="module"[^>]*>/.exec(html);
  const src = tag && /\bsrc="([^"]+)"/.exec(tag[0]);
  return src ? new URL(src[1], location.href).href : null;
}

/** The list in one of the page's <meta name="pvx-..."> (build/formfactor.ts). */
const listOf = (html, name) => (new RegExp(`name="pvx-${name}"[^>]*?content="([^"]*)"`).exec(html) || [])[1] || '';
const full = (f) => new URL(f, location.href).href;

/** The files a page starts with before its first candle, by its own lists: the shell of this device (pvx-ff has the
 * computer's and the phone's; the one whose files of the page before are here), the chart worker, its market code
 * and its engine (pvx-pre), and its entry script last, the one keptShell asks for. */
async function startFiles(c, html, entry) {
  const was = await c.match(SHELL_KEY);
  const had = was ? listOf(await was.text(), 'ff').split(';') : [];
  const out = [];
  for (const g of listOf(html, 'ff').split(';')) {
    const same = had.find((x) => x[0] === g[0]);
    if (same && await c.match(full(same.slice(2).split(',')[0]))) out.push(...g.slice(2).split(','));
  }
  return [...out, ...listOf(html, 'pre').split(','), entry].filter(Boolean).map(full);
}

/** Every file of `list` is in the cache: a missing one comes from the network, one at a time. False when one did not come. */
async function bring(c, list) {
  for (const u of list) {
    if (await c.match(u)) continue;
    const res = await fetch(u);
    if (!res.ok) return false;
    await c.put(u, res);
  }
  return true;
}

/** How many files of other builds stay here, the newest. */
const KEEP_FILES = 300;
/** The files of builds long replaced go: all but what the page's build names (its own lists, and the lists its entry and
 * its worker have of every file they load later) and the newest KEEP_FILES others. Nothing was ever taken out, some
 * 160 files a build, and Safari reads them all as it opens this cache: the kept page took 0.4 s to open with three
 * builds here and 1.2 s with eight (Ledger, 21 to 30 Nov 2026, iPhones). */
async function prune(c, html, entry) {
  let named = html;
  const read = async (u) => { const res = await c.match(u); if (res) named += await res.text(); };
  for (const u of [entry, ...listOf(html, 'pre').split(',').filter((f) => /\.js$/.test(f)).map(full)]) await read(u);
  // The engines' own glue names their wasm (the full one 220 KB, the rest more).
  for (const f of new Set(named.match(/pravex_[\w-]+\.js/g))) await read(full(`${BASE}assets/${f}`));
  const here = new Set(named.match(/[\w.-]+\.(?:js|css|wasm|json|woff2|svg|png|webp)/g));
  const old = (await c.keys()).map((r) => r.url).filter((u) => u.includes(`${BASE}assets/`) && !here.has(u.split('/').pop()));
  for (const u of old.slice(0, Math.max(0, old.length - KEEP_FILES))) await c.delete(u);
}

/** The network's copy of the app's page, kept for the next visit with its build and the time. `whole`: only once the
 * files it starts with are here too, and until then the copy before it stays. After a ship the new build's page used
 * to take the place of one that could open, so the next visit waited for the network and for every file of the new
 * build in turn (Ledger, 28 to 30 Nov 2026: the first load of a build, 832 returning people: 1.8 s to the chart at the
 * median where a build the device had run took 1.0 s). */
async function keepShell(res, whole) {
  if (!res || !res.ok || res.redirected) return;
  const html = await res.text();
  const headers = new Headers(res.headers);
  for (const k of ['content-encoding', 'content-length', 'etag', 'last-modified', 'vary']) headers.delete(k);
  const entry = entryOf(html);
  if (entry) headers.set(SHELL_ENTRY, entry);
  headers.set(SHELL_AT, String(Date.now()));
  const c = await caches.open(CACHE);
  if (whole && !(entry && await bring(c, await startFiles(c, html, entry)))) return;
  const was = await c.match(SHELL_KEY);
  // Cleaned once a build, at the first refresh that finds it: a page the network brought (a reload) is kept without.
  const clean = whole && !!was && was.headers.get(SHELL_PRUNED) !== entry;
  const kept = was && was.headers.get(SHELL_ENTRY) === entry ? was.headers.get(SHELL_PRUNED) : null;
  if (whole || kept) headers.set(SHELL_PRUNED, whole ? entry : kept);
  await c.put(SHELL_KEY, new Response(html, { status: 200, headers }));
  if (clean) await prune(c, html, entry).catch(() => { /* they stay */ });
}

/** The kept copy of the app's page. `ready`: only one this visit may open on (its build at hand). */
async function keptShell(ready) {
  const c = await caches.open(CACHE);
  const hit = await c.match(SHELL_KEY);
  if (!hit || !ready) return hit || null;
  const entry = hit.headers.get(SHELL_ENTRY);
  const age = Date.now() - Number(hit.headers.get(SHELL_AT));
  return entry && age >= 0 && age < SHELL_MS && await c.match(entry) ? hit : null;
}

// ---------- one tab that loads the page over and over ----------
// Ledger, 17 to 22 Nov 2026: one visitor (Windows Chrome, Singapore) loaded /chart/ every 2.2 s, day
// and night, and never clicked: up to 38,000 loads a day, each one asking the server for the page,
// its data and the counts. The owner (22 Nov 2026): after 15 loads in a minute with no click, the
// loads stay in the browser. So this worker counts the app's page loads: QUIET_LOADS of them within
// QUIET_SPAN_MS, with no click on any (the page tells this worker of a click, main.ts), and for
// QUIET_HOLD_MS after that every load opens a still copy of the page: the copy kept here, without
// one script, so nothing on it asks the server for anything. All of the still copy is one link: a
// click on it loads the live page again and the count starts over, as a click on a live page does.
// A load while other Apotheosis windows are open (a person's tabs, a restored session) is not counted.
const QUIET_LOADS = 15;
const QUIET_SPAN_MS = 60_000;
const QUIET_HOLD_MS = 86_400_000;
const QUIET_KEY = '/__pravex-quiet.json';
/** The mark on the address a click on the still copy asks for: the page's own address with it. */
const AWAKE = 'pravex-awake';
/** What the still copy may do: show its own styles, fonts and pictures; run nothing, ask nothing. */
const STILL_CSP = "default-src 'self'; script-src 'none'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
/** This worker's count and hold. The hold is saved: a worker stops when idle and starts again. */
const quiet = { loads: [], until: 0 };
const quietRead = caches.open(CFG).then((c) => c.match(QUIET_KEY)).then((r) => (r ? r.json() : null)).then((q) => {
  if (q && typeof q.until === 'number') quiet.until = q.until;
}).catch(() => {});
const saveQuiet = () => caches.open(CFG).then((c) => c.put(QUIET_KEY, new Response(JSON.stringify({ until: quiet.until }))));

/** The answer to a counted load while it is held: the still copy, or, for a click on it, the way back
 * to the live page. Null: the load goes on as usual. */
async function quietAnswer(url) {
  await quietRead;
  if (url.searchParams.has(AWAKE)) {
    quiet.loads = [];
    if (quiet.until) { quiet.until = 0; await saveQuiet().catch(() => {}); }
    const back = new URL(url.href);
    back.searchParams.delete(AWAKE);
    return Response.redirect(back.href, 302);
  }
  return quiet.until > Date.now() ? stillPage(url) : null;
}

/** The app's page as the last visit kept it, with no script, no early request and one link over all of it. */
async function stillPage(url) {
  const hit = await keptShell(false).catch(() => null);
  const html = hit ? await hit.text() : '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Apotheosis</title></head><body></body></html>';
  const back = new URL(url.href);
  back.searchParams.set(AWAKE, '1');
  const link = `<a href="${back.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" aria-label="Apotheosis" style="position:fixed;inset:0;z-index:2147483647"></a>`;
  const still = html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<link\b[^>]*\brel=["']?(?:modulepreload|preload|prefetch|preconnect|dns-prefetch)\b[^>]*>/gi, '')
    .replace(/<meta\b[^>]*\bhttp-equiv\b[^>]*>/gi, '');
  const page = /<\/body\s*>/i.test(still) ? still.replace(/<\/body\s*>/i, () => `${link}</body>`) : still + link;
  return new Response(page, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': STILL_CSP } });
}

/** One more load of the app's page in one tab; at QUIET_LOADS within QUIET_SPAN_MS the hold starts.
 * Not counted while other Apotheosis windows are open (`others`, read before this load's page existed). */
async function countLoad(at, others, mine) {
  await quietRead;
  const wins = await others;
  if (!wins || wins.filter((w) => w.id !== mine).length > 1) return;
  quiet.loads = quiet.loads.filter((t) => Math.abs(at - t) < QUIET_SPAN_MS).concat(at);
  if (quiet.loads.length < QUIET_LOADS) return;
  quiet.loads = [];
  quiet.until = at + QUIET_HOLD_MS;
  await saveQuiet();
}

/** Until when the app's files come from the network, past this cache and the browser's own. */
let freshUntil = 0;

// A click on a live page (main.ts): a person is there. The count starts over and a hold ends.
// A file that did not run as it was written (ui/mend.ts, ui/stale.ts): the page is about to load again, and for
// a minute every file it asks for comes from the network. A copy cut on its way stayed here, or in the browser's own
// cache, for as long as its build was live, and each load again read that same copy (Ledger, to 30 Nov 2026: 17
// iPhones, up to 10 hours each).
self.addEventListener('message', (e) => {
  if (e.data === 'pravex:broken') freshUntil = Date.now() + 60_000;
  if (e.data !== 'pravex:click') return;
  e.waitUntil(quietRead.then(async () => {
    quiet.loads = [];
    if (quiet.until) { quiet.until = 0; await saveQuiet(); }
  }).catch(() => {}));
});

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // Best effort: a missing icon never blocks the worker.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(STATIC.map((u) => c.add(u).catch(() => {})))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== CFG) await caches.delete(k);
    await self.clients.claim();
    // Not waited for: every request of the page waits until this event is over.
    firstShell().catch(() => { /* the next visit asks the network, as before */ });
  })());
});

/** The first visit's own page and the files it started with, kept as soon as this worker runs: they came before it
 * did and lie in the browser's cache, so the second visit opens on them instead of on the network. */
async function firstShell() {
  if (await (await caches.open(CACHE)).match(SHELL_KEY)) return;
  const top = (await self.clients.matchAll({ type: 'window' })).find((w) => w.frameType === 'top-level' && isShell(new URL(w.url).pathname) && !/[?&]embed=1(&|$)/.test(w.url));
  if (top) await keepShell(await fetch(top.url, { cache: 'force-cache' }), true);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // The public site around the app (pravex.app/, its blog, /api/app/*) is not the app.
  if (!url.pathname.startsWith(BASE)) return;
  // The links service on this origin (PLAN P38): chart image pages, images and its API
  // are not the app, so they never go into the app's cache.
  if (url.pathname.startsWith('/x/') || url.pathname.startsWith('/api/')) return;

  if (url.pathname.startsWith(`${BASE}assets/`) || isStatic(url.pathname)) {
    // Content-hashed (or install files): cache-first.
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const fresh = Date.now() < freshUntil;
      const hit = fresh ? null : await c.match(e.request);
      if (hit) return hit;
      const ask = fresh ? fetch(e.request, { cache: 'reload' }) : fetch(e.request);
      // A line that drops meanwhile: the copy here, cut or not, is all there is.
      const res = await (fresh ? ask.then((r) => r.ok ? r : c.match(e.request).then((h) => h || r), (x) => c.match(e.request).then((h) => { if (h) return h; throw x; })) : ask);
      if (res.ok) {
        const put = c.put(e.request, res.clone()).catch(() => { /* cut on its way, or no room: asked for again */ });
        try { e.waitUntil(put); } catch { /* the event is over */ }
      }
      // The server no longer has this build's file: the page that asked is a replaced build.
      else if (res.status === 404 && /\.(js|css)$/.test(url.pathname)) try { e.waitUntil(renew(e.clientId, url.pathname)); } catch { /* the event is over */ }
      return res;
    })());
    return;
  }

  // Shell and everything else: network-first, fall back to cache offline. A page the network has
  // not answered in NAV_WAIT_MS opens on its kept copy too: a line can hold a request for a minute
  // without failing it (error reports, 28 Oct 2026: a returning visitor saw nothing for 50 s), and
  // the kept page runs on its kept files and this device's saved candles. What the network brings
  // after still goes into the cache for the next visit.
  // The app's page keeps one copy (keepShell, above), whatever address it was asked under.
  const nav = e.request.mode === 'navigate';
  const shell = isShell(url.pathname);
  // The chart framed in a page (ui/shell-embed.ts) opens on the kept page as well, and leaves it as it is: its own
  // answer may be framed by any site, which the app's page may not.
  const framed = url.searchParams.get('embed') === '1';
  const kept = () => (shell && nav ? keptShell(false).catch(() => null) : Promise.resolve(null)).then((hit) => hit || caches.match(e.request, { ignoreSearch: nav }));
  // One tab that loads the app's page over and over (below): the tab's own loads, never a frame's or
  // our checks'. The open windows are read now, before this load's page exists.
  const counted = shell && nav && e.request.destination === 'document' && url.searchParams.get('internal') !== '1';
  const at = Date.now();
  const others = counted ? self.clients.matchAll({ type: 'window' }).catch(() => null) : null;
  const go = (async () => {
    if (counted) {
      const still = await quietAnswer(url);
      if (still) return { res: still, after: null, held: true };
    }
    // The app's page from the last visit, when its build is at hand; the network's copy is asked
    // for once this page has had its first data, and kept for the next visit. A reload asks first,
    // and so does the load this worker starts for a page on a replaced build (renew, below).
    const hit = shell && nav && !/^(reload|no-cache|no-store)$/.test(e.request.cache || '') && !(Date.now() - renewedAt < RENEW_AGAIN) ? await keptShell(true).catch(() => null) : null;
    if (hit && framed) return { res: hit, after: null };
    if (hit) return { res: hit, after: new Promise((ok) => setTimeout(ok, SHELL_REFRESH_MS)).then(() => fetch(e.request)).then((res) => keepShell(res, true)).catch(() => {}) };
    let copy = null;
    const net = fetch(e.request).then((res) => { if (res.ok) copy = res.clone(); return res; });
    // A page that loads now brings its files itself; a look at the live page (ui/stale.ts) brings none.
    const after = net.then(async () => { if (copy && !(shell && framed)) await (shell ? keepShell(copy, !nav) : (await caches.open(CACHE)).put(e.request, copy)); }).catch(() => {});
    return { res: answer(net, kept, nav), after };
  })();
  e.respondWith(go.then((g) => g.res));
  e.waitUntil(go.then((g) => g.after, () => {}));
  if (counted) e.waitUntil(go.then((g) => (g.held ? null : countLoad(at, others, e.resultingClientId)), () => {}));
});

/** The network's answer, or the kept copy when it fails; a page also opens on its kept copy when
 * the network has not answered in NAV_WAIT_MS. */
async function answer(net, kept, nav) {
  if (nav) {
    let t;
    const late = new Promise((ok) => { t = setTimeout(ok, NAV_WAIT_MS); });
    // The network's page, null when it failed, undefined while it is still on its way.
    const first = await Promise.race([net.then((res) => res, () => null), late.then(() => undefined)]);
    clearTimeout(t);
    if (first) return first;
    const hit = first === undefined ? await kept() : null;
    if (hit) return hit;
  }
  try {
    return await net;
  } catch {
    const hit = await kept();
    if (hit) return hit;
    throw new Error('offline, not cached');
  }
}

// ---------- a page whose build is gone ----------
// PostHog, 12 Oct 2026: a phone ran the build of 6 Oct (a tab the browser brings back from its
// own copy of the page, days later) and a tab had stayed open since 9 Oct. A deploy takes the
// files of the build before it off the server, so what those pages first used after it did
// nothing: "Failed to fetch dynamically imported module", five times in 21 minutes for one
// visitor. A build since 9 Oct loads again by itself (ui/stale.ts); an older one cannot learn
// to, but the browser brings this file up to date under it. So: a script or a sheet under
// assets/ that the server answers with 404 belongs to a replaced build, and the window that
// asked for it loads again, on the build that is live. Never twice for one file, never twice
// in a minute, and only after the page had the time to do it itself.
const RENEW_KEY = '/__pravex-renewed.json';
const RENEW_WAIT = 3000;
const RENEW_AGAIN = 60000;
let renewing = false;
/** When this worker last loaded a page again: the app's page then comes from the network, not the kept copy. */
let renewedAt = 0;

async function renew(clientId, path) {
  if (renewing) return;
  renewing = true;
  try {
    const cfg = await caches.open(CFG);
    const hit = await cfg.match(RENEW_KEY);
    const seen = (hit && await hit.json().catch(() => null)) || {};
    if (seen[path] || Object.values(seen).some((t) => Date.now() - t < RENEW_AGAIN)) return;
    await new Promise((r) => setTimeout(r, RENEW_WAIT));
    // Gone: the page loaded again by itself (its client is a new one).
    const who = clientId && await self.clients.get(clientId);
    if (!who) return;
    // The chart worker asked: its page is the one window there is (with two, which is not known).
    const wins = who.type === 'window' ? [who] : await self.clients.matchAll({ type: 'window' });
    if (wins.length !== 1) return;
    const kept = Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 19);
    await cfg.put(RENEW_KEY, new Response(JSON.stringify(Object.fromEntries([[path, Date.now()], ...kept]))));
    renewedAt = Date.now();
    await wins[0].navigate(wins[0].url);
  } catch { /* the page stays as it is */ } finally { renewing = false; }
}

// ---------- server alerts ----------

/** Payload from the feed server: { title, body, tag, url, t, id }. */
function readPush(data) {
  if (!data) return {};
  try { return data.json() || {}; } catch { return { body: data.text() }; }
}

self.addEventListener('push', (e) => {
  const d = readPush(e.data);
  // Same tag as the open tab's own notification, so one trigger shows once.
  e.waitUntil(self.registration.showNotification(d.title || 'Apotheosis alert', {
    body: d.body || '',
    tag: d.tag || undefined,
    timestamp: typeof d.t === 'number' ? d.t : Date.now(),
    data: { url: typeof d.url === 'string' && d.url.startsWith('/') ? d.url : BASE },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || BASE, location.origin).href;
  e.waitUntil((async () => {
    // A Apotheosis window already open comes to the front; else the alert's chart opens. The creator dashboard's page has no chart.
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      const at = new URL(w.url);
      if (at.origin === location.origin && !at.pathname.startsWith(`${BASE}creator`) && 'focus' in w) return w.focus();
    }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    const res = await (await caches.open(CFG)).match(CFG_KEY);
    if (!res) return;
    const cfg = await res.json();
    if (!cfg.feed || !cfg.key || !cfg.vapid) return;
    const sub = e.newSubscription || await self.registration.pushManager.subscribe({
      userVisibleOnly: true, applicationServerKey: cfg.vapid,
    });
    await fetch(`${cfg.feed}/alerts/push`, {
      method: 'PUT',
      headers: { authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    });
  })());
});
