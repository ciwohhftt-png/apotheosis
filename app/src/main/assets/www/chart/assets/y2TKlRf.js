const e=`indicator('Rob Booker - Intraday Pivot Points', overlay = true)

lookBack = input(5, 'Look Back', max = 10000)
p1 = input(60, 'Period One')
p2 = input(240, 'Period Two')
p3 = input(480, 'Period Three')

// The pivot of a period is (high + low + close) / 3 of the period before it. Its line runs across the period it
// belongs to. Periods are cut from midnight UTC, in minutes. A period no longer than a candle draws nothing, and a
// period that follows a gap in the data (no candles in the one before) has no line.
pivots(minutes) =>
    keep list = []
    keep periodKey = na
    keep periodHigh = high
    keep periodLow = low
    keep lastClose = close
    span = minutes * 60000
    if span > timeframeMs + 1
        key = floor(time / span)
        if na(periodKey)
            list.push({ from: index, right: na, price: na, end: na })
        else if key != periodKey
            // The period before is over: its line stops where the new one starts
            list[-1].right = index
            follows = key == periodKey + 1
            price = follows ? (periodHigh + periodLow + lastClose) / 3 : na
            list.push({ from: index, right: na, price: price, end: (key + 1) * span })
            periodHigh := high
            periodLow := low
        else
            periodHigh := max(periodHigh, high)
            periodLow := min(periodLow, low)
        periodKey := key
        lastClose := close
    list

// Once, at the newest candle: the lines of the periods that end within Look Back days of it. The newest period's line
// goes on past the last candle to where the period ends.
drawLines(list, color) =>
    horizon = time - lookBack * 86400000
    for z in list
        if not na(z.price) and z.end > horizon
            right = na(z.right) ? index + max((z.end - time) / timeframeMs, 0) : z.right
            segment(z.from, z.price, right, z.price, color, 2)

one = pivots(p1)
four = pivots(p2)
eight = pivots(p3)
if isLast
    group('One hour Pivots', 'lines')
    drawLines(one, #2962ff)
    group('Four hour Pivots', 'lines')
    drawLines(four, #009688)
    group('Eight hour Pivots', 'lines')
    drawLines(eight, #f44336)
`;export{e as default};
