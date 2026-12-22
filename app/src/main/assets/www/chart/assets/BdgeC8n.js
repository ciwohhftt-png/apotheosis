const n=`indicator('Vortex Indicator')

length = input(14, 'Length', min = 2, max = 5000)

[plus, minus] = vortex(length)

line(plus, 'VI +', #2962ff)
line(minus, 'VI -', #e91e63)
`;export{n as default};
