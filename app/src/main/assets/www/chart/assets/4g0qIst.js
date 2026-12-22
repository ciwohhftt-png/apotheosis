const e=`indicator('Bollinger Bands %b')

length = input(20, 'Length', max = 5000)
source = input(close, 'Source')
mult = input(2.0, 'StdDev', min = 0.001, max = 50)

basis = sma(source, length)
dev = mult * stdev(source, length)
upper = basis + dev
lower = basis - dev

// Where the price stands in the bands: 0 at the lower, 1 at the upper
line(upper == lower ? na : (source - lower) / (upper - lower), 'Bollinger Bands %b', #22ab94)

top = level(1, 'Overbought', #787b86)
level(0.5, 'Middle Band', fade(#787b86, 50))
bottom = level(0, 'Oversold', #787b86)
fill(top, bottom, fade(#26a69a, 10), name = 'Background')
`;export{e as default};
