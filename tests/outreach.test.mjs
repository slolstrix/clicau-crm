import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,normalizeLead,normalizeState,exportBackup,parseBackup,mergeBackup,deleteLead,ensureProposalReceivable,semWhatsapp,isLandline,isMobile,isApproachable,isDiscarded,discardLead,undoDiscard} from '../src/crm-core.js';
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
 const s=emptyState();const first=prepareCampaign(s,[lead('a'),lead('b'),lead('c','')],context);
 assert.equal(first.added,1);assert.equal(first.duplicateCount,1);assert.equal(first.skippedNoWhatsapp,1);
 const out=prepareCampaign(s,[lead('a'),lead('d')],context);assert.equal(s.campaigns[0].recipients.length,1);assert.equal(out.added,0);assert.equal(out.duplicateCount,2);assert.equal(s.campaigns.length,1);
});
test('reutiliza dados atuais da ficha e não inventa autorização',()=>{
 const s=emptyState();s.leads=[normalizeLead({...lead('a'),phone:'1933334444',consent:'no'})];
 const out=prepareCampaign(s,[lead('a','19988887777')],context);
 assert.equal(out.added,0);assert.equal(out.skippedNoWhatsapp,1);assert.equal(s.campaigns.length,0);
 assert.equal(recipientIssue(s.leads[0]),'Não contatar: recusa registrada');
});
test('pendências refletem revogação da autorização e arquivamento',()=>{
 const l=normalizeLead({...lead('a'),consent:'yes',consentNote:'Conversa iniciada pelo cliente'});assert.equal(recipientIssue(l),'');l.consent='no';assert.match(recipientIssue(l),/recusa/);l.archived=true;assert.match(recipientIssue(l),/arquivado/);assert.match(recipientIssue(normalizeLead(lead('b',''))),/telefone/);assert.match(recipientIssue(normalizeLead(lead('b'))),/autorização/);
});
test('modelo inválido interrompe o lote inteiro sem alterar os dados',()=>{
 const s=emptyState();assert.throws(()=>prepareCampaign(s,[lead('a'),{...lead('b','19988887777'),city:''}],context,'Olá [cidade]'));assert.equal(s.leads.length,0);assert.equal(s.campaigns.length,0);assert.equal(s.activities.length,0);assert.throws(()=>approachText('[variavel_inexistente]',lead('a')));assert.throws(()=>approachText(' ',lead('a')));assert.throws(()=>approachText('a'.repeat(2001),lead('a')));
});
test('backup de campanhas preserva texto, preferências e remapeia vínculos na mesclagem',()=>{
 const incoming=emptyState();prepareCampaign(incoming,[lead('a')],context);
 const restored=parseBackup(JSON.parse(JSON.stringify(exportBackup(incoming))));assert.equal(restored.campaigns.length,1);assert.equal(restored.settings.prepareCampaignOnSearch,undefined);
 const current=emptyState();current.leads=[normalizeLead({...lead('original'),name:'Empresa a'})];const merged=mergeBackup(current,restored);assert.equal(merged.state.leads.length,1);assert.equal(merged.state.campaigns[0].recipients[0].leadId,'original');assert.equal(mergeBackup(merged.state,restored).state.campaigns.length,1);
});
test('importação antiga continua compatível e flags de envio não são aceitas',()=>{
 const raw=emptyState();delete raw.campaigns;raw.settings.prepareCampaignOnSearch=true;const s=normalizeState(raw);assert.deepEqual(s.campaigns,[]);assert.equal(s.settings.prepareCampaignOnSearch,undefined);
 const crafted=emptyState();prepareCampaign(crafted,[lead('a')],context);crafted.deliveryEnabled=true;crafted.settings.deliveryEnabled=true;crafted.campaigns[0].status='sent';const restored=normalizeState(crafted);assert.equal(restored.campaigns[0].status,'draft');assert.equal(restored.deliveryEnabled,undefined);assert.equal(restored.settings.deliveryEnabled,undefined);
});
test('exportação de mensagens preparadas protege CSV e informa que não foram enviadas',()=>{
 const s=emptyState();prepareCampaign(s,[{...lead('a'),name:'=FORMULA()'}],context);const output=campaignCSV(s.campaigns[0],s);assert.ok(output.includes("'=FORMULA()"));assert.ok(output.includes('Não enviada'));assert.ok(output.includes('Registrar autorização'));
});
test('API WhatsApp bloqueia todos os métodos de envio sem chamar rede',async()=>{
 const previous=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('Envio proibido')};
 try{const status=await whatsappApi(new Request('https://test/api/whatsapp/status')).json();assert.equal(status.ownerLocked,true);assert.equal(status.connected,false);for(const method of ['GET','POST','PUT','DELETE']){const r=whatsappApi(new Request('https://test/api/whatsapp/send',{method,headers:{'oai-authenticated-user-id':'owner'},...(method==='POST'?{body:JSON.stringify({deliveryEnabled:true,authorized:true})}:{})}));assert.equal(r.status,423);assert.equal((await r.json()).code,'OWNER_DELIVERY_LOCK')}assert.equal(calls,0)}finally{globalThis.fetch=previous}
});
test('campanhas persistem na conta e continuam isoladas entre usuários',async()=>{
 const DB=localDB();try{const s=emptyState();prepareCampaign(s,[lead('a')],context);const req=(user,method='GET',state=s)=>new Request('https://crm.test/api/crm',{method,headers:{'oai-authenticated-user-id':user,'Content-Type':'application/json'},...(method==='PUT'?{body:JSON.stringify({revision:0,state})}:{})});assert.equal((await crmApi(req('owner','PUT'),{DB,CRM_LOCAL_PREVIEW:'1'})).status,200);const own=await(await crmApi(req('owner'),{DB,CRM_LOCAL_PREVIEW:'1'})).json();assert.equal(own.state.campaigns[0].recipients.length,1);assert.equal((await(await crmApi(req('other'),{DB,CRM_LOCAL_PREVIEW:'1'})).json()).state,null);const invalid=emptyState();invalid.campaigns=[{recipients:Array(161).fill({})}];assert.equal((await crmApi(req('invalid','PUT',invalid),{DB,CRM_LOCAL_PREVIEW:'1'})).status,400)}finally{DB.close()}
});

