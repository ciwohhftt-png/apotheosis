const e=`indicator('Keltner Channels', overlay = true)

length = input(20, 'Length', max = 5000)
mult = input(2.0, 'Multiplier')
source = input(close, 'Source')
exp = input(true, 'Use Exponential MA')
bandsStyle = input('Average True Range', 'Bands Style', ['Average True Range', 'True Range', 'Range'])
atrLength = input(10, 'ATR Length')

basis = exp ? ema(source, length) : sma(source, length)

// How wide the bands stand: the average true range, the true range of the candle, or the average high to low
spread = switch bandsStyle
    'True Range' => tr
    'Range' => rma(high - low, length)
    => atr(atrLength)

upper = line(basis + spread * mult, 'Upper', #2962ff)
line(basis, 'Basis', #2962ff)
lower = line(basis - spread * mult, 'Lower', #2962ff)
fill(upper, lower, fade(#2196f3, 5), name = 'Background')
`;export{e as default};
