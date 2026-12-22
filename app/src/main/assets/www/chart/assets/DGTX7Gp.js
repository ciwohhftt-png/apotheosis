const o=`indicator('Doji', overlay = true)

labelColor = input(#787b86, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low

// No shadow is at most 5% of the range, a short one at most 10%.
noUpper = upper <= spread * 0.05
noLower = lower <= spread * 0.05

// Open and close are about equal, with shadows on both sides: buyers and sellers are undecided.
found = doji and not noUpper and not noLower

mark(found, color = #787b86, shape = 'diamond', place = 'below', name = 'Doji', visible = false)
if found
    label('D', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Doji\\nOpen and close are about equal, with shadows on both sides: buyers and sellers are undecided.')
`;export{o as default};
