const t=`indicator('Pivot Points High Low', overlay = true)

leftH = input(10, 'Pivot High', max = 5000, group = 'Length left / right', inline = 'ph')
rightH = input(10, '/', max = 5000, group = 'Length left / right', inline = 'ph')
leftL = input(10, 'Pivot Low', max = 5000, group = 'Length left / right', inline = 'pl')
rightL = input(10, '/', max = 5000, group = 'Length left / right', inline = 'pl')
textH = input(#363a45, 'Pivot High', group = 'Text color / label color', inline = 'ch')
labelH = input(#ffffff, '', group = 'Text color / label color', inline = 'ch')
textL = input(#363a45, 'Pivot Low', group = 'Text color / label color', inline = 'cl')
labelL = input(#ffffff, '', group = 'Text color / label color', inline = 'cl')

// A swing is known only once enough candles after it are in: write its price where it was.
top = pivotHigh(high, leftH, rightH)
if not na(top)
    label(price(top), top, labelH, 'above', x = index - rightH, textColor = textH)
bottom = pivotLow(low, leftL, rightL)
if not na(bottom)
    label(price(bottom), bottom, labelL, 'below', x = index - rightL, textColor = textL)
`;export{t as default};
