const n=`indicator('MA Cross', overlay = true)

shortLength = input(9, 'Short MA Length')
longLength = input(21, 'Long MA Length')

fastMa = sma(close, shortLength)
slowMa = sma(close, longLength)

// A cross: which one is on top changed since the candle before (not while the long one is still filling up).
above = fastMa > slowMa
crossed = not na(slowMa[1]) and above != above[1]

line(fastMa, 'Short MA', #ff6d00)
line(slowMa, 'Long MA', #43a047)
pluses(crossed ? fastMa : na, 'Cross', #2962ff, width = 4)
`;export{n as default};
