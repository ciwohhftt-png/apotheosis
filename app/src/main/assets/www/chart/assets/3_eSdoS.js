const n=`indicator('Auto Trend Detector', overlay = true)

length = input(10, 'Pivot Length', min = 2, max = 100)
upColor = input(#089981, 'Uptrend', group = 'Colors')
rangeColor = input(#787b86, 'Range', group = 'Colors')
downColor = input(#f23645, 'Downtrend', group = 'Colors')

// The chart's highs and lows, one item for each candle: a candle's number is its place in the list.
keep highs = []
keep lows = []
highs.push(high)
lows.push(low)
candles = candleCount

// Swings: a top (or bottom) with \`length\` candles on each side, known \`length\` candles later.
// Of equal values the first is the swing, as in the chart's own pivots.
keep candidates = []
topSwing = pivotHigh(length, length)
if topSwing is not na
    candidates.push({ bar: index - length, price: topSwing, high: true })
bottomSwing = pivotLow(length, length)
if bottomSwing is not na
    candidates.push({ bar: index - length, price: bottomSwing, high: false })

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

lineOf(a, b) => { x1: a.bar, y1: a.price, x2: b.bar, y2: b.price }
slopeOf(l) => abs(l.x2 - l.x1) < 0.000000000001 ? 0 : (l.y2 - l.y1) / (l.x2 - l.x1)
lineAt(l, x) => l.y1 + slopeOf(l) * (x - l.x1)

// The newest candle: look at the last 600 candles' swings.
if isLast and candles >= 2 * length + 3
    from = max(candles - 600, 0)
    z = alternate(candidates.filter(c => c.bar >= from))
    tops = z.filter(p => p.high)
    bottoms = z.filter(p => not p.high)
    if z.size >= 4 and tops.size >= 2 and bottoms.size >= 2
        // The trend of the last swings: higher highs and higher lows, lower ones, else a range.
        h1 = tops[tops.size - 2].price
        h2 = tops[tops.size - 1].price
        l1 = bottoms[bottoms.size - 2].price
        l2 = bottoms[bottoms.size - 1].price
        trend = h2 > h1 and l2 > l1 ? 1 : h2 < h1 and l2 < l1 ? -1 : 0
        tint = trend == 1 ? upColor : trend == -1 ? downColor : rangeColor
        upLine = lineOf(tops[tops.size - 2], tops[tops.size - 1])
        dnLine = lineOf(bottoms[bottoms.size - 2], bottoms[bottoms.size - 1])
        a = min(tops[tops.size - 2].bar, bottoms[bottoms.size - 2].bar)
        last = candles - 1
        group('Fills', 'fills')
        polyline([[a, lineAt(upLine, a)], [last, lineAt(upLine, last)], [last, lineAt(dnLine, last)], [a, lineAt(dnLine, a)]], fill = fade(tint, 12), closed = true, width = 1)
        group('Lines', 'lines')
        for l in [upLine, dnLine]
            segment(a, lineAt(l, a), last, lineAt(l, last), color = tint, width = 2, extend = 'right')
        group('Pane labels', 'labels')
        x = (a + last) / 2
        label(trend == 1 ? 'Uptrend' : trend == -1 ? 'Downtrend' : 'Range', max(lineAt(upLine, x), lineAt(dnLine, x)), x = x, color = tint, textColor = white, size = 'small', place = 'above', shape = 'tag')
`;export{n as default};
