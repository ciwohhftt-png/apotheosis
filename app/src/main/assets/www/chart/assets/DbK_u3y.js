const e=`indicator('Kaufman\\'s Adaptive Moving Average', overlay = true)

length = input(14, 'Length', max = 5000)
fast = input(2, 'Fast Length')
slow = input(30, 'Slow Length')
source = input(close, 'Source')

fastAlpha = 2 / (fast + 1)
slowAlpha = 2 / (slow + 1)

// Efficiency: the net move over the window against all the small moves in it (1 in a straight run, near 0 in noise)
travel = sum(abs(change(source)), length)
net = abs(change(source, length))
efficiency = na(net) ? na : (travel != 0 ? net / travel : 0)
alpha = pow(efficiency * (fastAlpha - slowAlpha) + slowAlpha, 2)

// Each value leans on the one before it; the first one starts from the price
keep before = na
kama = alpha * source + (1 - alpha) * (na(before) ? source : before)
before = kama

line(kama, 'KAMA', #2962ff)
`;export{e as default};