test('sem WhatsApp: marcação manual bloqueia preparação e some do caminho',()=>{
 const s=emptyState();const sem=normalizeLead({...lead('sem'),whatsapp:'no'});s.leads.push(sem);
 assert.equal(semWhatsapp(sem),true);assert.equal(recipientIssue(sem),'Sem WhatsApp');
 const out=prepareCampaign(s,[{...lead('sem'),whatsapp:'no'}],context);
 assert.equal(out.added,0);assert.equal(out.skippedNoWhatsapp,1);assert.equal(s.campaigns.length,0);
 assert.equal(isLandline('(19) 3861-1234'),true);assert.equal(isLandline('(19) 99999-1234'),false);
});
test('excluir contato remove vínculos sem quebrar proposta, conta e campanha',()=>{
 const s=emptyState();const l=normalizeLead(lead('x'));s.leads.push(l);
 s.tasks.push({id:'t1',leadId:'x',title:'Retorno',dueDate:'2026-12-10',priority:'normal',done:false});
 s.proposals.push({id:'p1',leadId:'x',number:'CL-1',client:'Empresa x',project:'Landing page',scope:'x',status:'aceita',priceCents:50000,days:7,validity:7,revisions:2});
 s.receivables.push({id:'r1',leadId:'x',projectId:'',proposalId:'p1',title:'Landing page',dueDate:'2026-12-10',amountCents:50000,canceled:false});
 s.campaigns.push({id:'c1',name:'Campanha',city:'Campinas',uf:'SP',niche:'Estética',template:'Oi',archived:false,recipients:[{id:'d1',leadId:'x',name:'Empresa x',phone:'5519999991234',message:'Oi'}]});
 assert.equal(deleteLead(s,'x'),true);
 assert.equal(s.leads.length,0);assert.equal(s.tasks.length,0);
 assert.equal(s.proposals[0].leadId,'');assert.equal(s.receivables[0].leadId,'');
 assert.equal(s.campaigns[0].recipients.length,0);
 const n=normalizeState(s);assert.equal(n.proposals.length,1);assert.equal(n.receivables.length,1);
});
test('proposta aceita gera uma conta no Financeiro, sem duplicar',()=>{
 const s=emptyState();const p={id:'p9',leadId:'',number:'CL-9',client:'Empresa',project:'Landing page — Empresa',scope:'x',status:'aceita',priceCents:50000,days:7,validity:7,revisions:2};
 const r1=ensureProposalReceivable(s,p);const r2=ensureProposalReceivable(s,p);
 assert.equal(r1.id,r2.id);assert.equal(s.receivables.length,1);assert.equal(s.receivables[0].amountCents,50000);
});


