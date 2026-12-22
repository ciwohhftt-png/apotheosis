const e=`indicator('Chaikin Money Flow')

length = input(20, 'Length', max = 5000)

// Where the close sits in the candle's range (-1 at the low, 1 at the high) times volume
flow = high == low ? 0 : ((close - low) - (high - close)) / (high - low) * volume

line(sum(flow, length) / sum(volume, length), 'MF', #43a047)
level(0, 'Zero', #787b86)
`;export{e as default};
