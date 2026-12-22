const e=`indicator('Shooting Star - Bearish', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
labelColor = input(#f23645, 'Label Color')

// An uptrend: the close over its 50-candle average (and, with 'SMA50, SMA200', that average over the 200-candle one).
fast = sma(close, 50)
slow = sma(close, 200)
uptrend = switch trend
    'SMA50' => close > fast
    'SMA50, SMA200' => close > fast and fast > slow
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

// In an uptrend, a small body at the bottom of the range with an upper shadow at least twice the body.
found = uptrend and small and not doji and upper >= 2 * body and shortLower

mark(found, color = #f23645, shape = 'down', place = 'above', name = 'Shooting Star - Bearish', visible = false)
if found
    label('SS', color = labelColor, place = 'above', textColor = white, size = 'normal', tip = 'Shooting Star\\nIn an uptrend, a small body at the bottom of the range with an upper shadow at least twice the body.')
`;export{e as default};
