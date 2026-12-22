const n=`indicator('Chandelier Exit', overlay = true)

length = input(22, 'Length')
atrLength = input(22, 'ATR length')
mult = input(3.0, 'ATR multiplier', min = 0, max = 1000000)

// Stops hung from the extremes: the highest high less so many ATRs for a long, the lowest low plus so many for a short
range = atr(atrLength) * mult
line(highest(high, length) - range, 'Long exit', #2962ff)
line(lowest(low, length) + range, 'Short exit', #ff6d00)
`;export{n as default};
