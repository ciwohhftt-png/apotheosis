const n=`indicator('On Balance Volume')

maType = input('None', 'Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], group = 'Smoothing', legend = false)
maLength = input(14, 'Length', max = 5000, group = 'Smoothing', legend = false)
bbMult = input(2.0, 'BB StdDev', min = 0.001, max = 50, step = 0.5, group = 'Smoothing', legend = false, tip = 'Only with SMA + Bollinger Bands: how many standard deviations the bands stand from the average')

flow = obv

// An average of the OBV, picked in the settings
smooth = switch maType
    'None' => na
    'EMA' => ema(flow, maLength)
    'SMMA (RMA)' => rma(flow, maLength)
    'WMA' => wma(flow, maLength)
    'VWMA' => vwma(flow, maLength)
    => sma(flow, maLength)
dev = maType == 'SMA + Bollinger Bands' ? stdev(flow, maLength) * bbMult : na

line(flow, 'OBV', #2962ff)
line(smooth, 'OBV-based MA', #fdd835)
upper = line(smooth + dev, 'Upper Bollinger Band', #4caf50)
lower = line(smooth - dev, 'Lower Bollinger Band', #4caf50)
fill(upper, lower, fade(#4caf50, 10), name = 'Bollinger Bands Background Fill')
`;export{n as default};
