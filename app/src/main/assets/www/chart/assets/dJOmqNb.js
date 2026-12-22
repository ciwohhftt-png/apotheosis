const n=`indicator('Upside Tasuki Gap - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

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

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// Two rising candles with a gap up between them, then a falling candle that opens in the second body and closes inside the gap without filling it.
found = uptrend[2] and rising[2] and rising[1] and low[1] > high[2] and falling and open <= bodyHigh[1] and open >= bodyLow[1] and close < low[1] and close > high[2]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Upside Tasuki Gap - Bullish', visible = false)
if found
    label('UTG', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Upside Tasuki Gap\\nTwo rising candles with a gap up between them, then a falling candle that opens in the second body and closes inside the gap without filling it.')
`;export{n as default};
