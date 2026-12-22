const n=`indicator('Choppiness Index')

length = input(14, 'Length')
offset = input(0, 'Offset', min = -500, max = 500)

// Total true range against the span of the window: high when the price goes nowhere
chop = 100 * log10(sum(tr, length) / (highest(high, length) - lowest(low, length))) / log10(length)

line(chop, 'CHOP', #2962ff, offset = offset)
top = level(61.8, 'Upper Band', #787b86)
bottom = level(38.2, 'Lower Band', #787b86)
fill(top, bottom, fade(#2196f3, 10), name = 'Background')
`;export{n as default};
