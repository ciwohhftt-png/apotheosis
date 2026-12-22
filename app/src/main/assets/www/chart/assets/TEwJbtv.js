const n=`indicator('Mass Index')

length = input(10, 'Length')

// How wide the candles are against their own smoothed width, added up over the window
width = ema(high - low, 9)
ratio = width / ema(width, 9)

line(sum(ratio, length), 'Mass Index', #2962ff)
`;export{n as default};
