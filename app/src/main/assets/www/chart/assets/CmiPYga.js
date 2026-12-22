const n=`indicator('Percentage Price Oscillator')

source = input(close, 'Source')
fast = input(12, 'Fast length')
slow = input(26, 'Slow length')
signalLength = input(9, 'Signal length', max = 50)
oscType = input('EMA', 'Oscillator MA type', ['SMA', 'EMA'])
sigType = input('EMA', 'Signal MA type', ['SMA', 'EMA'])

average(x, len, kind) => kind == 'SMA' ? sma(x, len) : ema(x, len)

// The gap between two averages, in percent of the slow one
slowMa = average(source, slow, oscType)
ppo = slowMa != 0 ? 100 * (average(source, fast, oscType) - slowMa) / slowMa : na
signal = average(ppo, signalLength, sigType)
hist = ppo - signal

// Darker while the bars grow, lighter while they shrink
rising = hist[1] < hist
color = hist >= 0 ? (rising ? #26a69a : #b2dfdb) : (rising ? #ffcdd2 : #ff5252)

columns(hist, 'Histogram', color)
line(ppo, 'PPO', #2962ff)
line(signal, 'Signal line', #ff6d00)
level(0, 'Zero', fade(#787b86, 50))
`;export{n as default};
