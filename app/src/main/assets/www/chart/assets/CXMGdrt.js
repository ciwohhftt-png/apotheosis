const e=`indicator('Visible Average Price', overlay = true)

source = input(close, 'Source')

// Adds up the source over the candles in view only, so the total is complete at the newest candle
inView = index >= firstVisible and index <= lastVisible and not na(source)
total = cum(inView ? source : 0)
count = cum(inView ? 1 : 0)
average = count > 0 ? total / count : na

// One value, shown on the newest candle with a line across the chart at it
line(isLast ? average : na, 'Avg Price', #787b86, last = 1, priceLine = true)
`;export{e as default};
