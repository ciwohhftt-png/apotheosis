const i=`indicator('Zig Zag', overlay = true)

deviation = input(5.0, 'Move needed to reverse (%)', min = 0.00001, max = 100, step = 0.5)
depth = input(10, 'Pivot legs', min = 2, max = 500)
extend = input(true, 'Extend to last bar')

// A swing is a high (or low) with half the legs on each side no higher (no lower). It is known \`half\` candles later.
half = max(floor(depth / 2), 1)

keep swings = []
// A new swing joins the list when it turns the other way far enough; one of the same kind that goes further takes the
// last one's place.
visit(at, price, isHigh) =>
    if swings.size == 0
        swings.push({ bar: at, price: price, high: isHigh })
    else
        last = swings.last
        if last.high == isHigh
            if (isHigh and price > last.price) or (not isHigh and price < last.price)
                swings[-1] = { bar: at, price: price, high: isHigh }
        else if abs(price - last.price) / max(abs(last.price), 0.000000000001) * 100 >= deviation
            swings.push({ bar: at, price: price, high: isHigh })

if index >= 2 * half
    top = high[half]
    bottom = low[half]
    isTop = not na(top)
    isBottom = not na(bottom)
    for s = 1 to half
        if high[half - s] > top or high[half + s] > top
            isTop := false
        if low[half - s] < bottom or low[half + s] < bottom
            isBottom := false
    if isTop
        visit(index - half, top, true)
    if isBottom
        visit(index - half, bottom, false)

// At the newest candle the swings are drawn where they were, joined by the line; the last one runs on to the close.
if isLast
    points = swings.copy()
    if extend and points.size > 0 and points.last.bar < index
        points.push({ bar: index, price: close, high: false })
    for p in points
        line(p.price, 'Zig Zag', #2962ff, 2, x = p.bar, legend = false, tag = false)
`;export{i as default};
