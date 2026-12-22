const e=`indicator('Options Volume Profile', short = 'OVP', overlay = true)

expirations = input(10, 'Max expirations', max = 60)
strikes = input(10, '±Strikes around current price', max = 100)
groupBy = input('None', 'Group by', ['None', 'Week', 'Month'])
display = input('Calls and puts', 'Display', ['Calls and puts', 'Calls + puts', 'Calls − puts', 'Puts / calls'])
placement = input('Right', 'Placement', ['Right', 'Left'], legend = false)
exchange = input('All', 'Exchange', ['All', 'Binance', 'Bybit'], legend = false)

// The volume of the listed options at each strike around the price, one profile for each expiry, on daily candles and up.
profile('options', expirations = expirations, strikes = strikes, group = groupBy, display = display, placement = placement, exchange = exchange)
`;export{e as default};
