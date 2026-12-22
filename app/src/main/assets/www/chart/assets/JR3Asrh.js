const e=`indicator('Session Volume Profile', short = 'SVP', overlay = true)

volume = input('Up/Down', 'Volume', ['Up/Down', 'Total', 'Delta'])
valueArea = input(70, 'Value Area Volume', min = 0, max = 100)
layout = input('Number Of Rows', 'Rows Layout', ['Number Of Rows', 'Ticks Per Row'], legend = false)
rows = input(24, 'Row Size', max = 1000000)
extendPoc = input(false, 'Extend POC Right')
extendVah = input(false, 'Extend VAH Right')
extendVal = input(false, 'Extend VAL Right')
width = input(70, 'Width (% of the box)', max = 100, legend = false, group = 'Volume Profile')
placement = input('Left', 'Placement', ['Right', 'Left'], legend = false, group = 'Volume Profile')

// One profile for each session (a UTC day): the volume at each price, its value area and POC.
profile('session', layout = layout, rows = rows, volume = volume, valueArea = valueArea, extendPoc = extendPoc, extendValueHigh = extendVah, extendValueLow = extendVal, width = width, placement = placement)
`;export{e as default};
