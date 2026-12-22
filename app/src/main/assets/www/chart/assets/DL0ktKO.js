const e=`indicator('Williams Percent Range')

length = input(14, 'Length', max = 5000)
source = input(close, 'Source')

top = highest(high, length)
bottom = lowest(low, length)
// Where the source stands under the highest high, as a share of the range: 0 at the top, -100 at the bottom
r = top == bottom ? na : 100 * (source - top) / (top - bottom)

line(r, '%R', #7e57c2)
upper = level(-20, 'Upper Band', #787b86)
level(-50, 'Middle Level', fade(#787b86, 50))
lower = level(-80, 'Lower Band', #787b86)
fill(upper, lower, fade(#7e57c2, 10), name = 'Background')
gradient(r, -50, 0, -20, #4caf50, fade(#4caf50, 0), name = 'Overbought Gradient Fill')
gradient(r, -50, -80, -100, fade(#f23645, 0), #f23645, name = 'Oversold Gradient Fill')
`;export{e as default};