test('descartar lead da busca lembra nas próximas e desfazer restaura campanha',()=>{
 const s=emptyState();const candidate={...lead('al','16900000000'),name:'Empresa Exemplo',city:'Campinas'};
 assert.equal(isMobile(candidate.phone),true);assert.equal(isApproachable(s,candidate),true);
 const prepared=prepareCampaign(s,[candidate],context);assert.equal(prepared.added,1);
 const token=discardLead(s,candidate);
 assert.ok(token);assert.equal(isDiscarded(s,candidate),true);assert.equal(isApproachable(s,candidate),false);
 assert.equal(s.campaigns[0].recipients.length,0);
 const again=prepareCampaign(s,[candidate],context);assert.equal(again.added,0);assert.equal(again.skippedDiscarded,1);
 assert.equal(undoDiscard(s,token),true);assert.equal(isDiscarded(s,candidate),false);
 assert.equal(s.campaigns[0].recipients.length,1);
});
test('abordável exige celular válido e respeita ficha salva sem WhatsApp',()=>{
 const s=emptyState();
 assert.equal(isApproachable(s,lead('fixo','1936112222')),false);
 assert.equal(isApproachable(s,lead('sem','')),false);
 assert.equal(isApproachable(s,{...lead('no'),whatsapp:'no'}),false);
 s.leads=[normalizeLead({...lead('salvo'),whatsapp:'no'})];
 assert.equal(isApproachable(s,lead('salvo')),false);
 const out=prepareCampaign(s,[lead('fixo','1936112222'),lead('sem',''),{...lead('no2','19977776666'),whatsapp:'no'}],context);
 assert.equal(out.added,0);assert.equal(out.skippedNoWhatsapp,3);assert.equal(s.campaigns.length,0);
});
test('excluir contato sem WhatsApp cria memória de descarte; contato comum não',()=>{
 const s=emptyState();s.leads=[normalizeLead({...lead('sem'),whatsapp:'no'}),normalizeLead(lead('ok','19988887777'))];
 assert.equal(deleteLead(s,'sem'),true);
 assert.equal(s.discarded.length,1);assert.equal(s.discarded[0].reason,'no-whatsapp');
 assert.equal(isApproachable(s,lead('sem')),false);
 assert.equal(deleteLead(s,'ok'),true);assert.equal(s.discarded.length,1);
});
test('backup antigo sem descartados carrega e mesclagem preserva descartes',()=>{
 const old=emptyState();delete old.discarded;assert.deepEqual(normalizeState(old).discarded,[]);
 const incoming=emptyState();discardLead(incoming,{...lead('al','16900000000'),name:'Empresa Exemplo',city:'Campinas'});
 const restored=parseBackup(JSON.parse(JSON.stringify(exportBackup(incoming))));
 assert.equal(restored.discarded.length,1);
 const merged=mergeBackup(emptyState(),restored);
 assert.equal(merged.state.discarded.length,1);
 assert.equal(isApproachable(merged.state,{...lead('al','16900000000'),name:'Empresa Exemplo',city:'Campinas'}),false);
});
