const e=`indicator('Auto Anchored Volume Profile', short = 'AAVP', overlay = true)

anchor = input('Auto', 'Anchor Period', ['Auto', 'Highest High', 'Lowest Low', 'Highest Volume', 'Session', 'Week', 'Month', 'Quarter', 'Year', 'Decade'])
length = input(20, 'Length', max = 5000, when = anchor != 'Auto')
layout = input('Number Of Rows', 'Rows Layout', ['Number Of Rows', 'Ticks Per Row'], legend = false)
rows = input(24, 'Row Size', max = 1000000)
volume = input('Up/Down', 'Volume', ['Up/Down', 'Total', 'Delta'])
valueArea = input(70, 'Value Area Volume', min = 0, max = 100)
width = input(30, 'Width (% of the box)', max = 100, legend = false, group = 'Volume Profile')
placement = input('Left', 'Placement', ['Right', 'Left'], legend = false, group = 'Volume Profile')

// One profile from the anchor to the newest candle. Auto: the session on intraday candles, the month on daily ones,
// the quarter up to 10 days, the year up to 60 days, the decade above.
profile(anchor = anchor, length = length, layout = layout, rows = rows, volume = volume, valueArea = valueArea, width = width, placement = placement)
`;export{e as default};
