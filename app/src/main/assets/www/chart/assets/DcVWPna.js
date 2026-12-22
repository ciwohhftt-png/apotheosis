const n=`indicator('Engulfing - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

// A downtrend: the close under its 50-candle average (and, with 'SMA50, SMA200', that average under the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
falling = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// A body is small when it is under the average body of the last 14 candles.
body = abs(close - open)
small = body < ema(body, 14)

// In a downtrend, a small falling candle, then a rising one whose body covers all of its body.
found = falling[1] and close[1] < open[1] and small[1] and close > open and open <= close[1] and close >= open[1] and body > body[1]

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Engulfing - Bullish', visible = false)
if found
    label('BE', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Engulfing\\nIn a downtrend, a rising candle whose body covers the whole body of the small falling candle before it.')
`;export{n as default};
