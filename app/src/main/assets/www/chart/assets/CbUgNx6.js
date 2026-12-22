const n=`indicator('Moving Average Exponential', overlay = true)

length = input(9, 'Length', max = 5000)
source = input(close, 'Source')
offset = input(0, 'Offset', min = -500, max = 500)
maType = input('None', 'Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], group = 'Smoothing')
maLength = input(14, 'Length', max = 5000, group = 'Smoothing')
bbMult = input(2.0, 'BB StdDev', min = 0.001, max = 50, step = 0.5, group = 'Smoothing')

ma = ema(source, length)

// An average of the average, picked in the settings
smooth = switch maType
    'None' => na
    'EMA' => ema(ma, maLength)
    'SMMA (RMA)' => rma(ma, maLength)
    'WMA' => wma(ma, maLength)
    'VWMA' => vwma(ma, maLength)
    => sma(ma, maLength)
dev = maType == 'SMA + Bollinger Bands' ? stdev(ma, maLength) * bbMult : na

line(ma, 'EMA', #2962ff, offset = offset)
line(smooth, 'EMA-based MA', #fdd835)
upper = line(smooth + dev, 'Upper Bollinger Band', #4caf50)
lower = line(smooth - dev, 'Lower Bollinger Band', #4caf50)
fill(upper, lower, fade(#4caf50, 10), name = 'Bollinger Bands Background Fill')
`;export{n as default};
