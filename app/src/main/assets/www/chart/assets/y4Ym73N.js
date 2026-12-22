const e=`indicator('Time Weighted Average Price', overlay = true)

anchor = input('Session', 'Anchor Period', ['Session', 'Week', 'Month', 'Quarter', 'Year', 'Decade', 'Century', 'Earnings', 'Dividends', 'Splits'])

// Where the average starts again: each day (UTC for crypto), week and so on. Earnings, dividends and splits never come
// on these markets, so their average runs from the first candle.
decade = floor(year / 10)
century = floor(year / 100)
start = switch anchor
    'Session' => newDay
    'Week' => newWeek
    'Month' => newMonth
    'Quarter' => newQuarter
    'Year' => newYear
    'Decade' => index == 0 or decade != decade[1]
    'Century' => index == 0 or century != century[1]
    => index == 0

// The average of each candle's middle price (open, high, low and close) since the start, every candle counted once.
keep total = 0.0
keep count = 0
if start
    total := 0
    count := 0
total += (open + high + low + close) / 4
count += 1

line(total / count, 'TWAP', #f23645)
`;export{e as default};
