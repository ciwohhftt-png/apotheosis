const n=`indicator('Momentum')

length = input(10, 'Length', max = 5000)
source = input(close, 'Source')

line(change(source, length), 'Mom', #2962ff)
`;export{n as default};
