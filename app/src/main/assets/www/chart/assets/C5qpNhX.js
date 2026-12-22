const e=`indicator('Ulcer Index')

length = input(14, 'Length', max = 5000)
source = input(close, 'Source')

// How deep the price sits under its highest of the last candles, in percent, squared; the root of the average
drawdown = 100 * (source - highest(source, length)) / highest(source, length)

line(sqrt(sum(drawdown * drawdown, length) / length), 'Ulcer Index', #2962ff)
`;export{e as default};
