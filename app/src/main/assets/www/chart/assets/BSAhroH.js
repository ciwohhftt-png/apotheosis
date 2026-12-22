const n=`indicator('Relative Strength Index')

length = input(14, 'RSI Length', max = 5000, group = 'RSI Settings')
source = input(close, 'Source', group = 'RSI Settings')
divergence = input(false, 'Calculate Divergence', group = 'RSI Settings', tip = 'Marks where price makes a lower low or a higher high and RSI does not')
maType = input('SMA', 'Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], group = 'Smoothing')
maLength = input(14, 'Length', max = 5000, group = 'Smoothing')
bbMult = input(2.0, 'BB StdDev', min = 0.001, max = 50, step = 0.5, group = 'Smoothing', tip = 'Only with SMA + Bollinger Bands: how many standard deviations the bands stand from the average')

r = rsi(source, length)

// An average of the RSI, picked in the settings
smooth = switch maType
    'None' => na
    'EMA' => ema(r, maLength)
    'SMMA (RMA)' => rma(r, maLength)
    'WMA' => wma(r, maLength)
    'VWMA' => vwma(r, maLength)
    => sma(r, maLength)
dev = maType == 'SMA + Bollinger Bands' ? stdev(r, maLength) * bbMult : na

// Divergences: a swing of the RSI is known 5 candles after it. Price makes a lower low while the RSI
// makes a higher low (bullish), or the other way round at the tops (bearish), 5 to 60 candles apart.
back = 5
swingLow = divergence and not na(pivotLow(r, back, back))
swingHigh = divergence and not na(pivotHigh(r, back, back))
apart(swing) => barsSince(swing)[1] >= 5 and barsSince(swing)[1] <= 60
bull = swingLow and low[back] < valueWhen(swingLow, low[back], 1) and r[back] > valueWhen(swingLow, r[back], 1) and apart(swingLow)
bear = swingHigh and high[back] > valueWhen(swingHigh, high[back], 1) and r[back] < valueWhen(swingHigh, r[back], 1) and apart(swingHigh)

line(r, 'RSI', #7e57c2)
line(smooth, 'RSI-based MA', #fdd835)
upper = line(smooth + dev, 'Upper Bollinger Band', #4caf50)
lower = line(smooth - dev, 'Lower Bollinger Band', #4caf50)
line(swingLow ? r[back] : na, 'Regular Bullish', bull ? #4caf50 : #ffffff00, offset = -back, width = 2, legend = false)
mark(bull, ' Bull ', #4caf50, 'tag up', at = r[back], offset = -back, textColor = white, name = 'Regular Bullish Label')
line(swingHigh ? r[back] : na, 'Regular Bearish', bear ? #f23645 : #ffffff00, offset = -back, width = 2, legend = false)
mark(bear, ' Bear ', #f23645, 'tag down', at = r[back], offset = -back, textColor = white, name = 'Regular Bearish Label')

top = level(70, 'RSI Upper Band', #787b86)
level(50, 'RSI Middle Band', fade(#787b86, 50))
bottom = level(30, 'RSI Lower Band', #787b86)
fill(top, bottom, fade(#7e57c2, 10), name = 'RSI Background Fill')
gradient(r, 50, 100, 70, #4caf50, fade(#4caf50, 0), name = 'Overbought Gradient Fill')
gradient(r, 50, 30, 0, fade(#f23645, 0), #f23645, name = 'Oversold Gradient Fill')
fill(upper, lower, fade(#4caf50, 10), name = 'Bollinger Bands Background Fill')
`;export{n as default};
