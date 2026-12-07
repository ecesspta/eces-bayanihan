'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
const src=fs.readFileSync('app.js','utf8'), extract=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const env={esc,db:()=>({batches:[],projects:[{id:'PR-test',title:'Synthetic project',status:'in_progress'}]}),holds:r=>r==='treasurer',me:()=>({role:'chair'}),standIn:()=> 'treasurer',ui:{},isLive:()=>true,t:()=> '2026-12-07',allActivities:()=>[],icon:()=>'',para:x=>`<p>${x}</p>`,notice:x=>`<p>${x}</p>`,btn:()=>'<button type="button">Add</button>',hidden:(n,v)=>`<input type="hidden" name="${n}" value="${v}">`,input:(n,l,v,t='text',a='')=>`<label>${l}<input name="${n}" value="${esc(v)}" type="${t}" ${a}></label>`,area:(n,l,v,a='')=>`<label>${l}<textarea name="${n}" ${a}>${v}</textarea></label>`,select:(n,l,o,v)=>`<label>${l}<select name="${n}">${o.map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${t}</option>`).join('')}</select></label>`,upload:()=>'<input name="attachment" type="file" required>',ck:(n,l,r)=>`<label><input name="${n}" type="checkbox" ${r?'required':''}>${l}</label>`,form:(a,s)=>`<form data-form="${a}">${s}<button type="submit">Post</button></form>`,lineSum:()=>0,totalLine:()=>''};vm.createContext(env);vm.runInContext(extract('  function financeForm(', '  function cleanScan('),env);const html=env.financeForm('finance','');
assert(html.includes('data-when="direction" data-values="out"'));
assert(html.includes('Source of funds shown to parents'));
const fields={direction:{value:'in'},paper:{value:'yes'},noPaperReason:{},project:{},overReason:{},attachment:{}};
const labels=[...html.matchAll(/data-finance-in="([^"]+)" data-finance-out="([^"]+)"/g)].map(m=>({dataset:{financeIn:m[1],financeOut:m[2]},textContent:''}));
const option={textContent:''};
let groups=[];
const form={matches:()=>true,elements:fields,querySelectorAll:()=>labels,querySelector:()=>option};
function group(when,values,names){const g={dataset:{when,values},hidden:false,closest:()=>form,querySelectorAll:()=>names.map(n=>fields[n])};for(const n of names)fields[n].closest=()=>g.hidden?g:null;return g;}
groups=[group('direction','out',['project','overReason']),group('paper','yes',['attachment']),group('paper','no',['noPaperReason'])];
const scope={matches:()=>false,querySelector:()=>form,querySelectorAll:()=>groups};
env.ECESLang={t:x=>x};vm.runInContext(extract('  function updateConditions(', '  function header('),env);
env.updateConditions(scope);assert(fields.project.disabled);assert(groups[0].hidden);assert(labels.some(x=>x.textContent==='Source of funds shown to parents'));
fields.paper.value='no';env.updateConditions(scope);assert(fields.attachment.disabled);assert(!fields.noPaperReason.disabled);assert.equal(option.textContent,'No supporting document available yet');
fields.direction.value='out';env.updateConditions(scope);assert(!fields.project.disabled);assert(!groups[0].hidden);assert(labels.some(x=>x.textContent==='Purpose shown to parents'));assert.equal(option.textContent,'There is no paper original');
console.log('PASS generated form and condition logic: income labels, hidden/disabled expense allocation, paperless cash collection, expense fields restored.');
})().catch(e=>{console.error(e);process.exitCode=1});
