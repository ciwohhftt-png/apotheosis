const n=`indicator('Positive Volume Index')

emaLength = input(255, 'EMA Length')

line(pvi, 'PVI', #2962ff)
line(ema(pvi, emaLength), 'EMA', #ff6d00)
`;export{n as default};
