const e=`indicator('Linear Regression Channel', overlay = true)

length = input(100, 'Length', min = 2, max = 5000)
source = input(close, 'Source')
useUpper = input(true, 'Upper Deviation', group = 'Channel Settings', inline = 'upper')
upperMult = input(2.0, '', group = 'Channel Settings', inline = 'upper', when = useUpper)
useLower = input(true, 'Lower Deviation', group = 'Channel Settings', inline = 'lower')
lowerMult = input(2.0, '', group = 'Channel Settings', inline = 'lower', when = useLower)
showPearson = input(true, "Show Pearson's R")
extendLeft = input(false, 'Extend Lines Left')
extendRight = input(true, 'Extend Lines Right')

// The straight line through the newest \`length\` values, worked out once at the newest candle and drawn back over them
// (x = draws at a candle that has already passed). The first of them is 0 along the line, the newest length - 1.
if isLast
    len = min(length, candleCount)
    from = index - len + 1
    // Least squares: the sums of the places, the values, the places squared and place times value.
    sx = 0.0
    sy = 0.0
    sxx = 0.0
    sxy = 0.0
    empty = false
    for k = 0 to len - 1
        y = source[len - 1 - k]
        if na(y)
            empty := true
        sx += k
        sy += y
        sxx += k * k
        sxy += k * y
    if len >= 2 and not empty
        den = len * sxx - sx * sx
        slope = den != 0 ? (len * sxy - sx * sy) / den : 0
        start = (sy - slope * sx) / len
        // How far the values stand from the line: the standard deviation of what is left over (n - 1).
        left = 0.0
        for k = 0 to len - 1
            y = source[len - 1 - k]
            left += (y - (start + slope * k)) * (y - (start + slope * k))
        deviation = sqrt(left / (len - 1))
        // Pearson's R: how closely the values follow the line, from -1 to 1.
        meanX = (len - 1) / 2
        meanY = sy / len
        cxy = 0.0
        cxx = 0.0
        cyy = 0.0
        for k = 0 to len - 1
            dy = source[len - 1 - k] - meanY
            cxy += (k - meanX) * dy
            cxx += (k - meanX) * (k - meanX)
            cyy += dy * dy
        for k = 0 to len - 1
            mid = start + slope * k
            base = line(mid, 'Linear Regression', #f23645, x = from + k, legend = false)
            if useUpper
                upper = line(mid + upperMult * deviation, 'Upper Channel', #2962ff, x = from + k, legend = false)
            if useLower
                lower = line(mid - lowerMult * deviation, 'Lower Channel', #f23645, x = from + k, legend = false)
        fit = line(cxx == 0 or cyy == 0 ? 0 : cxy / sqrt(cxx * cyy), "Pearson's R", x = index)
if useUpper
    fill(upper, base, fade(#2962ff, 15), name = 'Upper Fill')
if useLower
    fill(base, lower, fade(#f23645, 15), name = 'Lower Fill')

// The chart draws them as its regression channel: straight, Pearson's R under the start, on to the edges if asked.
asChannel(base, upper, lower, r = fit, pearson = showPearson, extendLeft = extendLeft, extendRight = extendRight)
`;export{e as default};
