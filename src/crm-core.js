export const STAGES={pesquisar:'A conferir',autorizado:'Autorizado',conversa:'Conversa',previa:'Prévia',proposta:'Proposta',cliente:'Cliente',encerrado:'Encerrado'};
export const PROJECT_STAGES={materiais:'Materiais',producao:'Produção',revisao:'Revisão',entregue:'Entregue',pausado:'Pausado'};
export const CHECKLIST=['Briefing','Conteúdo e fotos','Layout aprovado','Desenvolvimento','Revisão','Domínio e hospedagem','Aceite','Arquivos e acessos'];
export const ATTRIBUTION='Fontes por ficha: Overture Maps (CDLA/Apache) https://docs.overturemaps.org/attribution/ ; © OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright';
export const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function safeUrl(v){try{const u=new URL(String(v));return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
export function phoneNumber(v){let n=String(v??'').split(/[;,/]/)[0].replace(/\D/g,'');if(n.length===10||n.length===11)n='55'+n;return /^55[1-9]\d{9,10}$/.test(n)?n:''}
export function formatPhone(raw){const n=phoneNumber(raw);if(!n)return String(raw??'');const d=n.slice(2);return d.length===11?'('+d.slice(0,2)+') '+d.slice(2,7)+'-'+d.slice(7):'('+d.slice(0,2)+') '+d.slice(2,6)+'-'+d.slice(6)}
const todayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
export function today(date=new Date()){return todayFormat.format(date)}
export function validDate(v){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v}
export const dateBR=v=>validDate(v)?v.split('-').reverse().join('/'):'Sem data';
export const money=c=>c===null||c===undefined?'A combinar':(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function cents(v){if(v===null||v===undefined||String(v).trim()==='')return null;let s=String(v).trim().replace(/^R\$\s*/,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(s))throw Error('Informe um valor válido, como 500,00.');const n=Math.round(Number(s)*100);if(!Number.isSafeInteger(n)||n>1e11)throw Error('Valor fora do limite.');return n}
export const uid=(prefix='item')=>prefix+':'+crypto.randomUUID();
export function emptyState(){return {version:2,leads:[],tasks:[],projects:[],proposals:[],receivables:[],payments:[],activities:[],campaigns:[],discarded:[],approaches:[],settings:{provider:'',providerDoc:'',providerAddress:'',providerContact:'',deposit:100,outreachTemplate:'',approachDailyLimit:null},updatedAt:new Date().toISOString()}}
const str=(v,max=4000)=>typeof v==='string'?v.slice(0,max):typeof v==='number'?String(v):'';
const pick=(raw,keys)=>Object.fromEntries(keys.map(k=>[k,str(raw?.[k])]));
const enumVal=(v,list,fallback)=>list.includes(v)?v:fallback;
const amount=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e11?v:null;
const array=(x,max)=>Array.isArray(x)?x.slice(0,max):[];
const unique=items=>{const seen=new Set();return items.filter(x=>x.id&&!seen.has(x.id)&&(seen.add(x.id),true))};
function normalizeDiscarded(raw){
 const seenId=new Set(),seenKey=new Set(),out=[];
 for(const r of array(raw,5000)){
  const e=pick(r,['id','candidateId','name','city','uf','phone','reason','createdAt']);
  e.candidateId=e.candidateId.slice(0,200);e.name=e.name.slice(0,180);e.city=e.city.slice(0,120);e.uf=e.uf.slice(0,2).toUpperCase();e.phone=phoneNumber(e.phone);e.reason=enumVal(e.reason,['manual','no-whatsapp'],'manual');
  if(!e.candidateId&&!e.phone&&!e.name)continue;
  if(!e.id)e.id='discarded:'+(e.candidateId||e.phone+':'+norm(e.name)+':'+norm(e.city));
  const key=e.candidateId?'id:'+e.candidateId:'phone:'+e.phone+':'+norm(e.name)+':'+norm(e.city);
  if(seenId.has(e.id)||seenKey.has(key))continue;
  seenId.add(e.id);seenKey.add(key);out.push(e);
 }
 return out;
}
export function normalizeLead(raw={}){
 const l=pick(raw,['id','name','person','cpfCnpj','email','city','uf','niche','phone','website','social','source','sourceUrl','checkedAt','sourceRelease','sourceId','address','stage','consent','consentNote','verified','whatsapp','notes','pain','goal','nextDate','nextAction','createdAt','updatedAt','lostReason']);
 l.id=l.id.slice(0,200);l.name=l.name.slice(0,180);l.uf=l.uf.slice(0,2).toUpperCase();l.stage=enumVal(l.stage,Object.keys(STAGES),'pesquisar');l.consent=enumVal(l.consent,['yes','no','unknown'],'unknown');
 if(l.consent==='yes'&&!l.consentNote.trim())l.consent='unknown';if(l.consent==='no')l.stage='encerrado';
 l.verified=enumVal(l.verified,['pending','missing','social','exists'],'pending');l.whatsapp=enumVal(l.whatsapp,['yes','no','unknown'],'unknown');l.priority=enumVal(raw.priority,['alta','normal','baixa'],'normal');l.estimatedCents=amount(raw.estimatedCents);l.archived=raw.archived===true;
 return l;
}
export function normalizeState(raw={}){
 const s=emptyState();s.leads=unique(array(raw.leads,5000).map(normalizeLead).filter(l=>l.name));
 s.tasks=unique(array(raw.tasks,15000).map(r=>({...pick(r,['id','leadId','title','dueDate','createdAt','updatedAt']),priority:enumVal(r.priority,['alta','normal','baixa'],'normal'),done:r.done===true})).filter(t=>t.title&&validDate(t.dueDate)));
 s.projects=unique(array(raw.projects,5000).map(r=>({...pick(r,['id','leadId','proposalId','name','scope','dueDate','previewUrl','liveUrl','notes','createdAt','updatedAt','acceptedAt','contractSignedAt']),status:enumVal(r.status,Object.keys(PROJECT_STAGES),'materiais'),valueCents:amount(r.valueCents),checklist:CHECKLIST.map((_,i)=>r.checklist?.[i]===true)})).filter(p=>p.name));
 const proposalFields=['id','leadId','number','client','clientDoc','clientRep','clientAddress','clientContact','provider','providerDoc','providerAddress','providerContact','project','scope','hosting','maintenance','createdAt','updatedAt','sentAt','acceptedAt'];
 s.proposals=unique(array(raw.proposals,5000).map(r=>({...pick(r,proposalFields),priceCents:amount(r.priceCents),deposit:100,days:Math.max(1,Math.min(365,parseInt(r.days)||10)),validity:Math.max(1,Math.min(365,parseInt(r.validity)||7)),revisions:Math.max(0,Math.min(20,parseInt(r.revisions)===0?0:parseInt(r.revisions)||2)),status:enumVal(r.status,['rascunho','enviada','aceita','recusada'],'rascunho')})));
 s.receivables=unique(array(raw.receivables,15000).map(r=>({...pick(r,['id','leadId','projectId','proposalId','title','dueDate','notes','createdAt','asaasId','asaasCustomerId','asaasStatus','asaasInvoiceUrl','asaasPixPayload','asaasPixQrCode','asaasUpdatedAt']),amountCents:amount(r.amountCents),asaasValueCents:amount(r.asaasValueCents),canceled:r.canceled===true})).filter(r=>r.title&&r.amountCents>0&&validDate(r.dueDate)));
 const receivableIds=new Set(s.receivables.map(x=>x.id));
 s.payments=unique(array(raw.payments,30000).map(r=>({...pick(r,['id','receivableId','date','note','createdAt']),amountCents:amount(r.amountCents)})).filter(p=>p.amountCents>0&&validDate(p.date)&&receivableIds.has(p.receivableId)));
 s.activities=unique(array(raw.activities,25000).map(r=>pick(r,['id','leadId','type','text','createdAt'])).filter(r=>r.text));
 s.campaigns=unique(array(raw.campaigns,200).map(r=>({...pick(r,['id','name','city','uf','niche','nicheId','template','createdAt']),status:'draft',archived:r.archived===true,recipients:unique(array(r.recipients,160).map(x=>({...pick(x,['id','leadId','name','phone','message'])}))).filter(x=>x.leadId&&x.message)})));
 s.discarded=normalizeDiscarded(raw.discarded);
 s.approaches=normalizeApproaches(raw.approaches);
 s.settings={...s.settings,...pick(raw.settings,['provider','providerDoc','providerAddress','providerContact'])};s.settings.deposit=100;
 s.settings.outreachTemplate=str(raw.settings?.outreachTemplate,2000);
 s.settings.approachDailyLimit=normalizeApproachLimit(raw.settings?.approachDailyLimit);
 s.updatedAt=str(raw.updatedAt)||s.updatedAt;
 // Preserve old dates as one actionable task without duplicating on reload.
 for(const l of s.leads)if(validDate(l.nextDate)&&!s.tasks.some(t=>t.id==='legacy-next:'+l.id))s.tasks.push({id:'legacy-next:'+l.id,leadId:l.id,title:l.nextAction||'Retomar e conferir a ficha',dueDate:l.nextDate,priority:l.priority,done:false,createdAt:l.createdAt||s.updatedAt});
 return s;
}
function normalizeApproachLimit(v){const n=typeof v==='string'&&v.trim()!==''?Number(v):v;return Number.isSafeInteger(n)&&n>=1&&n<=50?n:null}
function normalizeApproaches(raw){
 const seenLead=new Set(),out=[];
 for(const r of array(raw,25000)){
  const e=pick(r,['id','leadId','date','createdAt']);e.id=e.id.slice(0,200);e.leadId=e.leadId.slice(0,200);
  if(!e.id||!e.leadId||!validDate(e.date)||seenLead.has(e.leadId))continue;
  seenLead.add(e.leadId);out.push(e);
 }
 return out.sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
}
export function approachForLead(state,leadId){return (state?.approaches||[]).find(a=>a.leadId===leadId)||null}
export function approachesOn(state,day=today()){return (state?.approaches||[]).filter(a=>a.date===day)}
export function approachLimit(state,day=today()){
 const manual=normalizeApproachLimit(state?.settings?.approachDailyLimit);if(manual)return manual;
 const first=(state?.approaches||[]).map(a=>a.date).filter(validDate).sort()[0];if(!first||day<first)return 8;
 const elapsed=Math.round((Date.parse(day+'T12:00:00Z')-Date.parse(first+'T12:00:00Z'))/86400000);
 if(elapsed<=1)return 8;if(elapsed<=6)return 12;return 20;
}
export function approachHistory(state,days=7,day=today()){
 const out=[];const base=new Date(day+'T12:00:00Z');
 for(let i=days-1;i>=0;i--){const d=new Date(base);d.setUTCDate(d.getUTCDate()-i);const date=d.toISOString().slice(0,10);out.push({date,count:approachesOn(state,date).length,limit:approachLimit(state,date)})}
 return out;
}
export function recordApproach(state,leadId,now=new Date()){
 if(!state||!leadId)return null;
 if(!Array.isArray(state.approaches))state.approaches=[];
 const existing=approachForLead(state,leadId);if(existing)return {approach:existing,created:false,count:approachesOn(state,today(now)).length,limit:approachLimit(state,today(now))};
 const approach={id:uid('approach'),leadId,date:today(now),createdAt:now.toISOString()};state.approaches.push(approach);
 const lead=(state.leads||[]).find(l=>l.id===leadId);if(lead&&['pesquisar','autorizado'].includes(lead.stage)&&lead.consent!=='no'){lead.stage='conversa';lead.updatedAt=now.toISOString()}
 activity(state,leadId,'Abordagem registrada.','abordagem');
 return {approach,created:true,count:approachesOn(state,approach.date).length,limit:approachLimit(state,approach.date)};
}
export function undoApproach(state,approachId){
 if(!state||!approachId)return false;const before=(state.approaches||[]).length;
 state.approaches=(state.approaches||[]).filter(a=>a.id!==approachId);return state.approaches.length<before;
}
export function fromLegacy(leads,proposal){const s=normalizeState({leads});if(proposal?.client){const p={...proposal,id:'legacy-proposal',number:'LEGADO',status:'rascunho',priceCents:null};try{p.priceCents=cents(proposal.price)}catch{}s.proposals=normalizeState({proposals:[p]}).proposals}return s}
export function findDuplicate(leads,candidate,ignoreId=''){
 return leads.find(l=>l.id!==ignoreId&&(l.id===candidate.id||norm(l.name)===norm(candidate.name)&&norm(l.city)===norm(candidate.city)&&norm(l.uf)===norm(candidate.uf)&&(!phoneNumber(l.phone)||!phoneNumber(candidate.phone)||phoneNumber(l.phone)===phoneNumber(candidate.phone))));
}
export function canContact(l){return !!l&&!l.archived&&l.consent==='yes'&&!!l.consentNote.trim()&&isMobile(l.phone)&&l.whatsapp!=='no'}
export function isLandline(v){const n=phoneNumber(v);return !!n&&n.length===12}
export function isMobile(v){const n=phoneNumber(v);return !!n&&n.length===13&&n[3]!=='0'&&n[4]==='9'}
export function semWhatsapp(l){return !l||l.whatsapp==='no'||!phoneNumber(l.phone)}
export function isDiscarded(state,candidate){
 if(!state||!candidate)return false;
 const phone=phoneNumber(candidate.phone),name=norm(candidate.name),city=norm(candidate.city),uf=norm(candidate.uf);
 return (state.discarded||[]).some(e=>(e.candidateId&&candidate.id&&e.candidateId===candidate.id)||(phone&&e.phone===phone&&((name&&norm(e.name)===name)||(city&&norm(e.city)===city&&(!uf||!e.uf||norm(e.uf)===uf)))));
}
export function isApproachable(state,candidate){
 if(!candidate||!isMobile(candidate.phone)||candidate.whatsapp==='no'||isDiscarded(state,candidate))return false;
 const saved=findDuplicate(state?.leads||[],candidate);
 return !saved||(saved.whatsapp!=='no'&&!isDiscarded(state,saved));
}
function discardedEntry(candidate,reason='manual'){
 return {id:uid('discarded'),candidateId:String(candidate.id||'').slice(0,200),name:String(candidate.name||'').slice(0,180),city:String(candidate.city||'').slice(0,120),uf:String(candidate.uf||'').slice(0,2).toUpperCase(),phone:phoneNumber(candidate.phone),reason,createdAt:new Date().toISOString()};
}
export function discardLead(state,candidate){
 if(!state||!candidate||isDiscarded(state,candidate))return null;
 if(!Array.isArray(state.discarded))state.discarded=[];
 const entry=discardedEntry(candidate,'manual');state.discarded.push(entry);
 const saved=findDuplicate(state.leads||[],candidate),phone=phoneNumber(candidate.phone),removed=[];
 for(const campaign of state.campaigns||[]){
  for(let i=campaign.recipients.length-1;i>=0;i--){
   const r=campaign.recipients[i];
   if((saved&&r.leadId===saved.id)||r.leadId===candidate.id||(phone&&phoneNumber(r.phone)===phone)){removed.push({campaignId:campaign.id,index:i,recipient:r});campaign.recipients.splice(i,1)}
  }
 }
 return {entryId:entry.id,removed:removed.reverse()};
}
export function undoDiscard(state,token){
 if(!state||!token?.entryId)return false;
 const before=(state.discarded||[]).length;state.discarded=(state.discarded||[]).filter(e=>e.id!==token.entryId);
 if(state.discarded.length===before)return false;
 for(const item of token.removed||[]){const campaign=(state.campaigns||[]).find(c=>c.id===item.campaignId);if(campaign&&!campaign.recipients.some(r=>r.id===item.recipient.id))campaign.recipients.splice(Math.min(item.index,campaign.recipients.length),0,item.recipient)}
 return true;
}
export function deleteLead(s,id){
 const lead=s.leads.find(l=>l.id===id);if(!lead)return false;
 if(lead.whatsapp==='no'&&!isDiscarded(s,lead)){if(!Array.isArray(s.discarded))s.discarded=[];s.discarded.push(discardedEntry(lead,'no-whatsapp'))}
 s.leads=s.leads.filter(l=>l.id!==id);
 s.tasks=s.tasks.filter(t=>t.leadId!==id);
 s.activities=s.activities.filter(a=>a.leadId!==id);
 for(const p of s.proposals)if(p.leadId===id)p.leadId='';
 for(const p of s.projects)if(p.leadId===id)p.leadId='';
 for(const r of s.receivables)if(r.leadId===id)r.leadId='';
 for(const c of s.campaigns)c.recipients=c.recipients.filter(r=>r.leadId!==id);
 return true;
}
export function ensureProposalReceivable(s,p){
 if(!p||p.status!=='aceita'||!(p.priceCents>0))return null;
 const existing=s.receivables.find(r=>r.proposalId===p.id&&!r.canceled);
 if(existing)return existing;
 const r={id:uid('receivable'),leadId:p.leadId||'',projectId:'',proposalId:p.id,title:p.project||'Landing page',dueDate:today(),notes:'',createdAt:new Date().toISOString(),amountCents:p.priceCents,canceled:false};
 s.receivables.push(r);activity(s,p.leadId,'Conta criada da proposta '+p.number+': '+money(p.priceCents),'financeiro');return r;
}
export function activity(s,leadId,text,type='nota'){s.activities.push({id:uid('activity'),leadId:leadId||'',text,type,createdAt:new Date().toISOString()})}
export function nextTask(s,leadId){return s.tasks.filter(t=>!t.done&&t.leadId===leadId).sort((a,b)=>a.dueDate.localeCompare(b.dueDate))[0]}
export function received(s,r){return s.payments.filter(p=>p.receivableId===r.id).reduce((sum,p)=>sum+p.amountCents,0)}
export function remaining(s,r){return r.canceled?0:Math.max(0,r.amountCents-received(s,r))}
export function recordPayment(s,id,value,date,note=''){
 const r=s.receivables.find(r=>r.id===id);if(!r||r.canceled)throw Error('Conta a receber indisponível.');if(!Number.isSafeInteger(value)||value<=0||value>remaining(s,r))throw Error('Informe um recebimento maior que zero e até o saldo pendente.');if(!validDate(date)||date>today())throw Error('Confira a data do recebimento: não pode ser futura.');
 const p={id:uid('payment'),receivableId:id,amountCents:value,date,note,createdAt:new Date().toISOString()};s.payments.push(p);activity(s,r.leadId,'Recebimento registrado: '+money(value)+' · '+r.title,'financeiro');return p;
}
export function metrics(s,day=today()){
 const leads=s.leads.filter(l=>!l.archived);const won=leads.filter(l=>l.stage==='cliente').length,lost=leads.filter(l=>l.stage==='encerrado').length;
 const paid=new Map();let receivedTotal=0;
 for(const p of s.payments){paid.set(p.receivableId,(paid.get(p.receivableId)||0)+p.amountCents);receivedTotal+=p.amountCents}
 let outstanding=0,overdueAmount=0;
 for(const r of s.receivables){const rem=r.canceled?0:Math.max(0,r.amountCents-(paid.get(r.id)||0));outstanding+=rem;if(r.dueDate<day)overdueAmount+=rem}
 return {contacts:leads.length,active:leads.filter(l=>!['cliente','encerrado'].includes(l.stage)).length,won,lost,winRate:won+lost?Math.round(won/(won+lost)*100):null,dueTasks:s.tasks.filter(t=>!t.done&&t.dueDate<=day).length,overdueTasks:s.tasks.filter(t=>!t.done&&t.dueDate<day).length,outstanding,overdueAmount,received:receivedTotal,openProjects:s.projects.filter(p=>!['entregue','pausado'].includes(p.status)).length};
}
export function csv(leads){const fields=['name','person','phone','email','city','uf','niche','stage','pain','goal','consent','consentNote','source','sourceUrl','checkedAt'];const cell=v=>{let text=String(v??'');if(/^[\s]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"'};return '\ufeff'+[fields.map(cell).join(';'),...leads.map(l=>fields.map(f=>cell(l[f])).join(';')),cell(ATTRIBUTION)].join('\r\n')}
export function calendar(tasks){const escape=v=>String(v).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Clicau//Agenda//PT-BR','CALSCALE:GREGORIAN'];for(const t of tasks.filter(t=>!t.done&&validDate(t.dueDate))){const end=new Date(t.dueDate+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+1);lines.push('BEGIN:VEVENT','UID:'+escape(t.id)+'@clicau','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z'),'DTSTART;VALUE=DATE:'+t.dueDate.replace(/-/g,''),'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replace(/-/g,''),'SUMMARY:'+escape(t.title),'END:VEVENT')}lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n'}
export function exportBackup(state){return {app:'clicau-crm',version:2,exportedAt:new Date().toISOString(),attribution:ATTRIBUTION,state}}
export function parseBackup(raw){if(raw?.version===1&&Array.isArray(raw.leads))return fromLegacy(raw.leads,raw.proposal);if(raw?.version===2&&raw?.state&&Array.isArray(raw.state.leads))return normalizeState(raw.state);throw Error('Este arquivo não é um backup reconhecido da Clicau.')}
export function mergeBackup(current,incoming){
 const out=normalizeState(current),other=normalizeState(incoming),leadMap=new Map(),projectMap=new Map(),proposalMap=new Map(),receivableMap=new Map();let added=0,skipped=0;
 for(const l of other.leads){const duplicate=findDuplicate(out.leads,l);if(duplicate){leadMap.set(l.id,duplicate.id);skipped++;if(l.whatsapp==='no'&&duplicate.whatsapp!=='no'&&!isDiscarded(out,l))out.discarded.push(discardedEntry(l,'no-whatsapp'));continue}out.leads.push(l);leadMap.set(l.id,l.id);added++}
 const remap=(collection,map,extra={})=>{for(const raw of other[collection]){const existing=out[collection].find(x=>x.id===raw.id);if(existing){map?.set(raw.id,existing.id);continue}const item={...raw};if(item.leadId)item.leadId=leadMap.get(item.leadId)||item.leadId;for(const [key,mapping]of Object.entries(extra))if(item[key])item[key]=mapping.get(item[key])||item[key];out[collection].push(item);map?.set(item.id,item.id)}};
 remap('proposals',proposalMap);remap('projects',projectMap,{proposalId:proposalMap});remap('tasks');remap('receivables',receivableMap,{projectId:projectMap});remap('payments',null,{receivableId:receivableMap});remap('activities');
 for(const campaign of other.campaigns)if(!out.campaigns.some(c=>c.id===campaign.id))out.campaigns.push({...campaign,recipients:campaign.recipients.map(r=>({...r,leadId:leadMap.get(r.leadId)||r.leadId}))});
 out.discarded=normalizeDiscarded([...(out.discarded||[]),...(other.discarded||[])]);
 for(const a of other.approaches||[]){const leadId=leadMap.get(a.leadId)||a.leadId;if(!out.approaches.some(x=>x.id===a.id||x.leadId===leadId))out.approaches.push({...a,leadId})}
 if(out.settings.approachDailyLimit==null&&other.settings.approachDailyLimit!=null)out.settings.approachDailyLimit=other.settings.approachDailyLimit;
 for(const key of ['provider','providerDoc','providerAddress','providerContact'])if(!out.settings[key]?.trim()&&other.settings[key])out.settings[key]=other.settings[key];
 return {state:normalizeState(out),added,skipped};
}
export function renderMessage(text,values={}){return text.replace(/\[([^\]]+)\]/g,(match,key)=>String(values[key]??'').trim()||match)}
export function missingVariables(text){return [...new Set([...text.matchAll(/\[([^\]]+)\]/g)].map(x=>x[1]))]}
