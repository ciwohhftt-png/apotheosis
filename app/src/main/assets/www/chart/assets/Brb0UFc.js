const n=`indicator('Advance Decline Line', short = 'ADL', decimals = 2, calculation = false)

exchange = input('Binance USDT Top 50', 'Exchange', ['Binance USDT Top 20', 'Binance USDT Top 50', 'Binance USDT Top 100'], tip = 'The pairs counted: the biggest Binance USDT spot pairs by the day\\'s volume, each against its own close before')

// How many pairs rose and fell on this candle
b = breadth(exchange)
diff = (b.advancing - b.declining) / (b.unchanged + 1)

// Each candle adds the square root of the difference, keeping its sign; it starts on the first candle with pairs
var adl = na
if not na(diff)
    adl := nz(adl) + (diff > 0 ? sqrt(diff) : diff < 0 ? -sqrt(-diff) : 0)

line(adl, 'Advance Decline Line', #2962ff)
`;export{n as default};
