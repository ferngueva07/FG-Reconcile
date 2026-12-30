const assert = require('node:assert/strict');
const fs = require('node:fs');
eval(fs.readFileSync('dist/engine.js', 'utf8') + `
  const files = ['Purchase-Orders.csv', 'Receipts.csv', 'Invoices.csv'];
  const data = files.map((name, i) => parse(fs.readFileSync('datasets/' + name, 'utf8'), i));
  const result = match(data);
  const flagged = result.filter(x => x.flags.length);
  assert.deepEqual(data.map(rows => rows.length), [26, 27, 30]);
  assert.equal(result.length, 30);
  assert.equal(flagged.length, 10);
  assert.equal(flagged.reduce((total, x) => total + x.amount, 0), 1403500);
  assert.equal(flagged.filter(x => x.flags.includes('Duplicate')).length, 2);
  console.log('Packaged CSV batch: 30 invoices, 20 matched, 10 flagged, $14,035 flagged value');
`);
