const n=`indicator('Rising Window - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

// An uptrend: the close over its 50-candle average (and, with 'SMA50, SMA200', that average over the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
uptrend = switch trend
    'SMA50' => close > fast
    'SMA50, SMA200' => close > fast and fast > slow
    => true

// A gap between the high of one candle and the low of the next in an uptrend: the window acts as support.
found = uptrend[1] and high[1] - low[1] > 0 and low > high[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Rising Window - Bullish', visible = false)
if found
    label('RW', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Rising Window\\nA gap between the high of one candle and the low of the next in an uptrend: the window acts as support.')
`;export{n as default};
