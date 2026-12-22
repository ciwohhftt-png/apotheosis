const e=`indicator('Time Price Opportunity', short = 'TPO', overlay = true)

period = input('1 day', 'Period', ['1 day', '1 week', '1 month'])
block = input('30 minutes', 'Block Size', ['5 minutes', '10 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours'])
rowSize = input('Auto', 'Row Size', ['Auto', 'Manual'], legend = false)
ticks = input(100, 'Ticks Per Row', max = 1000000, legend = false, when = rowSize == 'Manual')
valueArea = input(70, 'Value Area Volume', min = 0, max = 100)
initialBalance = input(2, 'Initial Balance Blocks', max = 52, legend = false)
letters = input(true, 'Show Letters')
labels = input(true, 'Show Level Labels')

// One profile for each period: a letter for each block of time the price was at a row.
tpo(period = period, block = block, rowSize = rowSize, ticks = ticks, valueArea = valueArea, initialBalance = initialBalance, letters = letters, labels = labels)
`;export{e as default};
