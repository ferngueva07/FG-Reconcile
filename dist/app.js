const get=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),tabs=[...document.querySelectorAll('.tabs button')],names=['Purchase orders','Receipts','Invoices'];
const paths={inbox:'M3 4h18v16H3zM3 13h5l2 3h4l2-3h5',history:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l4 2',help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3l-1 1v1M12 17h.1',down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',up:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',filter:'M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6zM14 15h4v4h-4z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',close:'M6 6l12 12M18 6L6 18',check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',alert:'M12 3L2 21h20ZM12 10v4m0 3h.1',cash:'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',sort:'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4'};
const icon=(name,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
let data=match(sample),filter=0,page=0,selected=0,sortKey='',direction=1,events=[],timer;
function say(s){get('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>get('toast').textContent='',2800)}
function download(name,rows,safe=false){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv(rows,safe)],{type:'text/csv;charset=utf-8'}));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
get('export').onclick=()=>{download('FG-Reconcile-report',[['invoice','vendor','po','billed_qty','billed_price','amount','ordered_qty','ordered_price','received_qty','batch_po_qty','result','details','reviewed_at','note','input_row','order_vendor','item','price_difference_usd'],...data.map(x=>[x.id,x.v,x.po,x.q,x.p/100,x.amount/100,x.o?.q??'',x.o?x.o.p/100:'',x.r,x.billed,x.flags.join(' | ')||'Matched',x.notes.join(' '),x.review||'',x.note||'',x.index+2,x.o?.v||'',x.o?.item||'',x.o?(x.p-x.o.p)*x.q/100:''])],true);say('Export prepared · '+data.length+' invoices')};
get('files').innerHTML=names.map((n,i)=>'<label>'+n+'<input type=file required accept=".csv,text/csv" id=f'+i+'></label><button type=button class=plain onclick="download(names['+i+'],[headers['+i+'],...sample['+i+']])">Download '+n.toLowerCase()+' CSV</button>').join('');
function loadBatch(batch,name){
 data=batch;events=[];sortKey='';get('source').textContent=name;get('upload').close();get('form').reset();get('err').textContent='';
 get('issue').innerHTML='<option value="">All issues</option>'+[...new Set(data.flatMap(x=>x.flags))].map(f=>'<option>'+f+'</option>').join('');
 filter=0;clearFilters();get('filters').hidden=true;closeDetail();get('filterBtn').classList.remove('on')
}
get('sampleBtn').onclick=()=>{if(confirm('Replace the current batch and review notes with sample data?'))loadBatch(match(sample),'Sample batch')};
get('form').onsubmit=async e=>{
 e.preventDefault();let files=names.map((n,i)=>get('f'+i).files[0]);try{
 let raw=await Promise.all(files.map(async(f,i)=>{try{if(f.size>2000000)throw Error('File exceeds 2 MB');return parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()),i)}catch(err){throw Error(names[i]+': '+err.message)}}));
 const batch=match(raw);if(!get('upload').open)return;
 loadBatch(batch,'Imported batch');say('Reconciled '+data.length+' invoices')
 }catch(err){get('err').textContent=err.message}
};
const flagged=x=>x.flags.length>0,sum=arr=>money(arr.reduce((s,x)=>s+x.amount,0));
function visible(){
 let query=get('search').value.trim().toLowerCase(),type=get('issue').value;
 let list=data.filter(x=>[true,flagged(x),!flagged(x),!!x.review][filter]&&(!type||x.flags.includes(type))&&[x.id,x.v,x.po,x.o?.item,...x.flags].join(' ').toLowerCase().includes(query));
 if(sortKey)list.sort((a,b)=>direction*(sortKey==='amount'?a.amount-b.amount:a.id.localeCompare(b.id,undefined,{numeric:true})));
 return list
}
function restart(){page=0;selected=-1;render()}
function clearFilters(){get('search').value='';get('issue').value='';restart()}
function choose(i){filter=i;clearFilters()}
tabs.forEach((b,i)=>b.onclick=()=>choose(i));
get('search').oninput=get('issue').onchange=restart;get('clear').onclick=clearFilters;
get('filterBtn').onclick=()=>{let f=get('filters');f.hidden=!f.hidden;get('filterBtn').classList.toggle('on',!f.hidden);if(f.hidden)clearFilters();else get('search').focus()};
get('work').onclick=()=>{sortKey='';choose(0)};
get('rules').onclick=()=>get('help').showModal();get('importBtn').onclick=()=>get('upload').showModal();
get('historyBtn').onclick=()=>{
 get('events').innerHTML=events.map(e=>'<button onclick="jump('+e.index+')">'+esc(data[e.index].id)+' / '+esc(data[e.index].po)+' · '+e.action+'<br><small>'+esc(e.time)+' · '+esc(e.note)+'</small></button>').join('')||'<p>No decisions yet. Add a note to an invoice and mark it reviewed.</p>';
 get('log').showModal()
};
get('prev').onclick=()=>{page--;selected=-1;render()};get('next').onclick=()=>{page++;selected=-1;render()};
function sortBy(k){direction=sortKey===k?-direction:k==='amount'?-1:1;sortKey=k;restart()}
get('sort').onclick=()=>sortBy('amount');get('sortName').onclick=()=>sortBy('id');
function render(){
 const bad=data.filter(flagged),list=visible(),n=data.length,done=data.filter(x=>x.review).length,pct=Math.round((n-bad.length)*100/n);
 page=Math.min(page,Math.max(0,Math.ceil(list.length/8)-1));
 let start=page*8,part=list.slice(start,start+8);
 get('metrics').innerHTML=[['Match rate',n+' invoices','',0],['Matched',n-bad.length,'check',2],['Flagged',bad.length,'alert',1],['Flagged value',sum(bad),'cash',1]].map(([name,val,c,i])=>'<button class=stat onclick="choose('+i+')" title="'+(c==='cash'?'Full invoice values including duplicates, not savings':'Show '+(c?name.toLowerCase():'all')+' invoices')+'">'+(!c?'<div class=ring style="background:conic-gradient(#2957df '+pct+'%,#e7edf7 0)"><b>'+pct+'%</b></div>':'')+'<div><span>'+(c?icon(c):'')+name+'</span><strong>'+val+'</strong></div></button>').join('');
 tabs.forEach((b,i)=>{b.innerHTML=['All','Flagged','Matched','Reviewed'][i]+' <small>'+[n,bad.length,n-bad.length,done][i]+'</small>';b.className=i===filter?'on':'';b.setAttribute('aria-pressed',i===filter)});
 for(let [id,k,label] of [['sort','amount','Amount'],['sortName','id','Invoice']])get(id).innerHTML=label+(sortKey===k?(direction>0?' ↑':' ↓'):icon('sort',13));
 if(!part.some(x=>x.index===selected))selected=part[0]?.index??-1;
 get('rows').innerHTML=part.map(x=>'<tr class="'+(selected===x.index?'active':'')+'" onclick="pick('+x.index+')"><td><button class=plain>'+esc(x.id)+'</button><small>'+esc(x.po)+'</small></td><td>'+esc(x.v)+'</td><td><b>'+money(x.amount)+'</b></td><td><span class="tag '+(flagged(x)?'':'ok')+'">'+icon(flagged(x)?'alert':'check',14)+(x.flags[0]||'Matched')+(x.flags.length>1?' +'+(x.flags.length-1):'')+'</span>'+(x.review?'<small>✓ Reviewed</small>':'')+'</td></tr>').join('')||'<tr><td colspan=4>No matching invoices. <button class=plain onclick="choose(0)">Show all</button></td></tr>';
 get('count').textContent=(list.length?start+1:0)+'–'+(start+part.length)+' of '+list.length+' invoices';
 get('prev').disabled=!page;get('next').disabled=start+8>=list.length;
 detail(list)
}
function jump(i){
 get('log').close();let list=visible();
 if(!list.some(x=>x.index===i)){filter=0;get('search').value='';get('issue').value='';list=visible()}
 page=Math.floor(list.findIndex(x=>x.index===i)/8);pick(i)
}
function pick(i){selected=i;render();get('detail').classList.add('open');get('detail').scrollTop=0}
function closeDetail(){get('detail').classList.remove('open')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))closeDetail()});
function line(a,b,c,d){return '<div class=line><span>'+a+'</span><span>'+b+'</span><span>'+c+'</span><span>'+d+'</span></div>'}
function nextCopy(x){return data[x.group[(x.group.indexOf(x.index)+1)%x.group.length]]}
function detail(list){
 let x=data[selected],d=get('detail');if(!x){closeDetail();d.innerHTML='<p>Change the filters to view an invoice.</p>';return}
 let idx=list.indexOf(x),o=x.o,diff=o?(x.p-o.p)*x.q:0;
 d.innerHTML='<div class=spread><div class=flex><button aria-label="Back to invoices" class="mobile square" onclick="closeDetail()">'+icon('left')+'</button><h2>'+esc(x.id)+'</h2></div><div class=flex><small>'+(idx+1)+' / '+list.length+'</small>'+[-1,1].map(a=>'<button class=square aria-label="'+(a===1?'Next':'Previous')+' invoice" '+(list[idx+a]?'onclick="jump('+list[idx+a].index+')"':'disabled')+'>'+icon(a===1?'right':'left')+'</button>').join('')+'</div></div>'+
 '<div class=invoice><p>'+esc(x.v)+' · '+esc(x.po)+'</p><div class=value><div class=total>'+money(x.amount)+'</div><span class="tag '+(flagged(x)?'':'ok')+'">'+(flagged(x)?'Flagged':'Matched')+'</span></div><p>'+esc(o?.item||'Order unavailable')+'</p>'+
 '<div class=matrix>'+line('Document','Units','Unit price','Total')+line('Order',o?.q??'—',o?money(o.p):'—',o?money(o.q*o.p):'—')+line('Received',x.r,'—','—')+line('<b>Invoice</b>',x.q,diff?'<b class=warn>'+money(x.p)+'</b>':money(x.p),money(x.amount))+'</div>'+
 (o?'<div class=meter><span>Delivery progress</span><b>'+x.r+' / '+o.q+' units</b></div><div class=track><i style="width:'+Math.min(100,100*x.r/o.q)+'%"></i></div>':'')+
 '<details><summary>Order activity · '+x.rs.length+' '+(x.rs.length===1?'receipt':'receipts')+'</summary><p>Batch billed units: '+x.billed+' · Invoice file row '+(x.index+2)+'</p>'+x.rs.map(r=>'<p>'+esc(r.id)+' · '+r.q+' units</p>').join('')+'</details>'+
 (x.flags.map((f,i)=>'<div class=note><div class=spread><b>'+f+'</b>'+(f==='Price variance'?'<b>'+(diff>0?'+':'')+money(diff)+'</b>':'')+'</div>'+esc(x.notes[i])+(f==='Duplicate'?'<div class=copy>Next copy · '+esc(nextCopy(x).po)+' · '+money(nextCopy(x).amount)+' · Row '+(nextCopy(x).index+2)+'</div><button onclick="jump('+nextCopy(x).index+')">View next copy</button>':'')+'</div>').join('')||'<div class="note ok">Supplier, price and quantities pass all checks.</div>')+
 '<div class=review><div class=spread><h3>Review note</h3><small>'+(x.review?'✓ Reviewed':'')+'</small></div><textarea rows=2 id=note aria-label="Review note" placeholder="Record your decision or next step…" '+(x.review?'readonly':'')+'></textarea><div class=flex><button class=primary id=review>'+(x.review?'Reopen review':icon('check')+' Mark reviewed')+'</button><button id=skip>Next open</button></div></div></div>';
 get('note').value=x.note||'';get('note').oninput=e=>x.note=e.target.value;
 get('skip').onclick=()=>{let n=list.slice(idx+1).concat(list.slice(0,idx)).find(t=>!t.review);if(n)jump(n.index);else say('No other open invoices in this view')};
 get('review').onclick=()=>{
  if(!x.review&&!x.note?.trim()){say('Enter a review note first');get('note').focus();return}
  x.review=x.review?'':new Date().toISOString();const action=x.review?'Reviewed':'Reopened';
  events.unshift({index:x.index,action,time:new Date().toLocaleString(),note:x.note});say(x.id+' · '+action);render()
 }
}
loadBatch(data,'Sample batch');
