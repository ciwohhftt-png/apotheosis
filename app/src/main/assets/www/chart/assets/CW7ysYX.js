const n=`indicator('Moon Phases', overlay = true)

waxingColor = input(#2962ff, 'Waxing Moon')
waningColor = input(#ffffff, 'Waning Moon')

// The moment (Julian ephemeris day) of lunar phase k: a whole k is a new moon, k + 0.5 the full moon after it.
// The method and its terms are Jean Meeus', Astronomical Algorithms chapter 49; good to about a minute.
phaseDay(k) =>
    t = k / 1236.85
    t2 = t * t
    t3 = t * t * t
    t4 = t * t * t * t
    day = 2451550.09766 + 29.530588861 * k + 0.00015437 * t2 - 0.00000015 * t3 + 0.00000000073 * t4
    e = 1.0 - 0.002516 * t - 0.0000074 * t2
    // The sun's and the moon's anomalies, the moon's latitude argument and the node, in radians
    m = (2.5534 + 29.1053567 * k - 0.0000014 * t2 - 0.00000011 * t3) * (pi / 180)
    mp = (201.5643 + 385.81693528 * k + 0.0107582 * t2 + 0.00001238 * t3 - 0.000000058 * t4) * (pi / 180)
    f = (160.7108 + 390.67050284 * k - 0.0016118 * t2 - 0.00000227 * t3 + 0.000000011 * t4) * (pi / 180)
    om = (124.7746 - 1.56375588 * k + 0.0020672 * t2 + 0.00000215 * t3) * (pi / 180)
    full = abs(k - floor(k) - 0.5) < 0.01
    a = full ? -0.40614 : -0.4072
    b = full ? 0.17302 : 0.17241
    c2 = full ? 0.01614 : 0.01608
    d2 = full ? 0.01043 : 0.01039
    e2 = full ? 0.00734 : 0.00739
    f2 = full ? -0.00515 : -0.00514
    g = full ? 0.00209 : 0.00208
    day + a * sin(mp) + b * e * sin(m) + c2 * sin(2.0 * mp) + d2 * sin(2.0 * f) + e2 * e * sin(mp - m) + f2 * e * sin(mp + m) + g * e * e * sin(2.0 * m) - 0.00111 * sin(mp - 2.0 * f) - 0.00057 * sin(mp + 2.0 * f) + 0.00056 * e * sin(2.0 * mp + m) - 0.00042 * sin(3.0 * mp) + 0.00042 * e * sin(m + 2.0 * f) + 0.00038 * e * sin(m - 2.0 * f) - 0.00024 * e * sin(2.0 * mp - m) - 0.00017 * sin(om) - 0.00007 * sin(mp + 2.0 * m) + 0.00004 * sin(2.0 * mp - 2.0 * f) + 0.00004 * sin(3.0 * m) + 0.00003 * sin(mp + m - 2.0 * f) + 0.00003 * sin(2.0 * mp + 2.0 * f) - 0.00003 * sin(mp + m + 2.0 * f) + 0.00003 * sin(mp - m + 2.0 * f) - 0.00002 * sin(mp - m - 2.0 * f) - 0.00002 * sin(3.0 * mp + m) + 0.00002 * sin(4.0 * mp)

// The phase's time in ms: terrestrial time runs about 69 s ahead of UTC
phaseTime(k) => (phaseDay(k) - 2440587.5) * 86400000 - 69000

// The mean lunation count at a time; the true phases lie within a day of it
meanK(ms) => (ms / 86400000 + 2440587.5 - 2451550.09766) / 29.530588861

// Walk the phases from two lunations before this candle to its end, in order: any that falls in the candle is marked,
// and the last one before its end says whether the moon is waxing (after a new moon) or waning
newMoon = false
fullMoon = false
waxing = true
for step = 2 * (floor(meanK(time)) - 2) to 2 * (ceil(meanK(timeClose)) + 1)
    k = step / 2
    at = phaseTime(k)
    isFull = step % 2 != 0
    if at >= time and at < timeClose
        if isFull
            fullMoon := true
        else
            newMoon := true
    if at < timeClose
        waxing := not isFull

mark(newMoon, color = fade(waxingColor, 50), shape = 'dot', place = 'above', size = 'huge', name = 'New Moon')
mark(fullMoon, color = fade(waningColor, 50), shape = 'dot', place = 'below', size = 'huge', name = 'Full Moon')
background(waxing ? fade(waxingColor, 5) : fade(waningColor, 5), name = 'Background Color')
`;export{n as default};
