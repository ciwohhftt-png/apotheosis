const n=`indicator('Volume Weighted Average Price', overlay = true)

hideOnDaily = input(false, 'Hide VWAP on 1D or Above', group = 'VWAP Settings')
anchor = input('Session', 'Anchor Period', ['Session', 'Week', 'Month', 'Quarter', 'Year', 'Decade', 'Century', 'Earnings', 'Dividends', 'Splits'], group = 'VWAP Settings')
source = input(hlc3, 'Source', group = 'VWAP Settings')
offset = input(0, 'Offset', min = -500, max = 500, group = 'VWAP Settings')
bandsMode = input('Standard Deviation', 'Bands Calculation Mode', ['Standard Deviation', 'Percentage'], group = 'Bands Settings', tip = 'Standard Deviation: bands at so many deviations of price around the VWAP. Percentage: at so many percent of it')
showBand1 = input(true, 'Bands Multiplier #1', group = 'Bands Settings', inline = 'band1')
mult1 = input(1.0, '', min = 0, max = 1000000, step = 0.5, group = 'Bands Settings', inline = 'band1')
showBand2 = input(false, 'Bands Multiplier #2', group = 'Bands Settings', inline = 'band2')
mult2 = input(2.0, '', min = 0, max = 1000000, step = 0.5, group = 'Bands Settings', inline = 'band2')
showBand3 = input(false, 'Bands Multiplier #3', group = 'Bands Settings', inline = 'band3')
mult3 = input(3.0, '', min = 0, max = 1000000, step = 0.5, group = 'Bands Settings', inline = 'band3')

// Where the sums start again: each day (UTC for crypto), week and so on. Earnings, dividends and splits never come on
// these markets, so their sum runs from the first candle.
decade = floor(year / 10)
century = floor(year / 100)
start = switch anchor
    'Session' => newDay
    'Week' => newWeek
    'Month' => newMonth
    'Quarter' => newQuarter
    'Year' => newYear
    'Decade' => index == 0 or decade != decade[1]
    'Century' => index == 0 or century != century[1]
    => index == 0

hidden = hideOnDaily and timeframeMinutes >= 1440

// The sums since the start: price times volume, price squared times volume, and the volume.
keep pv = 0.0
keep pv2 = 0.0
keep vol = 0.0
if start
    pv := 0
    pv2 := 0
    vol := 0
pv += source * volume
pv2 += source * source * volume
vol += volume
vw = vol > 0 and not hidden ? pv / vol : na
deviation = sqrt(max(pv2 / vol - vw * vw, 0))

// One band pair: so many standard deviations around the VWAP, or so many percent of it.
width(mult) => bandsMode == 'Percentage' ? vw * mult / 100 : deviation * mult
upper1 = showBand1 ? vw + width(mult1) : na
lower1 = showBand1 ? vw - width(mult1) : na
upper2 = showBand2 ? vw + width(mult2) : na
lower2 = showBand2 ? vw - width(mult2) : na
upper3 = showBand3 ? vw + width(mult3) : na
lower3 = showBand3 ? vw - width(mult3) : na

line(vw, 'VWAP', #2962ff, offset = offset)
u1 = line(upper1, 'Upper Band #1', #4caf50, offset = offset)
d1 = line(lower1, 'Lower Band #1', #4caf50, offset = offset)
u2 = line(upper2, 'Upper Band #2', #808000, offset = offset)
d2 = line(lower2, 'Lower Band #2', #808000, offset = offset)
u3 = line(upper3, 'Upper Band #3', #00897b, offset = offset)
d3 = line(lower3, 'Lower Band #3', #00897b, offset = offset)
fill(u1, d1, fade(#4caf50, 5), name = 'Bands Fill #1')
fill(u2, d2, fade(#808000, 5), name = 'Bands Fill #2')
fill(u3, d3, fade(#00897b, 5), name = 'Bands Fill #3')
`;export{n as default};
