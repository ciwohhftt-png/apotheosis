const e=`indicator('Multi-Time Period Charts', overlay = true)

auto = input(true, 'Auto-timeframe', tip = 'Picks the bigger timeframe from the chart\\'s: 2 hours on seconds charts, 1 day below 1 day, 1 week below 1 week, 1 month below 1 month, 3 months below 3 months, else 12 months')
period = input('1 month', 'Timeframe', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], when = not auto)
calc = input('High/Low Range', 'Calculation', ['High/Low Range', 'Open/Close Range', 'OHLC', 'True Range'])
heikin = input(false, 'Display Heikin Ashi values')
daily = input(false, 'Use daily-based values', tip = 'Takes the bars of a day and longer from their own timeframe. Off, the boxes are built from the chart\\'s candles')
upBorder = input(#009688, 'Up bars', group = 'Border and fill colors', inline = 'up')
upFill = input(fade(#009688, 30), '', group = 'Border and fill colors', inline = 'up')
downBorder = input(#f44336, 'Down bars', group = 'Border and fill colors', inline = 'down')
downFill = input(fade(#f44336, 30), '', group = 'Border and fill colors', inline = 'down')

dayMs = 86400000
words = split(period, ' ')
unit = words.size > 1 ? words[1] : 'chart'
amount = words.size > 1 ? number(words[0]) : 1

// The bigger period as one rule: a span of milliseconds from midnight UTC, a calendar week (from Monday) or some calendar months
shape = 'ms'
span = max(timeframeMs, 1000)
monthsEach = 1
if auto
    if timeframeMs < 60000
        span = 2 * 3600000
    else if timeframeMs < dayMs
        span = dayMs
    else if timeframeMs < 7 * dayMs
        shape = 'week'
    else if timeframeMs < 28 * dayMs
        shape = 'months'
    else if timeframeMs < 84 * dayMs
        shape = 'months'
        monthsEach = 3
    else
        shape = 'months'
        monthsEach = 12
else if unit.startsWith('second')
    span = amount * 1000
else if unit.startsWith('minute')
    span = amount * 60000
else if unit.startsWith('hour')
    span = amount * 3600000
else if unit.startsWith('day')
    span = amount * dayMs
else if unit.startsWith('week')
    shape = 'week'
else if unit.startsWith('month')
    shape = 'months'
    monthsEach = amount

// The timeframe the daily-based values come from (a day or longer only; shorter periods use the chart's candles).
// It is worked out from the settings and the chart's timeframe alone, so only that one timeframe is downloaded.
frame = not daily ? 'chart' : auto ? (timeframeMs < 60000 ? 'chart' : timeframeMs < dayMs ? '1D' : timeframeMs < 7 * dayMs ? '1W' : timeframeMs < 28 * dayMs ? '1M' : timeframeMs < 84 * dayMs ? '3M' : '12M') : period == '1 day' ? '1D' : period == '1 week' ? '1W' : period == '1 month' ? '1M' : period == '3 months' ? '3M' : period == '6 months' ? '6M' : period == '12 months' ? '12M' : 'chart'

// Which period a moment belongs to
periodOf(t) =>
    shape == 'week' ? floor((floor(t / dayMs) + 3) / 7) : shape == 'months' ? floor((number(dateText(t, 'yyyy', 'UTC')) * 12 + number(dateText(t, 'MM', 'UTC')) - 1) / monthsEach) : floor(t / span)

// The bar of a bigger timeframe: when it opened and its prices. The last finished one, and the one still forming at the newest candle.
finished(bigger) => [tf(bigger, time), tf(bigger, open), tf(bigger, high), tf(bigger, low), tf(bigger, close)]
forming(bigger) => [tf(bigger, time, live = true), tf(bigger, open, live = true), tf(bigger, high, live = true), tf(bigger, low, live = true), tf(bigger, close, live = true)]
bar = frame == 'chart' ? [na, na, na, na, na] : finished(frame)
barNow = frame == 'chart' ? [na, na, na, na, na] : forming(frame)

// Which period this candle belongs to
monthKey = year('UTC') * 12 + month('UTC') - 1
key = shape == 'week' ? floor((floor(time / dayMs) + 3) / 7) : shape == 'months' ? floor(monthKey / monthsEach) : floor(time / span)

// One run of candles for each period: where it starts and ends, and its open, high, low and close
keep runs = []
keep bars = {}
// Each bigger bar is kept the first time it is seen, under its period
if not na(bar[0]) and na(bars[periodOf(bar[0])])
    bars[periodOf(bar[0])] = bar
if isLast and not na(barNow[0]) and na(bars[periodOf(barNow[0])])
    bars[periodOf(barNow[0])] = barNow
if index == 0 or key != key[1]
    runs.push({ key: key, first: index, last: index, open: open, high: high, low: low, close: close })
else
    z = runs[-1]
    z.last = index
    z.high = max(z.high, high)
    z.low = min(z.low, low)
    z.close = close

// Once, at the newest candle: a box for each period, the most recent ones only
if isLast
    group('Boxes', 'boxes')
    skip = max(runs.size - (calc == 'OHLC' ? 250 : 500), 0)
    haOpen = na
    haClose = na
    lastClose = na
    for q = 0 to runs.size - 1
        z = runs[q]
        o = z.open
        h = z.high
        l = z.low
        c = z.close
        // With daily-based values the period's bar, when there is one, gives the prices
        got = bars[z.key]
        if not na(got)
            o := got[1]
            h := got[2]
            l := got[3]
            c := got[4]
        // Heikin Ashi: the average of the four prices, and the middle of the period before's body
        if heikin
            hc = (o + h + l + c) / 4
            ho = na(haOpen) ? (o + c) / 2 : (haOpen + haClose) / 2
            haOpen := ho
            haClose := hc
            o := ho
            h := max(h, ho, hc)
            l := min(l, ho, hc)
            c := hc
        before = lastClose
        lastClose := c
        if q >= skip
            up = c >= o
            border = up ? upBorder : downBorder
            fill = up ? upFill : downFill
            if calc == 'Open/Close Range'
                box(z.first, max(o, c), z.last, min(o, c), fill, border = border, width = 1)
            else if calc == 'OHLC'
                box(z.first, h, z.last, l, fill, border = border, width = 1)
                box(z.first, max(o, c), z.last, min(o, c), fill, border = border, width = 1)
            else if calc == 'True Range' and not na(before)
                box(z.first, max(h, before), z.last, min(l, before), fill, border = border, width = 1)
            else
                box(z.first, h, z.last, l, fill, border = border, width = 1)
`;export{e as default};
