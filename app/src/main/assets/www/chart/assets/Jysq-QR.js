const n=`indicator('Stochastic RSI')

smoothK = input(3, 'K')
smoothD = input(3, 'D')
lengthRsi = input(14, 'RSI Length')
lengthStoch = input(14, 'Stochastic Length')
source = input(close, 'RSI Source')

// The stochastic of the RSI itself: where it stands between its own lowest and highest of the last candles
r = rsi(source, lengthRsi)
// Only once the RSI has a value for the whole stretch
raw = na(r[lengthStoch - 1]) ? na : stoch(r, r, r, lengthStoch)
k = sma(raw, smoothK)
d = sma(k, smoothD)

line(k, 'K', #2962ff)
line(d, 'D', #ff6d00)
upper = level(80, 'Upper Band', #787b86)
level(50, 'Middle Band', fade(#787b86, 50))
lower = level(20, 'Lower Band', #787b86)
fill(upper, lower, fade(#2196f3, 10), name = 'Background')
`;export{n as default};
