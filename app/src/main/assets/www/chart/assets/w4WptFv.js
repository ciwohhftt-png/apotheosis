const n=`indicator('Cumulative Volume Index', short = 'CVI', format = 'volume', calculation = false)

exchange = input('Binance USDT Top 50', 'Exchange', ['Binance USDT Top 20', 'Binance USDT Top 50', 'Binance USDT Top 100'], tip = 'The pairs counted: the biggest Binance USDT spot pairs by the day\\'s volume, each against its own close before')

// What the rising pairs traded minus what the falling ones traded, added up from the first candle with pairs
b = breadth(exchange)
net = b.upVolume - b.downVolume
var cvi = na
if not na(net)
    cvi := nz(cvi) + net

line(cvi, 'CVI', #2962ff)
`;export{n as default};
