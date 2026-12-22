const n=`indicator('All Candlestick Patterns', overlay = true)

trend = input('SMA50', 'Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'])
patternType = input('Both', 'Pattern Type', ['Bullish', 'Bearish', 'Both'])
colorBull = input(#2196f3, 'Label Color Bullish')
colorBear = input(#f23645, 'Label Color Bearish')
colorNeutral = input(#787b86, 'Label Color Neutral')
// One switch for each pattern, in the order of the list.
abbearOn = input(true, 'Abandoned Baby - Bearish', group = 'Patterns')
abbullOn = input(true, 'Abandoned Baby - Bullish', group = 'Patterns')
dccOn = input(true, 'Dark Cloud Cover - Bearish', group = 'Patterns')
dojiOn = input(true, 'Doji', group = 'Patterns')
dsbearOn = input(true, 'Doji Star - Bearish', group = 'Patterns')
dsbullOn = input(true, 'Doji Star - Bullish', group = 'Patterns')
dtgOn = input(true, 'Downside Tasuki Gap - Bearish', group = 'Patterns')
dragonflyOn = input(true, 'Dragonfly Doji - Bullish', group = 'Patterns')
engbearOn = input(true, 'Engulfing - Bearish', group = 'Patterns')
engbullOn = input(true, 'Engulfing - Bullish', group = 'Patterns')
edstarOn = input(true, 'Evening Doji Star - Bearish', group = 'Patterns')
estarOn = input(true, 'Evening Star - Bearish', group = 'Patterns')
f3mOn = input(true, 'Falling Three Methods - Bearish', group = 'Patterns')
fwindowOn = input(true, 'Falling Window - Bearish', group = 'Patterns')
gravestoneOn = input(true, 'Gravestone Doji - Bearish', group = 'Patterns')
hammerOn = input(true, 'Hammer - Bullish', group = 'Patterns')
hangmanOn = input(true, 'Hanging Man - Bearish', group = 'Patterns')
harbearOn = input(true, 'Harami - Bearish', group = 'Patterns')
harbullOn = input(true, 'Harami - Bullish', group = 'Patterns')
hcbearOn = input(true, 'Harami Cross - Bearish', group = 'Patterns')
hcbullOn = input(true, 'Harami Cross - Bullish', group = 'Patterns')
invhammerOn = input(true, 'Inverted Hammer - Bullish', group = 'Patterns')
kickbearOn = input(true, 'Kicking - Bearish', group = 'Patterns')
kickbullOn = input(true, 'Kicking - Bullish', group = 'Patterns')
llsOn = input(true, 'Long Lower Shadow - Bullish', group = 'Patterns')
lusOn = input(true, 'Long Upper Shadow - Bearish', group = 'Patterns')
marblackOn = input(true, 'Marubozu Black - Bearish', group = 'Patterns')
marwhiteOn = input(true, 'Marubozu White - Bullish', group = 'Patterns')
mdstarOn = input(true, 'Morning Doji Star - Bullish', group = 'Patterns')
mstarOn = input(true, 'Morning Star - Bullish', group = 'Patterns')
onneckOn = input(true, 'On Neck - Bearish', group = 'Patterns')
piercingOn = input(true, 'Piercing - Bullish', group = 'Patterns')
r3mOn = input(true, 'Rising Three Methods - Bullish', group = 'Patterns')
rwindowOn = input(true, 'Rising Window - Bullish', group = 'Patterns')
sstarOn = input(true, 'Shooting Star - Bearish', group = 'Patterns')
stblackOn = input(true, 'Spinning Top Black', group = 'Patterns')
stwhiteOn = input(true, 'Spinning Top White', group = 'Patterns')
threeCrowsOn = input(true, 'Three Black Crows - Bearish', group = 'Patterns')
threeSoldiersOn = input(true, 'Three White Soldiers - Bullish', group = 'Patterns')
tsbearOn = input(true, 'Tri-Star - Bearish', group = 'Patterns')
tsbullOn = input(true, 'Tri-Star - Bullish', group = 'Patterns')
twbottomOn = input(true, 'Tweezer Bottom - Bullish', group = 'Patterns')
twtopOn = input(true, 'Tweezer Top - Bearish', group = 'Patterns')
utgOn = input(true, 'Upside Tasuki Gap - Bullish', group = 'Patterns')

// The trend: the close against its 50-candle average (and, with 'SMA50, SMA200', that average against the 200-candle one).
// Patterns that need no trend ignore it.
fast = sma(close, 50)
slow = sma(close, 200)
uptrend = switch trend
    'SMA50' => close > fast
    'SMA50, SMA200' => close > fast and fast > slow
    => true
downtrend = switch trend
    'SMA50' => close < fast
    'SMA50, SMA200' => close < fast and fast < slow
    => true

// The top and the bottom of the body.
bodyHigh = max(open, close)
bodyLow = min(open, close)

// The body is the distance from open to close.
body = abs(close - open)

// The average body is the EMA of the body over 14 candles.
average = ema(body, 14)

// A small body is under the average body; a long one is over it.
small = body < average
long = body > average

// A rising candle closes above its open.
rising = close > open

// A falling candle closes below its open.
falling = close < open

// The range is the whole candle, high to low.
spread = high - low

// A doji: the body is at most 5% of the range.
doji = spread > 0 and body <= spread * 0.05

// The shadows: above the body and below it.
upper = high - bodyHigh
lower = bodyLow - low

// No shadow is at most 5% of the range, a short one at most 10%.
noUpper = upper <= spread * 0.05
noLower = lower <= spread * 0.05
shortUpper = upper <= spread * 0.1
shortLower = lower <= spread * 0.1

// A marubozu is a long body with no shadows.
marubozu = long and noUpper and noLower

// The middle of the body.
middle = (open + close) / 2

// A spinning top: a small body that is no doji, with both shadows longer than it.
spinning = small and not doji and body > 0 and upper > body and lower > body

// The three candles between: all small, inside the range of the first one.
middleHold = small[1] and small[2] and small[3] and highest(high, 3)[1] <= high[4] and lowest(low, 3)[1] >= low[4]

// A crow: a long falling candle that closes near its low (within a quarter of its range).
crow = falling and long and spread > 0 and lower <= spread * 0.25

// A soldier: a long rising candle that closes near its high (within a quarter of its range).
soldier = rising and long and spread > 0 and upper <= spread * 0.25

// Pattern Type: neutral patterns show with either side.
bullShown = patternType != 'Bearish'
bearShown = patternType != 'Bullish'

// Each pattern: what it is (as in its own indicator), then its label.

// Abandoned Baby - Bearish: A long rising candle, a doji that gaps above it and a long falling candle that gaps below the doji: the rise may be over.
abbearFound = uptrend[2] and rising[2] and long[2] and doji[1] and low[1] > high[2] and falling and long and high < low[1]
if abbearFound and abbearOn and bearShown
    label('AB', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Abandoned Baby\\nA long rising candle, a doji that gaps above it and a long falling candle that gaps below the doji: the rise may be over.')

// Abandoned Baby - Bullish: A long falling candle, a doji that gaps below it and a long rising candle that gaps above the doji: the fall may be over.
abbullFound = downtrend[2] and falling[2] and long[2] and doji[1] and high[1] < low[2] and rising and long and low > high[1]
if abbullFound and abbullOn and bullShown
    label('AB', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Abandoned Baby\\nA long falling candle, a doji that gaps below it and a long rising candle that gaps above the doji: the fall may be over.')

// Dark Cloud Cover - Bearish: After a long rising candle, a falling one opens above its high and closes below the middle of its body.
dccFound = uptrend[1] and rising[1] and long[1] and falling and open > high[1] and close < middle[1] and close > open[1]
if dccFound and dccOn and bearShown
    label('DCC', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Dark Cloud Cover\\nAfter a long rising candle, a falling one opens above its high and closes below the middle of its body.')

// Doji: Open and close are about equal, with shadows on both sides: buyers and sellers are undecided.
dojiFound = doji and not noUpper and not noLower
if dojiFound and dojiOn
    label('D', color = colorNeutral, place = 'below', textColor = white, size = 'normal', tip = 'Doji\\nOpen and close are about equal, with shadows on both sides: buyers and sellers are undecided.')

// Doji Star - Bearish: A doji whose body gaps above the body of a long rising candle in an uptrend.
dsbearFound = uptrend[1] and rising[1] and long[1] and doji and bodyLow > bodyHigh[1]
if dsbearFound and dsbearOn and bearShown
    label('DS', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Doji Star\\nA doji whose body gaps above the body of a long rising candle in an uptrend.')

// Doji Star - Bullish: A doji whose body gaps below the body of a long falling candle in a downtrend.
dsbullFound = downtrend[1] and falling[1] and long[1] and doji and bodyHigh < bodyLow[1]
if dsbullFound and dsbullOn and bullShown
    label('DS', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Doji Star\\nA doji whose body gaps below the body of a long falling candle in a downtrend.')

// Downside Tasuki Gap - Bearish: Two falling candles with a gap down between them, then a rising candle that opens in the second body and closes inside the gap without filling it.
dtgFound = downtrend[2] and falling[2] and falling[1] and high[1] < low[2] and rising and open <= bodyHigh[1] and open >= bodyLow[1] and close > high[1] and close < low[2]
if dtgFound and dtgOn and bearShown
    label('DTG', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Downside Tasuki Gap\\nTwo falling candles with a gap down between them, then a rising candle that opens in the second body and closes inside the gap without filling it.')

// Dragonfly Doji - Bullish: A doji that opens and closes at or near the high, with a long lower shadow.
dragonflyFound = doji and noUpper
if dragonflyFound and dragonflyOn and bullShown
    label('DD', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Dragonfly Doji\\nA doji that opens and closes at or near the high, with a long lower shadow.')

// Engulfing - Bearish: In an uptrend, a falling candle whose body covers the whole body of the small rising candle before it.
engbearFound = uptrend[1] and rising[1] and small[1] and falling and open >= close[1] and close <= open[1] and body > body[1]
if engbearFound and engbearOn and bearShown
    label('BE', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Engulfing\\nIn an uptrend, a falling candle whose body covers the whole body of the small rising candle before it.')

// Engulfing - Bullish: In a downtrend, a rising candle whose body covers the whole body of the small falling candle before it.
engbullFound = downtrend[1] and falling[1] and small[1] and rising and open <= close[1] and close >= open[1] and body > body[1]
if engbullFound and engbullOn and bullShown
    label('BE', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Engulfing\\nIn a downtrend, a rising candle whose body covers the whole body of the small falling candle before it.')

// Evening Doji Star - Bearish: A long rising candle, a doji that gaps above it, then a falling candle that closes below the middle of the first body.
edstarFound = uptrend[2] and rising[2] and long[2] and doji[1] and bodyLow[1] > bodyHigh[2] and falling and close <= middle[2]
if edstarFound and edstarOn and bearShown
    label('EDS', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Evening Doji Star\\nA long rising candle, a doji that gaps above it, then a falling candle that closes below the middle of the first body.')

// Evening Star - Bearish: A long rising candle, a small candle that gaps above it, then a falling candle that closes below the middle of the first body.
estarFound = uptrend[2] and rising[2] and long[2] and small[1] and not doji[1] and bodyLow[1] > bodyHigh[2] and falling and close <= middle[2]
if estarFound and estarOn and bearShown
    label('ES', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Evening Star\\nA long rising candle, a small candle that gaps above it, then a falling candle that closes below the middle of the first body.')

// Falling Three Methods - Bearish: A long falling candle, three small candles inside its range, then another long falling candle that closes below the first.
f3mFound = downtrend[4] and falling[4] and long[4] and middleHold and long and falling and close < close[4]
if f3mFound and f3mOn and bearShown
    label('F3M', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Falling Three Methods\\nA long falling candle, three small candles inside its range, then another long falling candle that closes below the first.')

// Falling Window - Bearish: A gap between the low of one candle and the high of the next in a downtrend: the window acts as resistance.
fwindowFound = downtrend[1] and high[1] - low[1] > 0 and high < low[1]
if fwindowFound and fwindowOn and bearShown
    label('FW', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Falling Window\\nA gap between the low of one candle and the high of the next in a downtrend: the window acts as resistance.')

// Gravestone Doji - Bearish: A doji that opens and closes at or near the low, with a long upper shadow.
gravestoneFound = doji and noLower
if gravestoneFound and gravestoneOn and bearShown
    label('GD', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Gravestone Doji\\nA doji that opens and closes at or near the low, with a long upper shadow.')

// Hammer - Bullish: In a downtrend, a small body at the top of the range with a lower shadow at least twice the body.
hammerFound = downtrend and small and not doji and lower >= 2 * body and shortUpper
if hammerFound and hammerOn and bullShown
    label('H', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Hammer\\nIn a downtrend, a small body at the top of the range with a lower shadow at least twice the body.')

// Hanging Man - Bearish: In an uptrend, a small body at the top of the range with a lower shadow at least twice the body.
hangmanFound = uptrend and small and not doji and lower >= 2 * body and shortUpper
if hangmanFound and hangmanOn and bearShown
    label('HM', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Hanging Man\\nIn an uptrend, a small body at the top of the range with a lower shadow at least twice the body.')

// Harami - Bearish: In an uptrend, a small falling candle whose body lies inside the body of the long rising candle before it.
harbearFound = uptrend[1] and rising[1] and long[1] and falling and small and bodyHigh <= bodyHigh[1] and bodyLow >= bodyLow[1] and body < body[1]
if harbearFound and harbearOn and bearShown
    label('BH', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Harami\\nIn an uptrend, a small falling candle whose body lies inside the body of the long rising candle before it.')

// Harami - Bullish: In a downtrend, a small rising candle whose body lies inside the body of the long falling candle before it.
harbullFound = downtrend[1] and falling[1] and long[1] and rising and small and bodyHigh <= bodyHigh[1] and bodyLow >= bodyLow[1] and body < body[1]
if harbullFound and harbullOn and bullShown
    label('BH', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Harami\\nIn a downtrend, a small rising candle whose body lies inside the body of the long falling candle before it.')

// Harami Cross - Bearish: In an uptrend, a doji inside the body of the long rising candle before it.
hcbearFound = uptrend[1] and rising[1] and long[1] and doji and bodyHigh <= bodyHigh[1] and bodyLow >= bodyLow[1]
if hcbearFound and hcbearOn and bearShown
    label('HC', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Harami Cross\\nIn an uptrend, a doji inside the body of the long rising candle before it.')

// Harami Cross - Bullish: In a downtrend, a doji inside the body of the long falling candle before it.
hcbullFound = downtrend[1] and falling[1] and long[1] and doji and bodyHigh <= bodyHigh[1] and bodyLow >= bodyLow[1]
if hcbullFound and hcbullOn and bullShown
    label('HC', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Harami Cross\\nIn a downtrend, a doji inside the body of the long falling candle before it.')

// Inverted Hammer - Bullish: In a downtrend, a small body at the bottom of the range with an upper shadow at least twice the body.
invhammerFound = downtrend and small and not doji and upper >= 2 * body and shortLower
if invhammerFound and invhammerOn and bullShown
    label('IH', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Inverted Hammer\\nIn a downtrend, a small body at the bottom of the range with an upper shadow at least twice the body.')

// Kicking - Bearish: A rising marubozu followed by a falling marubozu that gaps below it.
kickbearFound = rising[1] and marubozu[1] and falling and marubozu and high < low[1]
if kickbearFound and kickbearOn and bearShown
    label('K', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Kicking\\nA rising marubozu followed by a falling marubozu that gaps below it.')

// Kicking - Bullish: A falling marubozu followed by a rising marubozu that gaps above it.
kickbullFound = falling[1] and marubozu[1] and rising and marubozu and low > high[1]
if kickbullFound and kickbullOn and bullShown
    label('K', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Kicking\\nA falling marubozu followed by a rising marubozu that gaps above it.')

// Long Lower Shadow - Bullish: A long lower shadow and a short upper one: sellers pushed down, buyers took the price back.
llsFound = spread > 0 and lower >= spread * 2 / 3 and upper <= spread * 0.1
if llsFound and llsOn and bullShown
    label('LS', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Long Lower Shadow\\nA long lower shadow and a short upper one: sellers pushed down, buyers took the price back.')

// Long Upper Shadow - Bearish: A long upper shadow and a short lower one: buyers pushed up, sellers took the price back.
lusFound = spread > 0 and upper >= spread * 2 / 3 and lower <= spread * 0.1
if lusFound and lusOn and bearShown
    label('LS', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Long Upper Shadow\\nA long upper shadow and a short lower one: buyers pushed up, sellers took the price back.')

// Marubozu Black - Bearish: A long falling candle with no shadows: it opens at the high and closes at the low.
marblackFound = falling and marubozu
if marblackFound and marblackOn and bearShown
    label('MB', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Marubozu Black\\nA long falling candle with no shadows: it opens at the high and closes at the low.')

// Marubozu White - Bullish: A long rising candle with no shadows: it opens at the low and closes at the high.
marwhiteFound = rising and marubozu
if marwhiteFound and marwhiteOn and bullShown
    label('MW', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Marubozu White\\nA long rising candle with no shadows: it opens at the low and closes at the high.')

// Morning Doji Star - Bullish: A long falling candle, a doji that gaps below it, then a rising candle that closes above the middle of the first body.
mdstarFound = downtrend[2] and falling[2] and long[2] and doji[1] and bodyHigh[1] < bodyLow[2] and rising and close >= middle[2]
if mdstarFound and mdstarOn and bullShown
    label('MDS', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Morning Doji Star\\nA long falling candle, a doji that gaps below it, then a rising candle that closes above the middle of the first body.')

// Morning Star - Bullish: A long falling candle, a small candle that gaps below it, then a rising candle that closes above the middle of the first body.
mstarFound = downtrend[2] and falling[2] and long[2] and small[1] and not doji[1] and bodyHigh[1] < bodyLow[2] and rising and close >= middle[2]
if mstarFound and mstarOn and bullShown
    label('MS', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Morning Star\\nA long falling candle, a small candle that gaps below it, then a rising candle that closes above the middle of the first body.')

// On Neck - Bearish: In a downtrend, a long falling candle then a short rising candle that closes at about the first candle's low.
onneckFound = downtrend[1] and falling[1] and long[1] and rising and small and abs(close - low[1]) <= average * 0.05
if onneckFound and onneckOn and bearShown
    label('ON', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = "On Neck\\nIn a downtrend, a long falling candle then a short rising candle that closes at about the first candle's low.")

// Piercing - Bullish: After a long falling candle, a rising one opens below its low and closes above the middle of its body.
piercingFound = downtrend[1] and falling[1] and long[1] and rising and open < low[1] and close > middle[1] and close < open[1]
if piercingFound and piercingOn and bullShown
    label('P', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Piercing\\nAfter a long falling candle, a rising one opens below its low and closes above the middle of its body.')

// Rising Three Methods - Bullish: A long rising candle, three small candles inside its range, then another long rising candle that closes above the first.
r3mFound = uptrend[4] and rising[4] and long[4] and middleHold and long and rising and close > close[4]
if r3mFound and r3mOn and bullShown
    label('R3M', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Rising Three Methods\\nA long rising candle, three small candles inside its range, then another long rising candle that closes above the first.')

// Rising Window - Bullish: A gap between the high of one candle and the low of the next in an uptrend: the window acts as support.
rwindowFound = uptrend[1] and high[1] - low[1] > 0 and low > high[1]
if rwindowFound and rwindowOn and bullShown
    label('RW', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Rising Window\\nA gap between the high of one candle and the low of the next in an uptrend: the window acts as support.')

// Shooting Star - Bearish: In an uptrend, a small body at the bottom of the range with an upper shadow at least twice the body.
sstarFound = uptrend and small and not doji and upper >= 2 * body and shortLower
if sstarFound and sstarOn and bearShown
    label('SS', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Shooting Star\\nIn an uptrend, a small body at the bottom of the range with an upper shadow at least twice the body.')

// Spinning Top Black: A small falling body with both shadows longer than the body: indecision.
stblackFound = falling and spinning
if stblackFound and stblackOn
    label('STB', color = colorNeutral, place = 'below', textColor = white, size = 'normal', tip = 'Spinning Top Black\\nA small falling body with both shadows longer than the body: indecision.')

// Spinning Top White: A small rising body with both shadows longer than the body: indecision.
stwhiteFound = rising and spinning
if stwhiteFound and stwhiteOn
    label('STW', color = colorNeutral, place = 'below', textColor = white, size = 'normal', tip = 'Spinning Top White\\nA small rising body with both shadows longer than the body: indecision.')

// Three Black Crows - Bearish: Three long falling candles in a row, each opening inside the body before it and closing near its low.
threeCrowsFound = crow[2] and crow[1] and crow and open[1] <= bodyHigh[2] and open[1] >= bodyLow[2] and open <= bodyHigh[1] and open >= bodyLow[1] and close[1] < close[2] and close < close[1]
if threeCrowsFound and threeCrowsOn and bearShown
    label('3BC', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Three Black Crows\\nThree long falling candles in a row, each opening inside the body before it and closing near its low.')

// Three White Soldiers - Bullish: Three long rising candles in a row, each opening inside the body before it and closing near its high.
threeSoldiersFound = soldier[2] and soldier[1] and soldier and open[1] <= bodyHigh[2] and open[1] >= bodyLow[2] and open <= bodyHigh[1] and open >= bodyLow[1] and close[1] > close[2] and close > close[1]
if threeSoldiersFound and threeSoldiersOn and bullShown
    label('3WS', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Three White Soldiers\\nThree long rising candles in a row, each opening inside the body before it and closing near its high.')

// Tri-Star - Bearish: Three dojis at the end of an uptrend, the middle one gapping above the other two.
tsbearFound = uptrend[2] and doji[2] and doji[1] and doji and bodyLow[1] > bodyHigh[2] and bodyLow[1] > bodyHigh
if tsbearFound and tsbearOn and bearShown
    label('3S', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Tri-Star\\nThree dojis at the end of an uptrend, the middle one gapping above the other two.')

// Tri-Star - Bullish: Three dojis at the end of a downtrend, the middle one gapping below the other two.
tsbullFound = downtrend[2] and doji[2] and doji[1] and doji and bodyHigh[1] < bodyLow[2] and bodyHigh[1] < bodyLow
if tsbullFound and tsbullOn and bullShown
    label('3S', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Tri-Star\\nThree dojis at the end of a downtrend, the middle one gapping below the other two.')

// Tweezer Bottom - Bullish: In a downtrend, a falling candle then a rising one with nearly the same low.
twbottomFound = downtrend[1] and falling[1] and not doji[1] and rising and abs(low - low[1]) <= average * 0.05
if twbottomFound and twbottomOn and bullShown
    label('TB', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Tweezer Bottom\\nIn a downtrend, a falling candle then a rising one with nearly the same low.')

// Tweezer Top - Bearish: In an uptrend, a long rising candle then a falling one with nearly the same high.
twtopFound = uptrend[1] and rising[1] and long[1] and falling and abs(high - high[1]) <= average * 0.05
if twtopFound and twtopOn and bearShown
    label('TT', color = colorBear, place = 'above', textColor = white, size = 'normal', tip = 'Tweezer Top\\nIn an uptrend, a long rising candle then a falling one with nearly the same high.')

// Upside Tasuki Gap - Bullish: Two rising candles with a gap up between them, then a falling candle that opens in the second body and closes inside the gap without filling it.
utgFound = uptrend[2] and rising[2] and rising[1] and low[1] > high[2] and falling and open <= bodyHigh[1] and open >= bodyLow[1] and close < low[1] and close > high[2]
if utgFound and utgOn and bullShown
    label('UTG', color = colorBull, place = 'below', textColor = white, size = 'normal', tip = 'Upside Tasuki Gap\\nTwo rising candles with a gap up between them, then a falling candle that opens in the second body and closes inside the gap without filling it.')
`;export{n as default};
