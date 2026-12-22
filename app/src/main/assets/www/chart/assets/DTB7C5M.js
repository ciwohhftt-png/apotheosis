const n=`indicator('Advance Decline Ratio', short = 'ADR', decimals = 2, calculation = false)

exchange = input('Binance USDT Top 50', 'Exchange', ['Binance USDT Top 20', 'Binance USDT Top 50', 'Binance USDT Top 100'], tip = 'The pairs counted: the biggest Binance USDT spot pairs by the day\\'s volume, each against its own close before')

// How many pairs rose for each one that fell on this candle
b = breadth(exchange)
ratio = b.declining > 0 ? b.advancing / b.declining : na

line(ratio, 'Plot', #2962ff)
`;export{n as default};
