const e=`indicator('Chop Zone')

// The slope of the 34 EMA, set against the last 30 candles' range, as an angle in degrees
average = ema(close, 34)
range = 25 / (highest(high, 30) - lowest(low, 30)) * lowest(low, 30)
y = (average[1] - average) / hlc3 * range
angle = round(180 * acos(1 / sqrt(1 + y * y)) / pi)

// As the built-in: with no range at all in 30 candles any slope counts as endless, so 90 degrees
flat = highest(high, 30) == lowest(low, 30)
tilt = flat ? -90 * sign(average[1] - average) : y > 0 ? -angle : angle

// Nine zones: steep up (turquoise, greens), flat (yellow), steep down (reds, oranges)
color = tilt >= 5 ? #26c6da
    : tilt >= 3.57 ? #43a047
    : tilt >= 2.14 ? #a5d6a7
    : tilt >= 0.71 ? #009688
    : tilt <= -5 ? #d50000
    : tilt <= -3.57 ? #e91e63
    : tilt <= -2.14 ? #ff6d00
    : tilt <= -0.71 ? #ffb74d
    : #fdd835

columns(1, 'Chop Zone', color, colorNames = ['Color 0', 'Color 1', 'Color 2', 'Color 3', 'Color 4', 'Color 5', 'Color 6', 'Color 7', 'Color 8'])
`;export{e as default};
