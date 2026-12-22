const o=`indicator('Three Black Crows - Bearish', overlay = true)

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
lower = bodyLow - low

// A crow: a long falling candle that closes near its low (within a quarter of its range).
crow = falling and long and spread > 0 and lower <= spread * 0.25

// Three long falling candles in a row, each opening inside the body before it and closing near its low.
found = crow[2] and crow[1] and crow and open[1] <= bodyHigh[2] and open[1] >= bodyLow[2] and open <= bodyHigh[1] and open >= bodyLow[1] and close[1] < close[2] and close < close[1]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Three Black Crows - Bearish', visible = false)
if found
    label('3BC', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Three Black Crows\\nThree long falling candles in a row, each opening inside the body before it and closing near its low.')
`;export{o as default};
