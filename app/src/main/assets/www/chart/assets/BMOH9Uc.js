const n=`indicator('Commodity Channel Index')

length = input(20, 'Length', max = 5000)
source = input(hlc3, 'Source')
maType = input('None', 'Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], group = 'Smoothing')
maLength = input(14, 'Length', max = 5000, group = 'Smoothing')
bbMult = input(2.0, 'BB StdDev', min = 0.001, max = 50, step = 0.5, group = 'Smoothing', tip = 'Only with SMA + Bollinger Bands: how many standard deviations the bands stand from the average')

c = cci(source, length)

// An average of the CCI, picked in the settings
smooth = switch maType
    'None' => na
    'EMA' => ema(c, maLength)
    'SMMA (RMA)' => rma(c, maLength)
    'WMA' => wma(c, maLength)
    'VWMA' => vwma(c, maLength)
    => sma(c, maLength)
dev = maType == 'SMA + Bollinger Bands' ? stdev(c, maLength) * bbMult : na

line(c, 'CCI', #2962ff)
line(smooth, 'CCI-based MA', #fdd835)
upper = line(smooth + dev, 'Upper Bollinger Band', #4caf50)
lower = line(smooth - dev, 'Lower Bollinger Band', #4caf50)

top = level(100, 'Upper Band', #787b86)
level(0, 'Middle Band', fade(#787b86, 50))
bottom = level(-100, 'Lower Band', #787b86)
fill(top, bottom, fade(#2196f3, 10), name = 'Background')
fill(upper, lower, fade(#4caf50, 10), name = 'Bollinger Bands Background Fill')
`;export{n as default};
