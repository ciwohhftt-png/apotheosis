const n=`indicator('Abandoned Baby - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

// A downtrend: the close under its 50-candle average (and, with 'SMA50, SMA200', that average under the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
downtrend = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)
long = body > average

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// A long falling candle, a doji that gaps below it and a long rising candle that gaps above the doji: the fall may be over.
found = downtrend[2] and falling[2] and long[2] and doji[1] and high[1] < low[2] and rising and long and low > high[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Abandoned Baby - Bullish', visible = false)
if found
    label('AB', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Abandoned Baby\\nA long falling candle, a doji that gaps below it and a long rising candle that gaps above the doji: the fall may be over.')
`;export{n as default};
