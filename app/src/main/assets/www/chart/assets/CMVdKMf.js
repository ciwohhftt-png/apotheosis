const n=`indicator('Arnaud Legoux Moving Average', overlay = true)

window = input(9, 'Window Size', max = 5000)
offset = input(0.85, 'Offset', step = 0.01)
sigma = input(6.0, 'Sigma', min = 0.1, max = 1000, step = 0.5)
source = input(close, 'Source')

line(alma(source, window, offset, sigma), 'ALMA', #2962ff)
`;export{n as default};
