const n=`indicator('Relative Volume at Time', overlay = false)

anchor = input('1 day', 'Anchor Timeframe', ['1 minute', '5 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '6 hours', '12 hours', '1 day', '1 week', '1 month', '3 months', '12 months'], tip = 'The period whose same moments are compared')
length = input(10, 'Length', max = 5000)
mode = input('Cumulative', 'Calculation Mode', ['Cumulative', 'Regular'])
adjust = input(true, 'Adjust Unconfirmed', tip = 'On a candle still forming, counts only the part of the past candles that matches the time gone by')

// Where a period starts: by the clock (UTC) for the short ones, by the calendar for days and longer.
minutes = switch anchor
    '1 minute' => 1
    '5 minutes' => 5
    '15 minutes' => 15
    '30 minutes' => 30
    '1 hour' => 60
    '2 hours' => 120
    '4 hours' => 240
    '6 hours' => 360
    '12 hours' => 720
    => 0
slot = floor(time / (minutes * 60000))
start = switch anchor
    '1 day' => newDay
    '1 week' => newWeek
    '1 month' => newMonth
    '3 months' => newQuarter
    '12 months' => newYear
    => index == 0 or slot != slot[1]

// Per period its first candle; per candle its time into its period, the period's volume before it, its own volume.
keep starts = []
keep into = []
keep before = []
keep own = []
if start or index == 0
    starts.push(index)
current = starts.size - 1
first = starts[current]
into.push(time - time[index - first])
before.push(index > first ? before[index - 1] + own[index - 1] : 0)
own.push(nz(volume))

// The volume so far in this period (or this candle's own, in Regular mode) against the average of the same moment in the
// last \`length\` periods: the last candle of each that is not later into its period than this one.
ratio = na
if current >= length
    // A candle still forming counts the past candle at the same moment only for the part of its time gone by.
    part = adjust and isLast and now < time + timeframeMs ? clamp((now - time) / timeframeMs, 0, 1) : 1
    at = into[index]
    past = 0.0
    for q = current - length to current - 1
        lo = starts[q]
        hi = starts[q + 1]
        // The first candle of period q that is later into it than this one (a binary search).
        while lo < hi
            mid = floor((lo + hi) / 2)
            if into[mid] <= at
                lo := mid + 1
            else
                hi := mid
        if lo > starts[q]
            j = lo - 1
            same = into[j] == at
            v = same ? own[j] * part : own[j]
            past += mode == 'Cumulative' ? before[j] + v : same ? v : 0
    past := past / length
    if past > 0
        ratio := (mode == 'Cumulative' ? before[index] + own[index] : own[index]) / past

columns(ratio, 'Relative Volume Ratio', ratio > 1 ? fade(#4caf50, 30) : fade(#f23645, 30))
level(1, 'Level', fade(#787b86, 50))
`;export{n as default};
