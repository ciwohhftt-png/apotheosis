const e=`indicator('McGinley Dynamic', overlay = true)

length = input(14, 'Length', max = 5000)
source = input(close, 'Source')

// Leans toward the price faster when the price runs away from it, slower when it is close.
// The first value is an EMA; each one after builds on the one before.
keep before = na
mg = na(before) ? ema(source, length) : before + (source - before) / (length * pow(source / before, 4))
before = mg

line(mg, 'McGinley Dynamic', #2962ff)
`;export{e as default};
