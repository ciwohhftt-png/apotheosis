const T=["TOTAL","TOTAL2","TOTAL3","BTC.D","USDT.D","OTHERS.D"];function s(n){if(!n.startsWith("PRAVEX:"))return null;const t=n.slice(7);return T.includes(t)?t:null}export{T as I,s as i};
