const n=`indicator('Average True Range')

length = input(14, 'Length', max = 5000)
smoothing = input('RMA', 'Smoothing', ['RMA', 'SMA', 'EMA', 'WMA'])

atr = switch smoothing
    'SMA' => sma(tr, length)
    'EMA' => ema(tr, length)
    'WMA' => wma(tr, length)
    => rma(tr, length)

line(atr, 'ATR', #b71c1c)
`;export{n as default};
