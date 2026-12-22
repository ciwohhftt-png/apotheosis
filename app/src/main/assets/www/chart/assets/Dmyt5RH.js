const n=`indicator('True Strength Index')

longLength = input(25, 'Long Length')
shortLength = input(13, 'Short Length')
signalLength = input(13, 'Signal Length')

strength = 100 * tsi(close, shortLength, longLength)

line(strength, 'True Strength Index', #2962ff)
// As the built-in: where the index has no value the signal stays where it was
line(hold(ema(strength, signalLength)), 'Signal', #e91e63)
level(0, 'Zero', #787b86)
`;export{n as default};
