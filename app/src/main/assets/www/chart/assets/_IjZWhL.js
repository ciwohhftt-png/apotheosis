const e=`indicator('Pivot Points Standard', overlay = true)

kind = input('Traditional', 'Type', ['Traditional', 'Fibonacci', 'Woodie', 'Classic', 'DM', 'Camarilla'])
frame = input('Auto', 'Pivots Timeframe', ['Auto', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly', 'Biyearly', 'Triyearly', 'Quinquennially', 'Decennially'])
back = input(15, 'Number of Pivots Back', max = 5000)
dailyBased = input(true, 'Use Daily-based Values', tip = 'The levels come from the chart\\'s own candles, so this changes nothing')
showLabels = input(true, 'Show Labels')
showPrices = input(true, 'Show Prices')
labelsPos = input('Left', 'Labels Position', ['Left', 'Right'])
lineWidth = input(1, 'Line Width', max = 100)

// Auto: a day up to 15-minute candles, a week below a day, a month below a week, else a year.
minutes = timeframeMinutes
period = frame != 'Auto' ? frame : minutes <= 15 ? 'Daily' : minutes < 1440 ? 'Weekly' : minutes < 10080 ? 'Monthly' : 'Yearly'
begins = switch period
    'Daily' => newDay
    'Weekly' => newWeek
    'Monthly' => newMonth
    'Quarterly' => newQuarter
    'Yearly' => newYear
    'Biyearly' => floor(year / 2) != floor(year[1] / 2)
    'Triyearly' => floor(year / 3) != floor(year[1] / 3)
    'Quinquennially' => floor(year / 5) != floor(year[1] / 5)
    => floor(year / 10) != floor(year[1] / 10)

// The levels of a period, from the open, high, low and close of the one before (and the new period's open, for Woodie):
// P, R1, S1, R2, S2 ... R5, S5.
levels(o, h, l, c, openNow) =>
    r = h - l
    p = (h + l + c) / 3
    switch kind
        'Fibonacci' => [p, p + 0.382 * r, p - 0.382 * r, p + 0.618 * r, p - 0.618 * r, p + r, p - r, na, na, na, na]
        'Woodie' =>
            w = (h + l + 2 * openNow) / 4
            r3 = h + 2 * (w - l)
            s3 = l - 2 * (h - w)
            [w, 2 * w - l, 2 * w - h, w + r, w - r, r3, s3, r3 + r, s3 - r, na, na]
        'Classic' => [p, 2 * p - l, 2 * p - h, p + r, p - r, p + 2 * r, p - 2 * r, p + 3 * r, p - 3 * r, na, na]
        'DM' =>
            s = c < o ? h + 2 * l + c : c > o ? 2 * h + l + c : h + l + 2 * c
            [s / 4, s / 2 - l, s / 2 - h, na, na, na, na, na, na, na, na]
        'Camarilla' =>
            k = 1.1 * r
            r5 = l != 0 ? h / l * c : na
            [p, c + k / 12, c - k / 12, c + k / 6, c - k / 6, c + k / 4, c - k / 4, c + k / 2, c - k / 2, r5, c - (r5 - c)]
        =>
            [p, 2 * p - l, 2 * p - h, p + r, p - r, h + 2 * (p - l), l - 2 * (h - p), p * 3 + (h - 3 * l), p * 3 - (3 * h - l), p * 4 + (h - 4 * l), p * 4 - (4 * h - l)]

// The period so far: its open, high and low. When the next one begins, its levels are worked out and kept.
keep periodOpen = open
keep periodHigh = high
keep periodLow = low
keep periods = []
if begins and index > 0
    periods.push({ start: index, levels: levels(periodOpen, periodHigh, periodLow, close[1], open) })
    periodOpen := open
    periodHigh := high
    periodLow := low
else if index > 0
    periodHigh := max(periodHigh, high)
    periodLow := min(periodLow, low)

// At the newest candle the levels of the last \`back\` periods are drawn over their candles (x =).
if isLast
    first = max(periods.size + 1 - back, 1) - 1
    if first < periods.size
        for q = first to periods.size - 1
            lv = periods[q].levels
            to = q + 1 < periods.size ? periods[q + 1].start - 1 : index
            for i = periods[q].start to to
                steps(lv[0], 'P', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[1], 'R1', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[2], 'S1', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[3], 'R2', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[4], 'S2', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[5], 'R3', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[6], 'S3', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[7], 'R4', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[8], 'S4', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[9], 'R5', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                steps(lv[10], 'S5', #fb8c00, x = i, gaps = true, legend = false, tag = false)
                periodLine = line(q + 1, 'Period', x = i)

// How many candles a period spans, so the newest one's lines reach its end.
days = switch period
    'Daily' => 1
    'Weekly' => 7
    'Monthly' => 30.44
    'Quarterly' => 91.31
    'Yearly' => 365.25
    'Biyearly' => 730.5
    'Triyearly' => 1095.75
    'Quinquennially' => 1826.25
    => 3652.5
lengthLine = line(minutes > 0 ? ceil(days * 1440 / minutes) : 1, 'Candles per period')

// The chart draws them as its pivot levels: each flat over its period, with its name and price.
asPivots(periodLine, lengthLine, labels = showLabels, prices = showPrices, side = labelsPos, width = lineWidth)
`;export{e as default};
