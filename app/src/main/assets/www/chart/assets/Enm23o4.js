const e=`indicator('Moving Average Weighted', overlay = true)

length = input(9, 'Length', max = 5000)
source = input(close, 'Source')
offset = input(0, 'Offset', min = -500, max = 500)

line(wma(source, length), 'WMA', #2962ff, offset = offset)
`;export{e as default};
