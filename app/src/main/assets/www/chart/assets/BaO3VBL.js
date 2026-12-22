const e=`indicator('Piercing - Bullish', overlay = true)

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

// The middle of the body.
middle = (open + close) / 2

// After a long falling candle, a rising one opens below its low and closes above the middle of its body.
found = downtrend[1] and falling[1] and long[1] and rising and open < low[1] and close > middle[1] and close < open[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Piercing - Bullish', visible = false)
if found
    label('P', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Piercing\\nAfter a long falling candle, a rising one opens below its low and closes above the middle of its body.')
`;export{e as default};
