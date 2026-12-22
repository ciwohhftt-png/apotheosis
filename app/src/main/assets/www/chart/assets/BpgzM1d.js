const e=`indicator('Seasonality')

start = input(2015, 'Starting year', min = 1900, max = 2100, tip = 'The first year counted. The boxes start a year after it')
posColor = input(#089981, 'Positive Color', group = 'Color settings', tip = 'Base color of the boxes and table cells that gained')
negColor = input(#f23745, 'Negative Color', group = 'Color settings', tip = 'Base color of the boxes and table cells that lost')
cutoff = input(10.0, 'Color intensity cutoff (%)', min = 0.01, max = 1000, step = 1, group = 'Color settings', tip = 'A change this big, or bigger, gets the strongest color')
tablePos = input('Center', 'Table Position', ['Center', 'Left', 'Right'], group = 'Heatmap settings')
tableWidth = input(100, 'Table Width (%)', min = 0, max = 100, group = 'Heatmap settings', tip = 'Share of the pane the table fills. 0 fits it to its contents')
tableHeight = input(95, 'Table Height (%)', min = 0, max = 100, group = 'Heatmap settings', tip = 'Share of the pane the table fills. 0 fits it to its contents')
showAvg = input(true, 'Show Averages', group = 'Heatmap settings', tip = 'The row with each month\\'s average change')
showStd = input(true, 'Show Standard Deviation', group = 'Heatmap settings', tip = 'The row with how much each month\\'s changes spread')
showPos = input(true, 'Show Percent Positive', group = 'Heatmap settings', tip = 'The row with how often each month gained')
ignored = input.textArea('', 'Ignored months', placeholder = 'YYYY-MM, YYYY-MM', group = 'Additional settings', tip = 'Months left out, written 2020-03, 2021-12')

monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
ink = #0f0f0f
headBackground = #e4e5e7

// A month as one number: its year times 12 plus its place in the year (January is 0)
monthKey = year('UTC') * 12 + month('UTC') - 1

// "2020-03, 2021-12" as month numbers
skippedMonths() =>
    out = []
    for piece in split(replace(replace(replace(ignored, ';', ','), '\\n', ','), ' ', ','), ',')
        parts = split(piece, '-')
        if parts.size == 2
            y = number(parts[0])
            m = number(parts[1])
            if y == floor(y) and m == floor(m) and m >= 1 and m <= 12
                out.push(y * 12 + m - 1)
    out

// A number with \`dec\` decimals, rounded away from zero; a minus only when something is left
fixed(v, dec) =>
    scale = pow(10, dec)
    (v < 0 and round(-v * scale) > 0 ? '-' : '') + text(round(abs(v) * scale) / scale, dec)

percentText(v) => na(v) ? 'NaN%' : fixed(v, 2) + '%'

// A cell's color: the gain or loss color, from \`low\` to \`high\` percent shown as the change reaches the cutoff
heat(v, edge, low, high) =>
    k = edge > 0 ? min(abs(v) / edge, 1) : 1
    opacity(v >= 0 ? posColor : negColor, low + (high - low) * k)

// The monthly candles: the month that finished last, the one before it, and their closes
doneKey = tf('1M', monthKey)
beforeKey = tf('1M', monthKey[1])
doneClose = tf('1M', close)
beforeClose = tf('1M', close[1])

// Each finished month's change in percent, kept as it comes (only consecutive months have one)
keep changes = []
keep closes = {}
keep firstKey = monthKey
if not na(doneKey) and doneKey != doneKey[1]
    closes[doneKey] = doneClose
    if beforeKey == doneKey - 1 and beforeClose > 0 and not na(doneClose) and not skippedMonths().includes(doneKey)
        changes.push({ key: doneKey, year: floor(doneKey / 12), month: doneKey % 12, change: (doneClose / beforeClose - 1) * 100 })

// This calendar month's changes in the years before
history = changes.filter(x => x.month == monthKey % 12 and x.key < monthKey and x.year >= start).map(x => x.change)
average = stats.mean(history)
spread = stats.stdev(history, true)
count = history.size == 0 ? na : history.size

// The price the month would close at with the average change, from the last close
lastClose = closes[monthKey - 1]
expected = lastClose * (1 + average / 100)

line(expected, 'Expected price for current month', average < 0 ? negColor : posColor, colorNames = ['Positive', 'Negative'])
line(average, 'Historical average for current month', average < 0 ? negColor : posColor, colorNames = ['Positive', 'Negative'], format = 'percent', decimals = 2)
line(spread, 'Historical standard deviation for current month', #787b86, format = 'price', decimals = 2)
line(count, 'No. of months used in the current average', #787b86, legend = false, format = 'price', decimals = 0)

// One box for each month, from the last close to the expected price. It ends where the next month starts.
keep months = []
if monthKey != monthKey[1]
    if months.size > 0
        months[-1].right = index
    months.push({ key: monthKey, left: index, right: na, average: average, lastClose: lastClose, expected: expected })

if isLast
    group('Boxes', 'boxes')
    for z in months
        if floor(z.key / 12) > start and not na(z.average) and not na(z.lastClose)
            // The month that is still going reaches to its end, past the last candle
            monthEnd = date(floor((z.key + 1) / 12), (z.key + 1) % 12 + 1, 1, 0, 0, 'UTC')
            right = na(z.right) ? index + max((monthEnd - time) / timeframeMs, 0) : z.right
            box(z.left, max(z.lastClose, z.expected), right, min(z.lastClose, z.expected), heat(z.average, cutoff, 10, 50), text = percentText(z.average), border = opacity(z.average >= 0 ? posColor : negColor, 100), width = 1, style = 'dashed', textColor = opacity(ink, 40), size = 'auto', pane = 'chart')

    // The heatmap: a row for each year since the first with a change, a column for each month
    group('Tables', 'tables')
    liveKey = monthKey
    counted = changes.filter(x => x.year >= start and x.key < liveKey)
    firstYear = max(start, floor((counted.size > 0 ? counted[0].key : firstKey) / 12))
    lastYear = floor(liveKey / 12)
    if lastYear >= firstYear
        head(t) => { text: t, background: headBackground, color: ink }
        rows = [['Year'].concat(monthNames).map(head)]
        for y = firstYear to lastYear
            row = [head(text(y, 0))]
            for m = 0 to 11
                found = counted.filter(x => x.key == y * 12 + m)
                v = found.size > 0 ? found[0].change : na
                row.push({ text: percentText(v), background: na(v) ? #ffffff : heat(v, cutoff, 10, 50), color: ink })
            rows.push(row)
        // Per month over the years: the average, the spread and the share that gained
        perMonth = []
        for m = 0 to 11
            perMonth.push(counted.filter(x => x.month == m).map(x => x.change))
        if showAvg or showStd or showPos
            blank = []
            for k = 0 to 12
                blank.push(head(''))
            rows.push(blank)
            if showAvg
                rows.push([head('Avgs:')].concat(perMonth.map(list => { text: percentText(stats.mean(list)), background: na(stats.mean(list)) ? #ffffff : heat(stats.mean(list), cutoff, 10, 50), color: ink })))
            if showStd
                rows.push([head('StDev:')].concat(perMonth.map(list => head(na(stats.stdev(list, true)) ? 'NaN' : fixed(stats.stdev(list, true), 2)))))
            if showPos
                rows.push([head('Pos%:')].concat(perMonth.map(list => { text: list.size == 0 ? 'NaN%' : fixed(list.filter(x => x > 0).size / list.size * 100, 0) + '%', background: list.size == 0 ? #ffffff : heat((list.filter(x => x > 0).size / list.size * 100 - 50) / 50, 1, 10, 50), color: ink })))
        table(tablePos == 'Left' ? 'left' : tablePos == 'Right' ? 'right' : 'center', rows, size = 14, width = tableWidth, height = tableHeight)
`;export{e as default};
