const n=`indicator('Bearish Flag Chart Pattern', overlay = true)

showPatterns = input('All', 'Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'])
showTargets = input('Only Awaiting', 'Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'])
deviation = input(15, 'Permissible Deviation', min = 0, max = 1000, step = 1)
rollback = input(50, 'Max Rollback', min = 0, max = 1000, step = 1)
progress = input(false, 'In Progress')

// The chart's highs, lows and closes, one item for each candle: a candle's number is its place in the list.
keep highs = []
keep lows = []
keep closes = []
highs.push(high)
lows.push(low)
closes.push(close)
candles = candleCount

// Swing candidates: a top (or bottom) with 5 candles on each side, known 5 candles later.
// Of equal values the first is the swing, as in the chart's own pivots.
keep candidates = []
topSwing = pivotHigh(5, 5)
if topSwing is not na
    candidates.push({ bar: index - 5, price: topSwing, high: true })
bottomSwing = pivotLow(5, 5)
if bottomSwing is not na
    candidates.push({ bar: index - 5, price: bottomSwing, high: false })

// ---------- lines ----------
// A line is { x1, y1, x2, y2 }; flat(y) is a level.
lineOf(a, b) => { x1: a.bar, y1: a.price, x2: b.bar, y2: b.price }
flat(y) => { x1: 0, y1: y, x2: 1, y2: y }
slopeOf(l) => abs(l.x2 - l.x1) < 0.000000000001 ? 0 : (l.y2 - l.y1) / (l.x2 - l.x1)
lineAt(l, x) => l.y1 + slopeOf(l) * (x - l.x1)

// Where the segment a to b (points [bar, price]) crosses the line, its bar kept between a and b.
crossAt(l, a, b) =>
    fa = a[1] - lineAt(l, a[0])
    fb = b[1] - lineAt(l, b[0])
    if abs(fa - fb) < 0.000000000001 or fa * fb > 0
        return abs(fa) < abs(fb) ? [a[0], lineAt(l, a[0])] : [b[0], lineAt(l, b[0])]
    t = fa / (fa - fb)
    x = a[0] + (b[0] - a[0]) * t
    [x, lineAt(l, x)]

// The bar where two lines meet; na when they are parallel.
meetAt(l, o) =>
    s1 = slopeOf(l)
    s2 = slopeOf(o)
    abs(s1 - s2) < 0.000000000001 ? na : (o.y1 - slopeOf(o) * o.x1 - (l.y1 - s1 * l.x1)) / (s1 - s2)

highestOf(pts) =>
    best = pts[0].price
    for q in pts
        best = max(best, q.price)
    best
lowestOf(pts) =>
    best = pts[0].price
    for q in pts
        best = min(best, q.price)
    best

// ---------- swings ----------
// Highs and lows kept alternating: of two of one kind in a row the more extreme stays (a tie keeps the earlier one).
alternate(points) =>
    out = []
    for p in points
        lastPt = out.size > 0 ? out[out.size - 1] : na
        if lastPt is not na and lastPt.high == p.high
            if (p.high and p.price > lastPt.price) or (not p.high and p.price < lastPt.price)
                out[out.size - 1] = p
        else if lastPt is not na and lastPt.bar == p.bar
            continue
        else
            out.push(p)
    out

// ---------- what happens after a pattern ----------
// Status after the breakout at bar \`from\`: 0 Awaiting, 1 Reached, 2 Failed, 3 Indefinable, and the bar that decided it.
settle(from, target, up, fail) =>
    for j = from + 1 to candles - 1
        reached = up ? highs[j] >= target : lows[j] <= target
        failed = up ? lows[j] <= fail : highs[j] >= fail
        if reached and failed
            return [3, j]
        if reached
            return [1, j]
        if failed
            return [2, j]
    [0, max(candles - 1, from + 1)]

// Breaks on one line: forms on a close below (down) or above it; fails when the high (low) passes \`fail\` first.
// na for a pattern that never formed (or has not yet, unless In Progress is on).
followOne(after, ln, down, fail, height) =>
    for j = after + 1 to candles - 1
        failed = down ? highs[j] > fail : lows[j] < fail
        onLine = lineAt(ln, j)
        broke = down ? closes[j] < onLine : closes[j] > onLine
        if broke
            target = down ? onLine - height : onLine + height
            res = failed ? [3, j + 1] : settle(j, target, not down, fail)
            return { status: res[0], targets: [{ price: target, bar: j, from: onLine, end: res[1] }], brk: j }
        if failed
            return na
    if not progress
        return na
    x = max(candles - 1, after)
    target = down ? lineAt(ln, x) - height : lineAt(ln, x) + height
    { status: 0, targets: [{ price: target, bar: after, from: lineAt(ln, after), end: max(candles - 1, after + 1) }], brk: na }

// Breaks on either of two lines (up to where they meet); the other line's side fails it.
followTwo(after, upLine, dnLine, heightUp, heightDn, apex) =>
    stop = apex is na ? candles - 1 : min(max(floor(apex), 0), candles - 1)
    for j = after + 1 to max(stop, after)
        if j >= candles
            break
        u = lineAt(upLine, j)
        l = lineAt(dnLine, j)
        if closes[j] > u
            target = u + heightUp
            res = settle(j, target, true, l)
            return { status: res[0], targets: [{ price: target, bar: j, from: u, end: res[1] }], brk: j }
        if closes[j] < l
            target = l - heightDn
            res = settle(j, target, false, u)
            return { status: res[0], targets: [{ price: target, bar: j, from: l, end: res[1] }], brk: j }
    // Past the apex without a breakout (the pattern ran out), or not broken yet and In Progress is off.
    if (stop + 1 < candles and apex is not na) or not progress
        return na
    u = lineAt(upLine, after)
    l = lineAt(dnLine, after)
    endBar = max(candles - 1, after + 1)
    { status: 0, targets: [{ price: u + heightUp, bar: after, from: u, end: endBar }, { price: l - heightDn, bar: after, from: l, end: endBar }], brk: na }

// A pattern whose breakout must go one way but went the other first.
oneSided(targets, up) => targets.size != 1 or (targets[0].price > targets[0].from) == up

// No close beyond the line (above it when \`above\`) from bar a to b, with some slack.
clean(ln, a, b, above, slack) =>
    stop = min(b, candles - 1)
    for j = a to max(stop, a - 1)
        v = lineAt(ln, j)
        if above ? not (closes[j] <= v + slack) : not (closes[j] >= v - slack)
            return false
    true

// A pattern: its points, how it is drawn and what it expects. Points are [bar, price].
makePattern(cx, name, color, pts, firstIdx) =>
    lastIdx = firstIdx + pts.size - 1
    inProgress = cx.live and lastIdx + 1 == cx.z.size
    lastBar = pts[pts.size - 1].bar
    path = []
    pivotBars = []
    for q in pts
        path.push([q.bar, q.price])
        if not (inProgress and q.bar == lastBar)
            pivotBars.push(q.bar)
    { name: name, color: color, path: path, dotted: inProgress ? pts.size - 2 : 1000000, lines: [], neck: false, shade: [], labels: [], begin: pts[0].bar, finish: lastBar, pivotBars: pivotBars, targets: [], status: 0, progress: inProgress }

// The two boundary lines of a set of alternating points: first to last high, first to last low.
bounds(w) =>
    hs = []
    ls = []
    for q in w
        if q.high
            hs.push(q)
        else
            ls.push(q)
    if hs.size < 2 or ls.size < 2
        return na
    { up: lineOf(hs[0], hs[hs.size - 1]), dn: lineOf(ls[0], ls[ls.size - 1]) }

// Channel lines from bar a to \`endBar\`, and the fill between them.
channel(p, upLine, dnLine, a, endBar) =>
    p.lines.push([[a, lineAt(upLine, a)], [endBar, lineAt(upLine, endBar)]])
    p.lines.push([[a, lineAt(dnLine, a)], [endBar, lineAt(dnLine, endBar)]])
    p.shade = [[a, lineAt(upLine, a)], [endBar, lineAt(upLine, endBar)], [endBar, lineAt(dnLine, endBar)], [a, lineAt(dnLine, a)]]
    p

// Bullish (bearish when not bull) flag: a pole from one swing to the next, then four flag swings in a parallel channel,
// breaking out the way the pole went.
flags(cx, bull) =>
    z = cx.z
    s = bull ? 1 : -1
    out = []
    for k = 0 to z.size - 5
        w = [z[k], z[k + 1], z[k + 2], z[k + 3], z[k + 4]]
        // The pole runs from a low to a high (bullish).
        if w[1].high != bull
            continue
        pole = (w[1].price - w[0].price) * s
        if pole <= 0
            continue
        flagPts = [w[1], w[2], w[3], w[4]]
        bd = bounds(flagPts)
        if bd is na
            continue
        upLine = bd.up
        dnLine = bd.dn
        a = flagPts[0].bar
        b = flagPts[3].bar
        h0 = lineAt(upLine, a) - lineAt(dnLine, a)
        h1 = lineAt(upLine, b) - lineAt(dnLine, b)
        if h0 <= 0 or h1 <= 0 or pole < 2 * h0
            continue
        // The pole is steeper than the flag lasts long.
        if w[1].bar - w[0].bar > (b - a) * 1.5
            continue
        rolledBack = (w[1].price - (bull ? lowestOf(flagPts) : highestOf(flagPts))) * s
        if rolledBack > rollback / 100 * pole
            continue
        su = slopeOf(upLine)
        sd = slopeOf(dnLine)
        // Parallel within the deviation (of the channel height over the flag), sloping against the pole or flat.
        if abs(su - sd) * (b - a) > deviation / 100 * h0 or ((su + sd) / 2) * s > (h0 * 0.02) / max(b - a, 1)
            continue
        tol = h1 * 0.02
        if not clean(upLine, a, b, true, tol) or not clean(dnLine, a, b, false, tol)
            continue
        // Fails on an excessive rollback: past Max Rollback of the pole.
        fail = w[1].price - s * rollback / 100 * pole
        r = followOne(b, bull ? upLine : dnLine, not bull, fail, pole)
        if r is na
            continue
        if not oneSided(r.targets, bull)
            continue
        name = (bull ? 'Bullish ' : 'Bearish ') + 'Flag'
        p = makePattern(cx, name, #ff9800, w, k)
        channel(p, upLine, dnLine, a, r.brk is na ? b : r.brk)
        p.labels.push([a, w[1].price, bull, name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// ---------- which patterns stay ----------
// Of one kind, patterns never share a swing (the newest wins); then the Patterns setting filters.
pickPatterns(found, mode) =>
    found.sort((a, b) => b.finish != a.finish ? b.finish - a.finish : b.begin - a.begin)
    kept = []
    for p in found
        clash = false
        for k in kept
            if k.name == p.name
                for b in p.pivotBars
                    if k.pivotBars.indexOf(b) is not na
                        clash = true
        if not clash
            kept.push(p)
    out = []
    if mode == 'Awaiting and Reached'
        for p in kept
            if p.status == 0 or p.status == 1
                out.push(p)
    else if mode == 'Only Awaiting'
        for p in kept
            if p.status == 0
                out.push(p)
    else if mode == 'Last Awaiting'
        best = -1
        for p in kept
            if p.status == 0
                best = max(best, p.begin)
        for p in kept
            if p.status == 0 and p.begin == best and out.size == 0
                out.push(p)
    else
        out = kept
    out

// Whether the Price Targets setting shows a target of this status.
showTarget(mode, status) => mode == 'All' or (mode == 'Only Awaiting' and status == 0) or (mode == 'Awaiting and Reached' and (status == 0 or status == 1))

// ---------- drawing ----------
// A price with \`dec\` decimals and thousands separators (a minus sign is the true minus).
priceText(x, dec) =>
    scaled = floor(abs(x) * 10 ^ dec + 0.5)
    body = text(scaled / 10 ^ dec, dec > 0 ? '#,##0.' + part('000000000', 0, min(dec, 9)) : '#,##0')
    (x < 0 and scaled != 0 ? '−' : '') + body
statusNames = ['Awaiting', 'Reached', 'Failed', 'Indefinable']
statusColors = [#2962ff, #089981, #f23645, #787b86]

drawPatterns(pats, showTargets) =>
    group('Fills', 'fills')
    for p in pats
        if p.shade.size >= 3
            polyline(p.shade, fill = fade(p.color, 15), closed = true, width = 1)
    group('Lines', 'lines')
    for p in pats
        for l in p.lines
            segment(l[0][0], l[0][1], l[1][0], l[1][1], color = p.color, width = 1, style = p.neck ? 'dotted' : 'solid')
        // A pattern still forming has its last segment dotted.
        cut = min(p.dotted, p.path.size)
        if cut >= p.path.size
            polyline(p.path, color = p.color, width = 2)
        else
            if cut >= 1
                polyline(p.path.slice(0, cut + 1), color = p.color, width = 2)
            polyline(p.path.slice(cut), color = p.color, width = 2, style = 'dotted')
        // A dotted line from the breakout to the target, then along it to the right.
        if showTarget(showTargets, p.status)
            for t in p.targets
                segment(t.bar, t.from, t.bar, t.price, color = p.color, width = 2, style = 'dotted')
                segment(t.bar, t.price, max(t.end, t.bar + 1), t.price, color = p.color, width = 2, style = 'dotted')
    group('Pane labels', 'labels')
    for p in pats
        // The Target label ends the line; it takes the pattern's color while Awaiting and the status color after.
        if showTarget(showTargets, p.status)
            tint = p.status == 0 ? p.color : statusColors[p.status]
            for t in p.targets
                tip = p.name + '\\nTarget: ' + priceText(t.price, decimals) + '\\nStatus: ' + statusNames[p.status] + (p.progress ? ' (in progress)' : '')
                label('Target', t.price, x = max(t.end, t.bar + 1), color = tint, textColor = white, size = 'normal', place = t.price < t.from ? 'below left' : 'above left', tip = tip)
    for p in pats
        for lb in p.labels
            label(lb[3], lb[1], x = min(lb[0], candles + 500), color = p.color, textColor = white, size = 'normal', shape = 'box', place = lb[2] ? 'above' : 'below')

// ---------- the newest candle: find, choose, draw ----------
if isLast and candles >= 13
    from = max(candles - 600, 0)
    z = alternate(candidates.filter(c => c.bar >= from))
    // In Progress adds the running extreme after the last swing as a swing not yet confirmed.
    live = false
    if progress and z.size > 0
        lastPt = z[z.size - 1]
        best = na
        for j = lastPt.bar + 1 to candles - 1
            v = lastPt.high ? lows[j] : highs[j]
            if best is na or (lastPt.high and v < best.price) or (not lastPt.high and v > best.price)
                best = { bar: j, price: v, high: not lastPt.high }
        if best is not na
            z.push(best)
            live = true
    cx = { z: z, live: live }
    found = pickPatterns(flags(cx, false), 'All')
    drawPatterns(pickPatterns(found, showPatterns), showTargets)
`;export{n as default};
