const e=`// Keltner Channels Strategy (st_kc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// the live app's account (with strategy scripts on, _tail.ts gives the strategy scripts' one);
// calc: studies/src/strategy/mod.rs calc_kc.
import { indicator, bool, choice, float, int, line, rgba, source } from '../../sdk';
import { builtinStrategy } from './_tail';

export default indicator(builtinStrategy({
  id: 'st_kc', name: 'Keltner Channels Strategy', overlay: true, calculation: false,
  inputs: {
    length: int('Length', 20),
    mult: float('Multiplier', 2),
    src: source('Source', 'close'),
    exp: bool('Use Exponential MA', true),
    BandsStyle: choice('Bands Style', ['Average True Range', 'True Range', 'Range'], 'Average True Range'),
    atrlength: int('ATR Length', 10),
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
    fills: line('Order fills', rgba(0x000000, 0), { internal: true }),
  },
  ready: false,
  // PORT: studies/src/strategy/mod.rs calc_kc
  calcRaw() {},
}));
`;export{e as default};
