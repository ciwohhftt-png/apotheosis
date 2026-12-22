const e=`indicator('Envelope', overlay = true)

length = input(20, 'Length', max = 5000)
percent = input(10.0, 'Percent')
source = input(close, 'Source')
exponential = input(false, 'Exponential')

basis = exponential ? ema(source, length) : sma(source, length)
k = percent / 100

line(basis, 'Basis', #ff6d00)
upper = line(basis * (1 + k), 'Upper', #2962ff)
lower = line(basis * (1 - k), 'Lower', #2962ff)
fill(upper, lower, fade(#2196f3, 5), name = 'Background')
`;export{e as default};
