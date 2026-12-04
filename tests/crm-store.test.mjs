import test from 'node:test';import assert from 'node:assert/strict';import {CRMStore} from '../src/crm-store.js';import {emptyState,normalizeLead} from '../src/crm-core.js';import {crmApi} from '../src/crm-api.mjs';import {localDB} from '../scripts/local-db.mjs';
test('persistência da conta separa usuários e preserva a cópia perdedora de um conflito',async()=>{
 const previous={fetch:globalThis.fetch,location:globalThis.location,localStorage:globalThis.localStorage};const memory=new Map();const DB=localDB();let currentUser='A';
 globalThis.location={search:''};globalThis.localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};globalThis.fetch=(path,options={})=>crmApi(new Request('https://crm.test'+path,{...options,headers:{...options.headers,'oai-authenticated-user-id':currentUser}}),{DB});
 try{
  const first=new CRMStore();await first.init();first.state.leads.push(normalizeLead({id:'A:1',name:'Cliente da conta A'}));first.save();clearTimeout(first.timer);await first.flush();assert.equal(first.pending,false);
  const second=new CRMStore();await second.init();assert.equal(second.state.leads.length,1);
  first.state.leads[0].notes='Aba principal';first.save();clearTimeout(first.timer);await first.flush();
  second.state.leads[0].notes='Alteração concorrente';second.save();clearTimeout(second.timer);await second.flush();assert.equal(second.conflict,true);assert.equal(second.pending,true);assert.equal(second.state.leads[0].notes,'Alteração concorrente');assert.ok(memory.get('clicau-crm-v2:A').includes('Alteração concorrente'));
  currentUser='B';const third=new CRMStore();await third.init();assert.equal(third.state.leads.length,0);assert.equal(third.key,'clicau-crm-v2:B');
 }finally{DB.close();Object.assign(globalThis,previous)}
});
test('rascunho local não é enviado silenciosamente para uma conta recém-conectada',async()=>{
 const previous={fetch:globalThis.fetch,location:globalThis.location,localStorage:globalThis.localStorage};const local=emptyState();local.leads=[normalizeLead({id:'draft',name:'Rascunho local'})];const map=new Map([['clicau-crm-v2:local',JSON.stringify({state:local})]]);let writes=0;
 globalThis.location={search:''};globalThis.localStorage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};globalThis.fetch=async(path,options)=>{if(options?.method==='PUT')writes++;return Response.json({mode:'cloud',authenticated:true,cloudAvailable:true,userId:'nova-conta',revision:0,state:null})};
 try{const store=new CRMStore();await store.init();assert.equal(store.state.leads.length,0);assert.equal(store.legacy().local.leads[0].name,'Rascunho local');assert.equal(writes,0)}finally{Object.assign(globalThis,previous)}
});
