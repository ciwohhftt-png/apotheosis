const e=`indicator('Inverted Hammer - Bullish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#2196f3, 'Label Color')

// A downtrend: the close under its 50-candle average (and, with 'SMA50, SMA200', that average under the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
downtrend = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)

// A small body is under the average body; a long one is over it.
small = body < average

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low
shortLower = lower <= spread * 0.1

// In a downtrend, a small body at the bottom of the range with an upper shadow at least twice the body.
found = downtrend and small and not doji and upper >= 2 * body and shortLower

mark(found, color = #2196f3, shape = 'up', place = 'below', name = 'Inverted Hammer - Bullish', visible = false)
if found
    label('IH', color = labelColor, place = 'below', textColor = white, size = 'normal', tip = 'Inverted Hammer\\nIn a downtrend, a small body at the bottom of the range with an upper shadow at least twice the body.')
`;export{e as default};
