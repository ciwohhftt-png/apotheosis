const e=`indicator('Dark Cloud Cover - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

// An uptrend: the close over its 50-candle average (and, with 'SMA50, SMA200', that average over the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
uptrend = switch trend
    'SMA50' => close > fast
    'SMA50, SMA200' => close > fast and fast > slow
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

// The middle of the body.
middle = (open + close) / 2

// After a long rising candle, a falling one opens above its high and closes below the middle of its body.
found = uptrend[1] and rising[1] and long[1] and falling and open > high[1] and close < middle[1] and close > open[1]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Dark Cloud Cover - Bearish', visible = false)
if found
    label('DCC', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Dark Cloud Cover\\nAfter a long rising candle, a falling one opens above its high and closes below the middle of its body.')
`;export{e as default};
