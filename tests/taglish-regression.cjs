'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..');let passed=0;
function check(name,fn){try{fn();passed++}catch(e){throw Error(name+': '+e.message)}}
function text(value){return {nodeType:3,nodeValue:value,parentNode:null,nextSibling:null}}
function element(tag,attrs={},children=[]){
 const el={nodeType:1,tagName:tag.toUpperCase(),attrs:{...attrs},firstChild:null,parentNode:null,nextSibling:null,value:'',hasAttribute(k){return k in this.attrs},getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},closest(selector){let n=this;while(n){const matches=selector.split(',').some(s=>s.startsWith('.')?(n.attrs?.class||'').split(' ').includes(s.slice(1)):s.startsWith('[')?n.hasAttribute?.(s.slice(1,-1)):n.tagName?.toLowerCase()===s);if(matches)return n;n=n.parentNode}return null}};
 for(let i=0;i<children.length;i++){children[i].parentNode=el;children[i].nextSibling=children[i+1]||null}el.firstChild=children[0]||null;return el;
}
const label=text('Source of funds shown to parents'),dynamic=text('SPTA cash balance now: ₱4,415.00');
const secret=text('Official privacy contact:'),fixed=text('Original receipt or contribution sheet'),privateText=text('Name'),textareaText=text('Purpose shown to parents');
const input=element('input',{placeholder:'Project title','aria-label':'Show password'});input.value='Original receipt 0513 · ₱4,415.00';
const area=element('textarea',{},[textareaText]);area.value='Original private message';
const body=element('body',{},[element('label',{},[label,input]),element('p',{},[dynamic]),element('pre',{'data-keep-language':''},[secret]),element('article',{class:'print-only'},[fixed]),element('div',{'data-keep-language':''},[privateText]),area]);
const env={document:{body,title:'Main navigation',documentElement:{lang:'en'}},localStorage:{getItem:()=>null,setItem(){}}};
vm.createContext(env);for(const file of ['fil.js','i18n.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),env);
const L=env.ECESLang;L.set('fil');
check('display labels translate',()=>assert.notEqual(label.nodeValue,'Source of funds shown to parents'));
check('peso amount remains exact',()=>assert(dynamic.nodeValue.includes('₱4,415.00')));
check('placeholder translates',()=>assert.notEqual(input.getAttribute('placeholder'),'Project title'));
check('accessible label translates',()=>assert.notEqual(input.getAttribute('aria-label'),'Show password'));
check('input value stays original',()=>assert.equal(input.value,'Original receipt 0513 · ₱4,415.00'));
check('textarea content stays original',()=>assert.equal(textareaText.nodeValue,'Purpose shown to parents'));
check('textarea value stays original',()=>assert.equal(area.value,'Original private message'));
check('protected codes and content stay original',()=>assert.equal(secret.nodeValue,'Official privacy contact:'));
check('formal print text stays original',()=>assert.equal(fixed.nodeValue,'Original receipt or contribution sheet'));
check('protected name stays original',()=>assert.equal(privateText.nodeValue,'Name'));
const translated=label.nodeValue;L.apply();L.apply();check('translation does not compound on observer redraw',()=>assert.equal(label.nodeValue,translated));
label.nodeValue='Collection details';L.apply();check('updated live labels translate',()=>assert.notEqual(label.nodeValue,'Collection details'));
L.set('en');check('switching back restores latest English label',()=>assert.equal(label.nodeValue,'Collection details'));
check('switching back restores placeholder',()=>assert.equal(input.getAttribute('placeholder'),'Project title'));
check('switching back restores accessible label',()=>assert.equal(input.getAttribute('aria-label'),'Show password'));
check('switching back restores title',()=>assert.equal(env.document.title,'Main navigation'));
check('switching does not erase input',()=>assert.equal(input.value,'Original receipt 0513 · ₱4,415.00'));
L.set('fil');dynamic.nodeValue='SPTA cash balance now: ₱12,345.67';L.apply();L.set('en');check('updated amount restores correctly',()=>assert.equal(dynamic.nodeValue,'SPTA cash balance now: ₱12,345.67'));
L.set('fil');
const digits=t=>t.match(/\d+(?:[,.]\d+)*/g)||[];
for(const [source,target]of Object.entries(env.ECESFil.exact)){
 if(digits(source).length)check('exact numeric facts: '+source,()=>assert.deepEqual(digits(target),digits(source)));
 check('no mistranslated official records: '+source,()=>assert(!/officer na (?:record|archive|proseso|review)/i.test(target)));
}
const cases=[
 'Why it is over the allocation (only if the total is above ₱44,000.00)',
 'The SPTA cash balance (₱4,415.00) is lower than this amount. Record the money received first.',
 'This goes ₱1,200.50 over the project allocation. Explain why in “Why it is over the allocation”.',
 '51 of 52 officers have signed this version.',
 '2 lines are marked in gold because the writing was hard to read.',
 'The resolution must state the amount the officers voted (₱44,000.00), and no other amount. A different amount needs a new officer vote through “Change project”.',
 'Done. 53 seats added.',
 'This goes ₱1,200.00 over the budget. The Treasurer wrote: Sample reason.',
 'You are standing in for the Treasurer. Their tasks appear in your list.',
 'Photo caption must be 3–140 characters.'
];
for(const source of cases){const out=L.t(source);check('dynamic message translates: '+source,()=>assert.notEqual(out,source));check('dynamic message retains all numeric facts: '+source,()=>assert.deepEqual(digits(out),digits(source)));}
check('receipt reference is untouched',()=>assert.equal(L.t('0513'),'0513'));
check('unrecognized name is untouched',()=>assert.equal(L.t('Sarah Barlis'),'Sarah Barlis'));
check('English is unchanged',()=>{L.set('en');assert.equal(L.t('SPTA cash balance now: ₱4,415.00'),'SPTA cash balance now: ₱4,415.00')});

// The app's language callback updates labels in place rather than calling render.
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const start=app.indexOf('  function languageChanged()'),end=app.indexOf('  function render()',start);
let conditionUpdates=0;const active=[];
env.document.querySelectorAll=()=>[0,1].map(i=>({classList:{toggle:(_,enabled)=>active[i]=enabled}}));
env.updateConditions=()=>conditionUpdates++;
vm.runInContext(app.slice(start,end),env);L.start(env.languageChanged);
L.set('en');L.set('fil');
check('main app updates language indicator',()=>assert.deepEqual(active,[false,true]));
check('main app updates conditional finance labels',()=>assert(conditionUpdates>=2));
check('main app language change retains amount and reference',()=>assert.equal(input.value,'Original receipt 0513 · ₱4,415.00'));
console.log(JSON.stringify({passed}));
