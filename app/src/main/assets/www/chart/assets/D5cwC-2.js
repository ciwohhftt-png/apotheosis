const e=`indicator('Rob Booker - Missed Pivot Points', overlay = true)

daysBack = input(180, 'Days Back')
showTouched = input(false, 'Show Touched Pivots')

// The pivot of a day, a week or a month is (high + low + close) / 3 of the one before, and it is drawn from the start
// of the period it belongs to. It is "missed" while no candle after that period has traded through it: its line
// runs on to the right edge. With Show Touched the line stops at the first candle that did.
// Not on a timeframe longer than the period.
pivots(isNew, span) =>
    keep list = []
    keep periodHigh = high
    keep periodLow = low
    if timeframeMs <= span + 1
        if isNew and index > 0
            list.push({ from: index, at: time, price: (periodHigh + periodLow + close[1]) / 3, touch: -1 })
        if isNew
            periodHigh := high
            periodLow := low
        else
            periodHigh := max(periodHigh, high)
            periodLow := min(periodLow, low)
        // The newest pivot waits for the period after its own
        for k = 0 to list.size - 2
            z = list[k]
            if z.touch < 0 and low <= z.price and high >= z.price
                z.touch = index
    list

// The lines, once, at the newest candle: those from the last Days Back days
drawLines(list, color) =>
    horizon = time - daysBack * 86400000
    for z in list
        if z.at >= horizon
            if z.touch < 0
                segment(z.from, z.price, index, z.price, color, 2, extend = 'right')
            else if showTouched
                segment(z.from, z.price, z.touch, z.price, color, 2)

daily = pivots(newDay, 86400000)
monthly = pivots(newMonth, 30 * 86400000)
weekly = pivots(newWeek, 7 * 86400000)
if isLast
    group('Daily Pivots', 'lines')
    drawLines(daily, #2962ff)
    group('Monthly Pivots', 'lines')
    drawLines(monthly, #f44336)
    group('Weekly Pivots', 'lines')
    drawLines(weekly, #009688)
`;export{e as default};
