const e=`indicator('Performance')

includeChart = input(true, 'Include chart symbol')
symbols = input.textArea('ETHUSDT, SOLUSDT, BNBUSDT, XRPUSDT, DOGEUSDT', 'Symbol list', tip = 'The markets to compare, separated by commas. One without a venue is a Binance spot pair (ETHUSDT).')
periods = input.textArea('1W, 1M, 3M, 6M, 12M, YTD, 5Y', 'Timeframe list', tip = 'The periods, separated by commas: days (D), weeks (W), months (M) or years (Y), and YTD. Each cell is the change from the close that far back to the newest close.')
up = input(#089981, 'Positive Color', group = 'Color settings', tip = 'The color of the cells that show a rise.')
down = input(#f23745, 'Negative Color', group = 'Color settings', tip = 'The color of the cells that show a fall.')
cutoff = input(10.0, 'Color intensity cutoff (%)', min = 0.01, max = 1000, step = 1, group = 'Color settings', tip = 'From this change up, in either direction, a cell has its strongest color.')
across = input('center', 'Table position', ['left', 'center', 'right'], group = 'Table settings', inline = 'pos')
upDown = input('middle', '', ['top', 'middle', 'bottom'], group = 'Table settings', inline = 'pos')
tableWidth = input(100, 'Table width (%)', min = 0, max = 100, group = 'Table settings', tip = 'The table width, a percent of its pane. 0: as wide as its cells.')
tableHeight = input(95, 'Table height (%)', min = 0, max = 100, group = 'Table settings', tip = 'The table height, a percent of its pane. 0: as tall as its cells.')

// The chart's own Performance table: how much each market moved over each period, colored by the size of the move.
performance(symbols, periods, includeChart = includeChart, colorUp = up, colorDown = down, cutoff = cutoff, horizontal = across, vertical = upDown, width = tableWidth, height = tableHeight)
`;export{e as default};
