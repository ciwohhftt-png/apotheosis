const e=`indicator('Bollinger Bars', overlay = true)

// Each candle drawn twice: a blue bar from its high to its low with no wick, and over it a body from open to close,
// green when the close is at or above the open and red below, its outline in the same color and no wick.
candles(high, high, low, low, 'Bollinger Bars Wicks', #0d349e, wick = #ffffff00, border = #0d349e, legend = false)
up = close >= open
candles(open, high, low, close, 'Bollinger Bars Body', up ? #089981 : #f23645, wick = #ffffff00, border = up ? #089981 : #f23645)
`;export{e as default};
