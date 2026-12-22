const e=`indicator('Falling Three Methods - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

// A downtrend: the close under its 50-candle average (and, with 'SMA50, SMA200', that average under the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
downtrend = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)

// A small body is under the average body; a long one is over it.
small = body < average
long = body > average

// A falling candle closes below its open.
falling = close < open

// The three candles between: all small, inside the range of the first one.
middleHold = small[1] and small[2] and small[3] and highest(high, 3)[1] <= high[4] and lowest(low, 3)[1] >= low[4]

// A long falling candle, three small candles inside its range, then another long falling candle that closes below the first.
found = downtrend[4] and falling[4] and long[4] and middleHold and long and falling and close < close[4]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Falling Three Methods - Bearish', visible = false)
if found
    label('F3M', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Falling Three Methods\\nA long falling candle, three small candles inside its range, then another long falling candle that closes below the first.')
`;export{e as default};
