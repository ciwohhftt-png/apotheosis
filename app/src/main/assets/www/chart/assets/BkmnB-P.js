const e=`indicator('Engulfing - Bearish', overlay = true)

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

// A small body is under the average body; a long one is over it.
small = body < average

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// In an uptrend, a falling candle whose body covers the whole body of the small rising candle before it.
found = uptrend[1] and rising[1] and small[1] and falling and open >= close[1] and close <= open[1] and body > body[1]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Engulfing - Bearish', visible = false)
if found
    label('BE', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Engulfing\\nIn an uptrend, a falling candle whose body covers the whole body of the small rising candle before it.')
`;export{e as default};
