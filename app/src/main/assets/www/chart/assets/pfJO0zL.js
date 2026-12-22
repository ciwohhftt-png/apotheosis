const e=`indicator('Abandoned Baby - Bearish', overlay = true)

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

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// A long rising candle, a doji that gaps above it and a long falling candle that gaps below the doji: the rise may be over.
found = uptrend[2] and rising[2] and long[2] and doji[1] and low[1] > high[2] and falling and long and high < low[1]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Abandoned Baby - Bearish', visible = false)
if found
    label('AB', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Abandoned Baby\\nA long rising candle, a doji that gaps above it and a long falling candle that gaps below the doji: the rise may be over.')
`;export{e as default};
