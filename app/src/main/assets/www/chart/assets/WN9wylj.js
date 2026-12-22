const e=`indicator('Up/Down Volume', short = 'Up/Dn Vol', format = 'volume', calculation = false)

// Each candle's volume splits exactly into what takers bought and sold, so no smaller timeframe is read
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

columns(bought, 'Up Volume', fade(#4caf50, 40))
columns(-sold, 'Down Volume', fade(#f23645, 40))
dots(net, 'Delta', net > 0 ? #4caf50 : #f23645, colorNames = ['Color 0', 'Color 1'])
`;export{e as default};
