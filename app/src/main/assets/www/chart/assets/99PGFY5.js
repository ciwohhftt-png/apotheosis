const e=`indicator('Technical Ratings', overlay = false)

period = input('Chart', 'Indicator Timeframe', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], tip = 'The timeframe the rating is worked out on: the chart\\'s or a longer one')
basis = input('All', 'Rating is based on', ['MAs', 'Oscillators', 'All'])
confirmed = input(false, 'Plot confirmed ratings only', tip = 'With a longer timeframe, each candle shows the rating of the last finished candle of that timeframe')
show1 = input(false, '', group = 'Show MTF', inline = 'm1')
frame1 = input('1 hour', '', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], group = 'Show MTF', inline = 'm1', when = show1)
show2 = input(false, '', group = 'Show MTF', inline = 'm2')
frame2 = input('4 hours', '', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], group = 'Show MTF', inline = 'm2', when = show2)
show3 = input(true, '', group = 'Show MTF', inline = 'm3')
frame3 = input('1 day', '', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], group = 'Show MTF', inline = 'm3', when = show3)
show4 = input(true, '', group = 'Show MTF', inline = 'm4')
frame4 = input('1 week', '', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], group = 'Show MTF', inline = 'm4', when = show4)
show5 = input(true, '', group = 'Show MTF', inline = 'm5')
frame5 = input('1 month', '', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], group = 'Show MTF', inline = 'm5', when = show5)
size = input('small', 'Size', ['tiny', 'small', 'normal', 'large', 'huge', 'auto'], group = 'Table Settings')
placeY = input('middle', 'Position', ['top', 'middle', 'bottom'], group = 'Table Settings', inline = 'pos')
placeX = input('right', '', ['left', 'center', 'right'], group = 'Table Settings', inline = 'pos')
textColor = input(#ffffff, 'Text', group = 'Table Settings')
buyColor = input(#5b9cf6, 'Buy', group = 'Table Settings', inline = 'buy')
strongBuyColor = input(#2962ff, '', group = 'Table Settings', inline = 'buy')
neutralColor = input(#a8adbc, 'Neutral', group = 'Table Settings')
sellColor = input(#ef9a9a, 'Sell', group = 'Table Settings', inline = 'sell')
strongSellColor = input(#f44336, '', group = 'Table Settings', inline = 'sell')
headerColor = input(#295b79, 'Headers', group = 'Table Settings')

// ---------------------------------------------------------------- the rating of a candle

// One rule's vote: 1 buy, -1 sell, 0 neutral, na while it lacks candles
vote(buy, sell, known) => not known ? na : buy ? 1 : sell ? -1 : 0

// A moving average votes buy below the close, sell above it
average(m) => vote(m < close, m > close, not na(m))

// The middle of the highest high and lowest low (Ichimoku's lines)
middle(length) => (highest(high, length) + lowest(low, length)) / 2

// Ichimoku: the cloud's spans are drawn 26 candles ahead, so the cloud at this candle is the one worked out 25 candles ago.
// Span A over span B, the base line over A, the conversion line over the base line and the close over it: buy; all the other way: sell.
conversion = middle(9)
base = middle(26)
spanA = (conversion[25] + base[25]) / 2
far = middle(52)
spanB = far[25]
cloud = vote(spanA > spanB and base > spanA and conversion > base and close > conversion,
    spanA < spanB and base < spanA and conversion < base and close < conversion,
    not na(spanA + spanB + conversion + base))

maRating = avg(average(sma(close, 10)), average(ema(close, 10)), average(sma(close, 20)), average(ema(close, 20)),
    average(sma(close, 30)), average(ema(close, 30)), average(sma(close, 50)), average(ema(close, 50)),
    average(sma(close, 100)), average(ema(close, 100)), average(sma(close, 200)), average(ema(close, 200)),
    cloud, average(vwma(close, 20)), average(hma(close, 9)))

// As the built-in, these compare exactly: a value a rounding hair past a limit is past it (a comparison here would
// take the two as equal). Williams %R lands a hair off -20 when the close is a fifth of the range under the high.
over(a, b) => sign(a - b) > 0
under(a, b) => sign(a - b) < 0

// An oscillator that turns: under \`low\` and rising: buy; over \`high\` and falling: sell
turn(x, low, high) => vote(under(x, low) and over(x, x[1]), over(x, high) and under(x, x[1]), not na(x + x[1]))

// As the built-in: %K and %D are rounded to 9 decimals (half away from zero), so a flat %K of 100 equals its %D
tidy(x) => round(x * 1000000000) / 1000000000

// Stochastic 14, 3, 3: %K over %D with both under 20: buy; %K under %D with both over 80: sell
k = tidy(sma(stoch(close, high, low, 14), 3))
d = tidy(sma(k, 3))
stochastic = vote(k < 20 and d < 20 and k > d, k > 80 and d > 80 and k < d, not na(k + d))

// ADX 14: over 20 and rising, +DI over -DI: buy; -DI over +DI: sell
[plus, minus, strength] = dmi(14, 14)
rising14 = strength > 20 and strength > strength[1]
directional = vote(plus > minus and rising14, plus < minus and rising14, not na(plus + minus + strength + strength[1]))

// Awesome Oscillator: crossing above zero, or a saucer above it: buy; the mirror image: sell. As the built-in: from the third candle
ao = sma(hl2, 5) - sma(hl2, 34)
awesome = index < 2 ? na : vote((ao > 0 and ao[1] <= 0) or (ao > 0 and ao[1] > 0 and ao > ao[1] and ao[2] > ao[1]),
    (ao < 0 and ao[1] >= 0) or (ao < 0 and ao[1] < 0 and ao < ao[1] and ao[2] < ao[1]),
    not na(ao + ao[1] + ao[2]))

// Momentum 10: rising: buy, falling: sell (exactly, as the built-in)
mom = close - close[10]
momentum = vote(over(mom, mom[1]), under(mom, mom[1]), not na(mom + mom[1]))

// MACD 12, 26, 9: over its signal: buy, under it: sell
macdLine = ema(close, 12) - ema(close, 26)
signal = ema(macdLine, 9)
macdVote = vote(macdLine > signal, macdLine < signal, not na(macdLine + signal))

// Stochastic RSI and Bull Bear Power buy only above the EMA 50 and sell only below it
r = rsi(close, 14)
trend = ema(close, 50)
rsiK = tidy(sma(stoch(r, r, r, 14), 3))
rsiD = tidy(sma(rsiK, 3))
stochRsi = vote(close < trend and rsiK < 20 and rsiD < 20 and rsiK > rsiD,
    close > trend and rsiK > 80 and rsiD > 80 and rsiK < rsiD,
    not na(rsiK + rsiD + trend))

// Williams %R 14, na on a window without a range (as the built-in)
top = highest(high, 14)
bottom = lowest(low, 14)
williams = top > bottom ? 100 * (close - top) / (top - bottom) : na

// Bull Bear Power: high and low against the EMA 13
e13 = ema(close, 13)
bull = high - e13
bear = low - e13
power = vote(close > trend and bear < 0 and bear > bear[1], close < trend and bull > 0 and bull < bull[1],
    not na(bull + bear + bull[1] + bear[1] + trend))

// Ultimate Oscillator 7, 14, 28: buying pressure over the true range, weighted 4:2:1. Over 70: buy, under 30: sell
floorPrice = index > 0 ? min(low, close[1]) : na
pressure = close - floorPrice
span = index > 0 ? max(high, close[1]) - floorPrice : na
part(length) => sma(pressure, length) / sma(span, length)
uo = 100 * (4 * part(7) + 2 * part(14) + part(28)) / 7
ultimate = vote(uo > 70, uo < 30, not na(uo))

// As the built-in: the CCI is of the close
oscRating = avg(turn(r, 30, 70), stochastic, turn(cci(close, 20), -100, 100), directional, awesome, momentum, macdVote,
    stochRsi, turn(williams, -80, -20), power, ultimate)

rating = basis == 'MAs' ? maRating : basis == 'Oscillators' ? oscRating : (maRating + oscRating) / 2

// ---------------------------------------------------------------- the timeframe

// The timeframe a setting downloads: its own when it is longer than the chart's candles, else the chart's (nothing to
// download). Worked out from the settings and the chart's timeframe alone, so nothing shorter than the chart is ever asked for.
// A span of milliseconds is used when longer than the chart's candle by more than 1 ms; a week or months when not shorter.
mainFrame =
    period == '1 second' and timeframeMs < 999 ? '1s' :
    period == '5 seconds' and timeframeMs < 4999 ? '5s' :
    period == '10 seconds' and timeframeMs < 9999 ? '10s' :
    period == '15 seconds' and timeframeMs < 14999 ? '15s' :
    period == '30 seconds' and timeframeMs < 29999 ? '30s' :
    period == '45 seconds' and timeframeMs < 44999 ? '45s' :
    period == '1 minute' and timeframeMs < 59999 ? '1m' :
    period == '3 minutes' and timeframeMs < 179999 ? '3m' :
    period == '5 minutes' and timeframeMs < 299999 ? '5m' :
    period == '15 minutes' and timeframeMs < 899999 ? '15m' :
    period == '30 minutes' and timeframeMs < 1799999 ? '30m' :
    period == '45 minutes' and timeframeMs < 2699999 ? '45m' :
    period == '1 hour' and timeframeMs < 3599999 ? '1h' :
    period == '2 hours' and timeframeMs < 7199999 ? '2h' :
    period == '3 hours' and timeframeMs < 10799999 ? '3h' :
    period == '4 hours' and timeframeMs < 14399999 ? '4h' :
    period == '1 day' and timeframeMs < 86399999 ? '1D' :
    period == '1 week' and timeframeMs < 604800002 ? '1W' :
    period == '1 month' and timeframeMs < 2592000002 ? '1M' :
    period == '3 months' and timeframeMs < 7776000002 ? '3M' :
    period == '6 months' and timeframeMs < 15552000002 ? '6M' :
    period == '12 months' and timeframeMs < 31104000002 ? '12M' :
    'chart'

frame1Pick =
    frame1 == '1 second' and timeframeMs < 999 ? '1s' :
    frame1 == '5 seconds' and timeframeMs < 4999 ? '5s' :
    frame1 == '10 seconds' and timeframeMs < 9999 ? '10s' :
    frame1 == '15 seconds' and timeframeMs < 14999 ? '15s' :
    frame1 == '30 seconds' and timeframeMs < 29999 ? '30s' :
    frame1 == '45 seconds' and timeframeMs < 44999 ? '45s' :
    frame1 == '1 minute' and timeframeMs < 59999 ? '1m' :
    frame1 == '3 minutes' and timeframeMs < 179999 ? '3m' :
    frame1 == '5 minutes' and timeframeMs < 299999 ? '5m' :
    frame1 == '15 minutes' and timeframeMs < 899999 ? '15m' :
    frame1 == '30 minutes' and timeframeMs < 1799999 ? '30m' :
    frame1 == '45 minutes' and timeframeMs < 2699999 ? '45m' :
    frame1 == '1 hour' and timeframeMs < 3599999 ? '1h' :
    frame1 == '2 hours' and timeframeMs < 7199999 ? '2h' :
    frame1 == '3 hours' and timeframeMs < 10799999 ? '3h' :
    frame1 == '4 hours' and timeframeMs < 14399999 ? '4h' :
    frame1 == '1 day' and timeframeMs < 86399999 ? '1D' :
    frame1 == '1 week' and timeframeMs < 604800002 ? '1W' :
    frame1 == '1 month' and timeframeMs < 2592000002 ? '1M' :
    frame1 == '3 months' and timeframeMs < 7776000002 ? '3M' :
    frame1 == '6 months' and timeframeMs < 15552000002 ? '6M' :
    frame1 == '12 months' and timeframeMs < 31104000002 ? '12M' :
    'chart'

frame2Pick =
    frame2 == '1 second' and timeframeMs < 999 ? '1s' :
    frame2 == '5 seconds' and timeframeMs < 4999 ? '5s' :
    frame2 == '10 seconds' and timeframeMs < 9999 ? '10s' :
    frame2 == '15 seconds' and timeframeMs < 14999 ? '15s' :
    frame2 == '30 seconds' and timeframeMs < 29999 ? '30s' :
    frame2 == '45 seconds' and timeframeMs < 44999 ? '45s' :
    frame2 == '1 minute' and timeframeMs < 59999 ? '1m' :
    frame2 == '3 minutes' and timeframeMs < 179999 ? '3m' :
    frame2 == '5 minutes' and timeframeMs < 299999 ? '5m' :
    frame2 == '15 minutes' and timeframeMs < 899999 ? '15m' :
    frame2 == '30 minutes' and timeframeMs < 1799999 ? '30m' :
    frame2 == '45 minutes' and timeframeMs < 2699999 ? '45m' :
    frame2 == '1 hour' and timeframeMs < 3599999 ? '1h' :
    frame2 == '2 hours' and timeframeMs < 7199999 ? '2h' :
    frame2 == '3 hours' and timeframeMs < 10799999 ? '3h' :
    frame2 == '4 hours' and timeframeMs < 14399999 ? '4h' :
    frame2 == '1 day' and timeframeMs < 86399999 ? '1D' :
    frame2 == '1 week' and timeframeMs < 604800002 ? '1W' :
    frame2 == '1 month' and timeframeMs < 2592000002 ? '1M' :
    frame2 == '3 months' and timeframeMs < 7776000002 ? '3M' :
    frame2 == '6 months' and timeframeMs < 15552000002 ? '6M' :
    frame2 == '12 months' and timeframeMs < 31104000002 ? '12M' :
    'chart'

frame3Pick =
    frame3 == '1 second' and timeframeMs < 999 ? '1s' :
    frame3 == '5 seconds' and timeframeMs < 4999 ? '5s' :
    frame3 == '10 seconds' and timeframeMs < 9999 ? '10s' :
    frame3 == '15 seconds' and timeframeMs < 14999 ? '15s' :
    frame3 == '30 seconds' and timeframeMs < 29999 ? '30s' :
    frame3 == '45 seconds' and timeframeMs < 44999 ? '45s' :
    frame3 == '1 minute' and timeframeMs < 59999 ? '1m' :
    frame3 == '3 minutes' and timeframeMs < 179999 ? '3m' :
    frame3 == '5 minutes' and timeframeMs < 299999 ? '5m' :
    frame3 == '15 minutes' and timeframeMs < 899999 ? '15m' :
    frame3 == '30 minutes' and timeframeMs < 1799999 ? '30m' :
    frame3 == '45 minutes' and timeframeMs < 2699999 ? '45m' :
    frame3 == '1 hour' and timeframeMs < 3599999 ? '1h' :
    frame3 == '2 hours' and timeframeMs < 7199999 ? '2h' :
    frame3 == '3 hours' and timeframeMs < 10799999 ? '3h' :
    frame3 == '4 hours' and timeframeMs < 14399999 ? '4h' :
    frame3 == '1 day' and timeframeMs < 86399999 ? '1D' :
    frame3 == '1 week' and timeframeMs < 604800002 ? '1W' :
    frame3 == '1 month' and timeframeMs < 2592000002 ? '1M' :
    frame3 == '3 months' and timeframeMs < 7776000002 ? '3M' :
    frame3 == '6 months' and timeframeMs < 15552000002 ? '6M' :
    frame3 == '12 months' and timeframeMs < 31104000002 ? '12M' :
    'chart'

frame4Pick =
    frame4 == '1 second' and timeframeMs < 999 ? '1s' :
    frame4 == '5 seconds' and timeframeMs < 4999 ? '5s' :
    frame4 == '10 seconds' and timeframeMs < 9999 ? '10s' :
    frame4 == '15 seconds' and timeframeMs < 14999 ? '15s' :
    frame4 == '30 seconds' and timeframeMs < 29999 ? '30s' :
    frame4 == '45 seconds' and timeframeMs < 44999 ? '45s' :
    frame4 == '1 minute' and timeframeMs < 59999 ? '1m' :
    frame4 == '3 minutes' and timeframeMs < 179999 ? '3m' :
    frame4 == '5 minutes' and timeframeMs < 299999 ? '5m' :
    frame4 == '15 minutes' and timeframeMs < 899999 ? '15m' :
    frame4 == '30 minutes' and timeframeMs < 1799999 ? '30m' :
    frame4 == '45 minutes' and timeframeMs < 2699999 ? '45m' :
    frame4 == '1 hour' and timeframeMs < 3599999 ? '1h' :
    frame4 == '2 hours' and timeframeMs < 7199999 ? '2h' :
    frame4 == '3 hours' and timeframeMs < 10799999 ? '3h' :
    frame4 == '4 hours' and timeframeMs < 14399999 ? '4h' :
    frame4 == '1 day' and timeframeMs < 86399999 ? '1D' :
    frame4 == '1 week' and timeframeMs < 604800002 ? '1W' :
    frame4 == '1 month' and timeframeMs < 2592000002 ? '1M' :
    frame4 == '3 months' and timeframeMs < 7776000002 ? '3M' :
    frame4 == '6 months' and timeframeMs < 15552000002 ? '6M' :
    frame4 == '12 months' and timeframeMs < 31104000002 ? '12M' :
    'chart'

frame5Pick =
    frame5 == '1 second' and timeframeMs < 999 ? '1s' :
    frame5 == '5 seconds' and timeframeMs < 4999 ? '5s' :
    frame5 == '10 seconds' and timeframeMs < 9999 ? '10s' :
    frame5 == '15 seconds' and timeframeMs < 14999 ? '15s' :
    frame5 == '30 seconds' and timeframeMs < 29999 ? '30s' :
    frame5 == '45 seconds' and timeframeMs < 44999 ? '45s' :
    frame5 == '1 minute' and timeframeMs < 59999 ? '1m' :
    frame5 == '3 minutes' and timeframeMs < 179999 ? '3m' :
    frame5 == '5 minutes' and timeframeMs < 299999 ? '5m' :
    frame5 == '15 minutes' and timeframeMs < 899999 ? '15m' :
    frame5 == '30 minutes' and timeframeMs < 1799999 ? '30m' :
    frame5 == '45 minutes' and timeframeMs < 2699999 ? '45m' :
    frame5 == '1 hour' and timeframeMs < 3599999 ? '1h' :
    frame5 == '2 hours' and timeframeMs < 7199999 ? '2h' :
    frame5 == '3 hours' and timeframeMs < 10799999 ? '3h' :
    frame5 == '4 hours' and timeframeMs < 14399999 ? '4h' :
    frame5 == '1 day' and timeframeMs < 86399999 ? '1D' :
    frame5 == '1 week' and timeframeMs < 604800002 ? '1W' :
    frame5 == '1 month' and timeframeMs < 2592000002 ? '1M' :
    frame5 == '3 months' and timeframeMs < 7776000002 ? '3M' :
    frame5 == '6 months' and timeframeMs < 15552000002 ? '6M' :
    frame5 == '12 months' and timeframeMs < 31104000002 ? '12M' :
    'chart'

dayMs = 86400000

// A timeframe's length in milliseconds (a month counts 30 days); na for the chart's
lengthOf(p) =>
    words = split(p, ' ')
    amount = words.size > 1 ? number(words[0]) : na
    unit = words.size > 1 ? words[1] : ''
    unit.startsWith('second') ? amount * 1000 : unit.startsWith('minute') ? amount * 60000 : unit.startsWith('hour') ? amount * 3600000 :
        unit.startsWith('day') ? amount * dayMs : unit.startsWith('week') ? 7 * dayMs : amount * 30 * dayMs

// A timeframe shorter than the chart's has no rating: it cannot be built from the chart's candles
rated(p) => p == 'Chart' or lengthOf(p) >= timeframeMs - 1

// Which candle of the indicator timeframe this one belongs to: spans of milliseconds from 1970, weeks from Monday,
// or calendar months counted from January
words = split(period, ' ')
amount = words.size > 1 ? number(words[0]) : 1
weekly = period == '1 week'
monthly = words.size > 1 and words[1].startsWith('month')
bucket = weekly ? floor((floor(time / dayMs) + 3) / 7) : monthly ? floor((year('UTC') * 12 + month('UTC') - 1) / amount) : floor(time / lengthOf(period))

// The rating of each finished candle of the indicator timeframe, by its bucket, and of the one still forming
closedBucket = tf(mainFrame, bucket)
closedRating = tf(mainFrame, rating)
formingRating = tf(mainFrame, rating, live = true)

// What to draw, as runs of candles and their rating. On a longer timeframe a candle shows the rating of its whole period,
// known when the period ends: then it is written back over its candles. With confirmed ratings only, each candle shows
// the rating of the period before its own.
keep ratingOf = {}
keep from = 0
keep lastFrom = 0
keep lastBucket = na
keep before = na
runs = []
if mainFrame == 'chart'
    if rated(period)
        runs.push({ from: index, to: index, value: rating })
else
    // Each finished period's rating, the first time it comes. Live, it is final some seconds after the close, so it may
    // come once the next period has begun: then it is written back where it belongs.
    if not na(closedBucket) and na(ratingOf[closedBucket])
        ratingOf[closedBucket] = { value: closedRating }
        if closedBucket == lastBucket
            before := closedRating
            if not confirmed
                runs.push({ from: lastFrom, to: from - 1, value: before })
            else if index > from
                runs.push({ from: from, to: index - 1, value: before })
    if index > 0 and bucket != bucket[1]
        known = ratingOf[bucket[1]]
        before := na(known) ? na : known.value
        if not confirmed
            runs.push({ from: from, to: index - 1, value: before })
        lastBucket := bucket[1]
        lastFrom := from
        from := index
    if confirmed
        runs.push({ from: index, to: index, value: before })
    else if isLast
        runs.push({ from: from, to: index, value: formingRating })

// Strong sell, sell, neutral, buy, strong buy
stateOf(v) => v < -0.5 ? 0 : v < -0.1 ? 1 : v <= 0.1 ? 2 : v <= 0.5 ? 3 : 4
stateColors = [strongSellColor, sellColor, neutralColor, buyColor, strongBuyColor]

// The columns' own colors (their swatches in the style settings)
columnColors = [#f44336, #ef9a9a, #a8adbc, #5b9cf6, #2962ff]
for run in runs
    for i = run.from to run.to
        columns(run.value, 'Rating (indicator timeframe)', columnColors[stateOf(run.value)], x = i,
            colorNames = ['Strong Sell', 'Sell', 'Neutral', 'Buy', 'Strong Buy'])

level(1, 'Level', fade(#5b9cf6, 50), style = 'solid')
level(0.5, 'Level', fade(#5b9cf6, 50))
level(-1, 'Level', fade(#ef9a9a, 50), style = 'solid')
level(-0.5, 'Level', fade(#ef9a9a, 50))

// ---------------------------------------------------------------- the table

// Each timeframe's ratings at the newest candle, its period so far
ma1 = tf(frame1Pick, maRating, live = true)
osc1 = tf(frame1Pick, oscRating, live = true)
ma2 = tf(frame2Pick, maRating, live = true)
osc2 = tf(frame2Pick, oscRating, live = true)
ma3 = tf(frame3Pick, maRating, live = true)
osc3 = tf(frame3Pick, oscRating, live = true)
ma4 = tf(frame4Pick, maRating, live = true)
osc4 = tf(frame4Pick, oscRating, live = true)
ma5 = tf(frame5Pick, maRating, live = true)
osc5 = tf(frame5Pick, oscRating, live = true)

// A timeframe as the table names it: 15S, 45 (minutes), 240 (4 hours), 1D, 1W, 3M; nothing for the chart's
shortName(p) =>
    words = split(p, ' ')
    n = words.size > 1 ? number(words[0]) : 1
    unit = words.size > 1 ? words[1] : ''
    unit.startsWith('second') ? n + 'S' : unit.startsWith('minute') ? text(n) : unit.startsWith('hour') ? text(n * 60) :
        unit.startsWith('day') ? n + 'D' : unit.startsWith('week') ? n + 'W' : unit.startsWith('month') ? n + 'M' : ''

verdicts = ['Strong\\nSell', 'Sell', 'Neutral', 'Buy', 'Strong\\nBuy']
head(t) => { text: t, background: headerColor, color: textColor }
verdict(v) => na(v) ? { text: '—', background: neutralColor, color: textColor } : { text: verdicts[stateOf(v)], background: stateColors[stateOf(v)], color: textColor }
row(p, ma, osc) => [head(shortName(p)), verdict(ma), verdict(osc), verdict((ma + osc) / 2)]

textSize = size == 'tiny' ? 'xs' : size == 'small' ? 's' : size == 'normal' ? 'm' : size == 'large' ? 'l' : size == 'huge' ? 'xl' : 'auto'
place = (placeY == 'top' ? 0 : placeY == 'middle' ? 3 : 6) + (placeX == 'left' ? 0 : placeX == 'center' ? 1 : 2)

if isLast
    rows = [[head('TF'), head('MAs'), head('Osc'), head('All')]]
    if show1 and rated(frame1)
        rows.push(row(frame1, ma1, osc1))
    if show2 and rated(frame2)
        rows.push(row(frame2, ma2, osc2))
    if show3 and rated(frame3)
        rows.push(row(frame3, ma3, osc3))
    if show4 and rated(frame4)
        rows.push(row(frame4, ma4, osc4))
    if show5 and rated(frame5)
        rows.push(row(frame5, ma5, osc5))
    if rows.size > 1
        table(['top left', 'top', 'top right', 'left', 'center', 'right', 'bottom left', 'bottom', 'bottom right'][place], rows, border = white, size = textSize)
`;export{e as default};
