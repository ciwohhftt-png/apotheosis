const n=`indicator('Negative Volume Index')

emaLength = input(255, 'EMA Length')

line(nvi, 'NVI', #2962ff)
line(ema(nvi, emaLength), 'EMA', #ff6d00)
`;export{n as default};
