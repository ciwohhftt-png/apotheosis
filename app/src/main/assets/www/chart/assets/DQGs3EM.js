const e=`indicator('Fisher Transform')

length = input(9, 'Length')

mid = (high + low) / 2
hh = highest(mid, length)
ll = lowest(mid, length)
// As the built-in: on a flat stretch (or before the first full window) nothing is worked out and the carried values stay
ok = not na(hh) and hh != ll

keep value = 0
keep fish = 0
trigger = fish
if ok
    value = clamp(0.66 * ((mid - ll) / (hh - ll) - 0.5) + 0.67 * value, -0.999, 0.999)
    fish = 0.5 * ln((1 + value) / (1 - value)) + 0.5 * fish

line(ok ? fish : na, 'Fisher', #2962ff)
line(ok ? trigger : na, 'Trigger', #ff6d00)
level(1.5, '1.5', #e91e63)
level(0.75, '0.75', #787b86)
level(0, '0', #e91e63)
level(-0.75, '-0.75', #787b86)
level(-1.5, '-1.5', #e91e63)
`;export{e as default};
