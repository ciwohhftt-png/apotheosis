const o=`indicator('Rob Booker - Ziv Ghost Pivots', overlay = true)

show4h = input(true, 'Show Next 4 HR Pivot')
showDay = input(true, 'Show Next Day (8 HR) Pivot')
showWeek = input(true, 'Show Next Week Pivot')
showMonth = input(true, 'Show Next Month Pivot')

line(close, 'Close Price', #00bcd4)

// The candles of one span (4 hours, a day, a week, a month) and its pivot, (high + low + close) / 3 of the whole span.
// That is known when the span ends: then it is written back over all of its candles (x =). The span still running is
// written at the newest candle, from what it has so far.
spans(key) =>
    keep from = 0
    keep top = high
    keep bottom = low
    out = []
    if index > 0 and key != key[1]
        out.push({ from: from, to: index - 1, pivot: (top + bottom + close[1]) / 3 })
        from := index
        top := high
        bottom := low
    else if index > 0
        top := max(top, high)
        bottom := min(bottom, low)
    if isLast
        out.push({ from: from, to: index, pivot: (top + bottom + close) / 3 })
    out

// A span shorter than the candles has no pivot. Days count from 00:00 UTC, weeks from Monday.
day = floor(time / 86400000)
if timeframeMs <= 14400001
    for s in spans(floor(time / 14400000))
        for i = s.from to s.to
            if show4h
                mark(true, '8', #00bcd4, 'none', at = s.pivot, x = i, size = 'xs', name = 'Chars', legend = true)
if timeframeMs <= 86400001
    for s in spans(day)
        for i = s.from to s.to
            if showDay
                mark(true, 'd', #2962ff, 'none', at = s.pivot, x = i, size = 'xs', name = 'Chars', legend = true)
if timeframeMs <= 604800001
    for s in spans(floor((day + 3) / 7))
        for i = s.from to s.to
            if showWeek
                mark(true, 'w', #673ab7, 'none', at = s.pivot, x = i, size = 'xs', name = 'Chars', legend = true)
if timeframeMs <= 2592000001
    for s in spans(year * 12 + month)
        for i = s.from to s.to
            if showMonth
                mark(true, 'm', #e91e63, 'none', at = s.pivot, x = i, size = 'xs', name = 'Chars', legend = true)
`;export{o as default};
