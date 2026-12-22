const e=`indicator('Rising Three Methods - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

// An uptrend: the close over its 50-candle average (and, with 'SMA50, SMA200', that average over the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
uptrend = switch trend
    'SMA50' => close > fast
    'SMA50, SMA200' => close > fast and fast > slow
    => true

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)

// A small body is under the average body; a long one is over it.
small = body < average
long = body > average

// A rising candle closes above its open.
rising = close > open

// The three candles between: all small, inside the range of the first one.
middleHold = small[1] and small[2] and small[3] and highest(high, 3)[1] <= high[4] and lowest(low, 3)[1] >= low[4]

// A long rising candle, three small candles inside its range, then another long rising candle that closes above the first.
found = uptrend[4] and rising[4] and long[4] and middleHold and long and rising and close > close[4]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Rising Three Methods - Bullish', visible = false)
if found
    label('R3M', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Rising Three Methods\\nA long rising candle, three small candles inside its range, then another long rising candle that closes above the first.')
`;export{e as default};
