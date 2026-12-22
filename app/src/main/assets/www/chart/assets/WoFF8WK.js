const n=`indicator('Know Sure Thing')

roc1 = input(10, 'ROC Length #1')
roc2 = input(15, 'ROC Length #2')
roc3 = input(20, 'ROC Length #3')
roc4 = input(30, 'ROC Length #4')
sma1 = input(10, 'SMA Length #1')
sma2 = input(10, 'SMA Length #2')
sma3 = input(10, 'SMA Length #3')
sma4 = input(15, 'SMA Length #4')
signalLength = input(9, 'Signal Line Length')

// Four smoothed rates of change, the slower ones weigh more
part(rocLength, smaLength) => sma(roc(close, rocLength), smaLength)
kst = part(roc1, sma1) + 2 * part(roc2, sma2) + 3 * part(roc3, sma3) + 4 * part(roc4, sma4)

line(kst, 'KST', #089981)
line(sma(kst, signalLength), 'Signal', #f23645)
level(0, 'Zero', #787b86)
`;export{n as default};
