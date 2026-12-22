const e=`indicator('Tri-Star - Bullish', overlay = true)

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

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// Three dojis at the end of a downtrend, the middle one gapping below the other two.
found = downtrend[2] and doji[2] and doji[1] and doji and bodyHigh[1] < bodyLow[2] and bodyHigh[1] < bodyLow

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Tri-Star - Bullish', visible = false)
if found
    label('3S', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Tri-Star\\nThree dojis at the end of a downtrend, the middle one gapping below the other two.')
`;export{e as default};
