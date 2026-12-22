const e=`indicator('Three White Soldiers - Bullish', overlay = true)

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

// A soldier: a long rising candle that closes near its high (within a quarter of its range).
soldier = rising and long and spread > 0 and upper <= spread * 0.25

// Three long rising candles in a row, each opening inside the body before it and closing near its high.
found = soldier[2] and soldier[1] and soldier and open[1] <= bodyHigh[2] and open[1] >= bodyLow[2] and open <= bodyHigh[1] and open >= bodyLow[1] and close[1] > close[2] and close > close[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Three White Soldiers - Bullish', visible = false)
if found
    label('3WS', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Three White Soldiers\\nThree long rising candles in a row, each opening inside the body before it and closing near its high.')
`;export{e as default};
