const n=`indicator('SMI Ergodic Oscillator')

longLength = input(20, 'Long Length')
shortLength = input(5, 'Short Length')
signalLength = input(5, 'Signal Line Length')

smi = tsi(close, shortLength, longLength)

// The ergodic indicator minus its signal line
signal = ema(smi, signalLength)
histogram(smi - signal, 'SMI Ergodic Oscillator', #ff5252)
`;export{n as default};
