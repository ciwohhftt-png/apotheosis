// The chart inside our own pages (/chart/?embed=1, the site's indicator pages; src/ui/shell-embed.ts).
// index.html writes this script in before anything else runs, and only for an embed address, so the
// app's normal page carries none of it. The frame is on our own origin and would share the
// visitor's saved chart (layouts, preferences, drawings, watchlists, studies) through
// localStorage, sessionStorage and IndexedDB: here each is a store that lives in this page's
// memory, so the embed neither reads nor writes theirs, and their other tabs' changes ('storage'
// events) never reach it. The theme comes from the address (&theme=light|dark, else the system's).
// ES5, no build step: public/ files are copied as they are.
(function (w, d) {
  var q = new URLSearchParams(location.search);
  var t = q.get('theme');
  var dark = t === 'dark' || (t !== 'light' && !!w.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  // A Storage of its own: the same calls, the values gone with the page.
  function mem(seed) {
    var m = Object.create(null), k;
    for (k in seed) m[k] = seed[k];
    return Object.create(Object.prototype, {
      getItem: { value: function (k) { k = String(k); return k in m ? m[k] : null; } },
      setItem: { value: function (k, v) { m[String(k)] = String(v); } },
      removeItem: { value: function (k) { delete m[String(k)]; } },
      clear: { value: function () { for (var k in m) delete m[k]; } },
      key: { value: function (i) { var a = Object.keys(m); return i >= 0 && i < a.length ? a[i] : null; } },
      length: { get: function () { return Object.keys(m).length; } }
    });
  }
  function put(n, v) { Object.defineProperty(w, n, { value: v, configurable: true, enumerable: true, writable: false }); }
  // A theme picked by hand, so the app follows the address and not the system or another tab.
  put('localStorage', mem({ 'apotheosis.chart.appearance': JSON.stringify({ dark: dark, skin: '', lskin: '', candles: '', auto: false }) }));
  // The desktop chrome at every width: the phone's tab app is a whole app, not a chart.
  put('sessionStorage', mem({ 'apotheosis.chart.ui': 'd' }));
  // No database: every open fails at once, as in a private window (the callers have that path).
  put('indexedDB', {
    open: function () {
      var r = { result: null, error: new Error('IndexedDB is off in the embed'), readyState: 'done' };
      setTimeout(function () { if (r.onerror) r.onerror({ target: r, preventDefault: function () {} }); }, 0);
      return r;
    },
    deleteDatabase: function () { return this.open(); }
  });
  // Registered first, in the capture phase: no other listener of this page sees another tab's write.
  w.addEventListener('storage', function (e) { e.stopImmediatePropagation(); }, true);
  d.documentElement.setAttribute('data-embed', '1');
  // Only the chart from the first paint on: the header keeps the timeframe and chart type
  // pickers, the rest of the app's chrome is not drawn (no jump when the shell loads).
  // A page about replay (&replay=1) keeps its bar: the controls, without trading or the way back to live.
  var replay = q.get('replay') === '1';
  var css = '#hdr>.hpin,#menuBtn,#hdrStrip>:not(#ivFavs):not(#ivBtn):not(#ctFavs):not(#ctBtn),'
    + '#drawbar,#wp,#strip,#bottomBar,' + (replay ? '.rp-right,.rp-live,.rp-mid>.rp-div:nth-last-child(2),' : '#replayBar,#replayHint,') + '.lg-actw,#lgTrade,'
    // the indicator's row keeps Hide and Settings (its source, remove and menu lead out of the chart)
    + '.sl-b[data-a=code],.sl-b[data-a=x],.sl-b[data-a=more],.ss-src{display:none!important}'
    + '.lg-symw,.lg-sym{pointer-events:none}'
    // the legend's dot: not seen until the market's state is known (ui/late.ts marketDots), quiet while it is shut. styles/chart.css
    // has this rule too, in the late sheet the frame never loads: the dot stayed green on a Sunday (owner, 29 Nov 2026)
    + '.lg-status:not([data-tip]){visibility:hidden}.lg-status.mk-shut{--status-bg:var(--hover);--status-dot:var(--text-3)}'
    // a phone's frame can be narrower than the app's own smallest page
    + 'html[data-embed],html[data-embed] body{min-width:0}'
    // a finger moving up or down over the chart scrolls the page that frames it; sideways it pans the chart
    + '@media (any-pointer:coarse){html[data-embed] .cv{touch-action:pan-y}}'
    // the six timeframes, the menu and the chart type on one line in a phone's frame
    + '@media (max-width:340px){html[data-embed] .hb.iv.fav{min-width:36px;padding:0 4px}}'
    // the replay bar on one line in a phone's frame, big enough for a finger
    + (replay ? '@media (max-width:520px){html[data-embed] .rp-sel span,html[data-embed] .rp-iv{display:none}html[data-embed] .rp-b.rp-sel{padding:0 3px}html[data-embed] .rp-div{margin:0 2px}}'
      + '@media (any-pointer:coarse){html[data-embed] .rp-bar{height:48px}html[data-embed] .rp-b{height:40px;min-width:40px}}' : '');
  var st = d.createElement('style');
  st.id = 'embedcss';
  st.textContent = css;
  d.head.appendChild(st);
})(window, document);
