const e=`indicator('RSI Divergence Indicator')

length = input(14, 'RSI Period')
source = input(close, 'RSI Source')
right = input(5, 'Pivot Lookback Right')
left = input(5, 'Pivot Lookback Left')
rangeUpper = input(60, 'Max of Lookback Range')
rangeLower = input(5, 'Min of Lookback Range')
plotBull = input(true, 'Plot Bullish')
plotHiddenBull = input(false, 'Plot Hidden Bullish')
plotBear = input(true, 'Plot Bearish')
plotHiddenBear = input(false, 'Plot Hidden Bearish')

r = rsi(source, length)

// A swing of the RSI is known once \`right\` candles have followed it. Compare it with the swing before:
// regular divergence is price and RSI going opposite ways, hidden divergence the same with the roles swapped.
swingLow = pivotLow(r, left, right)
swingHigh = pivotHigh(r, left, right)
isLow = not na(swingLow)
isHigh = not na(swingHigh)
apart(swing) => barsSince(swing)[1] >= rangeLower and barsSince(swing)[1] <= rangeUpper
rsiThen = r[right]
bullRegular = isLow and low[right] < valueWhen(isLow, low[right], 1) and rsiThen > valueWhen(isLow, rsiThen, 1) and apart(isLow)
bullHidden = isLow and low[right] > valueWhen(isLow, low[right], 1) and rsiThen < valueWhen(isLow, rsiThen, 1) and apart(isLow)
bearRegular = isHigh and high[right] > valueWhen(isHigh, high[right], 1) and rsiThen < valueWhen(isHigh, rsiThen, 1) and apart(isHigh)
bearHidden = isHigh and high[right] < valueWhen(isHigh, high[right], 1) and rsiThen > valueWhen(isHigh, rsiThen, 1) and apart(isHigh)

line(r, 'RSI', #2962ff, width = 2)
line(isLow ? rsiThen : na, 'Regular Bullish', bullRegular and plotBull ? #4caf50 : #ffffff00, offset = -right, width = 2)
mark(bullRegular and plotBull, ' Bull ', #4caf50, 'tag up', at = rsiThen, offset = -right, textColor = white, name = 'Regular Bullish Label', legend = true)
if plotHiddenBull
    // (the hidden ones show only with their setting on, as the built-in's)
    line(isLow ? rsiThen : na, 'Hidden Bullish', bullHidden ? fade(#4caf50, 20) : #ffffff00, offset = -right, width = 2)
    mark(bullHidden, ' H Bull ', #4caf50, 'tag up', at = rsiThen, offset = -right, textColor = white, name = 'Hidden Bullish Label', legend = true)
line(isHigh ? rsiThen : na, 'Regular Bearish', bearRegular and plotBear ? #f23645 : #ffffff00, offset = -right, width = 2)
mark(bearRegular and plotBear, ' Bear ', #f23645, 'tag down', at = rsiThen, offset = -right, textColor = white, name = 'Regular Bearish Label', legend = true)
if plotHiddenBear
    line(isHigh ? rsiThen : na, 'Hidden Bearish', bearHidden ? fade(#f23645, 20) : #ffffff00, offset = -right, width = 2)
    mark(bearHidden, ' H Bear ', #f23645, 'tag down', at = rsiThen, offset = -right, textColor = white, name = 'Hidden Bearish Label', legend = true)

level(50, 'Middle Line', #787b86, style = 'dotted')
top = level(70, 'Overbought', #787b86, style = 'dotted')
bottom = level(30, 'Oversold', #787b86, style = 'dotted')
fill(top, bottom, fade(#2196f3, 10), name = 'Background')
`;export{e as default};
