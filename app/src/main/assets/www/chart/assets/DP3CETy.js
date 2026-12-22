const n=`indicator('Relative Volatility Index')

length = input(10, 'Length')
source = input(close, 'Source')
emaLength = input(14, 'EMA Length')
offset = input(0, 'Offset', min = -500, max = 500)

// Like the RSI, but it splits the standard deviation instead of the price change: the deviation counts as "up" on
// candles that closed higher and as "down" on the others
deviation = stdev(source, length)
move = change(source)
known = not na(deviation) and not na(move)
up = ema(known ? (move > 0 ? deviation : 0) : na, emaLength)
down = ema(known ? (move > 0 ? 0 : deviation) : na, emaLength)
rvi = up / (up + down) * 100

line(rvi, 'RVI', #7e57c2, offset = offset)
upper = level(80, 'Upper Band', #787b86)
level(50, 'Middle Band', fade(#787b86, 50))
lower = level(20, 'Lower Band', #787b86)
fill(upper, lower, fade(#7e57c2, 10), name = 'Background')
`;export{n as default};
