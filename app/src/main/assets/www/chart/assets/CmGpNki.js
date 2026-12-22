import{b as _,n as C,g as v,H as Q,h as V,I as Z}from"./4mycOUF.js";import{j as ge,p as $e}from"./4mycOUF.js";import"./index-Zb_4t39.js";import"./gbRXEZd.js";function Y(e){return e.replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029").replace(/\bimport\b/g,"\\u0069mport").replace(/\bexport\b/g,"\\u0065xport")}const l=e=>Object.is(e,-0)?"0":String(e),ee={sma:"SMA",ema:"EMA",wma:"WMA",hma:"HMA",rsi:"RSI",macd:"MACD",stoch:"Stochastic",bb:"Bollinger",atr:"ATR",supertrend:"Supertrend",channel:"Channel",cci:"CCI",adx:"ADX",mom:"Momentum",roc:"ROC"},x=["#2962ff","#ff9800","#26a69a","#ef5350","#00bcd4","#8d6e63","#f06292","#78909c"],te=e=>l(e).replace(".","p").replace("-","m").replace("+",""),h=e=>`${e.id}_${e.p.map(te).join("_")}`,p=e=>e.line?`${h(e)}_${e.line}`:h(e),ne={close:"c.c(back)",open:"c.o(back)",high:"c.h(back)",low:"c.l(back)",volume:"c.v(back)",hl2:"(c.h(back) + c.l(back)) / 2"},se=e=>[e.long,e.short].filter(s=>s.on),P=e=>se(e).flatMap(s=>[...s.when.filter(v),...s.exit.filter(v)]);function G(e){const s=new Map;for(const o of e)for(const c of[o.a,C(o.op)?o.b:null])c?.k==="ind"&&Z[c.id].price&&!s.has(p(c))&&s.set(p(c),c);return[...s.values()]}function de(e){const s=G(P(_(e))).map(p);return o=>{const c=o?.k==="ind"?s.indexOf(p(o)):-1;return c<0?null:x[c%x.length]}}function k(e){return e.k==="num"?l(e.v):e.k==="price"?e.f:`${ee[e.id]} ${e.p.map(l).join(" ")}${e.line?` ${e.line}`:""}`}function M(e){return e.k==="num"?l(e.v):e.k==="price"?e.f:p(e)}const L={xa:"crossAbove",xb:"crossBelow",gt:"above",lt:"below",up:"rising",dn:"falling"},H={xa:"crosses above",xb:"crosses below",gt:"is above",lt:"is below",up:"rises for",dn:"falls for"};function oe(e){return C(e.op)?`${L[e.op]}(${M(e.a)}, ${M(e.b)})`:`${L[e.op]}(${M(e.a)}, ${e.n})`}function z(e){return C(e.op)?`${k(e.a)} ${H[e.op]} ${k(e.b)}`:`${k(e.a)} ${H[e.op]} ${e.n} candle${e.n===1?"":"s"}`}function F(e,s){const o=e.filter(v);if(!o.length)return{code:"false",text:null};const c=o.map(oe).join(s?" && ":" || "),b=o.length===1?z(o[0]):`${s?"all":"any"} of these: ${o.map(z).join("; ")}`;return{code:c,text:b}}const ae={at:"/** The value of x `back` candles ago: x reads a series, or is a fixed number. */\nconst at = (x, back) => (typeof x === 'number' ? x : x(back));",crossAbove:`/** a crosses above b: above now, at or below on the candle before (a missing value gives false). */
const crossAbove = (a, b) => at(a, 0) > at(b, 0) && at(a, 1) <= at(b, 1);`,crossBelow:`/** a crosses below b: below now, at or above on the candle before. */
const crossBelow = (a, b) => at(a, 0) < at(b, 0) && at(a, 1) >= at(b, 1);`,above:`/** a is above b on this candle. */
const above = (a, b) => at(a, 0) > at(b, 0);`,below:`/** a is below b on this candle. */
const below = (a, b) => at(a, 0) < at(b, 0);`,rising:`/** a rose on each of the last n candles: every value higher than the one before it. */
function rising(a, n) {
  for (let k = 0; k < n; k++) if (!(at(a, k) > at(a, k + 1))) return false;
  return true;
}`,falling:`/** a fell on each of the last n candles: every value lower than the one before it. */
function falling(a, n) {
  for (let k = 0; k < n; k++) if (!(at(a, k) < at(a, k + 1))) return false;
  return true;
}`,macd:`/** MACD: the fast EMA minus the slow EMA, the signal EMA of that line, and the gap between the two. */
function macd(close, fast, slow, signal) {
  const a = ta.ema(close, fast);
  const b = ta.ema(close, slow);
  const line = new Float64Array(close.length);
  for (let i = 0; i < close.length; i++) line[i] = a[i] - b[i];
  const sig = ta.ema(line, signal);
  const hist = new Float64Array(close.length);
  for (let i = 0; i < close.length; i++) hist[i] = line[i] - sig[i];
  return { macd: line, signal: sig, hist };
}`,stoch:`/** Stochastic: %K smoothed, and %D, the average of %K. */
function stoch(bars, k, smooth, d) {
  const kLine = ta.sma(ta.stoch(bars.c, bars.h, bars.l, k), smooth);
  return { k: kLine, d: ta.sma(kLine, d) };
}`,bands:`/** Bollinger bands: the average, and mult standard deviations above and below it. */
function bands(close, len, mult) {
  const middle = ta.sma(close, len);
  const sd = ta.stdev(close, len);
  const upper = new Float64Array(close.length);
  const lower = new Float64Array(close.length);
  for (let i = 0; i < close.length; i++) {
    upper[i] = middle[i] + mult * sd[i];
    lower[i] = middle[i] - mult * sd[i];
  }
  return { upper, middle, lower };
}`,channel:`/** Price channel: the highest high and lowest low of the len candles before this one, and their middle. */
function channel(bars, len) {
  const n = bars.c.length;
  const hi = ta.highest(bars.h, len);
  const lo = ta.lowest(bars.l, len);
  const upper = ta.nan(n);
  const lower = ta.nan(n);
  const middle = ta.nan(n);
  for (let i = 1; i < n; i++) {
    upper[i] = hi[i - 1];
    lower[i] = lo[i - 1];
    middle[i] = (upper[i] + lower[i]) / 2;
  }
  return { upper, lower, middle };
}`,supertrend:`/** Supertrend line: the lower band while the trend is up, the upper band while it is down. */
function supertrend(bars, len, factor) {
  const n = bars.c.length;
  const atr = ta.atr(bars, len);
  const upperBand = ta.nan(n);
  const lowerBand = ta.nan(n);
  const line = ta.nan(n);
  const shown = ta.nan(n);
  const nz = (v) => (v !== v ? 0 : v);
  for (let i = 0; i < n; i++) {
    const src = (bars.h[i] + bars.l[i]) / 2;
    let up = src + factor * atr[i];
    let lo = src - factor * atr[i];
    const prevLo = i > 0 ? nz(lowerBand[i - 1]) : 0;
    const prevUp = i > 0 ? nz(upperBand[i - 1]) : 0;
    const prevClose = i > 0 ? bars.c[i - 1] : NaN;
    lo = lo > prevLo || prevClose < prevLo ? lo : prevLo;
    up = up < prevUp || prevClose > prevUp ? up : prevUp;
    let d;
    if (i === 0 || atr[i - 1] !== atr[i - 1]) d = 1;
    else if (line[i - 1] === upperBand[i - 1]) d = bars.c[i] > up ? -1 : 1;
    else d = bars.c[i] < lo ? 1 : -1;
    line[i] = d < 0 ? lo : up;
    lowerBand[i] = lo;
    upperBand[i] = up;
    // Not drawn or compared until its ATR is ready.
    shown[i] = atr[i] === atr[i] ? line[i] : NaN;
  }
  return shown;
}`,cci:`/** CCI: how far the typical price is from its average, in units of 0.015 mean deviations. */
function cci(bars, len) {
  const tp = ta.hlc3(bars);
  const mean = ta.sma(tp, len);
  const dev = ta.dev(tp, len);
  const out = new Float64Array(tp.length);
  for (let i = 0; i < tp.length; i++) out[i] = (tp[i] - mean[i]) / (0.015 * dev[i]);
  return out;
}`,roc:`/** Rate of change: the percent move from the close len candles ago. */
function roc(close, len) {
  const out = ta.nan(close.length);
  for (let i = len; i < close.length; i++) out[i] = 100 * (close[i] - close[i - len]) / close[i - len];
  return out;
}`,adx:`/** ADX with +DI and -DI (Wilder): directional moves and true range from the second candle, Wilder-smoothed. */
function adx(bars, len, smooth) {
  const n = bars.c.length;
  const tr = ta.tr(bars);
  const plusMove = ta.nan(n);
  const minusMove = ta.nan(n);
  const range = ta.nan(n);
  for (let i = 1; i < n; i++) {
    const rise = bars.h[i] - bars.h[i - 1];
    const fall = bars.l[i - 1] - bars.l[i];
    plusMove[i] = rise > fall && rise > 0 ? rise : 0;
    minusMove[i] = fall > rise && fall > 0 ? fall : 0;
    range[i] = tr[i];
  }
  const avgRange = ta.rma(range, len);
  const avgPlus = ta.rma(plusMove, len);
  const avgMinus = ta.rma(minusMove, len);
  const plus = new Float64Array(n);
  const minus = new Float64Array(n);
  const dx = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    plus[i] = 100 * avgPlus[i] / avgRange[i];
    minus[i] = 100 * avgMinus[i] / avgRange[i];
    dx[i] = 100 * Math.abs(plus[i] - minus[i]) / (plus[i] + minus[i]);
  }
  return { adx: ta.rma(dx, smooth), plus, minus };
}`,minuteOf:`const HOUR = 3600000;
/** Minutes since midnight (UTC, or local once shifted) of the time t in ms. */
const minuteOf = (t) => Math.floor((((t % DAY) + DAY) % DAY) / 60000);`,sunday:`/** The nth Sunday (-1: the last) of month m (0 = January) of year y, at hour UTC, in ms. */
function sunday(y, m, nth, hour) {
  let d;
  if (nth < 0) {
    const end = new Date(Date.UTC(y, m + 1, 0));
    d = end.getUTCDate() - end.getUTCDay();
  } else d = 1 + ((7 - new Date(Date.UTC(y, m, 1)).getUTCDay()) % 7) + 7 * (nth - 1);
  return Date.UTC(y, m, d, hour);
}`,asia:`/** Asia session: 00:00 to 09:00 UTC. */
const asia = (t) => minuteOf(t) < 540;`,london:`/** London session: 08:00 to 17:00 London time (UTC+1 from the last Sunday of March to the last Sunday of
 * October, 01:00 UTC; else UTC). */
