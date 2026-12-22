const n=`indicator('Price Momentum Oscillator')

first = input(35, '1st Smoothing Length')
second = input(20, '2nd Smoothing Length')
signalLength = input(10, 'Signal Smoothing Length')

// An EMA with the factor 2 / length (a little slower than ema): it starts from the plain average of the first
// \`len\` values, and an empty value leaves it where it was
smooth(x, len) =>
    keep seen = 0
    keep prev = na
    seen += na(x) ? 0 : 1
    alpha = 2 / len
    prev = seen < len ? na : (seen == len ? sma(x, len) : (na(x) ? prev : alpha * x + (1 - alpha) * prev))
    prev

rate = (close / close[1] - 1) * 100
pmo = smooth(10 * smooth(rate, first), second)

line(pmo, 'PMO', #2962ff)
line(ema(pmo, signalLength), 'Signal', #ff6d00)
level(0, 'Zero', #787b86)
`;export{n as default};
