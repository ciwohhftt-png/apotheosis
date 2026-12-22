const n=`indicator('Williams Fractals', overlay = true)

periods = input(2, 'Periods', min = 2, max = 5000)

// A fractal top: a high above the \`periods\` highs after it and above the \`periods\` before it, where up to 4 equal or lower
// highs just before it are passed over. A bottom is the same with lows. It is known \`periods\` candles later.
top(n) =>
    v = high[n]
    ok = true
    for k = 0 to n - 1
        ok := ok and high[k] < v
    found = false
    for skip = 0 to 4
        if not found and index >= 2 * n + skip
            fine = ok
            for k = 1 to skip
                fine := fine and high[n + k] <= v
            for k = 1 to n
                fine := fine and high[n + skip + k] < v
            found := fine
    found
bottom(n) =>
    v = low[n]
    ok = true
    for k = 0 to n - 1
        ok := ok and low[k] > v
    found = false
    for skip = 0 to 4
        if not found and index >= 2 * n + skip
            fine = ok
            for k = 1 to skip
                fine := fine and low[n + k] >= v
            for k = 1 to n
                fine := fine and low[n + skip + k] > v
            found := fine
    found

mark(index >= periods and bottom(periods), color = #f44336, shape = 'down', place = 'below', size = 'normal', offset = -periods, name = 'Shapes', legend = true)
mark(index >= periods and top(periods), color = #009688, shape = 'up', place = 'above', size = 'normal', offset = -periods, name = 'Shapes', legend = true)
`;export{n as default};
