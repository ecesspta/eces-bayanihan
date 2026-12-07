const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const root=require('node:path').join(__dirname,'..');const E=require(root+'/workflows.js');let db=E.create();let actor='';
const advance=(who,action,payload)=>{db=E.transition(db,who,action,payload,'audit-'+action).db};
advance('secretary','fundraisingResolution',{title:'Synthetic fundraiser',text:'Synthetic school fundraiser details',purpose:'Synthetic project supplies',target:'4415',date:E.today()});
const draft=db.resolutions[0];db.resolutions.push({...structuredClone(draft),id:'R-audit-signing',state:'signing',published:true,signerRule:'all',signatures:{}});
advance('chair','activitySave',{title:'Synthetic parent activity',date:E.today(),audience:'everyone',details:'Synthetic activity details'});
advance('secretary','minutesUpload',{title:'Synthetic officer meeting',date:E.today(),summary:'Synthetic meeting summary for audit only',confirm:true,file:{key:'audit-minutes',name:'audit-minutes.pdf',type:'application/pdf',size:100}});
for(const state of ['for_head','filed'])db.minutes.push({...structuredClone(db.minutes[0]),id:'M-audit-'+state,state});
const photo={key:'audit-photo',name:'photo.png',type:'image/png',size:100};
advance('parent','caseSubmit',{kind:'concern',subject:'Synthetic school concern',body:'Synthetic safety report for audit only.',category:'Other',safety:true,photos:[photo]});
db.requests.push({id:'REQ-audit',owner:'parent',homeroom:'Grade 1 · Sample',status:'pending',created:E.today()});
const project=db.projects.find(x=>x.status==='in_progress');project.photos=[...['approved','pending','returned'].map((status,i)=>({id:'PH-audit-'+i,file:photo,caption:'Synthetic project work',stage:'in_progress',date:E.today(),by:'vice',status,created:E.today()}))];
db.cases.push({...structuredClone(db.cases.find(c=>!c.protection)),id:'C-audit-action',status:'action_taken',actionReply:'Synthetic work completed',forwarded:{at:new Date().toISOString(),role:'chair',by:'chair'},track:'school'});

const S={db,get me(){return actor},shared:false,sessionOnly:true,known:()=>[],practiceProfiles:db.accounts.filter(x=>x.demo&&x.active).map(x=>x.id),notice:{addEventListener(){}},safetyReady:true};
const env={ECES:E,ECESStore:S,crypto:crypto.webcrypto,console,URL,URLSearchParams,Map,Set,Date,Intl,Blob,EventTarget,AbortController,location:{hash:'',protocol:'http:',search:''},window:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},setTimeout:()=>0,clearTimeout(){},setInterval(){},document:{body:{nodeType:1,hasAttribute:()=>false,firstChild:null},addEventListener(){},querySelector:()=>null,getElementById:()=>null}};
vm.createContext(env);for(const file of ['design.js','scan.js','fil.js','i18n.js'])vm.runInContext(fs.readFileSync(root+'/'+file,'utf8'),env);env.ECESLang.set('fil');
let src=fs.readFileSync(root+'/app.js','utf8');const cut=src.indexOf('  ECESLang.start(languageChanged);\n  S.init()');if(cut<0)throw Error('Startup boundary missing');src=src.slice(0,cut)+'globalThis.audit={ui,tabs,sections,dialogContents,financeForm,scanReading,matchText};})();';vm.runInContext(src,env);
const A=env.audit;const screens=[],errors=[];
for(const live of [false,true]){db.settings.live=live;S.shared=live;for(const id of ['',...S.practiceProfiles]){actor=id;A.ui.dialog=null;A.ui.scan=null;for(const [tab]of A.tabs()){
 A.ui.tab=tab;
 try{const html=A.sections[tab]();screens.push({label:`${live?'live':'demo'}/${id||'guest'}/${tab}`,html});
  const candidates=[...html.matchAll(/data-do="dlg:([^"]+)"(?: data-id="([^"]*)")?/g)].map(m=>[m[1],m[2]||'']);
  const visited=new Set();for(let ci=0;ci<candidates.length;ci++){const [kind,did]=candidates[ci];if(visited.has(kind+'|'+did))continue;visited.add(kind+'|'+did);A.ui.dialog=kind;A.ui.id=did;try{const [title,body]=A.dialogContents();screens.push({label:`${live?'live':'demo'}/${id||'guest'}/${tab}/${kind}`,html:'<h2>'+title+'</h2>'+body});for(const m of body.matchAll(/data-do="dlg:([^"]+)"(?: data-id="([^"]*)")?/g))candidates.push([m[1],m[2]||'']);}catch(e){errors.push({id,tab,kind,did,error:e.message})}finally{A.ui.dialog=null}}
 }catch(e){errors.push({id,tab,error:e.message})}
}}}

// Empty screens do not exercise document queues. Explicit synthetic variants
// cover the remaining status-dependent dialogs without calling the live server.
actor='head';S.shared=true;db.settings.live=true;
const extra=[['privacy',''],['join',''],['needAccount','support'],['recovery',''],['recoveryShown',''],['resolution',draft.id],['freeze',draft.id],['sign','R-audit-signing'],['fileResolution','R-audit-signing'],['reviseResolution','R-audit-signing'],['minute',db.minutes[0].id],['minutesEdit',db.minutes[0].id],['withdrawMinutes',db.minutes[0].id],['activityBudget',db.activities[0].id],['activityCancel',db.activities[0].id],['check',db.batches[0].id],['adjust',db.batches[0].id],['caseVerify','C-audit-action'],['caseAck',db.cases.find(c=>c.protection).id],['caseReturn',db.cases.find(c=>c.protection).id],['casePhoto',db.cases.find(c=>c.photos?.length).id+'|0']];
A.ui.recovery={code:'AUDIT-ONLY',mobile:'09000000000',expires:new Date(Date.now()+1800000).toISOString()};
for(const [kind,id]of extra){A.ui.dialog=kind;A.ui.id=id;try{const [title,body]=A.dialogContents();screens.push({label:'explicit/'+kind,html:'<h2>'+title+'</h2>'+body})}catch(e){errors.push({kind,id,error:e.message})}}
actor='treasurer';S.shared=false;db.settings.live=false;
for(const sample of Object.keys(env.ECESScan.samples)){
 A.ui.scan={stage:'done',file:{name:'audit-scan.png'},reading:env.ECESScan.practiceReading(sample,{today:E.today()}),image:false};
 screens.push({label:'explicit/scan-'+sample,html:A.financeForm('finance','')});
}
A.ui.scan=null;

require('node:assert/strict').equal(errors.length,0,JSON.stringify(errors));
require('node:assert/strict')(screens.length>2500,'Expected all-role screen and dialog coverage');
if(require.main===module)console.log(JSON.stringify({profiles:S.practiceProfiles.length+1,screens:screens.length,renderingErrors:errors.length}));
module.exports={screens,errors};
