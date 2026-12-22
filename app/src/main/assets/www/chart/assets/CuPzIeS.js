const e=`indicator('Median', overlay = true)

source = input(hl2, 'Median Source')
length = input(3, 'Median Length', max = 5000)
atrLength = input(14, 'ATR Length', max = 5000)
atrMult = input(2.0, 'ATR Multiplier', min = 0, max = 1000000)

// The middle value of the last candles, with bands of so many average ranges around it
mid = percentile(source, length, 50, 'nearest')
range = atr(atrLength) * atrMult
smooth = ema(mid, length)

median = line(mid, 'Median', #f23645, width = 3)
line(mid + range, 'Upper Band', #00e676)
line(mid - range, 'Lower Band', #e040fb)
average = line(smooth, 'Median EMA', #2962ff)
fill(median, average, fade(#00e676, 90), fade(#e040fb, 90), name = 'Fill color')
`;export{e as default};
