/* Fieldglass data engine — UMD exports for browser and Node tests. */
(function(g,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else g.Fieldglass=api})(globalThis,function(){
'use strict';
const LIMIT=50000;
function delimiter(text){
 const scores=[',',';','\t'].map(d=>{let n=0,q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"')i++;else q=!q;}else if(!q&&c===d)n++;else if(!q&&(c==='\r'||c==='\n'))break;}return [d,n]});
 return scores.sort((a,b)=>b[1]-a[1])[0][0];
}
function parse(text,d=delimiter(text)){
 text=text.replace(/^\uFEFF/,'');let rows=[],row=[],s='',q=false,closed=false;
 const push=()=>{row.push(s);s='';closed=false;};
 const end=()=>{push();rows.push(row);row=[];if(rows.length>LIMIT+1)throw Error('Maximum 50,000 data rows.');};
 for(let i=0;i<text.length;i++){let c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){s+='"';i++;}else{q=false;closed=true;}}else s+=c;}
 else if(c===d)push();else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;end();}else if(c==='"'&&!s&&!closed)q=true;else if(closed||c==='"')throw Error('Malformed quoted field near character '+(i+1));else s+=c;}
 if(q)throw Error('Unclosed quoted CSV field.');if(s||row.length||closed)end();
 if(!rows.length)throw Error('The file is empty.');let cols=rows.shift();
 if(rows.length*cols.length>1000000)throw Error('Maximum 1,000,000 data cells.');
 if(cols.length>200)throw Error('Maximum 200 columns.');
 if(!cols.length||cols.some((x,i)=>!x.trim()||cols.indexOf(x)!==i))throw Error('Headers must be non-empty and unique.');
 for(let i=0;i<rows.length;i++){if(rows[i].length!==cols.length)throw Error('Row '+(i+2)+' has '+rows[i].length+' fields; expected '+cols.length+'.');}
 return {cols,rows};
}
const empty=v=>String(v).trim()==='';
const number=v=>/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(v.trim())&&Number.isFinite(Number(v));
function isDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;let d=new Date(v+'T00:00:00Z');return !isNaN(+d)&&d.toISOString().slice(0,10)===v;}
function profile(data){
 const total=data.rows.length, seen=new Set();let duplicate=0,missing=0;
 data.rows.forEach(r=>{const k=JSON.stringify(r);if(seen.has(k))duplicate++;seen.add(k)});
 const columns=data.cols.map((name,i)=>{const vals=data.rows.map(r=>r[i]).filter(v=>!empty(v)),miss=total-vals.length;missing+=miss;
 const freq=new Map();vals.forEach(v=>freq.set(v,(freq.get(v)||0)+1));const n=vals.length;
 const numeric=n&&vals.every(number);const dates=n&&vals.every(isDate);
 const type=n===0?'empty':numeric?'number':dates?'date':vals.every(v=>/^(true|false)$/i.test(v))?'boolean':'text';
 let stats=null;if(numeric){const a=vals.map(Number).sort((a,b)=>a-b);stats={min:a[0],max:a.at(-1),mean:a.reduce((s,x)=>s+x/n,0),median:n%2?a[(n-1)/2]:(a[n/2-1]/2+a[n/2]/2)}}
 return {name,index:i,type,filled:n,missing:miss,unique:freq.size,top:[...freq].sort((a,b)=>b[1]-a[1]).slice(0,7),stats};
 });
 const cells=total*data.cols.length;return {rows:total,columns,missing,duplicate,completeness:cells?100*(cells-missing)/cells:100};
}
function transform(data,opts={}){
 const cols=[...data.cols]; const rows=[];let edited=0,removed=0; const seen=new Set();
 const name=opts.column,idx=cols.indexOf(name);
 for(const source of data.rows){let row=source.map((v,i)=>{
 let w=opts.trim?v.trim():v;
 if(opts.fill&&i===idx&&empty(w))w=String(opts.value??'');
 if(opts.normalize&&i===idx&&!empty(w))w=w.toLowerCase();
 if(w!==v)edited++;
 return w;});
 if(opts.dropMissing&&row.some(empty)){removed++;continue}
 const k=JSON.stringify(row);if(opts.dedupe&&seen.has(k)){removed++;continue}seen.add(k);rows.push(row);
 }
 return {data:{cols,rows},edited,removed};
}
function csv(data,safe=true){
 const val=v=>{v=String(v);if(safe&&/^\s*[=+@-]/.test(v)&&!number(v))v="'"+v;
 return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 return [data.cols,...data.rows].map(r=>r.map(val).join(',')).join('\r\n')+'\r\n';
}
return {delimiter,parse,profile,transform,csv,empty,number,isDate,LIMIT};
});
