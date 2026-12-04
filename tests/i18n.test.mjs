import test from 'node:test';import assert from 'node:assert/strict';
import {STRINGS,t,setLang,getLang,tourSteps,LANG_KEY} from '../src/i18n.js';
import {demoState} from '../src/crm-demo.js';
// Keys whose pt/en values are legitimately identical (loanwords / codes).
const IDENTICAL=['btn.backup','field.providerDoc','priority.normal'];
test('dicionário pt/en cobre as mesmas chaves, com inglês real',()=>{
 assert.deepEqual(Object.keys(STRINGS.en).sort(),Object.keys(STRINGS.pt).sort());
 for(const k of Object.keys(STRINGS.pt)){
  assert.equal(typeof STRINGS.pt[k],'string',k);assert.ok(STRINGS.pt[k].length>0,k);
  assert.equal(typeof STRINGS.en[k],'string',k);assert.ok(STRINGS.en[k].length>0,k);
 }
 const identical=Object.keys(STRINGS.pt).filter(k=>STRINGS.pt[k]===STRINGS.en[k]);
 assert.deepEqual(identical.sort(),IDENTICAL);
});
test('t() usa pt por padrão e en após a troca, com interpolação',()=>{
 setLang('pt');assert.equal(getLang(),'pt');assert.equal(t('tab.overview'),'Visão geral');assert.equal(t('tour.step',{n:2,total:3}),'Passo 2 de 3');
 setLang('en');assert.equal(getLang(),'en');assert.equal(t('tab.overview'),'Overview');assert.equal(t('tour.step',{n:2,total:3}),'Step 2 of 3');
 assert.equal(t('missing.key'),'missing.key');
 setLang('xx');assert.equal(getLang(),'pt');assert.equal(t('tab.overview'),'Visão geral');
 setLang('pt');
});
test('tour guiado tem 3 passos traduzidos nos dois idiomas',()=>{
 setLang('pt');const pt=tourSteps();assert.equal(pt.length,3);assert.deepEqual(pt.map(s=>s.tab),['funil','buscar','propostas']);
 setLang('en');const en=tourSteps();assert.equal(en.length,3);
 for(let i=0;i<3;i++){assert.ok(pt[i].title.length>0);assert.ok(pt[i].text.length>0);assert.ok(en[i].title.length>0);assert.ok(en[i].text.length>0);assert.notEqual(pt[i].title,en[i].title);assert.notEqual(pt[i].text,en[i].text)}
 setLang('pt');
});
test('idioma persiste em localStorage quando disponível',()=>{
 const memory=new Map();const previous=globalThis.localStorage;
 globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 try{setLang('en');assert.equal(memory.get(LANG_KEY),'en');setLang('pt');assert.equal(memory.get(LANG_KEY),'pt')}finally{globalThis.localStorage=previous;setLang('pt')}
});
test('demo funciona nos dois idiomas: dados fictícios e tour traduzido',()=>{
 const s=demoState();assert.equal(s.leads.length,5);
 setLang('en');assert.equal(tourSteps()[0].title,'1 · Pipeline & records');
 setLang('pt');assert.equal(tourSteps()[0].title,'1 · Funil e fichas');
});
