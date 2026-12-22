const n=`indicator('Spinning Top Black', overlay = true)

labelColor = input(#787b86, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)

// A small body is under the average body; a long one is over it.
small = body < average

// A falling candle closes below its open.
falling = close < open

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low

// A spinning top: a small body that is no doji, with both shadows longer than it.
spinning = small and not doji and body > 0 and upper > body and lower > body

// A small falling body with both shadows longer than the body: indecision.
found = falling and spinning

mark(found, color = #787b86, shape = 'diamond', place = 'below', name = 'Spinning Top Black', visible = false)
if found
    label('STB', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Spinning Top Black\\nA small falling body with both shadows longer than the body: indecision.')
`;export{n as default};
