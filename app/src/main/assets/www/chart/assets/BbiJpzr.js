const e=`indicator('Price Target', overlay = true)

// Analysts' price targets for the market. No analyst covers these markets, so the three lines stay empty.
line(na, 'Max', #089981, legend = false)
line(na, 'Avg', #787b86, legend = false)
line(na, 'Min', #f23645, legend = false)
`;export{e as default};
