const n=`indicator('All Chart Patterns', overlay = true)

showPatterns = input('All', 'Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'])
showTargets = input('Only Awaiting', 'Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'])
progress = input(false, 'In Progress')

// All sixteen patterns use their usual tolerances (percent of the pattern's height).
trendHeight = 50
second = 10
deviation = 15
tops = 10
minima = 20
rollback = 50
widthRatio = 30
handleRollback = 50
cupOn = false
cupRollback = 50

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

// Double top (bottom): low, high, low, high (mirrored), the two peaks level, then a close through the middle low.
doubles(cx, top) =>
    z = cx.z
    s = top ? 1 : -1
    out = []
    for k = 0 to z.size - 4
        p0 = z[k]
        t1 = z[k + 1]
        m = z[k + 2]
        t2 = z[k + 3]
        if t1.high != top
            continue
        peak = top ? max(t1.price, t2.price) : min(t1.price, t2.price)
        height = (peak - m.price) * s
        if height <= 0
            continue
        if abs(t1.price - t2.price) > second / 100 * height
            continue
        if (t1.price - p0.price) * s < trendHeight / 100 * height or (m.price - p0.price) * s <= 0
            continue
        // No high between the tops above the peak by more than the deviation.
        slack = deviation / 100 * height
        over = false
        for j = t1.bar to t2.bar
            if (top ? highs[j] - peak : peak - lows[j]) > slack
                over = true
                break
        if over
            continue
        r = followOne(t2.bar, flat(m.price), top, peak + s * slack, height)
        if r is na
            continue
        p = makePattern(cx, top ? 'Double Top' : 'Double Bottom', #2962ff, [p0, t1, m, t2], k)
        endBar = r.brk is na ? t2.bar : r.brk
        p.path.push([endBar, m.price])
        p.lines.push([[t1.bar, m.price], [endBar, m.price]])
        p.neck = true
        p.shade = [[t1.bar, m.price], [t1.bar, t1.price], [m.bar, m.price], [t2.bar, t2.price], [t2.bar, m.price]]
        p.labels.push([(t1.bar + t2.bar) / 2, peak, top, p.name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// Triple top (bottom): low, high, low, high, low, high (mirrored), three level peaks, then a close through the lower of the two middle lows.
triples(cx, top) =>
    z = cx.z
    s = top ? 1 : -1
    out = []
    for k = 0 to z.size - 6
        w0 = z[k]
        w1 = z[k + 1]
        w2 = z[k + 2]
        w3 = z[k + 3]
        w4 = z[k + 4]
        w5 = z[k + 5]
        if w1.high != top
            continue
        hi = max(w1.price, w3.price, w5.price)
        lo = min(w1.price, w3.price, w5.price)
        peak = top ? hi : lo
        neckY = top ? min(w2.price, w4.price) : max(w2.price, w4.price)
        height = (peak - neckY) * s
        if height <= 0
            continue
        if hi - lo > tops / 100 * height or abs(w2.price - w4.price) > minima / 100 * height
            continue
        if (w1.price - w0.price) * s < trendHeight / 100 * height or (neckY - w0.price) * s <= 0
            continue
        r = followOne(w5.bar, flat(neckY), top, peak, height)
        if r is na
            continue
        p = makePattern(cx, top ? 'Triple Top' : 'Triple Bottom', #673ab7, [w0, w1, w2, w3, w4, w5], k)
        endBar = r.brk is na ? w5.bar : r.brk
        p.path.push([endBar, neckY])
        p.lines.push([[w1.bar, neckY], [endBar, neckY]])
        p.neck = true
        p.shade = [[w1.bar, neckY], [w1.bar, w1.price], [w2.bar, w2.price], [w3.bar, w3.price], [w4.bar, w4.price], [w5.bar, w5.price], [w5.bar, neckY]]
        p.labels.push([w3.bar, peak, top, p.name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// Head and shoulders (inverse when not top): low, shoulder, low, head, low, shoulder; a nearly level neckline under it,
// then a close through the neckline.
headShoulders(cx, top) =>
    z = cx.z
    s = top ? 1 : -1
    out = []
    for k = 0 to z.size - 6
        p0 = z[k]
        ls = z[k + 1]
        n1 = z[k + 2]
        head = z[k + 3]
        n2 = z[k + 4]
        rs = z[k + 5]
        if ls.high != top
            continue
        if (head.price - ls.price) * s <= 0 or (head.price - rs.price) * s <= 0
            continue
        neck = lineOf(n1, n2)
        hh = (head.price - lineAt(neck, head.bar)) * s
        if hh <= 0
            continue
        // The neckline rises or falls less than half the head's height between its points; the shoulders stand above it
        // and are level within half the head's height.
        if abs(n2.price - n1.price) > 0.5 * hh
            continue
        lsh = (ls.price - lineAt(neck, ls.bar)) * s
        rsh = (rs.price - lineAt(neck, rs.bar)) * s
        if lsh <= 0 or rsh <= 0 or abs(ls.price - rs.price) > 0.5 * hh or lsh > hh * 0.95 or rsh > hh * 0.95
            continue
        if (ls.price - p0.price) * s < trendHeight / 100 * hh or (lineAt(neck, p0.bar) - p0.price) * s <= 0
            continue
        r = followOne(rs.bar, neck, top, rs.price, hh)
        if r is na
            continue
        p = makePattern(cx, top ? 'Head and Shoulders' : 'Inverse Head and Shoulders', #9c27b0, [p0, ls, n1, head, n2, rs], k)
        // The neckline runs from where the first price line meets it to where the last price line (from the right shoulder
        // to the next swing) crosses it.
        start = crossAt(neck, [p0.bar, p0.price], [ls.bar, ls.price])
        nx = k + 6 < z.size ? z[k + 6] : na
        if r.brk is not na and nx is not na and (lineAt(neck, nx.bar) - nx.price) * s > 0
            finish = crossAt(neck, [rs.bar, rs.price], [nx.bar, nx.price])
        else if r.brk is not na
            finish = [r.brk, lineAt(neck, r.brk)]
        else
            finish = [rs.bar, rs.price]
        p.path.push(finish)
        p.lines.push([start, [finish[0], lineAt(neck, finish[0])]])
        p.neck = true
        // The target hangs from where the neckline ends.
        tx = max(finish[0], rs.bar)
        for t in r.targets
            p.targets.push({ bar: tx, from: lineAt(neck, tx), price: lineAt(neck, tx) - s * hh, end: max(t.end, finish[0] + 1) })
        p.shade = [start, [ls.bar, ls.price], [n1.bar, n1.price], [head.bar, head.price], [n2.bar, n2.price], [rs.bar, rs.price], [finish[0], lineAt(neck, finish[0])]]
        p.labels.push([ls.bar, ls.price, top, 'Left Shoulder'])
        p.labels.push([head.bar, head.price, top, 'Head'])
        p.labels.push([rs.bar, rs.price, top, 'Right Shoulder'])
        p.status = r.status
        out.push(p)
    out

// Rectangle: four alternating swings with level tops and level bottoms, then a close beyond either side.
rectangles(cx) =>
    z = cx.z
    out = []
    for k = 0 to z.size - 4
        w = [z[k], z[k + 1], z[k + 2], z[k + 3]]
        tops = []
        bottoms = []
        for q in w
            if q.high
                tops.push(q.price)
            else
                bottoms.push(q.price)
        topAvg = tops.sum() / tops.size
        botAvg = bottoms.sum() / bottoms.size
        h = topAvg - botAvg
        if h <= 0
            continue
        tol = deviation / 100 * h
        loose = false
        for v in tops
            if abs(v - topAvg) > tol
                loose = true
        for v in bottoms
            if abs(v - botAvg) > tol
                loose = true
        if loose
            continue
        a = w[0].bar
        b = w[3].bar
        upLine = flat(topAvg)
        dnLine = flat(botAvg)
        if not clean(upLine, a, b, true, tol) or not clean(dnLine, a, b, false, tol)
            continue
        r = followTwo(b, upLine, dnLine, h, h, na)
        if r is na
            continue
        p = makePattern(cx, 'Rectangle', #3f51b5, w, k)
        endBar = r.brk is na ? b : r.brk
        p.lines.push([[a, topAvg], [endBar, topAvg]])
        p.lines.push([[a, botAvg], [endBar, botAvg]])
        p.shade = [[a, topAvg], [endBar, topAvg], [endBar, botAvg], [a, botAvg]]
        p.labels.push([(a + b) / 2, topAvg, true, p.name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// Triangle: five alternating swings between converging lines (not a wedge: the lines slope against each other, or one is
// flat), the middle swing within the deviation of its line, then a close beyond either line.
triangles(cx) =>
    z = cx.z
    out = []
    for k = 0 to z.size - 5
        w = [z[k], z[k + 1], z[k + 2], z[k + 3], z[k + 4]]
        bd = bounds(w)
        if bd is na
            continue
        upLine = bd.up
        dnLine = bd.dn
        a = w[0].bar
        b = w[4].bar
        h0 = lineAt(upLine, a) - lineAt(dnLine, a)
        h1 = lineAt(upLine, b) - lineAt(dnLine, b)
        if h0 <= 0 or h1 <= 0 or h1 >= h0 * 0.8
            continue
        su = slopeOf(upLine)
        sd = slopeOf(dnLine)
        flatSlope = (h0 * 0.02) / max(b - a, 1)
        if not (su <= flatSlope and sd >= -flatSlope)
            continue
        mid = w[2]
        midLine = mid.high ? upLine : dnLine
        if abs(mid.price - lineAt(midLine, mid.bar)) > deviation / 100 * (lineAt(upLine, mid.bar) - lineAt(dnLine, mid.bar))
            continue
        tol = h1 * 0.02
        if not clean(upLine, a, b, true, tol) or not clean(dnLine, a, b, false, tol)
            continue
        r = followTwo(b, upLine, dnLine, h0, h0, meetAt(upLine, dnLine))
        if r is na
            continue
        p = makePattern(cx, 'Triangle', #009688, w, k)
        channel(p, upLine, dnLine, a, r.brk is na ? b : r.brk)
        p.labels.push([(a + b) / 2, max(lineAt(upLine, (a + b) / 2), highestOf(w)), true, p.name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// Rising wedge (falling when not rising): four alternating swings, both lines sloping the same way and closing in by the
// width ratio. Rising: a close under the lower line forms it, the upper line's break fails it (falling is the mirror).
wedges(cx, rising) =>
    z = cx.z
    out = []
    for k = 0 to z.size - 4
        w = [z[k], z[k + 1], z[k + 2], z[k + 3]]
        bd = bounds(w)
        if bd is na
            continue
        upLine = bd.up
        dnLine = bd.dn
        a = w[0].bar
        b = w[3].bar
        h0 = lineAt(upLine, a) - lineAt(dnLine, a)
        h1 = lineAt(upLine, b) - lineAt(dnLine, b)
        if h0 <= 0 or h1 <= 0 or (h0 - h1) / h0 < widthRatio / 100
            continue
        su = slopeOf(upLine)
        sd = slopeOf(dnLine)
        sloped = rising ? su > 0 and sd > su : sd < 0 and su < sd
        if not sloped
            continue
        tol = h1 * 0.02
        if not clean(upLine, a, b, true, tol) or not clean(dnLine, a, b, false, tol)
            continue
        fail = rising ? max(lineAt(upLine, b), highestOf(w)) : min(lineAt(dnLine, b), lowestOf(w))
        r = followOne(b, rising ? dnLine : upLine, rising, fail, h0)
        if r is na
            continue
        p = makePattern(cx, rising ? 'Rising Wedge' : 'Falling Wedge', #4caf50, w, k)
        channel(p, upLine, dnLine, a, r.brk is na ? b : r.brk)
        p.labels.push([(a + b) / 2, highestOf(w), true, p.name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// Bullish (bearish when not bull) flag or pennant: a pole from one swing to the next, then four flag swings in a parallel
// channel (flag) or a closing triangle (pennant), breaking out the way the pole went.
flags(cx, bull, pennant) =>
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
        if pennant
            if not (h1 < h0 * 0.8 and su <= 0 and sd >= 0)
                continue
        else if abs(su - sd) * (b - a) > deviation / 100 * h0 or ((su + sd) / 2) * s > (h0 * 0.02) / max(b - a, 1)
            // Parallel within the deviation (of the channel height over the flag), sloping against the pole or flat.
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
        name = (bull ? 'Bullish ' : 'Bearish ') + (pennant ? 'Pennant' : 'Flag')
        p = makePattern(cx, name, pennant ? #e91e63 : #ff9800, w, k)
        channel(p, upLine, dnLine, a, r.brk is na ? b : r.brk)
        p.labels.push([a, w[1].price, bull, name])
        p.status = r.status
        p.targets = r.targets
        out.push(p)
    out

// Cup and handle (inverted when not cup): two rims, the cup's lowest point between them, then a handle down to a low and a
// lower rim. A close through the handle line forms it.
cups(cx, cup) =>
    z = cx.z
    s = cup ? 1 : -1
    out = []
    // The rims are the same kind of swing, any number of swings apart.
    for i = 0 to z.size - 1
        if z[i].high != cup
            continue
        c1 = z[i]
        for j = i + 2 to max(z.size - 1, i + 1) by 2
            c3 = z[j]
            if c3.bar - c1.bar < 20
                continue
            // The bottom: the extreme between the rims.
            bb = c1.bar
            bp = c1.price
            for q = c1.bar to c3.bar
                v = cup ? lows[q] : highs[q]
                if (v - bp) * s < 0
                    bb = q
                    bp = v
            depth = abs(min(c1.price, c3.price) * s - bp * s)
            rim = cup ? max(c1.price, c3.price) : min(c1.price, c3.price)
            if depth <= 0 or abs(c1.price - c3.price) > deviation / 100 * depth
                continue
            // Nothing between the rims beyond them (a cup, not a new high).
            beyond = false
            for q = c1.bar + 1 to c3.bar - 1
                if (cup ? highs[q] - rim : rim - lows[q]) > 0.02 * depth
                    beyond = true
                    break
            if beyond
                continue
            // Rounded: the bottom sits in the middle half of the cup.
            rel = (bb - c1.bar) / (c3.bar - c1.bar)
            if not (rel >= 0.25 and rel <= 0.75)
                continue
            if cupOn and depth > cupRollback / 100 * abs(rim)
                continue
            // The handle: the next swing (a pullback), then a lower rim.
            hl = j + 1 < z.size ? z[j + 1] : na
            c4 = j + 2 < z.size ? z[j + 2] : na
            if hl is na or c4 is na
                continue
            pull = (c3.price - hl.price) * s
            if pull <= 0 or pull > handleRollback / 100 * depth or (c4.price - c3.price) * s > 0
                continue
            if c4.bar - c3.bar > c3.bar - c1.bar
                continue
            handleLine = lineOf(c3, c4)
            r = followOne(c4.bar, handleLine, not cup, hl.price, depth)
            if r is na
                continue
            p = makePattern(cx, cup ? 'Cup and Handle' : 'Inverted Cup and Handle', #00bcd4, [c1, { bar: bb, price: bp, high: not cup }, c3, hl, c4], j)
            p.progress = cx.live and j + 3 == z.size
            p.pivotBars = [c1.bar, c3.bar, hl.bar, c4.bar]
            // The cup as a rounded curve through the rims and the bottom.
            curve = []
            for q = 0 to 24
                x = c1.bar + (c3.bar - c1.bar) * q / 24
                rimPt = x <= bb ? c1 : c3
                u = min(abs((x - bb) / (rimPt.bar - bb)), 1)
                curve.push([x, bp + (rimPt.price - bp) * u * u])
            endBar = r.brk is na ? c4.bar : r.brk
            p.shade = curve.copy()
            p.path = curve
            p.path.push([hl.bar, hl.price])
            p.path.push([c4.bar, c4.price])
            p.path.push([endBar, lineAt(handleLine, endBar)])
            p.dotted = p.progress ? p.path.size - 3 : 1000000
            p.lines.push([[c3.bar, c3.price], [endBar, lineAt(handleLine, endBar)]])
            p.labels.push([(c1.bar + c3.bar) / 2, rim, cup, p.name])
            p.status = r.status
            p.targets = r.targets
            out.push(p)
            break
    out

// Across kinds: of two patterns covering mostly the same candles, the one with more points stays.
acrossKinds(found) =>
    found.sort((a, b) => b.path.size != a.path.size ? b.path.size - a.path.size : b.finish - a.finish)
    kept = []
    for p in found
        clash = false
        for k in kept
            overlapFrom = max(p.begin, k.begin)
            overlapTo = min(p.finish, k.finish)
            shorter = max(min(p.finish - p.begin, k.finish - k.begin), 1)
            if overlapTo > overlapFrom and (overlapTo - overlapFrom) * 2 > shorter
                clash = true
        if not clash
            kept.push(p)
    kept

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
    found = []
    for kindFound in [flags(cx, false, false), flags(cx, true, false), cups(cx, true), cups(cx, false), doubles(cx, false), doubles(cx, true), headShoulders(cx, true), headShoulders(cx, false), flags(cx, false, true), flags(cx, true, true), rectangles(cx), triangles(cx), triples(cx, false), triples(cx, true), wedges(cx, false), wedges(cx, true)]
        for p in pickPatterns(kindFound, 'All')
            found.push(p)
    drawPatterns(pickPatterns(acrossKinds(found), showPatterns), showTargets)
`;export{n as default};
