const e=`indicator('RCI Ribbon')

source = input(close, 'Source')
short = input(10, 'Short RCI Length', min = 2, max = 5000)
middle = input(30, 'Middle RCI Length', min = 2, max = 5000)
long = input(50, 'Long RCI Length', min = 2, max = 5000)

// Rank correlation of price against time over the last \`length\` candles, -100 to 100.
// As the built-in: equal prices share the mean of their ranks, and the plain rank formula is kept (no tie correction).
// Equal is exactly equal (\`sign(a - b) == 0\`): \`==\` takes two prices a rounding hair apart as one.
rankCorrelation(x, length) =>
    size = max(length, 2)
    prices = []
    places = []
    for k = 0 to size - 1
        prices.push(x[size - 1 - k])
        places.push(k)
    // Candle places, from the lowest price to the highest (equal prices keep their time order)
    places.sort((a, b) => prices[a] - prices[b])
    sumSq = 0.0
    first = 0
    while first < size
        last = first
        while last + 1 < size and sign(prices[places[last + 1]] - prices[places[first]]) == 0
            last += 1
        rank = (first + last) / 2
        for r = first to last
            sumSq += (places[r] - rank) ^ 2
        first = last + 1
    index >= size - 1 ? (1 - 6 * sumSq / (size * (size * size - 1))) * 100 : na

line(rankCorrelation(source, short), 'Short RCI', #2962ff)
line(rankCorrelation(source, middle), 'Middle RCI', #f23645)
line(rankCorrelation(source, long), 'Long RCI', #4caf50)
level(0, 'Middle band', #808080)
upper = level(80, 'Upper band', #808080)
lower = level(-80, 'Lower band', #808080)
fill(upper, lower, fade(#2962ff, 10), name = 'Hlines Background')
`;export{e as default};
