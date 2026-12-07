'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const E=require('../workflows.js'),core=require('../backend/core.cjs');
const root=require('node:path').join(__dirname,'..');
let passed=0;function check(name,fn){try{fn();passed++}catch(e){throw Error(name+': '+e.message)}}
async function scenario(route,mode,safetyProtocol=2){
 const saved=new Map([['eces-live-token','b'.repeat(64)]]);let failure=false,release,delayed=false;
 const db=E.create(),env={ECES:E,crypto:crypto.webcrypto,EventTarget,Map,Set,Blob,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,navigator:{onLine:true},document:{querySelector:s=>({content:s.includes('eces-api')?'http://synthetic.local':s.includes('eces-mode')?'shared':''})},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},fetch:async(url,options={})=>{
 if(delayed&&url.endsWith('/state'))await new Promise(ok=>release=ok);
 if(failure){if(mode==='offline')throw new TypeError('Synthetic offline');if(mode==='server')return new Response('{}',{status:500});if(mode==='malformed')return new Response('bad-json',{status:200});}
 const signed=options.headers?.['x-eces-token'],id=signed?'chair':'';
 return new Response(JSON.stringify({safetyProtocol,me:id,db:core.visible(db,id?E.account(db,id):null)}),{status:200,headers:{'Content-Type':'application/json'}});
 }};
 vm.createContext(env);vm.runInContext(fs.readFileSync(root+'/store.js','utf8'),env);
 const S=env.ECESStore;await S.init();check('initial private session',()=>assert.equal(S.me,'chair'));
 if(!safetyProtocol){
  await assert.rejects(S.run('caseSubmit',{safety:true}),/temporarily unavailable/);passed++;
  await assert.rejects(S.run('caseReturn',{id:'synthetic'}),/temporarily unavailable/);passed++;
  check('old backend fails readiness check',()=>assert.equal(S.safetyReady,false));
 }
 delayed=true;const stale=S.refresh();delayed=false;failure=true;
 const result=await S[route]();failure=false;release();await stale;
 check(route+' '+mode+' reports remote failure',()=>assert.equal(result.remote,false));
 check(route+' '+mode+' clears actor after late response',()=>assert.equal(S.me,''));
 check(route+' '+mode+' clears cases',()=>assert.equal(S.db.cases.length,0));
 check(route+' '+mode+' clears token',()=>assert(!saved.has('eces-live-token')));
}
async function cacheTest(file,prefix,current){
 let activate,promise;const deleted=[];
 vm.runInNewContext(fs.readFileSync(root+'/'+file,'utf8'),{self:{addEventListener:(name,fn)=>{if(name==='activate')activate=fn},clients:{claim:async()=>{}}},caches:{keys:async()=>[current,prefix+'obsolete','eces-live-other','eces-demo-other','unrelated'],delete:async k=>deleted.push(k)}});
 activate({waitUntil:p=>promise=p});await promise;
 check(file+' owns only obsolete caches',()=>assert.deepEqual(deleted,[prefix+'obsolete',...(prefix==='eces-live-'?['eces-live-other']:['eces-demo-other'])]));
}
async function legacyInit(){
 const d=E.create();d.cases.push({id:'synthetic-legacy',kind:'concern',assigned:'chair',owner:'parent',body:'Fictional private report',status:'received',created:E.today(),notes:[{at:new Date().toISOString(),by:'head',text:'Returned as not a child-protection concern: synthetic'}]});
 let persisted;
 const handle={transaction(){const tx={objectStore:()=>({get(){const r={};queueMicrotask(()=>{r.result=d;r.onsuccess()});return r},put(x){persisted=structuredClone(x)}})};setTimeout(()=>tx.oncomplete(),0);return tx}};
 const env={ECES:E,crypto:crypto.webcrypto,EventTarget,Map,Set,Blob,URL,AbortController,setTimeout,clearTimeout,document:{querySelector:()=>null},localStorage:{getItem:()=>null,removeItem(){},setItem(){}},sessionStorage:{getItem:()=>null,removeItem(){},setItem(){}},indexedDB:{open(){const req={};queueMicrotask(()=>{req.result=handle;req.onsuccess()});return req}}};
 vm.createContext(env);vm.runInContext(fs.readFileSync(root+'/store.js','utf8'),env);await env.ECESStore.init();
 const c=env.ECESStore.db.cases.find(x=>x.id==='synthetic-legacy');
 check('legacy report protected before initial render',()=>assert(c.protection));
 check('legacy restriction persisted at initial load',()=>assert(persisted.cases.find(x=>x.id===c.id).protection));
 check('legacy original not visible to chair on initial load',()=>assert(!E.canSeeCase(E.account(d,'chair'),c)));
}
async function main(){
 await legacyInit();
 for(const route of ['logout','logoutAll'])for(const mode of ['offline','server','malformed'])await scenario(route,mode);
 await scenario('logout','offline',0);
 await cacheTest('sw.js','eces-live-',fs.readFileSync(root+'/sw.js','utf8').match(/const CACHE = '([^']+)'/)[1]);await cacheTest('demo/sw.js','eces-demo-','eces-demo-20261206-2');
 for(const file of ['demo/index.html','officers-demo/index.html']){
  const html=fs.readFileSync(root+'/'+file,'utf8');
  for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!/type=/.test(m[1]))new vm.Script(m[2]);
  check(file+' has protected reassessment',()=>assert(html.includes('original report remains restricted')));
  check(file+' has no unsafe return transition',()=>assert(!html.includes('delete c.protection;')));
 }
 const bundle=fs.readFileSync(root+'/supabase/functions/eces/index.ts','utf8');
 for(const [id,path]of [['../backend/core.cjs','backend/core.cjs'],['../dist/workflows.js','workflows.js']]){
  const key='__defs['+JSON.stringify(id)+'] = (module, exports, require) => {\n',start=bundle.indexOf(key)+key.length,end=bundle.indexOf('\n};\n__defs[',start);
  check('generated bundle matches '+path,()=>assert.equal(bundle.slice(start,end),fs.readFileSync(root+'/'+path,'utf8')));
 }
 console.log(JSON.stringify({passed}));
}
main().catch(e=>{console.error(e);process.exitCode=1});
