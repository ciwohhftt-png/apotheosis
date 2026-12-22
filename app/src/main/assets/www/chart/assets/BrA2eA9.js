const e=`indicator('Evening Star - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

// An uptrend: the close over its 50-candle average (and, with 'SMA50, SMA200', that average over the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
uptrend = switch trend
    'SMA50' => close > fast
    'SMA50, SMA200' => close > fast and fast > slow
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

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The middle of the body.
middle = (open + close) / 2

// A long rising candle, a small candle that gaps above it, then a falling candle that closes below the middle of the first body.
found = uptrend[2] and rising[2] and long[2] and small[1] and not doji[1] and bodyLow[1] > bodyHigh[2] and falling and close <= middle[2]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Evening Star - Bearish', visible = false)
if found
    label('ES', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Evening Star\\nA long rising candle, a small candle that gaps above it, then a falling candle that closes below the middle of the first body.')
`;export{e as default};
