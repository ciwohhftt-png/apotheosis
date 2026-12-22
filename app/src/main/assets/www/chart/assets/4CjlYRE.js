const e=`indicator('Smoothed Moving Average', overlay = true)

length = input(7, 'Length', max = 5000)
source = input(close, 'Source')

line(rma(source, length), 'SMMA', #673ab7)
`;export{e as default};
