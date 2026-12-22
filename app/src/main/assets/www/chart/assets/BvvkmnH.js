const e=`indicator('Volume Delta', format = 'volume', calculation = false)

// Each candle's volume splits exactly into what takers bought and sold, so no smaller timeframe or tick data is read
aggregation = input('Time', 'Data aggregation', ['Time', '1 tick'], tip = 'Changes nothing here: each candle is split by what takers bought and sold')
customTf = input(false, 'Use custom timeframe', tip = 'Changes nothing here: each candle is split by what takers bought and sold')
smallTf = input('1 minute', 'Timeframe', ['1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '6 hours', '8 hours', '12 hours', '1 day'], when = customTf)

// Where the market keeps no taker split, the whole volume goes to the side the candle moved
var buying = true
if close > open
    buying := true
else if close < open
    buying := false
else if close > nz(close[1])
    buying := true
else if close < nz(close[1])
    buying := false
bought = na(buyVolume) ? (buying ? nz(volume) : 0) : buyVolume
sold = na(sellVolume) ? (buying ? 0 : nz(volume)) : sellVolume
net = bought - sold

// A candle from 0 to the delta: green when buyers took more, red otherwise
color = net > 0 ? #089981 : #f23645
candles(0, max(net, 0), min(net, 0), net, 'Volume Delta', color, wick = color, border = color)
level(0, 'Level', #808080)
`;export{e as default};
