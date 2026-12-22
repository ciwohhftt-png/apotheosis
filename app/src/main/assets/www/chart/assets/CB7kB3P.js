const e=`indicator('Correlation Coefficient')

other = input.symbol('ETHUSDT', 'Symbol')
source = input(close, 'Source')
length = input(20, 'Length', min = 2, max = 5000)

// How the chart's source moves with the same source of the other market over the last candles, from -1 to 1
r = correlation(source, symbol(other, source), length)

line(r, 'Correlation', #2962ff)
level(1, 'Level', #808080)
level(0, 'Level', fade(#787b86, 50))
level(-1, 'Level', #808080)
`;export{e as default};
