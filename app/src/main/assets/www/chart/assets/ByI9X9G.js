const n=`indicator('Harami - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

// A downtrend: the close under its 50-candle average (and, with 'SMA50, SMA200', that average under the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
downtrend = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)

// A small body is under the average body; a long one is over it.
small = body < average
long = body > average

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// In a downtrend, a small rising candle whose body lies inside the body of the long falling candle before it.
found = downtrend[1] and falling[1] and long[1] and rising and small and bodyHigh <= bodyHigh[1] and bodyLow >= bodyLow[1] and body < body[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Harami - Bullish', visible = false)
if found
    label('BH', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Harami\\nIn a downtrend, a small rising candle whose body lies inside the body of the long falling candle before it.')
`;export{n as default};
