// Harness jsdom offline untuk cek patch JS v0.7.3. Adaptasi qa/harness.js audit.
// Pakai: NODE_PATH=~/workspace/apotheosis-ui/render/node_modules node checks/check.js <dir-www>
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function boot(www, opts = {}) {
  const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(www, 'app.js'), 'utf8');
  const log = { console: [], errors: [], unhandled: [], fetchCalls: [], jsdomErrors: [], promptCalls: [], evalError: null };
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => log.jsdomErrors.push(String((e && e.message) || e).slice(0, 300)));
  const dom = new JSDOM(html, {
    url: 'https://apotheosis.local/' + (opts.query || ''),
    runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc,
  });
  const w = dom.window;
  const oc = w.console;
  w.console = Object.assign({}, oc, {
    log: (...a) => log.console.push(['log', a.map(String).join(' ').slice(0, 200)]),
    warn: (...a) => log.console.push(['warn', a.map(String).join(' ').slice(0, 200)]),
    error: (...a) => log.console.push(['error', a.map(String).join(' ').slice(0, 200)]),
  });
  w.addEventListener('error', e => log.errors.push(String(e.message || e).slice(0, 300)));
  w.addEventListener('unhandledrejection', e => log.unhandled.push(String((e.reason && e.reason.message) || e.reason).slice(0, 300)));
  w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  if (!w.IntersectionObserver) w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.HTMLCanvasElement.prototype.getContext = function () {
    return new Proxy(
      { canvas: this, measureText: () => ({ width: 10 }), getImageData: () => ({ data: [] }),
        createLinearGradient: () => ({ addColorStop() {} }), createPattern: () => ({}) },
      { get: (t, p) => (p in t ? t[p] : (typeof p === 'string' ? () => {} : undefined)), set: () => true });
  };
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,STUB';
  if (!w.URL.createObjectURL) w.URL.createObjectURL = () => 'blob:stub';
  if (!w.URL.revokeObjectURL) w.URL.revokeObjectURL = () => {};
  w.prompt = (...a) => { log.promptCalls.push(a.map(String)); return null; };
  w.fetch = (url, init) => {
    log.fetchCalls.push(String(url).slice(0, 120));
    return Promise.reject(new TypeError('Failed to fetch (offline-test)'));
  };
  w.WebSocket = class {
    constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 3; this.onerror && this.onerror(new Error('offline')); this.onclose && this.onclose({ code: 1006 }); }, 10); }
    close() { this.readyState = 3; } send() {} addEventListener() {} removeEventListener() {}
  };
  Object.defineProperty(w, 'innerWidth', { value: opts.width || 390, configurable: true });
  Object.defineProperty(w, 'innerHeight', { value: opts.height || 844, configurable: true });
  if (opts.seed) for (const [k, v] of Object.entries(opts.seed)) w.localStorage.setItem(k, v);
  if (opts.beforeEval) opts.beforeEval(w, log);
  try { w.eval(js); } catch (e) { log.evalError = String((e && e.stack) || e).slice(0, 600); }
  return { dom, w, d: w.document, log };
}
module.exports = { boot, sleep };
