const o=`indicator('Long Upper Shadow - Bearish', overlay = true)

labelColor = input(#f23645, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The range is the whole candle, high to low.
spread = high - low

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low

// A long upper shadow and a short lower one: buyers pushed up, sellers took the price back.
found = spread > 0 and upper >= spread * 2 / 3 and lower <= spread * 0.1

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Long Upper Shadow - Bearish', visible = false)
if found
    label('LS', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Long Upper Shadow\\nA long upper shadow and a short lower one: buyers pushed up, sellers took the price back.')
`;export{o as default};
