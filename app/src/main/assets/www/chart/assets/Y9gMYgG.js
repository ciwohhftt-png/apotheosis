const e=`indicator('Tri-Star - Bearish', overlay = true)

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

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// Three dojis at the end of an uptrend, the middle one gapping above the other two.
found = uptrend[2] and doji[2] and doji[1] and doji and bodyLow[1] > bodyHigh[2] and bodyLow[1] > bodyHigh

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Tri-Star - Bearish', visible = false)
if found
    label('3S', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Tri-Star\\nThree dojis at the end of an uptrend, the middle one gapping above the other two.')
`;export{e as default};
