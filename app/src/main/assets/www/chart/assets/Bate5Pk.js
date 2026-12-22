const n=`indicator('SMI Ergodic Indicator')

longLength = input(20, 'Long Length')
shortLength = input(5, 'Short Length')
signalLength = input(5, 'Signal Line Length')

smi = tsi(close, shortLength, longLength)

line(smi, 'SMI', #2962ff)
// As the built-in: where the SMI has no value the signal stays where it was
line(hold(ema(smi, signalLength)), 'Signal', #ff6d00)
`;export{n as default};
