const e=`indicator('Harami Cross - Bearish', overlay = true)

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
long = body > average

// A rising candle closes above its open.
rising = close > open

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// In an uptrend, a doji inside the body of the long rising candle before it.
found = uptrend[1] and rising[1] and long[1] and doji and bodyHigh <= bodyHigh[1] and bodyLow >= bodyLow[1]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Harami Cross - Bearish', visible = false)
if found
    label('HC', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Harami Cross\\nIn an uptrend, a doji inside the body of the long rising candle before it.')
`;export{e as default};
