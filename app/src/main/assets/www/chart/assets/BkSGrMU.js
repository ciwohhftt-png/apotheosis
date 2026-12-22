const e=`indicator('Connors RSI')

lenRsi = input(3, 'RSI Length')
lenUpDown = input(2, 'UpDown Length')
lenRoc = input(100, 'ROC Length')
source = input(close, 'Source')

// Candles in a row the source rose (above 0) or fell (below 0)
keep streak = 0
streak := source > source[1] ? (streak > 0 ? streak + 1 : 1) : source < source[1] ? (streak < 0 ? streak - 1 : -1) : 0

// Where the last change ranks among the lenRoc before it (as the built-in: only once all of them exist)
rank = index > lenRoc ? percentRank(roc(source, 1), lenRoc) : na

// The average of three readings: the RSI, the RSI of the streak, and that rank
crsi = (rsi(source, lenRsi) + rsi(streak, lenUpDown) + rank) / 3

line(crsi, 'CRSI', #2962ff)
top = level(70, 'Upper Band', #787b86)
level(50, 'Middle Band', fade(#787b86, 50))
bottom = level(30, 'Lower Band', #787b86)
fill(top, bottom, fade(#2196f3, 10), name = 'Background')
`;export{e as default};