function london(t) {
  const y = new Date(t).getUTCFullYear();
  const summer = t >= sunday(y, 2, -1, 1) && t < sunday(y, 9, -1, 1);
  const m = minuteOf(t + (summer ? HOUR : 0));
  return m >= 480 && m < 1020;
}`,newYork:`/** New York session: 08:00 to 17:00 New York time (UTC-4 from the second Sunday of March 07:00 UTC to the
 * first Sunday of November 06:00 UTC; else UTC-5). */
function newYork(t) {
  const y = new Date(t).getUTCFullYear();
  const summer = t >= sunday(y, 2, 2, 7) && t < sunday(y, 10, 1, 6);
  const m = minuteOf(t - (summer ? 4 : 5) * HOUR);
  return m >= 480 && m < 1020;
}`,inHours:`/** Inside from..to minutes of the UTC day (to before from wraps past midnight). */
function inHours(t, from, to) {
  const m = minuteOf(t);
  return from < to ? m >= from && m < to : m >= from || m < to;
}`,ticks:`/** A price distance in ticks, at least one; a missing distance (NaN) leaves that exit out. */
const ticks = (distance, tick) => (distance === distance ? Math.max(1, Math.round(distance / tick)) : NaN);`,protect:`/** The exits of entry \`tag\`: take profit, stop loss and trailing stop in ticks from its fill price. When none
 * can be set on this candle, the exits of an earlier entry are removed so they never act on this one. */
