const n=`indicator('Downside Tasuki Gap - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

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

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// Two falling candles with a gap down between them, then a rising candle that opens in the second body and closes inside the gap without filling it.
found = downtrend[2] and falling[2] and falling[1] and high[1] < low[2] and rising and open <= bodyHigh[1] and open >= bodyLow[1] and close > high[1] and close < low[2]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Downside Tasuki Gap - Bearish', visible = false)
if found
    label('DTG', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Downside Tasuki Gap\\nTwo falling candles with a gap down between them, then a rising candle that opens in the second body and closes inside the gap without filling it.')
`;export{n as default};
