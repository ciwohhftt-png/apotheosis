const n=`indicator('Auto Trendlines', overlay = true)

breakout = input(3, 'Bars to Breakout', max = 100)
size = input('Both', 'Line Size', ['Small', 'Large', 'Both'])
showPivots = input(false, 'Show Pivots')
supportColor = input(#4caf50, 'Support', group = 'Colors', inline = 'cols')
resistanceColor = input(#f23645, 'Resistance', group = 'Colors', inline = 'cols')

// What the lines are worked out from, kept per candle: prices, the average range, and the candles of tops and bottoms
// (a top or bottom is known only after as many candles as stand on each side of it).
keep highs = []
keep lows = []
keep closes = []
keep ranges = []
keep tops3 = []
keep bottoms3 = []
keep tops5 = []
keep bottoms5 = []
keep tops25 = []
keep bottoms25 = []
highs.push(high)
lows.push(low)
closes.push(close)
ranges.push(atr(14))
top3 = pivotHigh(high, 3, 3)
bottom3 = pivotLow(low, 3, 3)
top5 = pivotHigh(high, 5, 5)
bottom5 = pivotLow(low, 5, 5)
top25 = pivotHigh(high, 25, 25)
bottom25 = pivotLow(low, 25, 25)
if not na(top3)
    tops3.push(index - 3)
if not na(bottom3)
    bottoms3.push(index - 3)
if not na(top5)
    tops5.push(index - 5)
if not na(bottom5)
    bottoms5.push(index - 5)
if not na(top25)
    tops25.push(index - 25)
if not na(bottom25)
    bottoms25.push(index - 25)

// Swings must alternate: a swing of the kind the last one is replaces it when it goes further (a tie keeps the earlier one).
addSwing(out, swing) =>
    last = out.size > 0 ? out[out.size - 1] : na
    if out.size > 0 and last.top == swing.top
        if swing.top ? swing.price > last.price : swing.price < last.price
            out[out.size - 1] = swing
    else if out.size == 0 or last.bar != swing.bar
        out.push(swing)

// The tops and bottoms of one size, merged by candle (a top first when both are on one candle) and made to alternate. Those
// before the newest 5000 candles are left out.
swingsOf(topBars, bottomBars, firstBar, out) =>
    i = 0
    j = 0
    while i < topBars.size or j < bottomBars.size
        if j >= bottomBars.size or (i < topBars.size and topBars[i] <= bottomBars[j])
            if topBars[i] >= firstBar
                addSwing(out, { bar: topBars[i], price: highs[topBars[i]], top: true })
            i += 1
        else
            if bottomBars[j] >= firstBar
                addSwing(out, { bar: bottomBars[j], price: lows[bottomBars[j]], top: false })
            j += 1

// The same, without the swings that are too small: a move from the last swing that is no more than \`mult\` times the average
// range of the two does not count.
bigSwings(topBars, bottomBars, firstBar, mult, out) =>
    merged = []
    swingsOf(topBars, bottomBars, firstBar, merged)
    for s in merged
        skip = false
        if out.size > 0
            last = out[out.size - 1]
            reach = max(ranges[s.bar], ranges[last.bar])
            if last.top != s.top and not na(reach) and abs(s.price - last.price) <= mult * reach
                skip := true
        if not skip
            addSwing(out, s)

// The line's price at a candle.
priceAt(t, x) => t.a.price + ((t.b.price - t.a.price) * (x - t.a.bar)) / (t.b.bar - t.a.bar)

// Whether the close of candle x is beyond the line (above a resistance line, under a support line).
beyond(t, x) => t.a.top ? closes[x] > priceAt(t, x) : closes[x] < priceAt(t, x)

// The lines through two swings of one kind, two apart in the list: the candles between hold no close beyond the line; it ends at
// the candle that breaks it (\`breakout\` closes in a row), or runs on; one that would run on for over twice its length stops at
// its second swing. Touches count the small tops (bottoms) close to it.
linesOf(large, firstBar, lines) =>
    z = []
    if large
        bigSwings(tops25, bottoms25, firstBar, 5, z)
    else
        bigSwings(tops5, bottoms5, firstBar, 2, z)
    n = candleCount
    for i = 0 to z.size - 1
        if i + 2 >= z.size
            break
        a = z[i]
        b = z[i + 2]
        if b.top == a.top and b.bar > a.bar
            t = { a: a, b: b, large: large, end: b.bar, open: false, touches: 0 }
            clean = true
            for j = a.bar to b.bar
                if beyond(t, j)
                    clean := false
                    break
            if clean
                run = 0
                broken = -1
                at = b.bar + 1
                while at < n and broken < 0
                    if beyond(t, at)
                        run += 1
                        if run >= breakout
                            broken := at
                    else
                        run := 0
                    at += 1
                base = b.bar - a.bar
                stop = broken < 0 ? n - 1 : broken
                if stop - b.bar > 2 * base
                    t.end = b.bar
                else
                    t.end = max(stop, b.bar)
                    t.open = broken < 0
                area = (max(ranges[a.bar], 0) + max(ranges[b.bar], 0)) / 4
                for bar in a.top ? tops3 : bottoms3
                    if bar >= firstBar and bar >= a.bar and bar <= t.end
                        v = a.top ? highs[bar] : lows[bar]
                        if abs(v - priceAt(t, bar)) <= area
                            t.touches += 1
                lines.push(t)

// Of lines whose base parts overlap by more than 30 percent, the best stays: more touches, then longer, then the large size,
// then the flatter one.
bestLines(lines, kept) =>
    ranked = []
    for t in lines
        ranked.push({ t: t, touches: t.touches, length: trunc((t.end - t.a.bar) * 1000), large: t.large ? 1 : 0, flat: trunc(-(abs(t.b.price - t.a.price) / (t.b.bar - t.a.bar) * 1e6)) })
    ranked.sort((u, v) => u.touches != v.touches ? v.touches - u.touches : u.length != v.length ? v.length - u.length : u.large != v.large ? v.large - u.large : v.flat - u.flat)
    for r in ranked
        clash = false
        for k in kept
            if k.a.top == r.t.a.top
                first = max(r.t.a.bar, k.a.bar)
                last = min(r.t.b.bar, k.b.bar)
                shorter = min(r.t.b.bar - r.t.a.bar, k.b.bar - k.a.bar)
                if last > first and last - first > 0.3 * shorter
                    clash := true
        if not clash
            kept.push(r.t)

// The lines, worked out and drawn once, on the newest candle.
drawLines() =>
    firstBar = max(candleCount - 5000, 0)
    lines = []
    if size != 'Small'
        largeAll = []
        linesOf(true, firstBar, largeAll)
        bestLines(largeAll, lines)
    if size != 'Large'
        large = lines.copy()
        smallAll = []
        linesOf(false, firstBar, smallAll)
        smallBest = []
        bestLines(smallAll, smallBest)
        // A small line that runs inside a large line's touch area all along is left out.
        for t in smallBest
            inside = false
            for l in large
                if l.a.top == t.a.top
                    area = (max(ranges[l.a.bar], 0) + max(ranges[l.b.bar], 0)) / 4
                    first = max(t.a.bar, l.a.bar)
                    last = min(t.b.bar, l.end)
                    if last > first
                        near = true
                        for j = first to last
                            if not (abs(priceAt(t, j) - priceAt(l, j)) <= area)
                                near := false
                                break
                        if near
                            inside := true
            if not inside
                lines.push(t)
    for t in lines
        segment(t.a.bar, t.a.price, t.end, priceAt(t, t.end), t.a.top ? resistanceColor : supportColor, 2, 'solid', extend = t.open ? 'right' : 'none')
    if showPivots
        for t in lines
            for s in [t.a, t.b]
                label('', s.price, x = s.bar, color = t.a.top ? resistanceColor : supportColor, shape = 'dot', size = 'tiny')

if isLast and candleCount >= 12
    drawLines()
`;export{n as default};
