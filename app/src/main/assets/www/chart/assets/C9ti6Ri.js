const n=`indicator('BBTrend')

shortLength = input(20, 'Short BB Length')
longLength = input(50, 'Long BB Length')
mult = input(2.0, 'StdDev', min = 0.001, max = 50)

shortMid = sma(close, shortLength)
shortDev = mult * stdev(close, shortLength)
longMid = sma(close, longLength)
longDev = mult * stdev(close, longLength)

// How much narrower the short bands are than the long ones, in percent of the short average
trend = (abs((shortMid - shortDev) - (longMid - longDev)) - abs((shortMid + shortDev) - (longMid + longDev))) / shortMid * 100

// At or over zero: green; below: red. Dark while it rises, light while it falls
rising = trend > trend[1]
color = trend >= 0 ? (rising ? #089981 : #b2dfdb) : (rising ? #fccbcd : #f23645)

columns(trend, 'BBTrend', color, colorNames = ['Color 0', 'Color 1', 'Color 2', 'Color 3'])
level(0, 'Zero Line', fade(#787b86, 50))
`;export{n as default};
