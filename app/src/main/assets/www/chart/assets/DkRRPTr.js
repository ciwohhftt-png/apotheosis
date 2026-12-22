const o=`indicator('Marubozu Black - Bearish', overlay = true)

labelColor = input(#f23645, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)
long = body > average

// A falling candle closes below its open.
falling = close < open

// The range is the whole candle, high to low.
spread = high - low

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low

// No shadow is at most 5% of the range, a short one at most 10%.
noUpper = upper <= spread * 0.05
noLower = lower <= spread * 0.05

// A marubozu is a long body with no shadows.
marubozu = long and noUpper and noLower

// A long falling candle with no shadows: it opens at the high and closes at the low.
found = falling and marubozu

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Marubozu Black - Bearish', visible = false)
if found
    label('MB', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Marubozu Black\\nA long falling candle with no shadows: it opens at the high and closes at the low.')
`;export{o as default};
