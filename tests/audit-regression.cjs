'use strict';
const E=require('../workflows.js'),core=require('../backend/core.cjs'),{sqliteStore}=require('../backend/sqlite-store.cjs');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const fs=require('node:fs');
let passed=0,observed=[];
function check(name,fn){try{fn();passed++}catch(e){throw Error(name+': '+e.message)}}
async function suite(){
 const store=sqliteStore(),api=core.createApi(store,{translate:async texts=>texts.map(x=>'TRANSLATED '+x)});
 const creds=Object.fromEntries(await api.seedSample()),tokens={};
 for(const a of (await store.load()).accounts){let t=crypto.randomBytes(32).toString('hex');tokens[a.id]=t;await store.putSession(core.tokenHash(t),a.id,Date.now()+3600000)}
 let request=0;
 async function req(path,v,who='',method='POST',headers={}){
  const r=await api.handle({method,path:'/api/'+path,ip:'synthetic-'+(++request),headers:{'content-type':'application/json','x-eces-device':'a'.repeat(32),...(who?{'x-eces-token':tokens[who]}:{}),...headers},body:v===undefined?Buffer.alloc(0):Buffer.from(JSON.stringify(v))});
  return {status:r.status,data:r.headers['Content-Type']?.startsWith('application/json')?JSON.parse(r.body):r.body,headers:r.headers};
 }
 function expected(name,r,status){check(name,()=>assert.equal(r.status,status))}
 expected('public state',await req('state',undefined,'','GET'),200);
 for(const path of ['action','upload','logout-all','recovery-code']){let r=await req(path,{action:'announce',payload:{title:'Fictional',body:'Fictional audit notice',audience:'everyone'},requestId:'g'});check('guest rejects '+path,()=>assert(r.status>=400))}
 let v=(await req('state',undefined,'','GET')).data.db;
 for(const list of ['cases','accounts','batches','minutes','notes','audit','ballots'])check('guest private '+list,()=>assert.equal(v[list].length,0));
 const announce={title:'Synthetic audit notice',body:'Fictional notice for synthetic checks only.',audience:'everyone'};
 const act=(a,p,who,id)=>req('action',{action:a,payload:p,requestId:id||crypto.randomUUID()},who);
 for(const who of ['parent','parent-2','bod-1','collector','treasurer'])check('unauthorized publish '+who,()=>assert.throws(()=>E.transition(E.create(),who,'announce',announce,'x')));
 let pair=await Promise.all([act('announce',announce,'chair','duplicate-post'),act('announce',announce,'chair','duplicate-post')]);
 check('simultaneous duplicated post succeeds',()=>assert(pair.every(x=>x.status===200)));
 check('duplicate creates one record',()=>assert.equal(pair[1].data.db.announcements.filter(x=>x.title===announce.title).length,1));
 const aid=pair[0].data.id;
 expected('edit announcement',await act('announceEdit',{...announce,id:aid,title:'Updated synthetic title'},'secretary'),200);
 let guest=(await req('state',undefined,'','GET')).data.db;
 check('updated announcement matches',()=>assert.equal(guest.announcements.find(x=>x.id===aid).title,'Updated synthetic title'));
 expected('officers-only notice',await act('announce',{...announce,title:'Officers synthetic',audience:'officers'},'chair'),200);
 guest=(await req('state',undefined,'','GET')).data.db;
 check('officers notice excluded guest',()=>assert(!guest.announcements.some(x=>x.title==='Officers synthetic')));
 const state=await store.load(),proj=state.projects.find(x=>x.status==='in_progress');
 for(const value of [-1,101,1.5,'NaN',Infinity])check('invalid progress '+value,()=>assert.throws(()=>E.transition(state,'chair','projectUpdate',{id:proj.id,status:'in_progress',phase:'Synthetic progress',progress:value},'x'+value)));
 expected('valid progress updates',await act('projectUpdate',{id:proj.id,status:'in_progress',phase:'Synthetic progress',progress:72},'chair'),200);
 guest=(await req('state',undefined,'','GET')).data.db;
 check('project progress guest matches',()=>assert.equal(guest.projects.find(x=>x.id===proj.id).progress,72));
 if(proj.proposal)check('linked proposal status matches',()=>assert.equal(guest.proposals.find(x=>x.id===proj.proposal).status,'in_progress'));
 let reg={firstName:'Fictional',lastName:'Parent',mobile:'09000000384',childName:'Synthetic Student',homeroom:'Grade 1 · Sample',password:'SyntheticPassword384',role:'bod',consent:true};
 expected('missing password',await req('register',{...reg,password:undefined}),400);
 expected('short password',await req('register',{...reg,password:'tiny'}),400);
 expected('consent missing',await req('register',{...reg,consent:false}),400);
 const joined=await req('register',reg);expected('registration',joined,201);
 check('requested BOD not auto granted',()=>assert.equal(joined.data.db.accounts.find(x=>x.id===joined.data.me)?.role,'parent'));
 expected('duplicate equivalent mobile',await req('register',{...reg,mobile:'+639000000384'}),400);
 expected('wrong password',await req('login',{login:reg.mobile,password:'WrongSyntheticPassword'}),401);
 let lock;
 for(let i=0;i<11;i++){let r=await req('login',{login:'chair',password:creds.chair});if(r.status!==200){lock=[i+1,r.status,r.data.error];break}}
 check('eleven valid logins do not lock out',()=>assert.equal(lock,undefined));
 for(let i=0;i<11;i++){const r=await req('login',{login:'chair',password:'WrongSyntheticPassword'});expected('wrong attempts throttle '+i,r,i===10?429:401)}
 expected('correct credentials work after failure allowance',await req('login',{login:'chair',password:creds.chair}),200);
 // Exercise sensitive-data boundaries entirely in synthetic state.
 for(const ready of [true,false]){
  let d=E.create();
  d.accounts.filter(x=>x.role==='head').forEach(x=>x.active=ready);
  const p={kind:'concern',category:'Other',subject:'Synthetic child safety',body:'Fictional safety test. No real child or event.',safety:true};
  if(!ready){check('no intake refuses before storing',()=>assert.throws(()=>E.transition(d,'parent','caseSubmit',p,'direct-false',{practice:true}),/has not been saved/));continue;}
  const r=E.transition(d,'parent','caseSubmit',p,'direct-'+ready,{practice:true});
  const c=r.db.cases.find(x=>x.id===r.id);
  const seen=['head','chair','vice','secretary','treasurer'].filter(id=>{const a=E.account(r.db,id);return a.active&&core.visible(r.db,a).cases.some(x=>x.id===c.id)});
  check('direct school-only projection',()=>assert.deepEqual(seen,['head']));
  check('direct protection retained',()=>assert(c.protection));
 }
 let direct=E.transition(E.create(),'parent','caseSubmit',{kind:'concern',category:'Other',subject:'Synthetic private school report',body:'Fictional protected details for test only.',safety:true},'return-direct',{practice:true});
 let returned=E.transition(direct.db,'head','caseReturn',{id:direct.id,reason:'Synthetic assessment for audit'},'return-test');
 check('reassessment school-only',()=>assert.deepEqual(['chair','vice','secretary','treasurer'].filter(id=>core.visible(returned.db,E.account(returned.db,id)).cases.some(x=>x.id===direct.id)),[]));
 check('reassessment preserves original',()=>assert.equal(returned.db.cases.find(x=>x.id===direct.id).body,'Fictional protected details for test only.'));
 check('head retains report',()=>assert(core.visible(returned.db,E.account(returned.db,'head')).cases.some(x=>x.id===direct.id)));
 check('reassessment repeat rejected',()=>assert.throws(()=>E.transition(returned.db,'head','caseReturn',{id:direct.id,reason:'Synthetic repeat'},'return-repeat'),/already recorded/));
 check('chair cannot reassess',()=>assert.throws(()=>E.transition(direct.db,'chair','caseReturn',{id:direct.id,reason:'Synthetic invalid'},'wrong-role')));
 for(const variant of ['pending','returned']){let old=structuredClone(direct.db),c=old.cases.find(x=>x.id===direct.id);delete c.protection;
 if(variant==='pending'){c.safety=true;c.toSchool=false;}else{delete c.safety;c.notes=[{at:new Date().toISOString(),by:'head',text:'Returned as not a child-protection concern: Synthetic legacy'}];}
 E.expire(old);check('legacy '+variant+' restricted',()=>assert(!core.visible(old,E.account(old,'chair')).cases.some(x=>x.id===direct.id)));
 check('legacy '+variant+' preserved',()=>assert.equal(old.cases.find(x=>x.id===direct.id).body,'Fictional protected details for test only.'));
 }
 for(const field of ['active','invite','vacant']){const d=E.create(),head=E.account(d,'head');head[field]=field==='active'?false:true;
 check('intake '+field+' fails closed',()=>assert.throws(()=>E.transition(d,'parent','caseSubmit',{kind:'concern',subject:'Synthetic safety',body:'Fictional safety report',category:'Other',safety:true},'unavailable-'+field,{practice:true}),/has not been saved/));}
 const delegated=E.create();E.account(delegated,'head').active=false;delegated.settings.intake={secretary:true};
 const accepted=E.transition(delegated,'parent','caseSubmit',{kind:'concern',subject:'Synthetic delegated',body:'Fictional safety report',category:'Other',safety:true},'delegated',{practice:true});
 check('designated secretary receives',()=>assert(core.visible(accepted.db,E.account(accepted.db,'secretary')).cases.some(x=>x.id===accepted.id)));
 check('delegated case excludes chair',()=>assert(!core.visible(accepted.db,E.account(accepted.db,'chair')).cases.some(x=>x.id===accepted.id)));
 
 // Translation is a stub, so no external provider is called.
 const r=await req('translate',{texts:['Synthetic private marker intended only for local testing']},'parent');
 observed.push({name:'arbitrary-text-translation',status:r.status,forwarded:r.data.translations?.length===1});
 // Session expiry.
 const expired=crypto.randomBytes(32).toString('hex');tokens.expired=expired;await store.putSession(core.tokenHash(expired),'chair',Date.now()-1);
 expected('expired session cannot publish',await act('announce',announce,'expired'),401);
 const logout=await req('logout',{},'parent');expected('logout',logout,200);expected('logged-out token cannot publish',await act('announce',announce,'parent'),401);
 store.close();console.log(JSON.stringify({passed,observed},null,2));
}
suite().catch(e=>{console.error(e.stack);process.exitCode=1});
