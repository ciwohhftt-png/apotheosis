const n=`indicator('Gaps', overlay = true)

partial = input(false, 'Close Gaps Partially', tip = 'When a candle goes into a gap without crossing it, the part it reached closes and the rest keeps on')
maxGaps = input(15, 'Max Number of Gaps', max = 500)
minDev = input(30.0, 'Minimal Deviation (%)', min = 0, max = 1000000, tip = 'The smallest gap shown, as a percent of the average high to low range of the last 14 candles')
limitTrail = input(false, 'Cap the gap trail length (bars)', inline = 'trail')
trailLen = input(300, '', inline = 'trail', when = limitTrail)
upBorder = input(#4caf50, 'Up Gaps', group = 'Border and fill colors', inline = 'up')
upFill = input(fade(#4caf50, 15), '', group = 'Border and fill colors', inline = 'up')
downBorder = input(#f23645, 'Down Gaps', group = 'Border and fill colors', inline = 'down')
downFill = input(fade(#f23645, 15), '', group = 'Border and fill colors', inline = 'down')

// A gap is a candle whose low is above the high before (up) or whose high is below the low before (down), at least
// Minimal Deviation percent of the average range wide. Its box starts on the candle before and runs on until a
// candle goes into it. The candle that makes a gap never closes it.
keep waiting = []
keep done = []
keep found = 0
smallest = minDev / 100 * sma(high - low, 14)

if index > 0
    k = 0
    while k < waiting.size
        g = waiting[k]
        expired = limitTrail and index - g.start >= trailLen
        entered = g.up ? low < g.top : high > g.bottom
        crossed = g.up ? low <= g.bottom : high >= g.top
        if expired or (entered and (crossed or not partial))
            done.push({ up: g.up, top: g.top, bottom: g.bottom, left: g.start, right: index, id: g.id })
            waiting.remove(k)
        else
            if entered
                // The part it reached closes here, the rest goes on from this candle
                done.push({ up: g.up, top: g.top, bottom: g.bottom, left: g.start, right: index, id: g.id })
                if g.up
                    g.top = low
                else
                    g.bottom = high
                g.start = index
            k += 1
    if not na(smallest)
        if low > high[1] and low - high[1] >= smallest
            waiting.push({ up: true, bottom: high[1], top: low, start: index - 1, id: found })
            found += 1
        else if high < low[1] and low[1] - high >= smallest
            waiting.push({ up: false, bottom: high, top: low[1], start: index - 1, id: found })
            found += 1

if isLast
    // Only the newest gaps are drawn
    first = max(found - maxGaps, 0)
    for z in done
        if z.id >= first
            box(z.left, z.top, z.right, z.bottom, z.up ? upFill : downFill, border = z.up ? upBorder : downBorder, width = 1)
    for g in waiting
        if g.id >= first
            box(g.start, g.top, index, g.bottom, g.up ? upFill : downFill, border = g.up ? upBorder : downBorder, width = 1, extend = 'right')
    if found == 0
        table('bottom right', [[{ text: 'No gaps found on the current chart.\\nThe cause could be that some exchanges align the open of new bars on the close of the previous one, resulting in charts with no gaps. Alternatively, your Minimal Deviation might be too high.', background: #0f0f0f, color: white }]], size = 'normal')
`;export{n as default};
