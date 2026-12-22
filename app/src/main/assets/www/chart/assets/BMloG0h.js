const e=`indicator('Bollinger Bands', overlay = true)

length = input(20, 'Length', max = 5000)
maType = input('SMA', 'Basis MA Type', ['SMA', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'])
source = input(close, 'Source')
mult = input(2.0, 'StdDev', min = 0.001, max = 50, step = 0.5)
offset = input(0, 'Offset', min = -500, max = 500)

basis = switch maType
    'EMA' => ema(source, length)
    'SMMA (RMA)' => rma(source, length)
    'WMA' => wma(source, length)
    'VWMA' => vwma(source, length)
    => sma(source, length)
dev = mult * stdev(source, length)

line(basis, 'Basis', #2962ff, offset = offset)
upper = line(basis + dev, 'Upper', #f23645, offset = offset)
lower = line(basis - dev, 'Lower', #089981, offset = offset)
fill(upper, lower, fade(#2196f3, 5), name = 'Background')
`;export{e as default};
