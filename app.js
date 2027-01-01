'use strict';
const F=Fieldglass,$=id=>document.getElementById(id), num=x=>Number.isFinite(x)?Intl.NumberFormat('en',{maximumFractionDigits:1}).format(x):'—';
const safe=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data,name,prof,pending=null,history=[],page=0,query='';
const sample={cols:['order_id','region','channel','revenue','units','status','order_date'],rows:[]};
for(let i=0;i<120;i++){
 let region=['North','West','East','South'][i%4],channel=['Online','Retail','Partner'][i%3];
 let row=['ORD-'+String(1001+i),i%11===0?'':i%7===0?' '+region+' ':region,channel,i%17===0?'':String((36+(i*97)%450)+'.'+(i%10)*10),String(i%12+1),i%9===0?'':i%5===0?'Pending':'Completed', '2026-11-'+String(i%28+1).padStart(2,'0')];
 sample.rows.push(row);if(i%29===0)sample.rows.push([...row]);
}
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error)}
function load(d,n){data=d;name=n;prof=F.profile(data);pending=null;history=[];page=0;query='';$('search').value='';status('');refresh()}
function download(contents,file,mime){const url=URL.createObjectURL(new Blob([contents],{type:mime}));let a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function view(id){document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==id);document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.view===id);if(b.dataset.view===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});window.scrollTo(0,0)}
function bar(label,n,den,suffix){let p=den?100*n/den:0;return '<div class="bar-row"><span class="field" title="'+safe(label)+'">'+safe(label)+'</span><div class="track"><div class="fill" style="width:'+p+'%"></div></div><span class="pct">'+safe(suffix??(num(p)+'%'))+'</span></div>'}
function metric(title,value,hint,cl=''){return '<article class="metric"><div class="name">'+safe(title)+'</div><div class="n '+cl+'">'+safe(value)+'</div><div class="hint">'+safe(hint)+'</div></article>'}
function signal(symbol,title,detail){return '<div class="signal"><div class="symbol">'+safe(symbol)+'</div><div><strong>'+safe(title)+'</strong><p>'+safe(detail)+'</p></div></div>'}
function mini(title,value){return '<div class="mini"><small>'+safe(title)+'</small><b>'+safe(value)+'</b></div>'}
function renderOverview(){
 $('metrics').innerHTML=metric('Total rows',num(prof.rows),'Records in current dataset')+metric('Completeness',num(prof.completeness)+'%','Non-empty cells','green')+metric('Missing cells',num(prof.missing),'Whitespace counts as empty','amber-text')+metric('Duplicate rows',num(prof.duplicate),'Exact repeated records','amber-text');
 $('coverage').innerHTML=prof.columns.map(c=>bar(c.name,c.filled,prof.rows,prof.rows?null:'—')).join('');
 let worst=[...prof.columns].sort((a,b)=>b.missing-a.missing)[0];$('insights').innerHTML=signal('!',prof.missing?'Missing values detected':'No missing values',prof.missing?worst.name+' contains '+worst.missing+' missing cells; inspect before filling.':'All fields contain non-empty values.')+signal('≡',prof.duplicate?'Duplicate records':'No duplicate records',prof.duplicate?prof.duplicate+' repeated rows can be removed if genuinely redundant.':'No exact identical rows were found.')+signal('◈','Detected schema',prof.columns.filter(c=>c.type==='number').length+' numeric fields · '+prof.columns.filter(c=>c.type==='date').length+' ISO date fields.');
 $('inventory').innerHTML='<div class="table-wrap"><table><thead><tr><th>Column</th><th>Detected type</th><th>Distinct</th><th>Missing</th><th>Filled</th></tr></thead><tbody>'+prof.columns.map(c=>'<tr><td>'+safe(c.name)+'</td><td><span class="type">'+c.type+'</span></td><td>'+c.unique+'</td><td>'+c.missing+'</td><td>'+num(prof.rows?100*c.filled/prof.rows:0)+'%</td></tr>').join('')+'</tbody></table></div>';
}
function renderColumn(){let c=prof.columns[$('columnSelect').selectedIndex]||prof.columns[0];if(!c)return;
 let stats=c.stats?mini('Minimum',num(c.stats.min))+mini('Maximum',num(c.stats.max))+mini('Mean',num(c.stats.mean))+mini('Median',num(c.stats.median)):mini('Inferred type',c.type)+mini('Non-empty',num(c.filled))+mini('Distinct values',num(c.unique))+mini('Missing cells',num(c.missing));
 $('columnDetails').innerHTML='<article class="card"><span class="eyebrow">COLUMN SUMMARY</span><h3>'+safe(c.name)+'</h3><div class="mini-stats">'+stats+'</div><p class="muted">'+(c.stats?'Numeric statistics exclude empty cells.':'Type inferred from every non-empty value.')+'</p></article><article class="card"><span class="eyebrow">DISTRIBUTION</span><h3>Most frequent values</h3><div style="margin-top:18px">'+(c.top.map(([v,n])=>bar(v,n,c.filled,String(n))).join('')||'<p class="muted">No non-empty values.</p>')+'</div><p class="muted">Top 7 values by occurrence, out of '+c.filled+' filled cells.</p></article>';
}
function renderTable(){let indices=[];for(let i=0;i<data.rows.length;i++)if(!query||data.rows[i].some(v=>v.toLowerCase().includes(query)))indices.push(i);
 const limit=15,max=Math.max(0,Math.ceil(indices.length/limit)-1);page=Math.max(0,Math.min(page,max));const part=indices.slice(page*limit,(page+1)*limit);
 $('dataGrid').innerHTML='<table><thead><tr><th>Row</th>'+data.cols.map(v=>'<th>'+safe(v)+'</th>').join('')+'</tr></thead><tbody>'+part.map(i=>'<tr><td>'+String(i+1)+'</td>'+data.rows[i].map(v=>'<td>'+(!F.empty(v)?safe(v.slice(0,180)):'<span class="missing">empty</span>')+'</td>').join('')+'</tr>').join('')+(part.length?'':'<tr><td colspan="'+(data.cols.length+1)+'">No matching rows.</td></tr>')+'</tbody></table>';
 $('pageInfo').textContent=indices.length?'Rows '+(page*limit+1)+'–'+Math.min((page+1)*limit,indices.length)+' of '+indices.length:'0 rows';$('prev').disabled=page===0;$('next').disabled=page===max;
}
function updateHistory(){$('history').innerHTML=history.length?'<div class="history-line">✓ '+history.length+' reversible change'+(history.length===1?'':'s')+' saved in this session.</div>':'';$('undo').disabled=!history.length}
function resetPreview(){pending=null;$('apply').disabled=true;$('previewDetails').className='empty-state';$('previewDetails').textContent='Select operations and preview to see their impact.'}
function refresh(){prof=F.profile(data);$('filename').textContent=name;$('filemeta').textContent=num(data.rows.length)+' rows · '+data.cols.length+' columns · Local session';
 for(let id of ['columnSelect','target']){const s=$(id),old=s.value;s.innerHTML=data.cols.map(v=>'<option value="'+safe(v)+'">'+safe(v)+'</option>').join('');if(data.cols.includes(old))s.value=old}
 renderOverview();renderColumn();renderTable();updateHistory();resetPreview()
}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>view(b.dataset.view)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>view(b.dataset.go)));
$('sample').onclick=()=>{load(structuredClone(sample),'retail-orders.csv');status('Loaded synthetic retail demo data.');view('overview')};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>20*1024*1024)throw Error('Maximum file size is 20 MB.');const parsed=F.parse(await file.text());load(parsed,file.name);status('Imported '+parsed.rows.length+' rows successfully.');view('overview')}catch(err){status(err.message,true)}finally{e.target.value=''}};
$('columnSelect').onchange=renderColumn;
$('search').oninput=e=>{query=e.target.value.toLowerCase();page=0;renderTable()};$('prev').onclick=()=>{page--;renderTable()};$('next').onclick=()=>{page++;renderTable()};
['trim','fill','normalize','dropMissing','dedupe','fillValue','target'].forEach(id=>$(id).addEventListener('input',resetPreview));
$('preview').onclick=()=>{let opts={column:$('target').value,value:$('fillValue').value};for(let id of ['trim','fill','normalize','dropMissing','dedupe'])opts[id]=$(id).checked;
 pending=F.transform(data,opts);const p=F.profile(pending.data);
 $('previewDetails').className='';$('previewDetails').innerHTML='<div class="mini-stats">'+mini('Edited cells',num(pending.edited))+mini('Removed rows',num(pending.removed))+mini('Missing before → after',prof.missing+' → '+p.missing)+mini('Duplicates before → after',prof.duplicate+' → '+p.duplicate)+'</div><p class="muted">Remaining rows: '+p.rows+' · Completeness: '+num(p.completeness)+'%</p>';
 $('apply').disabled=!(pending.edited||pending.removed)
};
$('apply').onclick=()=>{if(!pending)return;history.push(data);if(history.length>10)history.shift();data=pending.data;page=0;refresh();status('Changes applied. Undo is available.');};
$('undo').onclick=()=>{if(!history.length)return;data=history.pop();page=0;refresh();status('Previous dataset restored.')};
$('download').onclick=()=>{download(F.csv(data),name.replace(/\.[^.]+$/,'')+'-export.csv','text/csv');status('CSV exported with spreadsheet formula protection.')};
$('report').onclick=()=>{download(JSON.stringify({file:name,generatedAt:new Date().toISOString(),...prof},null,2),name.replace(/\.[^.]+$/,'')+'-profile.json','application/json');status('Quality profile report exported.')};
load(structuredClone(sample),'retail-orders.csv');
