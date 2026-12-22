const e=`indicator('Visible Range Volume Profile', short = 'VRVP', overlay = true)

layout = input('Number Of Rows', 'Rows Layout', ['Number Of Rows', 'Ticks Per Row'], legend = false)
rows = input(24, 'Row Size', max = 1000000)
volume = input('Up/Down', 'Volume', ['Up/Down', 'Total', 'Delta'])
valueArea = input(70, 'Value Area Volume', min = 0, max = 100)
width = input(30, 'Width (% of the box)', max = 100, legend = false, group = 'Volume Profile')
placement = input('Right', 'Placement', ['Right', 'Left'], legend = false, group = 'Volume Profile')

// One profile of the candles on the screen: it follows as the chart moves.
profile('visible', layout = layout, rows = rows, volume = volume, valueArea = valueArea, width = width, placement = placement)
`;export{e as default};
