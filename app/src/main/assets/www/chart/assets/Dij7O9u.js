const n=`indicator('Average Directional Index')

smoothing = input(14, 'ADX Smoothing', max = 50)
diLength = input(14, 'DI Length')

line(adx(diLength, smoothing), 'ADX', #f23645)
`;export{n as default};
