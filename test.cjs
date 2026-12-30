const assert=require('node:assert/strict'),fs=require('fs');
eval(fs.readFileSync('dist/engine.js','utf8')+`
const f=sample.map((rows,i)=>parse(csv([headers[i],...rows]),i));
let b=match(f);
assert.equal(b.length,18);assert.equal(b.filter(x=>x.flags.length).length,7);
assert.equal(b[0].amount,625000);assert.deepEqual(b[0].flags,['Price variance']);
assert.deepEqual(b[1].flags,['Short receipt']);assert.deepEqual(b[3].flags,['Missing receipt']);assert.deepEqual(b[6].flags,['Duplicate']);assert.deepEqual(b[11].flags,['Vendor mismatch']);
let orders=[['A','Co','Thing',10,1.23]],receipts=[['a','A',3],['b','A',7]],bills=[['1','Co','A',6,1.23],['2','Co','A',4,1.23],['3','Co','A',1,1.23]];
assert.equal(match([orders,receipts,bills.slice(0,2)])[1].flags.length,0);let r=match([orders,receipts,bills]);assert.equal(r[1].flags.length,2);assert.equal(r[2].flags.length,2);assert.equal(r[0].amount,738);
assert.throws(()=>match([orders,receipts.concat(receipts),bills]));
assert.throws(()=>parse('bad',0));assert.throws(()=>match([orders,[],[['1','Co','A',-1,2]]]));
assert.equal(match([[],[],bills])[0].flags[0],'Missing PO');
assert.equal(parse(csv([headers[0],['x','A, "B"','chair',3,1.2]]),0)[0][1],'A, "B"');
assert.deepEqual(b[2].flags,['Duplicate']);
assert.equal(b.filter(x=>x.flags.length).reduce((s,x)=>s+x.amount,0),1913000);
const dupe=[[' a ',' co ','a',6,1.23],['A','Co','A',5,1.23],['B','Co','A',4,1.23]];
const review=match([orders,receipts,dupe]);
assert.deepEqual(review.map(x=>x.flags),[['Duplicate'],['Duplicate'],[]]);
assert.equal(review[0].billed,10);
for(const rows of [dupe,bills])assert.deepEqual(match([orders,receipts,rows]).map(x=>x.flags),match([orders,receipts,[...rows].reverse()]).reverse().map(x=>x.flags));
assert.deepEqual(match([orders,[['1','A',11]],bills.slice(0,1)])[0].flags,['Over-receipt']);
assert.throws(()=>match([orders,[],[['1','Co','A',1,'1.123']]]));
assert.throws(()=>match([orders.concat(orders),[],bills]));
assert.throws(()=>parse('"oops',0));
assert.throws(()=>parse('po|vendor|item|quantity|unit_price',0));
assert.ok(csv([['=SUM(A1)']],true).includes("'=SUM"));
console.log('Passed',b.filter(x=>x.flags.length).reduce((s,x)=>s+x.amount,0)/100);
`)
