const l=`indicator('Klinger Oscillator')

// Volume pushed up on candles whose typical price rises, down on the others
typical = (high + low + close) / 3
pushed = typical >= typical[1] ? volume : -volume
oscillator = ema(pushed, 34) - ema(pushed, 55)

line(oscillator, 'Klinger Oscillator', #2962ff)
line(ema(oscillator, 13), 'Signal', #43a047)
`;export{l as default};
