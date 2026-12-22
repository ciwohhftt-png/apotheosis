const e=`indicator('Tweezer Bottom - Bullish', overlay = true)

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

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// In a downtrend, a falling candle then a rising one with nearly the same low.
found = downtrend[1] and falling[1] and not doji[1] and rising and abs(low - low[1]) <= average * 0.05

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Tweezer Bottom - Bullish', visible = false)
if found
    label('TB', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Tweezer Bottom\\nIn a downtrend, a falling candle then a rising one with nearly the same low.')
`;export{e as default};
