const n=`indicator('Aroon Oscillator')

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

up = 100 * (length - barsToHigh()) / length
down = 100 * (length - barsToLow()) / length

line(up - down, 'Aroon Oscillator', #2962ff)
level(90, 'Upper Band', #787b86)
level(0, 'Middle Band', fade(#787b86, 50))
level(-90, 'Lower Band', #787b86)
`;export{n as default};
