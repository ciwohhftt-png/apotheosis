const n=`indicator('Doji Star - Bullish', overlay = true)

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
long = body > average

// A falling candle closes below its open.
falling = close < open

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// A doji whose body gaps below the body of a long falling candle in a downtrend.
found = downtrend[1] and falling[1] and long[1] and doji and bodyHigh < bodyLow[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Doji Star - Bullish', visible = false)
if found
    label('DS', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Doji Star\\nA doji whose body gaps below the body of a long falling candle in a downtrend.')
`;export{n as default};
