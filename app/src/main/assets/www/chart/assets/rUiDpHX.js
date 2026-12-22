const n=`indicator('Chande Momentum Oscillator')

length = input(9, 'Length')
source = input(close, 'Source')

line(cmo(source, length), 'ChandeMO', #2962ff)
level(0, 'Zero', #787b86)
`;export{n as default};
