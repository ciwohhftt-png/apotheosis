const n=`indicator('Advance/Decline Ratio (Bars)')

length = input(9, 'Length', max = 5000)

// Up candles (close at or over open) against down candles in the last \`length\`
ups = sum(close >= open ? 1 : 0, length)
down = length - ups

// With no down candle the ratio is the up count itself
line(down == 0 ? ups : ups / down, 'ADR_B', #2962ff)
level(1, 'Equality Line', #787b86)
`;export{n as default};
