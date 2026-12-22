const n=`indicator('Auto Fib Extension', overlay = true)

depth = input(10, 'Depth', min = 2, max = 500, tip = 'Candles a swing must stand clear of, counting both sides.')
reverse = input(false, 'Reverse')
extendLeft = input(false, 'Extend Left    |    Extend Right', inline = 'ext')
extendRight = input(true, '', inline = 'ext')
showPrices = input(true, 'Show Prices')
showLevels = input(true, 'Show Levels', inline = 'lvfmt')
format = input('Values', '', ['Values', 'Percent'], inline = 'lvfmt')
labelsPos = input('Left', 'Labels Position', ['Left', 'Right'])
transparency = input(85, 'Background Transparency', min = 0, max = 100)
pocket = input(true, 'Background only between 0.5 and 0.618')
on0 = input(true, '', inline = 'lv0')
lv0 = input(0, '', min = -1000, max = 1000, step = 0.001, inline = 'lv0', when = on0)
col0 = input(#787b86, '', inline = 'lv0', when = on0)
on1 = input(true, '', inline = 'lv0')
lv1 = input(0.236, '', min = -1000, max = 1000, step = 0.001, inline = 'lv0', when = on1)
col1 = input(#787b86, '', inline = 'lv0', when = on1)
on2 = input(true, '', inline = 'lv1')
lv2 = input(0.382, '', min = -1000, max = 1000, step = 0.001, inline = 'lv1', when = on2)
col2 = input(#787b86, '', inline = 'lv1', when = on2)
on3 = input(true, '', inline = 'lv1')
lv3 = input(0.5, '', min = -1000, max = 1000, step = 0.001, inline = 'lv1', when = on3)
col3 = input(#2962ff, '', inline = 'lv1', when = on3)
on4 = input(true, '', inline = 'lv2')
lv4 = input(0.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv2', when = on4)
col4 = input(#2962ff, '', inline = 'lv2', when = on4)
on5 = input(false, '', inline = 'lv2')
lv5 = input(0.65, '', min = -1000, max = 1000, step = 0.001, inline = 'lv2', when = on5)
col5 = input(#787b86, '', inline = 'lv2', when = on5)
on6 = input(true, '', inline = 'lv3')
lv6 = input(0.786, '', min = -1000, max = 1000, step = 0.001, inline = 'lv3', when = on6)
col6 = input(#787b86, '', inline = 'lv3', when = on6)
on7 = input(true, '', inline = 'lv3')
lv7 = input(1, '', min = -1000, max = 1000, step = 0.001, inline = 'lv3', when = on7)
col7 = input(#787b86, '', inline = 'lv3', when = on7)
on8 = input(false, '', inline = 'lv4')
lv8 = input(1.272, '', min = -1000, max = 1000, step = 0.001, inline = 'lv4', when = on8)
col8 = input(#787b86, '', inline = 'lv4', when = on8)
on9 = input(false, '', inline = 'lv4')
lv9 = input(1.414, '', min = -1000, max = 1000, step = 0.001, inline = 'lv4', when = on9)
col9 = input(#787b86, '', inline = 'lv4', when = on9)
on10 = input(true, '', inline = 'lv5')
lv10 = input(1.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv5', when = on10)
col10 = input(#2962ff, '', inline = 'lv5', when = on10)
on11 = input(false, '', inline = 'lv5')
lv11 = input(1.65, '', min = -1000, max = 1000, step = 0.001, inline = 'lv5', when = on11)
col11 = input(#787b86, '', inline = 'lv5', when = on11)
on12 = input(true, '', inline = 'lv6')
lv12 = input(2.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv6', when = on12)
col12 = input(#787b86, '', inline = 'lv6', when = on12)
on13 = input(false, '', inline = 'lv6')
lv13 = input(2.65, '', min = -1000, max = 1000, step = 0.001, inline = 'lv6', when = on13)
col13 = input(#787b86, '', inline = 'lv6', when = on13)
on14 = input(true, '', inline = 'lv7')
lv14 = input(3.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv7', when = on14)
col14 = input(#787b86, '', inline = 'lv7', when = on14)
on15 = input(false, '', inline = 'lv7')
lv15 = input(3.65, '', min = -1000, max = 1000, step = 0.001, inline = 'lv7', when = on15)
col15 = input(#787b86, '', inline = 'lv7', when = on15)
on16 = input(true, '', inline = 'lv8')
lv16 = input(4.236, '', min = -1000, max = 1000, step = 0.001, inline = 'lv8', when = on16)
col16 = input(#787b86, '', inline = 'lv8', when = on16)
on17 = input(false, '', inline = 'lv8')
lv17 = input(4.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv8', when = on17)
col17 = input(#787b86, '', inline = 'lv8', when = on17)
on18 = input(false, '', inline = 'lv9')
lv18 = input(-0.236, '', min = -1000, max = 1000, step = 0.001, inline = 'lv9', when = on18)
col18 = input(#787b86, '', inline = 'lv9', when = on18)
on19 = input(false, '', inline = 'lv9')
lv19 = input(-0.382, '', min = -1000, max = 1000, step = 0.001, inline = 'lv9', when = on19)
col19 = input(#787b86, '', inline = 'lv9', when = on19)
on20 = input(false, '', inline = 'lv10')
lv20 = input(-0.618, '', min = -1000, max = 1000, step = 0.001, inline = 'lv10', when = on20)
col20 = input(#787b86, '', inline = 'lv10', when = on20)
on21 = input(false, '', inline = 'lv10')
lv21 = input(-0.65, '', min = -1000, max = 1000, step = 0.001, inline = 'lv10', when = on21)
col21 = input(#787b86, '', inline = 'lv10', when = on21)

shows = [on0, on1, on2, on3, on4, on5, on6, on7, on8, on9, on10, on11, on12, on13, on14, on15, on16, on17, on18, on19, on20, on21]
values = [lv0, lv1, lv2, lv3, lv4, lv5, lv6, lv7, lv8, lv9, lv10, lv11, lv12, lv13, lv14, lv15, lv16, lv17, lv18, lv19, lv20, lv21]
colors = [col0, col1, col2, col3, col4, col5, col6, col7, col8, col9, col10, col11, col12, col13, col14, col15, col16, col17, col18, col19, col20, col21]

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
    // Levels are measured from the newest swing by the size of the move before it; Reverse measures it against the trend.
    move = reverse ? older.price - mid.price : mid.price - older.price
    rows = []
    for k = 0 to 21
        if shows[k]
            rows.push({ level: values[k], price: newer.price + move * values[k], color: colors[k] })
    rows.sort(r => r.level)
    segment(older.bar, older.price, mid.bar, mid.price, #f23645, 1, 'dashed')
    segment(mid.bar, mid.price, newer.bar, newer.price, #4caf50, 1, 'dashed')
    // Right end: the newest candle, or without Extend Right the length of the first move past the newest swing.
    x1 = max(extendRight ? index : newer.bar + abs(mid.bar - older.bar), newer.bar + 1)
    side = extendLeft and extendRight ? 'both' : extendLeft ? 'left' : extendRight ? 'right' : 'none'
    // The band between neighbouring levels takes the color of the one further from 0.
    if transparency < 100
        for k = 0 to rows.size - 2
            r0 = rows[k]
            r1 = rows[k + 1]
            between = (r0.level == 0.5 and r1.level == 0.618) or (r0.level == 0.618 and r1.level == 0.5)
            if not pocket or between
                far = abs(r1.level) >= abs(r0.level) ? r1.color : r0.color
                box(mid.bar, max(r0.price, r1.price), x1, min(r0.price, r1.price), fade(far, 100 - transparency), extend = side)
    for r in rows
        segment(mid.bar, r.price, x1, r.price, r.color, 1, 'solid', extend = side)
    if showLevels or showPrices
        for r in rows
            // As the built-in: a negative price is written with a true minus sign.
            name = format == 'Percent' ? text(r.level * 100, '0.###') + '%' : text(r.level, '0.###')
            words = (showLevels ? name : '') + (showPrices ? '(' + replace(price(r.price), '-', '−') + ')' : '')
            label(words, r.price, x = labelsPos == 'Right' ? x1 : mid.bar, place = labelsPos == 'Right' ? 'right' : 'left', shape = 'none', color = r.color, size = 'normal')
`;export{n as default};
