const e=`indicator('Stochastic Momentum Index')

lengthK = input(10, '%K Length')
lengthD = input(3, '%D Length')
lengthEma = input(3, 'EMA Length')

top = highest(high, lengthK)
bottom = lowest(low, lengthK)
range = top - bottom
// Where the close stands against the middle of the range, both smoothed twice
relative = close - (top + bottom) / 2
smoothed = ema(ema(relative, lengthD), lengthD)
spread = ema(ema(range, lengthD), lengthD)
smi = spread != 0 ? 200 * smoothed / spread : na

line(smi, 'SMI', #2962ff)
// As the built-in: where the SMI has no value the average stays where it was
line(hold(ema(smi, lengthEma)), 'SMI-based EMA', #ff6d00)
level(40, 'Overbought Line', #787b86)
level(-40, 'Oversold Line', #787b86)
`;export{e as default};
