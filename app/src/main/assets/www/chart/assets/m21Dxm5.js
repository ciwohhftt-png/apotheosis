const n=`indicator('Falling Window - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

// A downtrend: the close under its 50-candle average (and, with 'SMA50, SMA200', that average under the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
downtrend = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// A gap between the low of one candle and the high of the next in a downtrend: the window acts as resistance.
found = downtrend[1] and high[1] - low[1] > 0 and high < low[1]

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Falling Window - Bearish', visible = false)
if found
    label('FW', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Falling Window\\nA gap between the low of one candle and the high of the next in a downtrend: the window acts as resistance.')
`;export{n as default};
