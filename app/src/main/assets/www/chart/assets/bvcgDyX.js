const e=`indicator("Pring's Special K")

source = input(close, 'Source')
signal1 = input(100, 'Signal length 1')
signal2 = input(100, 'Signal length 2')

// One cycle: the rate of change over \`span\` candles, averaged over \`smooth\`, counted \`weight\` times
cycle(span, smooth, weight) => sma(roc(source, span), smooth) * weight

// Twelve cycles, short to long, the longer ones weighing more
specialK = cycle(10, 10, 1) + cycle(15, 10, 2) + cycle(20, 10, 3) + cycle(30, 15, 4) + cycle(40, 50, 1) + cycle(65, 65, 2) + cycle(75, 75, 3) + cycle(100, 100, 4) + cycle(195, 130, 1) + cycle(265, 130, 2) + cycle(390, 130, 3) + cycle(530, 195, 4)

line(specialK, 'Special K', #2962ff)
line(sma(sma(specialK, signal1), signal2), 'Signal', #ff6d00)
level(0, 'Zero', #808080)
`;export{e as default};
