const e=`indicator('Volume', overlay = true, format = 'volume', scale = 'none', bottom = 0.25)

maLength = input(20, 'MA Length', max = 5000)
colorPrev = input(false, 'Color based on previous close')

// Green when the candle closed at or above where it opened (or above the close before, in the setting)
growing = close >= (colorPrev and not na(close[1]) ? close[1] : open)

columns(volume, 'Volume', growing ? fade(#26a69a, 50) : fade(#ef5350, 50))
line(sma(volume, maLength), 'Volume MA', #2962ff, visible = false)
`;export{e as default};
