const e=`indicator('Volume Weighted Moving Average', overlay = true)

length = input(20, 'Length', max = 5000)
source = input(close, 'Source')
offset = input(0, 'Offset', min = -500, max = 500)

line(vwma(source, length), 'VWMA', #2962ff, offset = offset)
`;export{e as default};
