const n=`indicator('VWAP Auto Anchored', overlay = true)

anchor = input('Auto', 'Anchor Period', ['Auto', 'Highest High', 'Lowest Low', 'Highest Volume', 'Session', 'Week', 'Month', 'Year', 'Quarter', 'Decade', 'Century', 'Earnings', 'Dividends', 'Splits'], group = 'VWAP Settings')
source = input(hlc3, 'Source', group = 'VWAP Settings')
length = input(20, 'Length', max = 5000, group = 'VWAP Settings', tip = 'How many of the newest candles Highest High, Lowest Low and Highest Volume look through')
offset = input(0, 'Offset', min = -500, max = 500, group = 'VWAP Settings')
bandsMode = input('Standard Deviation', 'Bands Calculation Mode', ['Standard Deviation', 'Percentage'], group = 'Bands Settings', tip = 'Standard Deviation: bands at so many deviations of price around the VWAP. Percentage: at so many percent of it')
showBand1 = input(true, 'Bands Multiplier #1', group = 'Bands Settings', inline = 'band1')
mult1 = input(1.0, '', min = 0, max = 1000000, step = 0.5, group = 'Bands Settings', inline = 'band1', when = showBand1)
showBand2 = input(false, 'Bands Multiplier #2', group = 'Bands Settings', inline = 'band2')
mult2 = input(2.0, '', min = 0, max = 1000000, step = 0.5, group = 'Bands Settings', inline = 'band2', when = showBand2)
showBand3 = input(false, 'Bands Multiplier #3', group = 'Bands Settings', inline = 'band3')
mult3 = input(3.0, '', min = 0, max = 1000000, step = 0.5, group = 'Bands Settings', inline = 'band3', when = showBand3)

// Auto picks the period from the candle size: a session below a day, a month on 1D, a quarter up to 10 days, a year up
// to 60 days, else a decade.
days = timeframeMs / 86400000
period = anchor == 'Auto' ? (days < 1 - 0.000000001 ? 'Session' : days <= 1 + 0.000000001 ? 'Month' : days <= 10 ? 'Quarter' : days <= 60 ? 'Year' : 'Decade') : anchor
decade = floor(year / 10)
century = floor(year / 100)
begins = switch period
    'Session' => newDay
    'Week' => newWeek
    'Month' => newMonth
    'Quarter' => newQuarter
    'Year' => newYear
    'Decade' => decade != decade[1]
    'Century' => century != century[1]
    => false
// The first candle of the period the newest candle is in. Earnings, dividends and splits never come on these markets:
// their VWAP starts at the first candle.
keep periodStart = 0
if begins and index > 0
    periodStart := index

// One VWAP, from the anchor to the newest candle, worked out at the newest candle and drawn back from the anchor (x =).
if isLast
    len = min(length, candleCount)
    start = periodStart
    if anchor == 'Highest High' or anchor == 'Lowest Low' or anchor == 'Highest Volume'
        // The newest candle holding the extreme among the last \`len\`.
        start := index - len + 1
        for i = index - len + 1 to index
            k = index - i
            best = index - start
            if anchor == 'Highest High' and high[k] >= high[best]
                start := i
            else if anchor == 'Lowest Low' and low[k] <= low[best]
                start := i
            else if anchor == 'Highest Volume' and volume[k] >= volume[best]
                start := i
    pv = 0.0
    pv2 = 0.0
    vol = 0.0
    for i = start to index
        k = index - i
        pv += source[k] * volume[k]
        pv2 += source[k] * source[k] * volume[k]
        vol += volume[k]
        if vol > 0
            vw = pv / vol
            deviation = sqrt(max(pv2 / vol - vw * vw, 0))
            line(vw, 'VWAP', #2962ff, x = i, offset = offset)
            // One band pair: so many standard deviations around the VWAP, or so many percent of it.
            if showBand1
                w1 = bandsMode == 'Percentage' ? vw * mult1 / 100 : deviation * mult1
                u1 = line(vw + w1, 'Upper Band #1', #4caf50, x = i, offset = offset)
                d1 = line(vw - w1, 'Lower Band #1', #4caf50, x = i, offset = offset)
            if showBand2
                w2 = bandsMode == 'Percentage' ? vw * mult2 / 100 : deviation * mult2
                u2 = line(vw + w2, 'Upper Band #2', #808000, x = i, offset = offset)
                d2 = line(vw - w2, 'Lower Band #2', #808000, x = i, offset = offset)
            if showBand3
                w3 = bandsMode == 'Percentage' ? vw * mult3 / 100 : deviation * mult3
                u3 = line(vw + w3, 'Upper Band #3', #00897b, x = i, offset = offset)
                d3 = line(vw - w3, 'Lower Band #3', #00897b, x = i, offset = offset)
if showBand1
    fill(u1, d1, fade(#4caf50, 5), name = 'Bands Fill #1')
if showBand2
    fill(u2, d2, fade(#808000, 5), name = 'Bands Fill #2')
if showBand3
    fill(u3, d3, fade(#00897b, 5), name = 'Bands Fill #3')
`;export{n as default};
