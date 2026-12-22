const n=`indicator('Bollinger BandWidth')

length = input(20, 'Length', max = 5000)
source = input(close, 'Source')
mult = input(2.0, 'StdDev', min = 0.001, max = 50)
expansion = input(125, 'Highest Expansion Length')
contraction = input(125, 'Lowest Contraction Length')

// The distance between the bands, in percent of the average
width = 2 * mult * stdev(source, length) / sma(source, length) * 100

// As the built-in: a window counts only once all its candles have a width
full(n) => index >= length + n - 2

line(width, 'Bollinger BandWidth', #2962ff)
line(full(expansion) ? highest(width, expansion) : na, 'Highest Expansion', #f23645)
line(full(contraction) ? lowest(width, contraction) : na, 'Lowest Contraction', #089981)
`;export{n as default};
