const e=`indicator('Double EMA', overlay = true)

length = input(9, 'Length', max = 5000)
source = input(close, 'Source')

line(dema(source, length), 'DEMA', #43a047)
`;export{e as default};
