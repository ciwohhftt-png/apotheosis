const t=`indicator('Volatility Stop', overlay = true)

length = input(20, 'Length', max = 5000)
source = input(close, 'Source')
factor = input(2.0, 'Multiplier', min = 0.01, max = 100)

// How far the stop trails: the ATR times the multiplier. As the built-in: until the ATR has a value the candle's own range
// stands in, not multiplied.
atrValue = rma(tr, length)
distance = na(atrValue) ? tr : atrValue * factor

keep top = na
keep bottom = na
keep rising = true
keep stop = na

// The highest and lowest price since the trend turned
top = na(top) ? source : max(top, source)
bottom = na(bottom) ? source : min(bottom, source)
wasRising = rising
// The stop only moves with the trend: up in an uptrend, down in a downtrend
stop = na(stop) ? source : (rising ? max(stop, top - distance) : min(stop, bottom + distance))
rising = source >= stop
if rising != wasRising
    top = source
    bottom = source
    stop = rising ? top - distance : bottom + distance

pluses(stop, 'Volatility Stop', rising ? #009688 : #f44336)
`;export{t as default};
