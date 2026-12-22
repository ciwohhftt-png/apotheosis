const n=`indicator('Trading Sessions', overlay = true)

showNames = input(true, 'Show session names')
showLines = input(true, 'Lines at session open and close')
showRange = input(true, 'Tick range of each session')
showAvg = input(true, 'Average price of each session')
show1 = input(true, 'Show session', group = 'First Session')
name1 = input('Asia', 'Displayed name', group = 'First Session')
start1 = input('09:00', 'Session time', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'First Session', inline = 'time1')
end1 = input('15:30', '—', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'First Session', inline = 'time1')
zone1 = input('Asia/Shanghai', 'Session timezone', group = 'First Session', tip = 'A city, a zone name (Asia/Tokyo) or an offset (UTC+5:30); empty is UTC')
color1 = input(fade(#2962ff, 15), 'Session color', group = 'First Session')
show2 = input(true, 'Show session', group = 'Second session')
name2 = input('London', 'Displayed name', group = 'Second session')
start2 = input('08:00', 'Session time', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'Second session', inline = 'time2')
end2 = input('17:00', '—', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'Second session', inline = 'time2')
zone2 = input('Europe/London', 'Session timezone', group = 'Second session', tip = 'A city, a zone name (Asia/Tokyo) or an offset (UTC+5:30); empty is UTC')
color2 = input(fade(#ff9800, 15), 'Session color', group = 'Second session')
show3 = input(true, 'Show session', group = 'Third session')
name3 = input('New York', 'Displayed name', group = 'Third session')
start3 = input('08:00', 'Session time', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'Third session', inline = 'time3')
end3 = input('17:00', '—', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'Third session', inline = 'time3')
zone3 = input('America/New_York', 'Session timezone', group = 'Third session', tip = 'A city, a zone name (Asia/Tokyo) or an offset (UTC+5:30); empty is UTC')
color3 = input(fade(#089981, 15), 'Session color', group = 'Third session')
show4 = input(false, 'Show session', group = 'Fourth session')
name4 = input('Sydney', 'Displayed name', group = 'Fourth session')
start4 = input('07:00', 'Session time', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'Fourth session', inline = 'time4')
end4 = input('16:00', '—', [
        '00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45',
        '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45',
        '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45',
        '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45',
        '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45',
        '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45'], legend = false, group = 'Fourth session', inline = 'time4')
zone4 = input('Australia/Sydney', 'Session timezone', group = 'Fourth session', tip = 'A city, a zone name (Asia/Tokyo) or an offset (UTC+5:30); empty is UTC')
color4 = input(fade(#00bcd4, 15), 'Session color', group = 'Fourth session')
showOr = input(false, 'Opening range lines', group = 'Opening range')
orMinutes = input(30, 'Opening range minutes', min = 1, max = 1440, legend = false, group = 'Opening range')
showTint = input(false, 'Tint new session highs and lows', group = 'New highs and lows')
tintHigh = input(fade(#089981, 10), 'New high', group = 'New highs and lows')
tintLow = input(fade(#f23645, 10), 'New low', group = 'New highs and lows')

// A time setting ('09:30') as minutes of the day.
minutesOf(t) => number(part(t, 0, 2)) * 60 + number(part(t, 3, 5))

// The sessions of one setting row, each as its first and last candle, high, low, the open of its first candle, the close of
// its last, the sum of its closes and its opening range (the candles that open in its first minutes, their high and low).
// A candle belongs to the session of its day in the session's zone: from start to end, all day when they are equal,
// overnight when the end comes first (the part after midnight belongs to the day before). With the list, what happened on
// this candle: a session opened, one closed, the session made a new high or a new low.
sessions(zone, start, end, orLength) =>
    keep done = []
    keep now = na
    z = zone == '' ? 'UTC' : zone
    m = hour(z) * 60 + minute(z)
    // The zone's date as a count of days
    today = date(year(z), month(z), day(z), 0, 0, 'UTC') / 86400000
    key = start == end ? today : start < end ? (m >= start and m < end ? today : na) : m >= start ? today : m < end ? today - 1 : na
    closed = false
    opened = false
    up = false
    down = false
    if now is not na and (key is na or key != now.key)
        done.push(now)
        now := na
        closed := true
    if key is not na
        if now is na
            now := { key: key, first: index, last: index, high: high, low: low, open: open, close: close, sum: close, count: 1, orUntil: time + orLength, orLast: index, orHigh: high, orLow: low }
            opened := true
        else
            up := high > now.high
            down := not up and low < now.low
            now.last := index
            now.high := max(now.high, high)
            now.low := min(now.low, low)
            now.close := close
            now.sum += close
            now.count += 1
            if time < now.orUntil
                now.orLast := index
                now.orHigh := max(now.orHigh, high)
                now.orLow := min(now.orLow, low)
    // The list is read on the last candle only: an empty one before it keeps each candle's work small.
    { list: not isLast ? [] : now is not na ? done.concat([now]) : done, opened: opened, closed: closed, up: up, down: down }

// A price with the market's decimals, as the built-in writes it (no thousands separators).
priceText(x) =>
    scaled = floor(abs(x) * 10 ^ decimals + 0.5)
    (x < 0 and scaled != 0 ? '-' : '') + text(scaled / 10 ^ decimals, decimals > 0 ? '0.' + part('000000000', 0, min(decimals, 9)) : '0')

// Sessions are drawn on charts of candles shorter than a day.
intraday = timeframeMs > 0 and timeframeMs < 86400000
rows = [[show1, name1, start1, end1, zone1, color1], [show2, name2, start2, end2, zone2, color2], [show3, name3, start3, end3, zone3, color3], [show4, name4, start4, end4, zone4, color4]]
orLength = orMinutes * 60000
found = [sessions(zone1, minutesOf(start1), minutesOf(end1), orLength), sessions(zone2, minutesOf(start2), minutesOf(end2), orLength), sessions(zone3, minutesOf(start3), minutesOf(end3), orLength), sessions(zone4, minutesOf(start4), minutesOf(end4), orLength)]

// What happened on this candle in the sessions that are shown: one opened, one closed, a new high or low (a later
// session's says the color).
opens = false
closes = false
tint = na
for r = 0 to 3
    if rows[r][0] and intraday
        f = found[r]
        opens := opens or f.opened
        closes := closes or f.closed
        if f.up
            tint := tintHigh
        else if f.down
            tint := tintLow
event(opens, 'Session opens', #2962ff)
event(closes, 'Session closes', #ff6d00)
if showTint
    background(tint, name = 'New session high or low', colorNames = ['New high', 'New low'])

if isLast and intraday
    tick = 10 ^ -decimals
    group('Boxes', 'boxes')
    for r = 0 to 3
        if rows[r][0]
            for s in found[r].list
                box(s.first, s.high, s.last, s.low, rows[r][5])
    group('Pane labels', 'labels')
    for r = 0 to 3
        if rows[r][0]
            // The session's own color, solid, for its lines and its text
            ink = opacity(rows[r][5], 100)
            for s in found[r].list
                words = []
                // The range is a count of ticks: a whole number, never with the prices' decimals.
                if showRange
                    words.push('Range: ' + text(round((s.high - s.low) / tick), '0'))
                if showAvg
                    words.push('Avg: ' + priceText(s.sum / s.count))
                if showNames and rows[r][1] != ''
                    words.push(rows[r][1])
                if words.size > 0
                    label(words.join('\\n'), s.low, x = s.first, place = 'below right', color = na, textColor = ink)
    group('Line fills', 'fills')
    for r = 0 to 3
        if rows[r][0] and showLines
            for s in found[r].list
                box(s.first, max(s.open, s.close), s.last, min(s.open, s.close), rows[r][5])
    group('Lines', 'lines')
    for r = 0 to 3
        if rows[r][0]
            ink = opacity(rows[r][5], 100)
            for s in found[r].list
                if showLines
                    segment(s.first, s.open, s.last, s.open, ink, 1, 'dashed')
                    segment(s.first, s.close, s.last, s.close, ink, 1, 'dashed')
                if showAvg
                    segment(s.first, s.sum / s.count, s.last, s.sum / s.count, ink, 1, 'dotted')
                if showOr
                    segment(s.orLast, s.orHigh, s.last, s.orHigh, ink, 1, 'solid')
                    segment(s.orLast, s.orLow, s.last, s.orLow, ink, 1, 'solid')
`;export{n as default};
