const n=`indicator('Auto Pitchfork', overlay = true)

depth = input(10, 'Depth', min = 2, max = 500, tip = 'Candles a swing must stand clear of, counting both sides.')
type = input('Original', 'Type', ['Original', 'Schiff', 'Modified Schiff', 'Inside'])
transparency = input(85, 'Background Transparency', min = 0, max = 100)
extendLeft = input(false, 'Extend left')
medianColor = input(#2962ff, 'Median line', inline = 'med')
medianWidth = input(1, '', max = 4, inline = 'med')
medianStyle = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'med')
pocket = input(true, 'Background only inside the 0.5 lines')
on0 = input(false, '', inline = 'lv0')
ratio0 = input(0.25, '', min = -1000, max = 1000, step = 0.001, inline = 'lv0', when = on0)
col0 = input(#787b86, '', inline = 'lv0', when = on0)
width0 = input(1, '', max = 4, inline = 'lv0', when = on0)
style0 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv0', when = on0)
on1 = input(false, '', inline = 'lv1')
ratio1 = input(0.382, '', min = -1000, max = 1000, step = 0.001, inline = 'lv1', when = on1)
col1 = input(#787b86, '', inline = 'lv1', when = on1)
width1 = input(1, '', max = 4, inline = 'lv1', when = on1)
style1 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv1', when = on1)
on2 = input(true, '', inline = 'lv2')
ratio2 = input(0.5, '', min = -1000, max = 1000, step = 0.001, inline = 'lv2', when = on2)
col2 = input(#2962ff, '', inline = 'lv2', when = on2)
width2 = input(1, '', max = 4, inline = 'lv2', when = on2)
style2 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv2', when = on2)
on3 = input(false, '', inline = 'lv3')
ratio3 = input(0.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv3', when = on3)
col3 = input(#787b86, '', inline = 'lv3', when = on3)
width3 = input(1, '', max = 4, inline = 'lv3', when = on3)
style3 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv3', when = on3)
on4 = input(false, '', inline = 'lv4')
ratio4 = input(0.75, '', min = -1000, max = 1000, step = 0.001, inline = 'lv4', when = on4)
col4 = input(#787b86, '', inline = 'lv4', when = on4)
width4 = input(1, '', max = 4, inline = 'lv4', when = on4)
style4 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv4', when = on4)
on5 = input(true, '', inline = 'lv5')
ratio5 = input(1, '', min = -1000, max = 1000, step = 0.001, inline = 'lv5', when = on5)
col5 = input(#787b86, '', inline = 'lv5', when = on5)
width5 = input(1, '', max = 4, inline = 'lv5', when = on5)
style5 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv5', when = on5)
on6 = input(false, '', inline = 'lv6')
ratio6 = input(1.5, '', min = -1000, max = 1000, step = 0.001, inline = 'lv6', when = on6)
col6 = input(#787b86, '', inline = 'lv6', when = on6)
width6 = input(1, '', max = 4, inline = 'lv6', when = on6)
style6 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv6', when = on6)
on7 = input(false, '', inline = 'lv7')
ratio7 = input(1.75, '', min = -1000, max = 1000, step = 0.001, inline = 'lv7', when = on7)
col7 = input(#787b86, '', inline = 'lv7', when = on7)
width7 = input(1, '', max = 4, inline = 'lv7', when = on7)
style7 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv7', when = on7)
on8 = input(false, '', inline = 'lv8')
ratio8 = input(2, '', min = -1000, max = 1000, step = 0.001, inline = 'lv8', when = on8)
col8 = input(#787b86, '', inline = 'lv8', when = on8)
width8 = input(1, '', max = 4, inline = 'lv8', when = on8)
style8 = input('Solid', '', ['Solid', 'Dashed', 'Dotted'], inline = 'lv8', when = on8)

shows = [on0, on1, on2, on3, on4, on5, on6, on7, on8]
ratios = [ratio0, ratio1, ratio2, ratio3, ratio4, ratio5, ratio6, ratio7, ratio8]
colors = [col0, col1, col2, col3, col4, col5, col6, col7, col8]
widths = [width0, width1, width2, width3, width4, width5, width6, width7, width8]
styles = [style0, style1, style2, style3, style4, style5, style6, style7, style8]
// Swings. A top or bottom is known \`half\` candles after it. A swing of the other kind counts once price has moved from the
// last one by 3 times the average range (ATR 10 at the swing, as a percent of its price); one of the same kind
// replaces the last when it goes further.
half = max(floor(depth / 2), 1)
top = pivotHigh(high, half, half)
bottom = pivotLow(low, half, half)
range10 = atr(10)
need(candle) =>
    r = range10[index - candle]
    c = close[index - candle]
    na(r) or c <= 0 ? 0 : 3 * r / c * 100

keep swings = []
addSwing(candle, price, isTop) =>
    last = swings.size > 0 ? swings[swings.size - 1] : na
    if swings.size == 0
        swings.push({ bar: candle, price: price, top: isTop })
    else if last.top == isTop
        if isTop ? price > last.price : price < last.price
            swings[swings.size - 1] = { bar: candle, price: price, top: isTop }
    else if candle != last.bar and abs(price - last.price) / max(abs(last.price), 1e-12) * 100 >= need(candle)
        swings.push({ bar: candle, price: price, top: isTop })

if not na(top)
    addSwing(index - half, top, true)
if not na(bottom)
    addSwing(index - half, bottom, false)

if isLast and candleCount >= 3 and swings.size > 0
    // After the last swing: the furthest price since it is a swing of the other kind, once it has moved enough.
    end = swings[swings.size - 1]
    if end.bar + 1 <= index
        found = end.bar + 1
        extreme = end.top ? low[index - found] : high[index - found]
        for j = end.bar + 1 to index
            v = end.top ? low[index - j] : high[index - j]
            if end.top ? v < extreme : v > extreme
                found := j
                extreme := v
        addSwing(found, extreme, not end.top)
        // The last swing may also still be running further.
        last = swings[swings.size - 1]
        for j = last.bar + 1 to index
            v = last.top ? high[index - j] : low[index - j]
            if last.top ? v > swings[swings.size - 1].price : v < swings[swings.size - 1].price
                swings[swings.size - 1] = { bar: j, price: v, top: last.top }

if isLast and swings.size >= 3
    older = swings[swings.size - 3]
    mid = swings[swings.size - 2]
    newer = swings[swings.size - 1]
    // The middle of the move from the second to the third swing: the median line runs through it.
    mx = (mid.bar + newer.bar) / 2
    my = (mid.price + newer.price) / 2
    // The four types move where the median starts, as the pitchfork drawing tools do.
    ox = switch type
        'Schiff' => older.bar
        'Modified Schiff' => (older.bar + mid.bar) / 2
        'Inside' => (older.bar + mx) / 2
        => older.bar
    oy = switch type
        'Schiff' => (older.price + mid.price) / 2
        'Modified Schiff' => (older.price + mid.price) / 2
        'Inside' => (older.price + my) / 2
        => older.price
    if abs(mx - ox) >= 1e-9
        slope = (my - oy) / (mx - ox)
        // Lines run to the newest candle (at least one past where they start), then on to the edge.
        end = max(index, mx + 1)
        side = extendLeft ? 'both' : 'right'
        rows = []
        for k = 0 to 8
            if shows[k] and not na(ratios[k])
                rows.push({ ratio: ratios[k], color: colors[k], width: max(widths[k], 1), style: lower(styles[k]) })
        rows.sort(r => r.ratio)
        // The prongs go from the middle toward the second swing and the third.
        prongs = [{ x: mid.bar - mx, y: mid.price - my }, { x: newer.bar - mx, y: newer.price - my }]
        if transparency < 100
            for h in prongs
                px = mx
                py = my
                for r in rows
                    qx = mx + h.x * r.ratio
                    qy = my + h.y * r.ratio
                    if not pocket or abs(r.ratio) <= 0.5
                        polyline([[px, py], [qx, qy], [end, qy + slope * (end - qx)], [end, py + slope * (end - px)]], fill = fade(r.color, 100 - transparency), closed = true)
                    px := qx
                    py := qy
        segment(ox, oy, end, my + slope * (end - mx), medianColor, max(medianWidth, 1), lower(medianStyle), extend = side)
        if ox != older.bar or oy != older.price
            segment(older.bar, older.price, ox, oy, medianColor, 1, 'dashed')
        segment(mid.bar, mid.price, newer.bar, newer.price, medianColor, max(medianWidth, 1), lower(medianStyle))
        for r in rows
            for h in prongs
                qx = mx + h.x * r.ratio
                qy = my + h.y * r.ratio
                reach = max(end, qx + 1)
                segment(qx, qy, reach, qy + slope * (reach - qx), r.color, r.width, r.style, extend = side)
`;export{n as default};
