const e=`indicator('Historical Volatility')

length = input(10, 'Length')

// The spread of the log returns, made yearly: 365 returns a year on candles up to a day, 365 / 7 on longer ones.
returns = log(close / close[1])
perYear = timeframeMinutes <= 1440 ? 365 : 365 / 7

line(100 * stdev(returns, length) * sqrt(perYear), 'HV', #2962ff)
`;export{e as default};
