const headers=[['po','vendor','item','quantity','unit_price'],['receipt','po','quantity'],['invoice','vendor','po','quantity','unit_price']];
const sample=[[],[],[]];
[
['Cedar Row','Task chairs',50,110,50,50,125],
['Atlas Paper','Copy paper',80,32,60],
['Forma Studio','Desk lamps',24,65],
['Summit Freight','Pallets',40,42,0],
['Oakline','Standing desks',18,390],
['Linea Supply','Storage bins',100,14],
['Forma Studio','Desk lamps',24,65,24,24,65,'INV-803'],
['Westport','Filing cabinets',12,240,12,15],
['Meridian Tech','Monitors',25,270],
['Atlas Paper','Envelopes',70,18],
['Cedar Row','Footrests',32,35],
['Northstar','USB hubs',40,48,40,40,48,null,'Other Co'],
['Studio & Co','Fabric rolls',45,22],
['Oakline','Shelves',50,85],
['Keystone','Cable trays',75,23],
['Northstar','Keyboards',24,55],
['Vale Lighting','LED fixtures',20,74],
['Linea Supply','Clips',120,3.5]
].forEach(([v,item,q,p,r=q,b=q,c=p,id,w=v],i)=>{
let po='PO-'+(4201+i);
sample[0].push([po,v,item,q,p]);if(r)sample[1].push(['GR-'+(250+i),po,r]);
sample[2].push([id||'INV-'+(801+i),w,po,b,c])
});
const key=x=>x.trim().toUpperCase(), money=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
function csv(rows,safe=false){return rows.map(row=>row.map(v=>{let s=String(v);if(safe&&typeof v==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')}
function parse(src,i){
let rows=[],row=[],v='',quote=false,end=false;
src=src.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
for(let j=0;j<src.length;j++){
let c=src[j];
if(quote){if(c!='"')v+=c;else if(src[j+1]=='"'){v+=c;j++}else{quote=false;end=true}continue}
if(c===','||c==='\n'){row.push(v.trim());v='';end=false;if(c==='\n'){if(row.length>1||row[0])rows.push(row);row=[]}}
else if(c==='"'&&!v&&!end)quote=true;
else if(end||c==='"')throw Error('Invalid quotes near row '+(rows.length+1));
else v+=c
}
if(quote)throw Error('Unclosed CSV quote');
const head=rows.shift();if(!head||head.length!==headers[i].length||head.some((v,j)=>v.toLowerCase()!==headers[i][j]))throw Error('Expected columns: '+headers[i].join(', '));
if(rows.length>5000)throw Error('Maximum 5,000 rows per file');
if(i===2&&!rows.length)throw Error('No invoices found');
rows.forEach((r,n)=>{if(r.length!==headers[i].length||r.some(s=>!s||s.length>100||/[\x00-\x1f]/.test(s)))throw Error('Invalid or empty field on row '+(n+2))});return rows
}
function match(files){
 const orders=new Map(),received=new Map(),receipts=new Set(),groups=new Map(),claims=new Map(),totals=new Map();
 function num(s,price=false){
  if(!(price?/^\d{1,7}(\.\d{1,2})?$/:/^[1-9]\d{0,5}$/).test(s))throw Error('Invalid '+(price?'unit price':'quantity')+' “'+s+'”');
  return price?Math.round(Number(s)*100):Number(s)
 }
 for(let [po,v,item,q,p] of files[0]){
  let k=key(po);if(orders.has(k))throw Error('Repeated purchase order '+po);
  orders.set(k,{v,item,q:num(q),p:num(p,true)})
 }
 for(let [id,po,q] of files[1]){
  let k=key(po);if(receipts.has(key(id)))throw Error('Repeated receipt '+id);
  if(!orders.has(k))throw Error('Unknown receipt PO '+po);
  receipts.add(key(id));if(!received.has(k))received.set(k,[]);
  received.get(k).push({id,q:num(q)})
 }
 for(let [k,rs] of received)totals.set(k,rs.reduce((s,r)=>s+r.q,0))
 let total=0;
 const bills=files[2].map(([id,v,po,q,p],index)=>{
  const k=key(po),o=orders.get(k),pair=JSON.stringify([key(v),key(id)]);
  q=num(q);p=num(p,true);const amount=q*p;total+=amount;
  if(!Number.isSafeInteger(total)||total>2**52)throw Error('Batch value too large');
  if(!groups.has(pair))groups.set(pair,[]);
  groups.get(pair).push(index);
  const correct=o&&key(v)===key(o.v);
  if(correct){
   if(!claims.has(k))claims.set(k,new Map());
   const m=claims.get(k);m.set(pair,Math.max(m.get(pair)||0,q))
  }
  return {index,id,v,po,o,k,q,p,amount,correct,pair,rs:received.get(k)||[],r:totals.get(k)||0}
 });
 const qty=new Map();
 for(const [k,m] of claims)qty.set(k,[...m.values()].reduce((s,n)=>s+n,0));
 return bills.map(x=>{
  const {o,q,p,r,k,index,pair,correct}=x,billed=qty.get(k)||0,group=groups.get(pair);
  const flags=[],notes=[];
  function flag(a,b){flags.push(a);notes.push(b)}
  if(group.length>1)flag('Duplicate',group.length+' rows share this supplier and invoice number. Compare the copies before releasing payment.');
  if(!o)flag('Missing PO','No matching order. Request the original purchase order.');
  else{
   if(!correct)flag('Vendor mismatch','This order belongs to '+o.v+'. Confirm the supplier before processing.');
   if(!r)flag('Missing receipt','No delivery is recorded. Request confirmation from receiving.');
   if(p!==o.p)flag('Price variance','The invoice is '+money(Math.abs(p-o.p))+(p>o.p?' above':' below')+' the agreed unit price. Verify the rate with purchasing.');
   if(r>o.q)flag('Over-receipt','Receipts exceed the order by '+(r-o.q)+' units. Check delivery records.');
   if(correct&&billed>o.q)flag('Over order','This order has '+billed+' billed units, '+(billed-o.q)+' more than authorized.');
   if(correct&&r&&billed>r)flag('Short receipt','Only '+r+' of '+billed+' billed units are recorded as received. Check for a pending delivery.');
  }
  return {...x,flags,notes,billed,group}
 })
}
