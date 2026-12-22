const n=`indicator('Stochastic')

periodK = input(14, '%K Length')
smoothK = input(1, '%K Smoothing')
periodD = input(3, '%D Smoothing')

k = sma(stoch(close, high, low, periodK), smoothK)
d = sma(k, periodD)

line(k, '%K', #2962ff)
line(d, '%D', #ff6d00)
upper = level(80, 'Upper Band', #787b86)
level(50, 'Middle Band', fade(#787b86, 50))
lower = level(20, 'Lower Band', #787b86)
fill(upper, lower, fade(#2196f3, 10), name = 'Background')
`;export{n as default};
