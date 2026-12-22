const n=`indicator('Auto Key Levels', overlay = true)

dOn = input(true, 'D', group = 'Current', inline = 'd')
dColor = input(#fb8c00, '', group = 'Current', inline = 'd', when = dOn)
dPoc = input(true, 'POC', group = 'Current', inline = 'd', when = dOn)
dVal = input(true, 'VAL', group = 'Current', inline = 'd', when = dOn)
dVah = input(true, 'VAH', group = 'Current', inline = 'd', when = dOn)
dOhlc = input(false, 'OHLC', group = 'Current', inline = 'd', when = dOn)
wOn = input(true, 'W', group = 'Current', inline = 'w')
wColor = input(#1e53e5, '', group = 'Current', inline = 'w', when = wOn)
wPoc = input(true, 'POC', group = 'Current', inline = 'w', when = wOn)
wVal = input(true, 'VAL', group = 'Current', inline = 'w', when = wOn)
wVah = input(true, 'VAH', group = 'Current', inline = 'w', when = wOn)
wOhlc = input(false, 'OHLC', group = 'Current', inline = 'w', when = wOn)
mOn = input(false, 'M', group = 'Current', inline = 'm')
mColor = input(#8e24aa, '', group = 'Current', inline = 'm', when = mOn)
mPoc = input(false, 'POC', group = 'Current', inline = 'm', when = mOn)
mVal = input(false, 'VAL', group = 'Current', inline = 'm', when = mOn)
mVah = input(false, 'VAH', group = 'Current', inline = 'm', when = mOn)
mOhlc = input(false, 'OHLC', group = 'Current', inline = 'm', when = mOn)
pdOn = input(false, 'Prev D', group = 'Previous', inline = 'pd')
pdColor = input(#ef6c00, '', group = 'Previous', inline = 'pd', when = pdOn)
pdPoc = input(false, 'POC', group = 'Previous', inline = 'pd', when = pdOn)
pdVal = input(false, 'VAL', group = 'Previous', inline = 'pd', when = pdOn)
pdVah = input(false, 'VAH', group = 'Previous', inline = 'pd', when = pdOn)
pdOhlc = input(false, 'OHLC', group = 'Previous', inline = 'pd', when = pdOn)
pwOn = input(false, 'Prev W', group = 'Previous', inline = 'pw')
pwColor = input(#143eb3, '', group = 'Previous', inline = 'pw', when = pwOn)
pwPoc = input(false, 'POC', group = 'Previous', inline = 'pw', when = pwOn)
pwVal = input(false, 'VAL', group = 'Previous', inline = 'pw', when = pwOn)
pwVah = input(false, 'VAH', group = 'Previous', inline = 'pw', when = pwOn)
pwOhlc = input(false, 'OHLC', group = 'Previous', inline = 'pw', when = pwOn)
pmOn = input(false, 'Prev M', group = 'Previous', inline = 'pm')
pmColor = input(#6a1b9a, '', group = 'Previous', inline = 'pm', when = pmOn)
pmPoc = input(false, 'POC', group = 'Previous', inline = 'pm', when = pmOn)
pmVal = input(false, 'VAL', group = 'Previous', inline = 'pm', when = pmOn)
pmVah = input(false, 'VAH', group = 'Previous', inline = 'pm', when = pmOn)
pmOhlc = input(false, 'OHLC', group = 'Previous', inline = 'pm', when = pmOn)
cOn = input(false, 'Custom', group = 'Custom', inline = 'c')
cColor = input(#fdd835, '', group = 'Custom', inline = 'c', when = cOn)
cPoc = input(false, 'POC', group = 'Custom', inline = 'c', when = cOn)
cVal = input(false, 'VAL', group = 'Custom', inline = 'c', when = cOn)
cVah = input(false, 'VAH', group = 'Custom', inline = 'c', when = cOn)
cOhlc = input(false, 'OHLC', group = 'Custom', inline = 'c', when = cOn)
anchor = input('Custom', 'Anchor', ['Custom', 'Earnings', 'Split', 'Dividends'], group = 'Custom', inline = 'anchor', when = cOn)
count = input(1, '', max = 1000, group = 'Custom', inline = 'anchor', when = cOn)
unit = input('Day', '', ['Day', 'Week', 'Month'], group = 'Custom', inline = 'anchor', when = cOn)
start = input('Period start', 'Levels start from', ['Period start', 'Current bar'], group = 'Common', tip = 'Where the level lines start: at the start of their period, or at the current bar, running to the right.')

// The levels are worked out from the chart's own candles, kept here so the periods can be gone through once, on the newest candle.
keep times = []
keep highs = []
keep lows = []
keep opens = []
keep closes = []
keep volumes = []
times.push(time)
highs.push(high)
lows.push(low)
opens.push(open)
closes.push(close)
volumes.push(nz(volume))

// The market's smallest price step, as the chart works it out from the prices.
step0 = 1 / pow(10, decimals)

// Volume profile rows: 24 rows over the period's range, each a whole number of price steps, laid on a grid of their own size.
snap(x) => abs(x) < 100000 ? round(x * 1e10) / 1e10 : x
ceilStep(x) => snap(max(ceil(x / step0 - 1e-9), 1) * step0)
floorStep(x) => snap(floor(x / step0 + 1e-9) * step0)
makeRows(low0, high0) =>
    size = ceilStep((high0 - low0) / 24)
    size := max(size, step0)
    size := max(size, (high0 - low0) / 10000)
    base = snap(floor(low0 / size + 1e-9) * size)
    size := max(size, (high0 - base) / 10000)
    count0 = clamp(ceil((high0 - base) / size - 1e-9), 1, 10000)
    if count0 > 24
        // The grid spilled one row over: start it at the low instead.
        base := floorStep(low0)
        size := max(max(ceilStep((high0 - base) / 24), step0), (high0 - base) / 10000)
        count0 := clamp(ceil((high0 - base) / size - 1e-9), 1, 10000)
    { base: base, step: snap(size), n: count0 }

// POC, VAL and VAH of the candles from first to last: where the volume of each candle lies over its range, row by row.
profileOf(first, last, low0, high0) =>
    rows = makeRows(low0, high0)
    up = []
    down = []
    for r = 1 to rows.n
        up.push(0.0)
        down.push(0.0)
    for j = first to last
        amount = volumes[j]
        if amount != 0
            range0 = highs[j] - lows[j]
            flat = not (range0 > 0)
            bucket = floor(((flat ? closes[j] : lows[j]) - rows.base) / rows.step + 1e-9)
            r0 = clamp(bucket, 0, rows.n - 1)
            r1 = r0
            if not flat
                r1 := clamp(floor((highs[j] - rows.base) / rows.step + 1e-9), 0, rows.n - 1)
            into = closes[j] >= opens[j] ? up : down
            if r0 == r1
                into[r0] = into[r0] + amount
            else
                part = amount / range0
                for r = r0 to r1
                    lowEdge = r == r0 ? lows[j] : rows.base + r * rows.step
                    highEdge = r == r1 ? highs[j] : rows.base + (r + 1) * rows.step
                    if highEdge > lowEdge
                        into[r] = into[r] + part * (highEdge - lowEdge)
    total = []
    for r = 0 to rows.n - 1
        total.push(up[r] + down[r])
    all = 0.0
    order = []
    for r = 0 to rows.n - 1
        all += total[r]
        order.push(r)
    // The POC is the row with the most volume, to the last digit (rows that tie, which a flat stretch of one candle makes, give the lowest).
    order.sort((a, b) => total[b] - total[a])
    poc = order[0]
    // The value area grows from the POC, one row at a time, toward the busier side (the nearer one when they tie).
    need = all * 70 / 100 - total[poc]
    bottom = poc
    top = poc
    while need > 0 and (bottom > 0 or top < rows.n - 1)
        above = top < rows.n - 1 ? total[top + 1] : -1
        below = bottom > 0 ? total[bottom - 1] : -1
        if above > below or (above == below and top + 1 - poc <= poc + 1 - bottom)
            top += 1
            need -= above
        else
            bottom -= 1
            need -= below
    { poc: snap(rows.base + (poc + 0.5) * rows.step), val: snap(rows.base + bottom * rows.step), vah: snap(rows.base + (top + 1) * rows.step) }

// Periods are the UTC day, the week from Monday and the calendar month: a candle's number counts them.
periodOf(kind, t) => kind == 0 ? floor(t / 86400000) : kind == 1 ? floor((t - 4 * 86400000) / 604800000) : number(dateText(t, 'yyyy', 'UTC')) * 12 + number(dateText(t, 'MM', 'UTC')) - 1

if isLast
    // Each row in the order it is drawn, the earlier periods first so the current ones lie on top: Prev D, D, Prev W, W, Prev M, M, Custom.
    // kind is 0 day, 1 week, 2 month; back is how many periods before the current one the row's span ends; length is how many it holds.
    ons = [dOn, wOn, mOn, pdOn, pwOn, pmOn, cOn]
    colors = [dColor, wColor, mColor, pdColor, pwColor, pmColor, cColor]
    pocs = [dPoc, wPoc, mPoc, pdPoc, pwPoc, pmPoc, cPoc]
    vals = [dVal, wVal, mVal, pdVal, pwVal, pmVal, cVal]
    vahs = [dVah, wVah, mVah, pdVah, pwVah, pmVah, cVah]
    ohlcs = [dOhlc, wOhlc, mOhlc, pdOhlc, pwOhlc, pmOhlc, cOhlc]
    names = ['d', 'w', 'm', 'pd', 'pw', 'pm', 'Custom ']
    kinds = [0, 1, 2, 0, 1, 2, unit == 'Week' ? 1 : unit == 'Month' ? 2 : 0]
    backs = [0, 0, 0, 1, 1, 1, 0]
    lengths = [1, 1, 1, 1, 1, 1, min(max(count, 1), 1000)]
    last = candleCount - 1
    levels = []
    for r in [3, 0, 4, 1, 5, 2, 6]
        // Earnings, split and dividend dates do not exist on these markets: no custom levels then.
        if ons[r] and (r < 6 or anchor == 'Custom')
            current = periodOf(kinds[r], times[last])
            hiPeriod = current - backs[r]
            loPeriod = hiPeriod - lengths[r] + 1
            first = -1
            end = -1
            for j = last to 0
                p = periodOf(kinds[r], times[j])
                if p > hiPeriod
                    continue
                if p < loPeriod
                    break
                if end < 0
                    end := j
                first := j
            if end >= 0
                lowest0 = lows[first]
                highest0 = highs[first]
                for j = first to end
                    lowest0 := min(lowest0, lows[j])
                    highest0 := max(highest0, highs[j])
                shown = []
                if pocs[r] or vals[r] or vahs[r]
                    area = profileOf(first, end, lowest0, highest0)
                    if pocs[r]
                        shown.push({ name: 'POC', price: area.poc })
                    if vals[r]
                        shown.push({ name: 'VAL', price: area.val })
                    if vahs[r]
                        shown.push({ name: 'VAH', price: area.vah })
                if ohlcs[r]
                    shown.push({ name: 'Open', price: opens[first] })
                    shown.push({ name: 'High', price: highest0 })
                    shown.push({ name: 'Low', price: lowest0 })
                    shown.push({ name: 'Close', price: closes[end] })
                // The lines start at the period's first candle, or at the newest one.
                x0 = start == 'Current bar' ? last : first
                for s in shown
                    levels.push({ x: x0, price: s.price, color: colors[r], text: names[r] + s.name })
    for l in levels
        segment(l.x, l.price, l.x + 1, l.price, l.color, 1, 'solid', extend = 'right')
    for l in levels
        label(l.text, l.price, x = l.x, color = l.color, place = 'left', textColor = white, size = 'normal')
`;export{n as default};
