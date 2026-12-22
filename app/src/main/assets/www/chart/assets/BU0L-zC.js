const e=`indicator('Session Volume Profile HD', short = 'SVP HD', overlay = true)

volume = input('Up/Down', 'Volume', ['Up/Down', 'Total', 'Delta'])
valueArea = input(70, 'Value Area Volume', min = 0, max = 100)
extendPoc = input(false, 'Extend POC Right')
extendVah = input(false, 'Extend VAH Right')
extendVal = input(false, 'Extend VAL Right')
width = input(70, 'Width (% of the box)', max = 100, legend = false, group = 'Volume Profile')
placement = input('Left', 'Placement', ['Right', 'Left'], legend = false, group = 'Volume Profile')

// One profile for each session, its rows as fine as the zoom: about one row for every 3 pixels of price.
profile('session', rows = 'zoom', volume = volume, valueArea = valueArea, extendPoc = extendPoc, extendValueHigh = extendVah, extendValueLow = extendVal, width = width, placement = placement)
`;export{e as default};
