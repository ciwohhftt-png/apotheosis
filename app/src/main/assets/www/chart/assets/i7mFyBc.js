const n=`indicator('Supertrend', overlay = true)

atrLength = input(10, 'ATR Length')
factor = input(3.0, 'Factor', min = 0.01, max = 100, step = 0.01)

// The language gives 1 for an up trend, the line under the price
[trend, direction] = supertrend(factor, atrLength)
rising = direction > 0
body = (open + close) / 2

up = line(rising ? trend : na, 'Up Trend', #4caf50)
down = line(rising ? na : trend, 'Down Trend', #f23645)
fill(body, up, fade(#4caf50, 10), name = 'Uptrend background')
fill(body, down, fade(#f23645, 10), name = 'Downtrend background')
`;export{n as default};
