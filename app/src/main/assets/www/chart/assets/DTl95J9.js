const t=`indicator('Ultimate Oscillator')

fast = input(7, 'Fast Length')
middle = input(14, 'Middle Length')
slow = input(28, 'Slow Length')

line(ultimate(fast, middle, slow), 'UO', #f23645)
`;export{t as default};
