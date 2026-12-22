const r=`// All Candlestick Patterns (cp_all). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_all.
import { indicator, bool, choice, color, line, obj, rgb, rgba } from '../../sdk';
import { calcAll } from './_pats';

export default indicator({
  id: 'cp_all', name: 'All Candlestick Patterns', overlay: true, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    patternType: choice('Pattern Type', ['Bullish', 'Bearish', 'Both'], 'Both'),
    colorBull: color('Label Color Bullish', rgb(0x2196f3)),
    colorBear: color('Label Color Bearish', rgb(0xf23645)),
    colorNeutral: color('Label Color Neutral', rgb(0x787b86)),
    cp_abbear: bool('Abandoned Baby - Bearish', true, { group: 'Patterns' }),
    cp_abbull: bool('Abandoned Baby - Bullish', true, { group: 'Patterns' }),
    cp_dcc: bool('Dark Cloud Cover - Bearish', true, { group: 'Patterns' }),
    cp_doji: bool('Doji', true, { group: 'Patterns' }),
    cp_dsbear: bool('Doji Star - Bearish', true, { group: 'Patterns' }),
    cp_dsbull: bool('Doji Star - Bullish', true, { group: 'Patterns' }),
    cp_dtg: bool('Downside Tasuki Gap - Bearish', true, { group: 'Patterns' }),
    cp_dragonfly: bool('Dragonfly Doji - Bullish', true, { group: 'Patterns' }),
    cp_engbear: bool('Engulfing - Bearish', true, { group: 'Patterns' }),
    cp_engbull: bool('Engulfing - Bullish', true, { group: 'Patterns' }),
    cp_edstar: bool('Evening Doji Star - Bearish', true, { group: 'Patterns' }),
    cp_estar: bool('Evening Star - Bearish', true, { group: 'Patterns' }),
    cp_f3m: bool('Falling Three Methods - Bearish', true, { group: 'Patterns' }),
    cp_fwindow: bool('Falling Window - Bearish', true, { group: 'Patterns' }),
    cp_gravestone: bool('Gravestone Doji - Bearish', true, { group: 'Patterns' }),
    cp_hammer: bool('Hammer - Bullish', true, { group: 'Patterns' }),
    cp_hangman: bool('Hanging Man - Bearish', true, { group: 'Patterns' }),
    cp_harbear: bool('Harami - Bearish', true, { group: 'Patterns' }),
    cp_harbull: bool('Harami - Bullish', true, { group: 'Patterns' }),
    cp_hcbear: bool('Harami Cross - Bearish', true, { group: 'Patterns' }),
    cp_hcbull: bool('Harami Cross - Bullish', true, { group: 'Patterns' }),
    cp_invhammer: bool('Inverted Hammer - Bullish', true, { group: 'Patterns' }),
    cp_kickbear: bool('Kicking - Bearish', true, { group: 'Patterns' }),
    cp_kickbull: bool('Kicking - Bullish', true, { group: 'Patterns' }),
    cp_lls: bool('Long Lower Shadow - Bullish', true, { group: 'Patterns' }),
    cp_lus: bool('Long Upper Shadow - Bearish', true, { group: 'Patterns' }),
    cp_marblack: bool('Marubozu Black - Bearish', true, { group: 'Patterns' }),
    cp_marwhite: bool('Marubozu White - Bullish', true, { group: 'Patterns' }),
    cp_mdstar: bool('Morning Doji Star - Bullish', true, { group: 'Patterns' }),
    cp_mstar: bool('Morning Star - Bullish', true, { group: 'Patterns' }),
    cp_onneck: bool('On Neck - Bearish', true, { group: 'Patterns' }),
    cp_piercing: bool('Piercing - Bullish', true, { group: 'Patterns' }),
    cp_r3m: bool('Rising Three Methods - Bullish', true, { group: 'Patterns' }),
    cp_rwindow: bool('Rising Window - Bullish', true, { group: 'Patterns' }),
    cp_sstar: bool('Shooting Star - Bearish', true, { group: 'Patterns' }),
    cp_stblack: bool('Spinning Top Black', true, { group: 'Patterns' }),
    cp_stwhite: bool('Spinning Top White', true, { group: 'Patterns' }),
    cp_3bc: bool('Three Black Crows - Bearish', true, { group: 'Patterns' }),
    cp_3ws: bool('Three White Soldiers - Bullish', true, { group: 'Patterns' }),
    cp_tsbear: bool('Tri-Star - Bearish', true, { group: 'Patterns' }),
    cp_tsbull: bool('Tri-Star - Bullish', true, { group: 'Patterns' }),
    cp_twbottom: bool('Tweezer Bottom - Bullish', true, { group: 'Patterns' }),
    cp_twtop: bool('Tweezer Top - Bearish', true, { group: 'Patterns' }),
    cp_utg: bool('Upside Tasuki Gap - Bullish', true, { group: 'Patterns' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_all.
  calcRaw(c) {
    calcAll(c);
  },
});
`;export{r as default};
