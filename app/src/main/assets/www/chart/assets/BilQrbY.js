const o=`indicator('Marubozu White - Bullish', overlay = true)

labelColor = input(#2196f3, 'Label Color')

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)
long = body > average

// A rising candle closes above its open.
rising = close > open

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

// A long rising candle with no shadows: it opens at the low and closes at the high.
found = rising and marubozu

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Marubozu White - Bullish', visible = false)
if found
    label('MW', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Marubozu White\\nA long rising candle with no shadows: it opens at the low and closes at the high.')
`;export{o as default};
