// A browser from before 2022 lacks a few functions the app calls. PostHog, 13 Oct 2026: Chrome 93
// on a Chromebook, "structuredClone is not defined" and "AbortSignal.timeout is not a function":
// the chart drew, and what the person opened after it did nothing (the owner: "on the old
// browser it should also work"). index.html asks for this file only when one of the four is
// missing, and the browser runs it before the app's own code. The chart worker needs none of
// them (web/test/oldbrowsers.test.ts keeps it so). Plain script, served as it is.
(function (g) {
  var own = Object.prototype.hasOwnProperty;
  // A copy of plain data all the way down (what the app copies: layouts, settings, trades),
  // with dates, maps, sets, typed arrays and an object met twice kept as they are.
  if (!g.structuredClone) g.structuredClone = function (value) {
    var seen = new Map();
    var copy = function (x) {
      var out, k;
      if (Object(x) !== x || typeof x === 'function') return x;
      if (seen.has(x)) return seen.get(x);
      if (x instanceof Date) return new Date(+x);
      if (x instanceof RegExp) return new RegExp(x.source, x.flags);
      if (x instanceof ArrayBuffer) return x.slice(0);
      if (ArrayBuffer.isView(x)) return x instanceof DataView ? new DataView(x.buffer.slice(0), x.byteOffset, x.byteLength) : new x.constructor(x);
      if (x instanceof Map) { out = new Map(); seen.set(x, out); x.forEach(function (v, key) { out.set(copy(key), copy(v)); }); return out; }
      if (x instanceof Set) { out = new Set(); seen.set(x, out); x.forEach(function (v) { out.add(copy(v)); }); return out; }
      out = Array.isArray(x) ? new Array(x.length) : {};
      seen.set(x, out);
      for (k in x) if (own.call(x, k)) out[k] = copy(x[k]);
      return out;
    };
    return copy(value);
  };
  // A signal that ends a request after `ms`.
  if (!g.AbortSignal.timeout) g.AbortSignal.timeout = function (ms) {
    var c = new AbortController();
    setTimeout(function () { c.abort(new DOMException('signal timed out', 'TimeoutError')); }, ms);
    return c.signal;
  };
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return own.call(Object(o), k); };
  // The item at an index, counted from the end when negative.
  if (![].at) [Array, String, Object.getPrototypeOf(Int8Array)].forEach(function (C) {
    Object.defineProperty(C.prototype, 'at', { configurable: true, writable: true, value: function (n) {
      n = Math.trunc(n) || 0;
      if (n < 0) n += this.length;
      return n < 0 || n >= this.length ? undefined : this[n];
    } });
  });
})(self);
