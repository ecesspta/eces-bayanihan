'use strict';
const assert=require('node:assert/strict'),E=require('../workflows.js'),core=require('../backend/core.cjs'),{sqliteStore}=require('../backend/sqlite-store.cjs');
(async()=>{
 const store=sqliteStore(),api=core.createApi(store);await api.seedSample();const token='c'.repeat(64);await store.putSession(core.tokenHash(token),'chair',Date.now()+3600000);let n=0;
 async function act(action,payload,requestId='test-'+ ++n){const r=await api.handle({method:'POST',path:'/api/action',ip:'synthetic-'+n,headers:{'content-type':'application/json','x-eces-token':token,'x-eces-device':'d'.repeat(32)},body:Buffer.from(JSON.stringify({action,payload,requestId}))});return {status:r.status,...JSON.parse(r.body)}}
 assert.equal((await act('cover',{enabled:true,role:'treasurer',until:E.today(),reason:'Synthetic officer absence'})).status,200);
 const payload={direction:'out',date:E.today(),purpose:'Synthetic stationery',receipt:'SYN-001',items:[{description:'Synthetic paper',amount:'100'}],verifiedItems:true,publicSafe:true,noPaper:true,noPaperReason:'Synthetic paperless expense'};
 const initial=E.fundBalance(await store.load());
 let r=await act('financeSubmit',payload,'post-one');assert.equal(r.status,200);let d=await store.load();const b=d.batches.find(x=>x.receipt==='SYN-001');assert.equal(b.status,'posted');assert.equal(b.reviewedBy,'chair');assert.equal(E.fundBalance(d),initial-10000);assert(d.audit.some(x=>x.ref===b.id&&x.who==='chair'&&x.cover==='treasurer'));
 const count=d.ledger.length;assert.equal((await act('financeSubmit',payload,'post-one')).status,200);assert.equal((await store.load()).ledger.length,count);
 assert.equal((await act('financeSubmit',payload)).status,200); const afterSecond=E.fundBalance(await store.load()); assert.equal(afterSecond,initial-20000);
 assert.equal((await act('financeSubmit',{...payload,receipt:'SYN-002',publicSafe:false})).status,400);assert.equal((await store.load()).ledger.length,count+1);
 assert.equal((await act('financeSubmit',{...payload,receipt:'SYN-003',items:[{description:'Too much',amount:'999999999'}]})).status,400);
 r=await act('financeSubmit',{...payload,direction:'in',receipt:'SYN-IN'});assert.equal(r.status,200);assert.equal(E.fundBalance(await store.load()),initial-10000);
 d=E.create();let x=E.transition(d,'treasurer','financeSubmit',{...payload,receipt:'REGULAR'},'regular');assert.equal(x.db.batches[0].status,'pending');
 x=E.transition(d,'chair','cover',{enabled:true,role:'collector',until:E.today(),reason:'Synthetic absence'},'cover-collector');x=E.transition(x.db,'chair','financeSubmit',{...payload,direction:'in',receipt:'COLLECTION',noPaper:false,file:{key:'test-file',name:'synthetic.png',type:'image/png',size:100}},'collection');assert.equal(x.db.batches[0].status,'for_treasurer');
 assert.throws(()=>E.transition(d,'parent','financeSubmit',payload,'parent'));
 console.log('PASS: direct posting, ledger balance, stand-in audit, replay, duplicate, privacy confirmation, cash guard, income, ordinary Treasurer review, collector review, parent denied. All data synthetic and local.');
})().catch(e=>{console.error(e);process.exitCode=1});
