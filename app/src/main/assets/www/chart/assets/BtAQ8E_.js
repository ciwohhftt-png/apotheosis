const n=`indicator('Woodies CCI')

turboLength = input(6, 'CCI Turbo Length', min = 3, max = 14)
cciLength = input(14, 'CCI 14 Length', min = 7, max = 20)

turbo = cci(close, turboLength)
slow = cci(close, cciLength)

// The five candles before this one all above zero, or all below
upRun = slow[1] > 0 and slow[2] > 0 and slow[3] > 0 and slow[4] > 0 and slow[5] > 0
downRun = slow[1] < 0 and slow[2] < 0 and slow[3] < 0 and slow[4] < 0 and slow[5] < 0
// As the built-in: red after a run below zero and whenever the CCI is at or above zero (or has no value), green otherwise
red = not upRun and (downRun or na(slow) or slow >= 0)

histogram(slow, 'CCI Turbo Histogram', red ? #f44336 : #009688)
line(turbo, 'CCI Turbo', #009688)
line(slow, 'CCI 14', #f44336)
level(0, 'Zero Line', #787b86, style = 'solid')
level(100, 'Hundred Line', #787b86)
level(-100, 'Minus Line', #787b86)
`;export{n as default};
