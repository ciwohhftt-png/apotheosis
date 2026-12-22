const n=`indicator('Directional Movement Index')

diLength = input(14, 'DI Length')
smoothing = input(14, 'ADX Smoothing', max = 50)

[plus, minus, trend] = dmi(diLength, smoothing)

line(trend, 'ADX', #f23645)
line(plus, '+DI', #2962ff)
line(minus, '-DI', #ff6d00)
`;export{n as default};
