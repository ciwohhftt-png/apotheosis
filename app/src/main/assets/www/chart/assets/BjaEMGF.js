const o=`indicator('Gravestone Doji - Bearish', overlay = true)

labelColor = input(#f23645, 'Label Color')

bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05
lower = bodyLow - low
noLower = lower <= spread * 0.05

// A doji that opens and closes at or near the low, with a long upper shadow.
found = doji and noLower

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Gravestone Doji - Bearish', visible = false)
if found
    label('GD', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Gravestone Doji\\nA doji that opens and closes at or near the low, with a long upper shadow.')
`;export{o as default};
