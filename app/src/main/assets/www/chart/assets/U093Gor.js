const n=`indicator('On Neck - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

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

// A small body is under the average body; a long one is over it.
small = body < average
long = body > average

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// In a downtrend, a long falling candle then a short rising candle that closes at about the first candle's low.
found = downtrend[1] and falling[1] and long[1] and rising and small and abs(close - low[1]) <= average * 0.05

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'On Neck - Bearish', visible = false)
if found
    label('ON', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = "On Neck\\nIn a downtrend, a long falling candle then a short rising candle that closes at about the first candle's low.")
`;export{n as default};
