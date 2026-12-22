const e=`indicator('Detrended Price Oscillator')

period = input(21, 'Length')
centered = input(false, 'Centered')

// The price against the average from half a period back; centered, the price from back then against the average now
back = floor(period / 2) + 1
average = sma(close, period)
dpo = centered ? close[back] - average : close - average[back]

line(dpo, 'Detrended Price Oscillator', #43a047, offset = centered ? -back : 0)
level(0, 'Zero Line', #787b86)
`;export{e as default};
