const e=`indicator('Periodic Volume Profile', short = 'PVP', overlay = true)

period = input('1 day', 'Period', ['1 day', '2 days', '3 days', '1 week', '2 weeks', '1 month', '3 months', '6 months', '1 year'])
volume = input('Up/Down', 'Volume', ['Up/Down', 'Total', 'Delta'])
valueArea = input(70, 'Value Area Volume', min = 0, max = 100)
layout = input('Number Of Rows', 'Rows Layout', ['Number Of Rows', 'Ticks Per Row'], legend = false)
rows = input(24, 'Row Size', max = 1000000)
extendPoc = input(false, 'Extend POC Right')
extendVah = input(false, 'Extend VAH Right')
extendVal = input(false, 'Extend VAL Right')
width = input(70, 'Width (% of the box)', max = 100, legend = false, group = 'Volume Profile')
placement = input('Left', 'Placement', ['Right', 'Left'], legend = false, group = 'Volume Profile')

// One profile for each period.
profile(period = period, layout = layout, rows = rows, volume = volume, valueArea = valueArea, extendPoc = extendPoc, extendValueHigh = extendVah, extendValueLow = extendVal, width = width, placement = placement)
`;export{e as default};
