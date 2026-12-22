const n=`indicator('Chaikin Oscillator')

fast = input(3, 'Fast Length')
slow = input(10, 'Slow Length')

// The fast average of accumulation/distribution minus the slow one
line(ema(accDist, fast) - ema(accDist, slow), 'Chaikin Oscillator', #ec407a)
level(0, 'Zero', #787b86)
`;export{n as default};
