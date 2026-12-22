const n=`indicator('Relative Vigor Index')

length = input(10, 'Length')

// Close minus open against the candle's range, both smoothed with swma and summed over the length
rvgi = sum(swma(close - open), length) / sum(swma(high - low), length)

line(rvgi, 'RVGI', #089981)
line(swma(rvgi), 'Signal', #f23645)
`;export{n as default};
