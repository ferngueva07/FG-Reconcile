"""Compare the browser engine with SQLite on the example and randomized batches."""
import sqlite3,subprocess,json,random
rng=random.Random(42)
cases=[]
for iteration in range(100):
 orders=[];receipts=[];invoices=[]
 for k in range(12):
  po='po'+str(k);supplier='Supplier '+str(k%3);price=rng.randrange(0,9999)/100
  q=rng.randrange(1,20)
  orders.append([po,supplier,'a',q,price])
  for z in range(rng.randrange(4)):
   receipts.append([str(len(receipts)),po,rng.randint(1,9)])
  for z in range(rng.randrange(1,4)):
   invoices.append([str(rng.randrange(18)),supplier if rng.random()<.9 else 'other',po if rng.random()<.95 else 'missing',rng.randrange(1,11),price if rng.random()<.88 else round(price+1,2)])
 rng.shuffle(invoices)
 cases.append([orders,receipts,invoices])
js=open('dist/engine.js').read()+"""
const input=JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify([headers,sample,[sample,...input].map(batch=>match(batch.map((rows,i)=>parse(csv([headers[i],...rows]),i))).map(x=>x.flags.length?'Flagged':'Matched'))]))
"""
headers,sample,expected=json.loads(subprocess.check_output(['node','-e',js],input=json.dumps(cases).encode()))
sql=open('dist/audit.sql').read()
for tables,result in zip([sample]+cases,expected):
 db=sqlite3.connect(':memory:')
 for name,h,rows in zip(['orders','receipts','invoices'],headers,tables):
  db.execute('CREATE TABLE '+name+' ('+','.join(h)+')')
  db.executemany('INSERT INTO '+name+' VALUES ('+','.join('?'*len(h))+')',rows)
 assert [x[-1] for x in db.execute(sql)]==result
 db.close()
print(sum(map(len,expected)),'invoice statuses checked against SQL')
