const e=`indicator('TRIX')

length = input(18, 'Length', max = 2000)

// The change of a triple-smoothed log price, scaled up by 10000
smoothed = ema(ema(ema(log(close), length), length), length)

line(change(smoothed) * 10000, 'TRIX', #b71c1c)
level(0, 'Zero', #787b86)
`;export{e as default};
