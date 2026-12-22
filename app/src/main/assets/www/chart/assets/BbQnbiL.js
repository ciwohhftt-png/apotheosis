const e=`indicator('Money Flow Index')

length = input(14, 'Length', max = 2000)

line(mfi(length), 'MF', #7e57c2)
overbought = level(80, 'Overbought', #787b86)
level(50, 'Middle Band', fade(#787b86, 50))
oversold = level(20, 'Oversold', #787b86)
fill(overbought, oversold, fade(#7e57c2, 10), name = 'Background')
`;export{e as default};
