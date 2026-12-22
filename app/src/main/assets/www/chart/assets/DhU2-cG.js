const n=`indicator('Rob Booker - Knoxville Divergence', overlay = true)

barsBack = input(150, 'Bars Back', max = 5000)
rsiPeriod = input(21, 'RSI Period')
momPeriod = input(20, 'Momentum Period')

r = rsi(close, rsiPeriod)
momentum = close - close[momPeriod]

// A swing of 2 candles each side is known 2 candles after it
swingHigh = not na(pivotHigh(high, 2, 2))
swingLow = not na(pivotLow(low, 2, 2))
reach = min(barsBack, index)

// A candle with the RSI over 70 whose momentum is weaker than at an earlier swing high it goes beyond: a line from
// that swing to this candle. The walk back goes to the nearest such swing and stops when a candle between is higher.
if r > 70 and not na(momentum)
    best = -1e300
    for back = 1 to reach
        best := max(best, high[back])
        if high < best
            break
        if back >= 2 and swingHigh[back - 2] and high > high[back] and momentum < momentum[back]
            segment(index - back, high[back], index, high, #f44336, 1)
            break

// The same upside down at the lows, with the RSI under 30
if r < 30 and not na(momentum)
    best = 1e300
    for back = 1 to reach
        best := min(best, low[back])
        if low > best
            break
        if back >= 2 and swingLow[back - 2] and low < low[back] and momentum > momentum[back]
            segment(index - back, low[back], index, low, #f44336, 1)
            break
`;export{n as default};
