const e=`indicator('24-hour Volume', format = 'volume')

source = input(close, 'Price Source', tip = 'Each candle\\'s volume times this price: the volume in the quote currency')
currency = input('Default', 'Target Currency', ['Default'])

// The volume of the last 24 hours by the clock, not by candle count, so a gap in the data does not stretch it. A daily
// candle is its own 24 hours; longer ones have no 24-hour figure.
day = 24 * 60 * 60 * 1000
quote = volume * source
keep total = 0.0
keep first = 0
total += quote
while time[index - first] + day <= time
    total -= quote[index - first]
    first += 1

line(timeframeMs > day + 1 ? na : total, '24H Volume', #2962ff)
`;export{e as default};
