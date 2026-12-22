const n=`indicator('Hull Moving Average', overlay = true)

length = input(9, 'Length', max = 5000)
source = input(close, 'Source')

line(hma(source, length), 'HMA', #2962ff)
`;export{n as default};
