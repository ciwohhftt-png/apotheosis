const n=`indicator('Elliott Wave Chart Pattern', overlay = true)

invert = input(false, 'Invert pattern')
progress = input(false, 'In progress')
lengthType = input('Absolute', 'Length type', ['Absolute', 'Percent'])
showProjections = input(false, 'Show projections')

// The chart's highs and lows, one item for each candle: a candle's number is its place in the list.
keep highs = []
keep lows = []
highs.push(high)
lows.push(low)
candles = candleCount

// Swing candidates on two scales: main waves use a top (or bottom) with 21 candles on each side, sub-waves 5.
// Each is known that many candles later. Of equal values the first is the swing, as in the chart's own pivots.
keep wide = []
keep narrow = []
wideTop = pivotHigh(21, 21)
if wideTop is not na
    wide.push({ bar: index - 21, price: wideTop, high: true })
wideBottom = pivotLow(21, 21)
if wideBottom is not na
    wide.push({ bar: index - 21, price: wideBottom, high: false })
narrowTop = pivotHigh(5, 5)
if narrowTop is not na
    narrow.push({ bar: index - 5, price: narrowTop, high: true })
narrowBottom = pivotLow(5, 5)
if narrowBottom is not na
    narrow.push({ bar: index - 5, price: narrowBottom, high: false })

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

// A price with thousands separators and \`dec\` decimals (a minus sign is the true minus).
priceText(x, dec) =>
    scaled = floor(abs(x) * 10 ^ dec + 0.5)
    body = text(scaled / 10 ^ dec, dec > 0 ? '#,##0.' + part('000000000', 0, min(dec, 9)) : '#,##0')
    (x < 0 and scaled != 0 ? '−' : '') + body

// A wave's length from swing a to swing b in the pattern's direction (s is 1 up, -1 down): the price change, or its percent
// of a's price when Length type is Percent.
wave(a, b, s) =>
    d = (b.price - a.price) * s
    lengthType == 'Percent' and a.price != 0 ? d / abs(a.price) * 100 : d

// Whether the swings w (2 to 6) start a valid impulse: wave 2 retraces less than wave 1, wave 3 passes wave 1's end,
// wave 4 stays beyond wave 1's end, wave 3 is not the shortest of 1, 3 and 5.
impulseOk(w, s) =>
    n = w.size
    if n < 2 or wave(w[0], w[1], s) <= 0
        return false
    if n >= 3 and not (-wave(w[1], w[2], s) > 0 and -wave(w[1], w[2], s) < wave(w[0], w[1], s))
        return false
    if n >= 4 and not (wave(w[2], w[3], s) > 0 and (w[3].price - w[1].price) * s > 0)
        return false
    if n >= 5 and not (-wave(w[3], w[4], s) > 0 and (w[4].price - w[1].price) * s > 0)
        return false
    if n >= 6
        w1 = wave(w[0], w[1], s)
        w3 = wave(w[2], w[3], s)
        w5 = wave(w[4], w[5], s)
        if w5 <= 0 or (w3 < w1 and w3 < w5)
            return false
    true

// Whether the swings w (2 to 4) after an impulse start a zigzag a, b, c: b shorter than a, c beyond a's end.
zigzagOk(w, s) =>
    n = w.size
    if n < 2 or wave(w[0], w[1], s) >= 0
        return false
    if n >= 3
        a = -wave(w[0], w[1], s)
        b = wave(w[1], w[2], s)
        if not (b > 0 and b < a)
            return false
    n < 4 or (w[3].price - w[1].price) * s < 0

// Waves on the alternating swings: impulses 1 to 5 and zigzags a, b, c right after them. Bullish impulses start at a low
// (Invert pattern looks for the mirror). Each is [is an impulse, its swings].
findWaves(z) =>
    up = not invert
    s = up ? 1 : -1
    out = []
    k = 0
    while k + 5 < z.size
        w = z.slice(k, k + 6)
        if w[0].high == up or not impulseOk(w, s)
            k += 1
            continue
        out.push([true, w])
        if k + 9 <= z.size
            abc = z.slice(k + 5, k + 9)
            if zigzagOk(abc, s)
                out.push([false, abc])
        k += 5
    out

// The unfinished pattern at the end of the swings (In progress): an impulse of 3 or 4 waves after the last complete
// pattern, or a zigzag of 2 waves right after a complete impulse.
openWaves(z, done) =>
    s = invert ? -1 : 1
    prev = done.size > 0 ? done[done.size - 1] : na
    prevEnd = prev is not na and prev[1].size > 0 ? prev[1][prev[1].size - 1].bar : na
    // A zigzag after the last impulse.
    if prev is not na and prev[0]
        endBar = prev[1][5].bar
        at = -1
        for q = 0 to z.size - 1
            if z[q].bar == endBar
                at = q
                break
        if at >= 0
            tail = z.slice(at)
            if tail.size == 3 and zigzagOk(tail, s)
                return [false, tail]
    for count in [5, 4]
        if z.size < count
            continue
        w = z.slice(z.size - count)
        if prevEnd is not na and w[0].bar < prevEnd
            continue
        if w[0].high == invert and impulseOk(w, s)
            return [true, w]
    na

// Projected swings of the waves still to come in an unfinished pattern: 0.382 for corrections, wave 5 = wave 1 after an
// extended wave 3 (over 1.618 times wave 1), else 0.618 times the height of waves 1 to 3; wave c as long as wave a, in
// price and in candles.
projected(impulse, pts) =>
    out = []
    lastP = pts[pts.size - 1]
    at = [lastP.bar, lastP.price]
    if impulse and pts.size >= 4
        w1 = pts[1].price - pts[0].price
        w3 = pts[3].price - pts[2].price
        if pts.size == 4
            // Wave 4: 0.382 of wave 3 back, as long in candles as wave 2.
            at = [at[0] + max(abs(pts[2].bar - pts[1].bar), 1), pts[3].price - 0.382 * w3]
            out.push(at)
        w5 = abs(w3) > 1.618 * abs(w1) ? w1 : 0.618 * (pts[3].price - pts[0].price)
        out.push([at[0] + max(abs(pts[1].bar - pts[0].bar), 1), at[1] + w5])
    else if not impulse and pts.size >= 2
        out.push([at[0] + max(abs(pts[1].bar - pts[0].bar), 1), lastP.price + (pts[1].price - pts[0].price)])
    out

mainNames = [['(1)', '(2)', '(3)', '(4)', '(5)'], ['(a)', '(b)', '(c)']]
subNames = [['1', '2', '3', '4', '5'], ['a', 'b', 'c']]

// Draws the waves of one scale: main (21 candles each side, thick) or sub (5, thin and small).
showWaves(cands, len, main) =>
    if candles < 2 * len + 3
        return na
    from = max(candles - 600, 0)
    z = alternate(cands.filter(c => c.bar >= from))
    // In progress adds the running extreme after the last swing as a swing not yet confirmed.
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
    found = findWaves(z)
    openAt = found.size
    unfinished = progress ? openWaves(z, found) : na
    if unfinished is not na
        found.push(unfinished)
    liveBar = live and z.size > 0 ? z[z.size - 1].bar : na
    for [qPat, item] in found
        impulse = item[0]
        pts = item[1]
        names = (main ? mainNames : subNames)[impulse ? 0 : 1]
        path = []
        for q in pts
            path.push([q.bar, q.price])
        dotted = liveBar is not na and pts.size > 0 and pts[pts.size - 1].bar == liveBar
        tint = impulse ? #2962ff : #787b86
        thick = main ? 2 : 1
        group('Lines', 'lines')
        if dotted
            polyline(path.slice(0, path.size - 1), color = tint, width = thick)
            polyline(path.slice(path.size - 2), color = tint, width = thick, style = 'dotted')
        else
            polyline(path, color = tint, width = thick)
        group('Pane labels', 'labels')
        for q = 0 to pts.size - 2
            p = pts[q + 1]
            move = p.price - pts[q].price
            tip = names[q] + ': ' + (lengthType == 'Percent' and pts[q].price != 0 ? priceText(move / pts[q].price * 100, 2) + '%' : priceText(move, decimals))
            label(names[q], p.price, x = p.bar, color = tint, size = main ? 'normal' : 'small', place = p.high ? 'above' : 'below', shape = 'none', tip = tip)
        // Show projections: the waves still to come of the unfinished pattern, dotted, with their marks.
        if showProjections and qPat == openAt and unfinished is not na
            ahead = projected(impulse, pts)
            group('Lines', 'lines')
            polyline([path[path.size - 1]].concat(ahead), color = tint, width = thick, style = 'dotted')
            group('Pane labels', 'labels')
            high = pts.size > 0 and not pts[pts.size - 1].high
            for q = 0 to ahead.size - 1
                name = names[pts.size - 1 + q]
                if name is na
                    break
                label(name, ahead[q][1], x = ahead[q][0], color = tint, size = main ? 'normal' : 'small', place = high ? 'above' : 'below', shape = 'none')
                high = not high

if isLast and candles >= 13
    showWaves(wide, 21, true)
    showWaves(narrow, 5, false)
`;export{n as default};
