const e=`indicator('Rank Correlation Index')

length = input(10, 'Length', max = 5000)
source = input(close, 'Source')

// Rank correlation of price against time over the last \`length\` candles, -100 to 100.
// As the built-in: equal prices share the mean of their ranks, and the plain rank formula is kept (no tie correction).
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

line(rankCorrelation(source, length), 'RCI', #2962ff)
upper = level(80, 'Upper Band', #787b86)
level(0, 'Zero Line', fade(#787b86, 50))
lower = level(-80, 'Lower Band', #787b86)
fill(upper, lower, fade(#2196f3, 10), name = 'Background')
`;export{e as default};
