const e=`indicator('Ease of Movement')

length = input(14, 'Length')
divisor = input(10000, 'Divisor')

// How far the middle of the candle moved, against the volume that was needed for it
mid = (high + low) / 2
raw = volume == 0 ? na : divisor * change(mid) * (high - low) / volume

// As the built-in: one candle without volume (or the first one) leaves the average empty until it is out of the window
gaps = sum(na(raw) ? 1 : 0, length)
line(gaps > 0 ? na : sma(raw, length), 'EOM', #43a047)
`;export{e as default};
