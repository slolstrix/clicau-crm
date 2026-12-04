import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,normalizeLead,normalizeState,exportBackup,parseBackup,mergeBackup} from '../src/crm-core.js';
import {prepareCampaign,approachText,recipientIssue,campaignCSV,DELIVERY_LOCKED} from '../src/crm-outreach.js';
import {whatsappApi} from '../src/whatsapp-api.mjs';
import {crmApi} from '../src/crm-api.mjs';
import {localDB} from '../scripts/local-db.mjs';
const context={city:'Campinas',uf:'SP',niche:'Salões',nicheId:'beleza'};
const lead=(id,phone='19999999999')=>({id,name:'Empresa '+id,city:'Campinas',uf:'SP',niche:'Salões',phone});

test('campanha usa somente empresas recebidas dos filtros e personaliza sem enviar',()=>{
 const s=emptyState(),out=prepareCampaign(s,[lead('a')],context,'Olá [empresa] em [cidade]. Serviço: [servico].');
 assert.equal(out.added,1);assert.equal(s.leads.length,1);assert.equal(s.campaigns.length,1);assert.equal(out.campaign.status,'draft');assert.equal(out.campaign.recipients[0].message,'Olá Empresa a em Campinas. Serviço: Salões.');assert.equal(s.leads[0].consent,'unknown');assert.equal(DELIVERY_LOCKED,true);
});
test('duplicatas são evitadas por ficha e telefone entre campanhas ativas',()=>{
 const s=emptyState();prepareCampaign(s,[lead('a'),lead('b'),lead('c','')],context);const out=prepareCampaign(s,[lead('a'),lead('d')],context);assert.equal(s.campaigns[0].recipients.length,2);assert.equal(out.added,0);assert.equal(out.duplicateCount,2);assert.equal(s.campaigns.length,1);
});
test('reutiliza dados atuais da ficha e não inventa autorização',()=>{
 const s=emptyState();s.leads=[normalizeLead({...lead('a'),phone:'1933334444',consent:'no'})];prepareCampaign(s,[lead('a','19988887777')],context);assert.equal(s.campaigns[0].recipients[0].phone,'551933334444');assert.equal(recipientIssue(s.leads[0]),'Não contatar: recusa registrada');
});
test('pendências refletem revogação da autorização e arquivamento',()=>{
 const l=normalizeLead({...lead('a'),consent:'yes',consentNote:'Conversa iniciada pelo cliente'});assert.equal(recipientIssue(l),'');l.consent='no';assert.match(recipientIssue(l),/recusa/);l.archived=true;assert.match(recipientIssue(l),/arquivado/);assert.match(recipientIssue(normalizeLead(lead('b',''))),/telefone/);assert.match(recipientIssue(normalizeLead(lead('b'))),/autorização/);
});
test('modelo inválido interrompe o lote inteiro sem alterar os dados',()=>{
 const s=emptyState();assert.throws(()=>prepareCampaign(s,[lead('a'),{...lead('b',''),city:''}],context,'Olá [cidade]'));assert.equal(s.leads.length,0);assert.equal(s.campaigns.length,0);assert.equal(s.activities.length,0);assert.throws(()=>approachText('[variavel_inexistente]',lead('a')));assert.throws(()=>approachText(' ',lead('a')));assert.throws(()=>approachText('a'.repeat(2001),lead('a')));
});
test('backup de campanhas preserva texto, preferências e remapeia vínculos na mesclagem',()=>{
 const incoming=emptyState();prepareCampaign(incoming,[lead('a')],context);incoming.settings.prepareCampaignOnSearch=true;
 const restored=parseBackup(JSON.parse(JSON.stringify(exportBackup(incoming))));assert.equal(restored.campaigns.length,1);assert.equal(restored.settings.prepareCampaignOnSearch,true);
 const current=emptyState();current.leads=[normalizeLead({...lead('original'),name:'Empresa a'})];const merged=mergeBackup(current,restored);assert.equal(merged.state.leads.length,1);assert.equal(merged.state.campaigns[0].recipients[0].leadId,'original');assert.equal(mergeBackup(merged.state,restored).state.campaigns.length,1);
});
test('importação antiga continua compatível e flags de envio não são aceitas',()=>{
 const raw=emptyState();delete raw.campaigns;delete raw.settings.prepareCampaignOnSearch;const s=normalizeState(raw);assert.deepEqual(s.campaigns,[]);assert.equal(s.settings.prepareCampaignOnSearch,false);
 const crafted=emptyState();prepareCampaign(crafted,[lead('a')],context);crafted.deliveryEnabled=true;crafted.settings.deliveryEnabled=true;crafted.campaigns[0].status='sent';const restored=normalizeState(crafted);assert.equal(restored.campaigns[0].status,'draft');assert.equal(restored.deliveryEnabled,undefined);assert.equal(restored.settings.deliveryEnabled,undefined);
});
test('exportação de rascunhos protege CSV e informa bloqueio do envio',()=>{
 const s=emptyState();prepareCampaign(s,[{...lead('a'),name:'=FORMULA()'}],context);const output=campaignCSV(s.campaigns[0],s);assert.ok(output.includes("'=FORMULA()"));assert.ok(output.includes('Bloqueado pelo proprietário'));assert.ok(output.includes('Registrar autorização'));
});
test('API WhatsApp bloqueia todos os métodos de envio sem chamar rede',async()=>{
 const previous=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('Envio proibido')};
 try{const status=await whatsappApi(new Request('https://test/api/whatsapp/status')).json();assert.equal(status.ownerLocked,true);assert.equal(status.connected,false);for(const method of ['GET','POST','PUT','DELETE']){const r=whatsappApi(new Request('https://test/api/whatsapp/send',{method,headers:{'oai-authenticated-user-id':'owner'},...(method==='POST'?{body:JSON.stringify({deliveryEnabled:true,authorized:true})}:{})}));assert.equal(r.status,423);assert.equal((await r.json()).code,'OWNER_DELIVERY_LOCK')}assert.equal(calls,0)}finally{globalThis.fetch=previous}
});
test('campanhas persistem na conta e continuam isoladas entre usuários',async()=>{
 const DB=localDB();try{const s=emptyState();prepareCampaign(s,[lead('a')],context);const req=(user,method='GET',state=s)=>new Request('https://crm.test/api/crm',{method,headers:{'oai-authenticated-user-id':user,'Content-Type':'application/json'},...(method==='PUT'?{body:JSON.stringify({revision:0,state})}:{})});assert.equal((await crmApi(req('owner','PUT'),{DB})).status,200);const own=await(await crmApi(req('owner'),{DB})).json();assert.equal(own.state.campaigns[0].recipients.length,1);assert.equal((await(await crmApi(req('other'),{DB})).json()).state,null);const invalid=emptyState();invalid.campaigns=[{recipients:Array(161).fill({})}];assert.equal((await crmApi(req('invalid','PUT',invalid),{DB})).status,400)}finally{DB.close()}
});
