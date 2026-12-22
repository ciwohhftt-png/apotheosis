const o=`indicator('Dragonfly Doji - Bullish', overlay = true)

labelColor = input(#2196f3, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The shadows: above the body and below it.
upper = high - bodyHigh

// No shadow is at most 5% of the range, a short one at most 10%.
noUpper = upper <= spread * 0.05

// A doji that opens and closes at or near the high, with a long lower shadow.
found = doji and noUpper

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Dragonfly Doji - Bullish', visible = false)
if found
    label('DD', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Dragonfly Doji\\nA doji that opens and closes at or near the high, with a long lower shadow.')
`;export{o as default};
