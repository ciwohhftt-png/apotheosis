const e=`indicator('Trend Strength Index')

length = input(14, 'Length', max = 5000)
source = input(close, 'Source')

// How straight the price runs: its correlation with the candle number
line(correlation(source, index, length), 'Trend Strength Index', #2962ff)
level(0.5, 'Upper Band', #787b86)
level(0, 'Zero Line', fade(#787b86, 50))
level(-0.5, 'Lower Band', #787b86)
`;export{e as default};
