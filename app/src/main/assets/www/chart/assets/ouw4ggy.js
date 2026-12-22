const e=`// Rob Booker - ADX Breakout (st_adxbrk). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// the live app's account (with strategy scripts on, _tail.ts gives the strategy scripts' one);
// calc: studies/src/strategy/mod.rs calc_adxbrk.
import { indicator, bool, choice, float, int, line, lineBr, rgb, rgba } from '../../sdk';
import { builtinStrategy } from './_tail';

export default indicator(builtinStrategy({
  id: 'st_adxbrk', name: 'Rob Booker - ADX Breakout', short: 'ADX Breakout', overlay: true, calculation: false,
  inputs: {
    adxSmoothPeriod: int('ADX Smoothing', 14),
    adxPeriod: int('DI Length', 14),
    adxLowerLevel: float('ADX Lower Level', 18),
    boxLookBack: int('BoxLookBack', 20),
    profitTargetMultiple: float('Profit Target Box Width Multiple', 1),
    stopLossMultiple: float('Stop Loss Box Width Multiple', 0.5),
    initialCapital: float('Initial capital', 1000000, { min: 0, max: 1000000000000000, step: 1, legend: false, group: 'Properties' }),
    currency: choice('Base currency', ['Default', 'ARS', 'AUD', 'BNB', 'BRL', 'BTC', 'COP', 'CZK', 'ETH', 'EUR', 'FDUSD', 'GBP', 'IDR', 'MXN', 'PLN', 'RON', 'TRY', 'UAH', 'USDC', 'USDT', 'ZAR'], 'Default', { legend: false, group: 'Properties' }),
    qty: float('Order size', 1, { min: 0, max: 1000000000000000, step: 1, legend: false, group: 'Properties', inline: 'qty' }),
    qtyType: choice('', ['Contracts', 'Cash', '% of equity'], 'Contracts', { legend: false, group: 'Properties', inline: 'qty' }),
    pyramiding: int('Pyramiding', 1, { min: 0, max: 100, legend: false, group: 'Properties' }),
    commission: float('Commission', 0, { min: 0, step: 0.01, legend: false, group: 'Properties', inline: 'comm' }),
    commissionType: choice('', ['%', 'Cash per contract', 'Cash per order'], '%', { legend: false, group: 'Properties', inline: 'comm' }),
    limitExec: choice('Limit order execution', ['Requested price', 'Requested price and 1 tick beyond'], 'Requested price', { legend: false, group: 'Properties' }),
    slippage: int('Slippage', 0, { min: 0, max: 1000000, legend: false, group: 'Properties' }),
    marginLong: float('Margin for long positions', 100, { min: 0, max: 100, step: 1, legend: false, group: 'Properties' }),
    marginShort: float('Margin for short positions', 100, { min: 0, max: 100, step: 1, legend: false, group: 'Properties' }),
    detalization: choice('Bar detalization', ['Default (4 ticks per bar)', 'High (~60 ticks per bar)'], 'Default (4 ticks per bar)', { legend: false, group: 'Properties' }),
    execOnFill: bool('On order fill', false, { group: 'Properties' }),
    execRealtime: bool('On realtime bar tick', false, { group: 'Properties' }),
    execHistory: bool('On history bar tick', false, { group: 'Properties' }),
    onClose: bool('On bar close', false, { group: 'Properties' }),
    stdOhlc: bool('Using standard OHLC', false, { group: 'Properties' }),
    fxRate: float('', 1, { min: 0, max: 1000000000000000, legend: false, group: '__report' }),
    range: choice('', ['Range from chart', 'Last 7 days', 'Last 30 days', 'Last 90 days', 'Last 365 days', 'Entire history', 'Custom date range'], 'Range from chart', { legend: false, group: '__report' }),
    rangeFrom: float('', 0, { min: 0, max: 1000000000000000, legend: false, group: '__report' }),
    rangeTo: float('', 0, { min: 0, max: 1000000000000000, legend: false, group: '__report' }),
    showTrades: bool('Trades on chart', true, { group: '__style' }),
    showSignals: bool('Signal labels', true, { group: '__style' }),
    showQty: bool('Quantity', true, { group: '__style' }),
  },
  plots: {
    upper: lineBr('Box Upper Level', rgb(0x4caf50)),
    lower: lineBr('Box Lower Level', rgb(0xf44336)),
    fills: line('Order fills', rgba(0x000000, 0), { internal: true }),
  },
  ready: false,
  // PORT: studies/src/strategy/mod.rs calc_adxbrk
  calcRaw() {},
}));
`;export{e as default};
