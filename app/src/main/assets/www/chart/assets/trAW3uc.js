const e=`indicator('Williams Alligator', overlay = true)

jawLength = input(13, 'Jaw Length')
teethLength = input(8, 'Teeth Length')
lipsLength = input(5, 'Lips Length')
jawOffset = input(8, 'Jaw Offset', min = -500, max = 500)
teethOffset = input(5, 'Teeth Offset', min = -500, max = 500)
lipsOffset = input(3, 'Lips Offset', min = -500, max = 500)

// Three smoothed averages of the candle's middle, each pushed forward by its own offset
line(rma(hl2, jawLength), 'Jaw', #2962ff, offset = jawOffset)
line(rma(hl2, teethLength), 'Teeth', #e91e63, offset = teethOffset)
line(rma(hl2, lipsLength), 'Lips', #66bb6a, offset = lipsOffset)
`;export{e as default};
