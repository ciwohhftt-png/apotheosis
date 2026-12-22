const n=`indicator('Triple EMA', overlay = true)

length = input(9, 'Length', max = 5000)
source = input(close, 'Source')

// An EMA of an EMA of an EMA, mixed so that it lags less than any of them
first = ema(source, length)
second = ema(first, length)
third = ema(second, length)

line(3 * (first - second) + third, 'TEMA', #2962ff)
`;export{n as default};
