const e=`indicator('Balance of Power')

// Close minus open, as a share of the candle's range; empty when there is no range
line(high == low ? na : (close - open) / (high - low), 'Balance of Power', #f23645)
`;export{e as default};
