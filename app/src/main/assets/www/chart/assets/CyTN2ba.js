const e=`indicator('Elder Force Index')

length = input(13, 'Length')

// How far the close moved, times the volume
force = change(close) * volume

line(ema(force, length), 'Elder Force Index', #f23645)
level(0, 'Zero', #787b86)
`;export{e as default};
