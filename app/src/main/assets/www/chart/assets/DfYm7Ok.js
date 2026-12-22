const n=`indicator('Rate Of Change')

length = input(9, 'Length', max = 5000)
source = input(close, 'Source')

line(roc(source, length), 'ROC', #2962ff)
level(0, 'Zero Line', #787b86)
`;export{n as default};
