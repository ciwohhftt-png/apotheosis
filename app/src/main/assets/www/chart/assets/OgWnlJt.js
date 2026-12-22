const e=`indicator('Awesome Oscillator')

ao = sma(hl2, 5) - sma(hl2, 34)

// Green while it is above the candle before, red when it is level or lower
columns(ao, 'AO', ao - ao[1] <= 0 ? #f23645 : #089981, colorNames = ['Growing', 'Falling'])
`;export{e as default};
