const o=`indicator('Coppock Curve')

wmaLength = input(10, 'WMA Length')
longRoc = input(14, 'Long RoC Length')
shortRoc = input(11, 'Short RoC Length')

line(wma(roc(close, longRoc) + roc(close, shortRoc), wmaLength), 'Coppock Curve', #2962ff)
`;export{o as default};
