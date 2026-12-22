const n=`indicator('Morning Star - Bullish', overlay = true)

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

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The middle of the body.
middle = (open + close) / 2

// A long falling candle, a small candle that gaps below it, then a rising candle that closes above the middle of the first body.
found = downtrend[2] and falling[2] and long[2] and small[1] and not doji[1] and bodyHigh[1] < bodyLow[2] and rising and close >= middle[2]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Morning Star - Bullish', visible = false)
if found
    label('MS', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Morning Star\\nA long falling candle, a small candle that gaps below it, then a rising candle that closes above the middle of the first body.')
`;export{n as default};
