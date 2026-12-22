const e=`indicator('Donchian Channels', overlay = true)

length = input(20, 'Length', max = 5000)
offset = input(0, 'Offset', min = -500, max = 500)

top = highest(high, length)
bottom = lowest(low, length)

line((top + bottom) / 2, 'Basis', #ff6d00, offset = offset)
upper = line(top, 'Upper', #2962ff, offset = offset)
lower = line(bottom, 'Lower', #2962ff, offset = offset)
fill(upper, lower, fade(#2196f3, 5), name = 'Background')
`;export{e as default};
