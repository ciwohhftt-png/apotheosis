const a=`indicator('Rob Booker - Reversal', overlay = true)

fast = input(12, 'Fast MA Period')
slow = input(26, 'Slow MA Period')
kPeriod = input(70, 'KPeriod')
slowing = input(10, 'Slowing')
upper = input(70.0, 'Stochastic Upper', min = 0, max = 100)
lower = input(30.0, 'Stochastic Lower', min = 0, max = 100)

// The gap between a fast and a slow average (MACD's line), and a slow stochastic.
gap = ema(close, fast) - ema(close, slow)
k = sma(stoch(kPeriod), slowing)

// Buy: the gap turns up through 0 while the stochastic is low. Sell: it turns down through 0 while the stochastic is high.
group('Buy Marks', 'labels', fade(#131722, 50))
if gap[1] < 0 and gap >= 0 and k < lower
    label('', shape = 'arrow up', color = fade(#089981, 50), textColor = fade(#131722, 50))

group('Sell Marks', 'labels', fade(#131722, 50))
if gap[1] > 0 and gap <= 0 and k > upper
    label('', shape = 'arrow down', color = fade(#f23645, 50), textColor = fade(#131722, 50))
`;export{a as default};
