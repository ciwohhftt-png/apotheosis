const e=`indicator('Price Volume Trend')

// Each candle adds its volume, scaled by how far the close moved from the candle before
line(total((close - close[1]) / close[1] * volume), 'PVT', #2962ff)
`;export{e as default};
