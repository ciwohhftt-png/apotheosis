const t=`indicator('Chande Kroll Stop', overlay = true)

atrLength = input(10, 'ATR Length')
coefficient = input(1.0, 'ATR Coefficient')
stopLength = input(9, 'Stop Length')

range = coefficient * atr(atrLength)
firstHigh = highest(high, atrLength) - range
firstLow = lowest(low, atrLength) + range

// As the built-in: a stop shows only once its whole window of candles has a value
ready = index >= atrLength + stopLength - 2

line(ready ? lowest(firstLow, stopLength) : na, 'Stop Long', #2962ff)
line(ready ? highest(firstHigh, stopLength) : na, 'Stop Short', #ff6d00)
`;export{t as default};
