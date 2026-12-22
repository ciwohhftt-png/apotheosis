const n=`indicator('Parabolic SAR', overlay = true)

start = input(0.02, 'Start', min = 0, max = 10, step = 0.001)
increment = input(0.02, 'Increment', min = 0, max = 10, step = 0.001)
maximum = input(0.2, 'Max Value', min = 0, max = 10, step = 0.01)

pluses(sar(start, increment, maximum), 'ParabolicSAR', #2962ff)
`;export{n as default};
