const n=`indicator('Average Daily Range')

length = input(14, 'Length', max = 5000)

// The average of each candle's high minus its low
adr = sma(high - low, length)

line(adr, 'ADR', #2962ff)
`;export{n as default};