function protect(me, tag, take, stop, trail) {
  if (take !== take && stop !== stop && trail !== trail) {
    me.cancel(tag + ' exit');
    return;
  }
  // A trailing stop starts following once price is back at the entry; until then a stop loss at the trailing
  // distance (or the tighter stop loss) holds the trade, so the trail acts from the fill.
  if (trail === trail && !(stop <= trail)) stop = trail;
  me.bracket(tag + ' exit', { from: tag, takeTicks: take, stopTicks: stop, trailTicks: trail === trail ? 0 : NaN, trailGapTicks: trail });
}`},re=["at","crossAbove","crossBelow","above","below","rising","falling","macd","stoch","bands","channel","supertrend","cci","roc","adx","minuteOf","sunday","asia","london","newYork","inHours","ticks","protect"];function ie(e){const s=e.p.map(l),o=h(e);switch(e.id){case"sma":case"ema":case"wma":case"hma":case"rsi":return{code:`const ${o} = ta.${e.id}(bars.c, ${s[0]});`};case"atr":return{code:`const ${o} = ta.atr(bars, ${s[0]});`};case"mom":return{code:`const ${o} = ta.change(bars.c, ${s[0]});`};case"roc":return{code:`const ${o} = roc(bars.c, ${s[0]});`,helper:"roc"};case"cci":return{code:`const ${o} = cci(bars, ${s[0]});`,helper:"cci"};case"macd":return{code:`const ${o} = macd(bars.c, ${s[0]}, ${s[1]}, ${s[2]});`,helper:"macd"};case"stoch":return{code:`const ${o} = stoch(bars, ${s[0]}, ${s[1]}, ${s[2]});`,helper:"stoch"};case"bb":return{code:`const ${o} = bands(bars.c, ${s[0]}, ${s[1]});`,helper:"bands"};case"channel":return{code:`const ${o} = channel(bars, ${s[0]});`,helper:"channel"};case"supertrend":return{code:`const ${o} = supertrend(bars, ${s[0]}, ${s[1]});`,helper:"supertrend"};case"adx":return{code:`const ${o} = adx(bars, ${s[0]}, ${s[1]});`,helper:"adx"}}}const O=e=>e.line?`${h(e)}.${e.line}`:h(e);function U(e){return e?e.u==="pct"?`ticks(${l(e.v)} / 100 * c.close, c.tick)`:e.u==="pts"?`ticks(${l(e.v)}, c.tick)`:`ticks(${l(e.v)} * atr_14(0), c.tick)`:"NaN"}function N(e,s){return s?`${e} ${l(s.v)}${s.u==="pct"?"% of the close":s.u==="pts"?" in price":" ATR 14"}`:null}const ce=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],E={asia:"asia",london:"london",newyork:"newYork"},le={asia:"Asia",london:"London",newyork:"New York"},W=e=>`${String(Math.floor(e/60)).padStart(2,"0")}:${String(e%60).padStart(2,"0")}`;function fe(e){const s=_(e),o=new Set,c=[{key:"long",s:s.long,tag:"Long"},{key:"short",s:s.short,tag:"Short"}],b=P(s),y=[];for(const n of b)y.push(n.a),C(n.op)&&y.push(n.b),o.add(L[n.op]);b.length&&o.add("at");const i=s.exit,R=!!(i.tp||i.sl||i.trail),J=[i.tp,i.sl,i.trail].some(n=>n&&n.u==="atr"),B=c.some(({s:n})=>n.on&&n.when.some(v));R&&B&&o.add("ticks").add("protect"),J&&B&&y.push({k:"ind",id:"atr",p:[14]});const A=new Map,d=new Map,D=new Set;for(const n of y)n.k==="ind"?(A.has(h(n))||A.set(h(n),n),d.has(p(n))||d.set(p(n),n)):n.k==="price"&&D.add(n.f);const T=[];for(const n of A.values()){const a=ie(n);T.push(a.code),a.helper&&o.add(a.helper)}const w=G(b),r=s.only,f=[],g=[];if(r.sessions){o.add("minuteOf").add("sunday");for(const n of r.sessions)o.add(E[n]);f.push(r.sessions.length===1?`${E[r.sessions[0]]}(c.time)`:`(${r.sessions.map(n=>`${E[n]}(c.time)`).join(" || ")})`),g.push(`in the ${r.sessions.map(n=>le[n]).join(" or ")} session`)}r.hours&&r.hours.from!==r.hours.to&&(o.add("minuteOf").add("inHours"),f.push(`inHours(c.time, ${r.hours.from}, ${r.hours.to})`),g.push(`from ${W(r.hours.from)} to ${W(r.hours.to)} UTC`)),r.days&&(f.push(`[${r.days.join(", ")}].includes(new Date(c.time).getUTCDay())`),g.push(`on ${r.days.map(n=>ce[n]).join(" ")}`)),r.perDay&&(f.push(`c.vars.entries < ${r.perDay}`),g.push(`at most ${r.perDay} ${r.perDay===1?"entry":"entries"} a UTC day`));const K=o.has("minuteOf")||!!r.perDay,t=[];t.push(""),t.push("// Made with the strategy builder: the line above is its settings. Changing this code by hand turns it into a"),t.push("// plain script, which then opens in the Script editor instead of the builder."),t.push(""),K&&t.push("const DAY = 86400000;");for(const n of re)o.has(n)&&t.push(ae[n]);t[t.length-1]!==""&&t.push(""),t.push("export default strategy({"),t.push(`  name: ${Y(JSON.stringify(s.name))},`),w.length&&(t.push("  plots: {"),w.forEach((n,a)=>t.push(`    p${a}: line('${k(n)}', '${x[a%x.length]}'),`)),t.push("  },"));const X=s.size.u==="pct"?"percent":"lots";if(t.push(`  account: { capital: 1000, currency: 'USD', size: ${l(s.size.v)}, sizeIn: '${X}', stack: 1, marginLong: 1, marginShort: 1 },`),t.push("  calc(inputs, bars, out) {"),T.length){t.push("    // Indicators, one series per line (NaN until warmed up).");for(const n of T)t.push(`    ${n}`)}if(w.length&&(t.push("    // Lines drawn on the chart."),w.forEach((n,a)=>t.push(`    out.p${a} = ${O(n)};`))),d.size){t.push("    // Every series the rules read, by name."),t.push("    return {");for(const[n,a]of d)t.push(n===O(a)?`      ${n},`:`      ${n}: ${O(a)},`);t.push("    };")}if(t.push("  },"),t.push("  onCandle(inputs, c, me) {"),t.push("    // Decide once per candle, at its close."),t.push("    if (!c.confirmed) return;"),D.size||d.size){t.push("    // Readers: each gives its value `back` candles ago (NaN before the first candle).");for(const n of D)t.push(`    const ${n} = (back) => ${ne[n]};`);for(const n of d.keys())t.push(`    const ${n} = (back) => c.at('${n}', back);`)}const m={long:!1,short:!1};for(const{key:n,s:a}of c){const u=a.on?F(a.when,a.all):{code:"false",text:null};m[n]=u.code!=="false";const $=n==="long"?"Go long":"Go short";t.push(u.text?`    // ${$} when ${u.text}.`:`    // ${$}: ${a.on?"no complete condition yet":"off"}.`),t.push(`    let ${n} = ${u.code};`)}r.perDay&&(t.push("    // Count entries per UTC day."),t.push("    const day = Math.floor(c.time / DAY);"),t.push("    if (c.vars.day !== day) {"),t.push("      c.vars.day = day;"),t.push("      c.vars.entries = 0;"),t.push("    }")),f.length&&(m.long||m.short)&&(t.push(`    // Only trade ${g.join(", ")}.`),t.push(`    if (!(${f.join(" && ")})) long = short = false;`)),m.long&&m.short&&(t.push("    // Both at once: neither counts."),t.push("    if (long && short) long = short = false;")),t.push("    // Enter at the next open; an open opposite position is reversed. Each entry gets its exits."),t.push("    const pos = me.position;"),t.push("    let entered = false;");const q=[N("take profit",i.tp),N("stop loss",i.sl),N("trailing stop",i.trail)].filter(Boolean);for(const{key:n,tag:a}of c)m[n]&&(t.push(`    if (${n} && pos ${n==="long"?"<=":">="} 0) {`),t.push(`      me.${n==="long"?"buy":"sell"}('${a}');`),R&&(t.push(`      // ${q.join(", ")}.`),t.push(`      protect(me, '${a}', ${U(i.tp)}, ${U(i.sl)}, ${U(i.trail)});`)),r.perDay&&t.push("      c.vars.entries += 1;"),t.push("      entered = true;"),t.push("    }"));const S=[];for(const{key:n,s:a,tag:u}of c){if(!a.on)continue;const $=F(a.exit,a.exitAll);$.text&&S.push({key:n,tag:u,m:$})}if(S.length||i.bars){t.push("    // Exits, on a candle with no entry."),t.push("    if (!entered) {"),i.bars&&t.push("      let closed = false;");for(const{key:n,tag:a,m:u}of S)t.push(`      // Close the ${n} when ${u.text}.`),t.push(`      if (pos ${n==="long"?">":"<"} 0 && (${u.code})) {`),t.push(`        me.close('${a}');`),i.bars&&t.push("        closed = true;"),t.push("      }");i.bars&&(t.push(`      // Close a trade after ${i.bars} candle${i.bars===1?"":"s"} in it.`),t.push("      for (const t of me.openTrades) {"),t.push(`        if (!closed && c.i - t.candle + 1 >= ${i.bars}) {`),t.push("          me.close(t.tag);"),t.push("          closed = true;"),t.push("        }"),t.push("      }")),t.push("    }")}t.push("  },"),t.push("});"),t.push("");const j=t.slice(1).join(`
`),I=Y(JSON.stringify(s));return`${Q}${V(`${I}
${j}`)} ${I}
${j}`}export{Q as HEADER,fe as compile,ge as hasBuilder,de as lineColors,$e as parse};
