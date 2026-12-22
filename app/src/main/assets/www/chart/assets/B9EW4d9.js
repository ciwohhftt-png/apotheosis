const n=`indicator('Ichimoku Cloud', overlay = true)

conversion = input(9, 'Conversion Line Length')
base = input(26, 'Base Line Length')
spanB = input(52, 'Leading Span B Length')
lagging = input(26, 'Lagging Span')

// Halfway between the highest high and the lowest low of the last \`len\` candles
middle(len) => (highest(high, len) + lowest(low, len)) / 2

conversionLine = middle(conversion)
baseLine = middle(base)

line(conversionLine, 'Conversion Line', #2962ff)
line(baseLine, 'Base Line', #b71c1c)
// The close, drawn back; the two spans, drawn ahead
line(close, 'Lagging Span', #43a047, offset = 1 - lagging)
spanA = line((conversionLine + baseLine) / 2, 'Leading Span A', #a5d6a7, offset = lagging - 1)
spanBLine = line(middle(spanB), 'Leading Span B', #ef9a9a, offset = lagging - 1)
fill(spanA, spanBLine, fade(#43a047, 10), fade(#f44336, 10), name = 'Plots Background')
`;export{n as default};
