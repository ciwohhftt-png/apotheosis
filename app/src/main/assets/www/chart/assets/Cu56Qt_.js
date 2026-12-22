const n=`indicator('Aroon')

length = input(14, 'Length')

// Candles back to the highest high / lowest low of the last length + 1 candles.
// As the built-in: of two equal extremes the newer one counts.
barsToHigh() =>
    best = 0
    for k = 1 to length
        if high[k] > high[best]
            best = k
    index < length ? na : best

barsToLow() =>
    best = 0
    for k = 1 to length
        if low[k] < low[best]
            best = k
    index < length ? na : best

// 100 when the extreme is this candle, 0 when it is \`length\` candles back
line(100 * (length - barsToHigh()) / length, 'Aroon Up', #ff6d00)
line(100 * (length - barsToLow()) / length, 'Aroon Down', #2962ff)
`;export{n as default};
