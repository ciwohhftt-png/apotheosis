const e=`indicator('Bull Bear Power')

length = input(13, 'Length')

e = ema(close, length)

// How far the high is over the average plus how far the low is over it
columns((high - e) + (low - e), 'BBPower', #2962ff)
`;export{e as default};
