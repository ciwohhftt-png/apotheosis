const e=`indicator('Least Squares Moving Average', overlay = true)

length = input(25, 'Length', max = 5000)
offset = input(0, 'Offset', min = -500, max = 500)
source = input(close, 'Source')

line(linreg(source, length, offset), 'LSMA', #2962ff)
`;export{e as default};
