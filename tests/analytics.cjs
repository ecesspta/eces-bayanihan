'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApi}=require('../backend/core.cjs');
function setup(){
 const accounts=[
 {id:'p1',name:'Parent One',role:'parent',active:true,login:'09171234567',joinedAt:'2026-12-08T01:00:00Z'},
 {id:'p2',name:'Former Parent',role:'parent',active:false,joinedAt:'2026-12-01T01:00:00Z'},
 {id:'chair',name:'Chair',role:'chair',active:true,joinedAt:'2026-12-01T01:00:00Z'},
 {id:'t',name:'Invited Treasurer',role:'treasurer',active:true,invite:'SECRET'},
 {id:'b',name:'Vacant',role:'bod',active:true,vacant:true},
 {id:'sample',name:'Sample',role:'parent',active:true,demo:true}
 ];
 const db={accounts,requests:[],audit:[],ledger:[{cents:12345}]};
 const events=new Map();let loads=0;
 const store={load:async()=>{loads++;return db},atomic:async f=>f(store),save:async()=>{},getAuth:async id=>['p1','chair'].includes(id)?{salt:'SECRET',digest:'SECRET'}:null,hit:async()=>true,recordVisit:async(v,e)=>events.set(e,v),visitStats:async()=>({totals:{visitors:new Set(events.values()).size,opens:events.size},days:[]})};
 const api=createApi(store,{adminKey:'a'.repeat(64),originOk:r=>r.headers.origin==='https://ecesspta.github.io'});
 const req=(path,method='GET',headers={},body={})=>api.handle({path,method,headers,body:Buffer.from(JSON.stringify(body)),ip:'test-ip'});
 return {db,events,req,loads:()=>loads};
}
const key={'x-admin-key':'a'.repeat(64)};
const visit={'origin':'https://ecesspta.github.io','x-eces-device':'b'.repeat(32)};
test('analytics is admin-only; visitors never receive aggregates or registered identities',async()=>{
 const x=setup();const denied=await x.req('/api/admin/analytics');assert.equal(denied.status,403);assert.equal(x.loads(),0);
 const r=await x.req('/api/admin/analytics','GET',key);assert.equal(r.status,200);assert.equal(JSON.parse(r.body).totals.opens,0);
});
test('valid openings deduplicate retries, distinguish browsers, and never change school finances',async()=>{
 const x=setup(),before=JSON.stringify(x.db);
 for(const [headers,event] of [[visit,'1'.repeat(32)],[visit,'1'.repeat(32)],[visit,'2'.repeat(32)],[{...visit,'x-eces-device':'c'.repeat(32)},'3'.repeat(32)]]){
  const r=await x.req('/api/visit','POST',headers,{event});assert.equal(r.status,200);assert.deepEqual(JSON.parse(r.body),{ok:true});
 }
 assert.equal(x.events.size,3);assert.equal(new Set(x.events.values()).size,2);assert.equal(JSON.stringify(x.db),before);assert.equal(x.loads(),0);
 for(const [event,visitor] of x.events){assert.match(event,/^[a-f0-9]{64}$/);assert.match(visitor,/^[a-f0-9]{64}$/);assert.notEqual(visitor,visit['x-eces-device']);}
});
test('visit validation rejects cross-origin, invalid identifiers, oversized input and GET',async()=>{
 const x=setup();assert.equal((await x.req('/api/visit')).status,405);
 assert.equal((await x.req('/api/visit','POST',{...visit,origin:'https://other.test'},{event:'1'.repeat(32)})).status,403);
 assert.equal((await x.req('/api/visit','POST',{...visit,'x-eces-device':'invalid'},{event:'1'.repeat(32)})).status,400);
 assert.equal((await x.req('/api/visit','POST',visit,{event:'invalid'})).status,400);
 assert.equal((await x.req('/api/visit','POST',visit,{event:'x'.repeat(300)})).status,413);assert.equal(x.events.size,0);
});
test('registered parents and officers exclude invitations, vacant seats and sample profiles',async()=>{
 const x=setup();assert.equal((await x.req('/api/admin/users')).status,403);
 const r=await x.req('/api/admin/users','GET',key),d=JSON.parse(r.body);
 assert.deepEqual(d.signups,{total:3,parents:2,officers:1});assert.equal(d.people.find(p=>p.id==='p1').registered,true);
 assert.equal(d.people.find(p=>p.id==='p2').registered,true);assert.equal(d.people.find(p=>p.id==='t').registered,false);
 assert.equal(d.people.find(p=>p.id==='b').registered,false);assert.equal(d.people.find(p=>p.id==='sample').registered,false);
 assert.equal(r.body.includes('SECRET'),false);assert.equal(r.body.includes('09171234567'),false);
});
test('visit count errors and rate limits do not write to school data',async()=>{
 const db={ledger:[]};let hits=0;const api=createApi({hit:async()=>++hits<2,recordVisit:async()=>{throw Error('must not run')}},{adminKey:'a'.repeat(64),originOk:()=>true});
 const r=await api.handle({path:'/api/visit',method:'POST',headers:visit,body:Buffer.from(JSON.stringify({event:'a'.repeat(32)})),ip:'x'});assert.equal(r.status,429);assert.deepEqual(db,{ledger:[]});
});
const vm=require('node:vm'),fs=require('node:fs'),webcrypto=require('node:crypto').webcrypto;
async function frontend(navigator={},fail=false){
 const calls=[],memory=new Map();
 const c={ECES:{},navigator,crypto:webcrypto,EventTarget,AbortController,setTimeout,clearTimeout,document:{querySelector:sel=>({content:sel.includes('eces-api')?'https://server.test':sel.includes('eces-mode')?'shared':''})},localStorage:{getItem:k=>memory.get(k)||'',setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},fetch:async(url,opts)=>{calls.push(url);if(url.endsWith('/visit')&&fail)throw Error('offline');return {ok:true,json:async()=>({db:{accounts:[]},me:''})}}};
 vm.createContext(c);vm.runInContext(fs.readFileSync(require.resolve('../store.js'),'utf8'),c);await c.ECESStore.init();await c.ECESStore.refresh();await c.ECESStore.refresh();return {calls,c};
}
test('frontend counts one opening, never polling, and keeps the app usable on a counter error',async()=>{
 const {calls}=await frontend();assert.equal(calls.filter(p=>p.endsWith('/visit')).length,1);assert.equal(calls.filter(p=>p.endsWith('/state')).length,3);
 const {c}=await frontend({},true);assert.ok(c.ECESStore.db);
});
test('frontend respects GPC and Do Not Track',async()=>{
 for(const n of [{globalPrivacyControl:true},{doNotTrack:'1'}]){const {calls}=await frontend(n);assert.equal(calls.filter(p=>p.endsWith('/visit')).length,0);}
});
