const o=`indicator('Long Lower Shadow - Bullish', overlay = true)

labelColor = input(#2196f3, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The range is the whole candle, high to low.
spread = high - low

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low

// A long lower shadow and a short upper one: sellers pushed down, buyers took the price back.
found = spread > 0 and lower >= spread * 2 / 3 and upper <= spread * 0.1

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Long Lower Shadow - Bullish', visible = false)
if found
    label('LS', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Long Lower Shadow\\nA long lower shadow and a short upper one: sellers pushed down, buyers took the price back.')
`;export{o as default};
