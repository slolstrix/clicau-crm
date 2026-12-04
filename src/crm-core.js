export const STAGES={pesquisar:'A conferir',autorizado:'Contato autorizado',conversa:'Em conversa',previa:'Prévia',proposta:'Proposta',cliente:'Cliente',encerrado:'Encerrado'};
export const PROJECT_STAGES={materiais:'Aguardando materiais',producao:'Em produção',revisao:'Em revisão',entregue:'Entregue',pausado:'Pausado'};
export const CHECKLIST=['Briefing confirmado','Conteúdo e fotos autorizados','Layout aprovado','Desenvolvimento concluído','Revisão em celular e computador','Domínio e hospedagem conferidos','Aceite registrado','Arquivos e acessos entregues'];
export const ATTRIBUTION='Fontes por ficha: Overture Maps (CDLA/Apache) https://docs.overturemaps.org/attribution/ ; © OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright';
export const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function safeUrl(v){try{const u=new URL(String(v));return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
export function phoneNumber(v){let n=String(v??'').split(/[;,/]/)[0].replace(/\D/g,'');if(n.length===10||n.length===11)n='55'+n;return /^55[1-9]\d{9,10}$/.test(n)?n:''}
export function today(date=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)}
export function validDate(v){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v}
export const dateBR=v=>validDate(v)?v.split('-').reverse().join('/'):'Sem data';
export const money=c=>c===null||c===undefined?'A combinar':(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function cents(v){if(v===null||v===undefined||String(v).trim()==='')return null;let s=String(v).trim().replace(/^R\$\s*/,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(s))throw Error('Informe um valor válido, como 500,00.');const n=Math.round(Number(s)*100);if(!Number.isSafeInteger(n)||n>1e11)throw Error('Valor fora do limite.');return n}
export const uid=(prefix='item')=>prefix+':'+crypto.randomUUID();
export function emptyState(){return {version:2,leads:[],tasks:[],projects:[],proposals:[],receivables:[],payments:[],activities:[],campaigns:[],settings:{provider:'',providerDoc:'',providerAddress:'',providerContact:'WhatsApp +55 19 90000-0000',deposit:50,outreachTemplate:'',prepareCampaignOnSearch:false},updatedAt:new Date().toISOString()}}
const str=(v,max=4000)=>typeof v==='string'?v.slice(0,max):typeof v==='number'?String(v):'';
const pick=(raw,keys)=>Object.fromEntries(keys.map(k=>[k,str(raw?.[k])]));
const enumVal=(v,list,fallback)=>list.includes(v)?v:fallback;
const amount=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e11?v:null;
const array=(x,max)=>Array.isArray(x)?x.slice(0,max):[];
const unique=items=>{const seen=new Set();return items.filter(x=>x.id&&!seen.has(x.id)&&(seen.add(x.id),true))};
export function normalizeLead(raw={}){
 const l=pick(raw,['id','name','person','email','city','uf','niche','phone','website','social','source','sourceUrl','checkedAt','sourceRelease','sourceId','address','stage','consent','consentNote','verified','notes','pain','goal','nextDate','nextAction','createdAt','updatedAt','lostReason']);
 l.id=l.id.slice(0,200);l.name=l.name.slice(0,180);l.uf=l.uf.slice(0,2).toUpperCase();l.stage=enumVal(l.stage,Object.keys(STAGES),'pesquisar');l.consent=enumVal(l.consent,['yes','no','unknown'],'unknown');
 if(l.consent==='yes'&&!l.consentNote.trim())l.consent='unknown';if(l.consent==='no')l.stage='encerrado';
 l.verified=enumVal(l.verified,['pending','missing','social','exists'],'pending');l.priority=enumVal(raw.priority,['alta','normal','baixa'],'normal');l.estimatedCents=amount(raw.estimatedCents);l.archived=raw.archived===true;
 return l;
}
export function normalizeState(raw={}){
 const s=emptyState();s.leads=unique(array(raw.leads,5000).map(normalizeLead).filter(l=>l.name));
 s.tasks=unique(array(raw.tasks,15000).map(r=>({...pick(r,['id','leadId','title','dueDate','createdAt','updatedAt']),priority:enumVal(r.priority,['alta','normal','baixa'],'normal'),done:r.done===true})).filter(t=>t.title&&validDate(t.dueDate)));
 s.projects=unique(array(raw.projects,5000).map(r=>({...pick(r,['id','leadId','proposalId','name','scope','dueDate','previewUrl','liveUrl','notes','createdAt','updatedAt','acceptedAt','contractSignedAt']),status:enumVal(r.status,Object.keys(PROJECT_STAGES),'materiais'),valueCents:amount(r.valueCents),checklist:CHECKLIST.map((_,i)=>r.checklist?.[i]===true)})).filter(p=>p.name));
 const proposalFields=['id','leadId','number','client','clientDoc','clientRep','clientAddress','clientContact','provider','providerDoc','providerAddress','providerContact','project','scope','hosting','maintenance','createdAt','updatedAt','sentAt','acceptedAt'];
 s.proposals=unique(array(raw.proposals,5000).map(r=>({...pick(r,proposalFields),priceCents:amount(r.priceCents),deposit:Number.isFinite(Number(r.deposit))?Math.min(99,Math.max(1,Number(r.deposit))):50,days:Math.max(1,Math.min(365,parseInt(r.days)||10)),validity:Math.max(1,Math.min(365,parseInt(r.validity)||7)),revisions:Math.max(0,Math.min(20,parseInt(r.revisions)===0?0:parseInt(r.revisions)||2)),status:enumVal(r.status,['rascunho','enviada','aceita','recusada'],'rascunho')})));
 s.receivables=unique(array(raw.receivables,15000).map(r=>({...pick(r,['id','leadId','projectId','title','dueDate','notes','createdAt']),amountCents:amount(r.amountCents),canceled:r.canceled===true})).filter(r=>r.title&&r.amountCents>0&&validDate(r.dueDate)));
 const receivableIds=new Set(s.receivables.map(x=>x.id));
 s.payments=unique(array(raw.payments,30000).map(r=>({...pick(r,['id','receivableId','date','note','createdAt']),amountCents:amount(r.amountCents)})).filter(p=>p.amountCents>0&&validDate(p.date)&&receivableIds.has(p.receivableId)));
 s.activities=unique(array(raw.activities,25000).map(r=>pick(r,['id','leadId','type','text','createdAt'])).filter(r=>r.text));
 s.campaigns=unique(array(raw.campaigns,200).map(r=>({...pick(r,['id','name','city','uf','niche','nicheId','template','createdAt']),status:'draft',archived:r.archived===true,recipients:unique(array(r.recipients,160).map(x=>({...pick(x,['id','leadId','name','phone','message'])}))).filter(x=>x.leadId&&x.message)})));
 s.settings={...s.settings,...pick(raw.settings,['provider','providerDoc','providerAddress','providerContact'])};if(!s.settings.providerContact)s.settings.providerContact='WhatsApp +55 19 90000-0000';s.settings.deposit=Math.min(99,Math.max(1,Number(raw.settings?.deposit)||50));
 s.settings.outreachTemplate=str(raw.settings?.outreachTemplate,2000);s.settings.prepareCampaignOnSearch=raw.settings?.prepareCampaignOnSearch===true;
 s.updatedAt=str(raw.updatedAt)||s.updatedAt;
 // Preserve old dates as one actionable task without duplicating on reload.
 for(const l of s.leads)if(validDate(l.nextDate)&&!s.tasks.some(t=>t.id==='legacy-next:'+l.id))s.tasks.push({id:'legacy-next:'+l.id,leadId:l.id,title:l.nextAction||'Retomar e conferir a ficha',dueDate:l.nextDate,priority:l.priority,done:false,createdAt:l.createdAt||s.updatedAt});
 return s;
}
export function fromLegacy(leads,proposal){const s=normalizeState({leads});if(proposal?.client){const p={...proposal,id:'legacy-proposal',number:'LEGADO',status:'rascunho',priceCents:null};try{p.priceCents=cents(proposal.price)}catch{}s.proposals=normalizeState({proposals:[p]}).proposals}return s}
export function findDuplicate(leads,candidate,ignoreId=''){
 return leads.find(l=>l.id!==ignoreId&&(l.id===candidate.id||norm(l.name)===norm(candidate.name)&&norm(l.city)===norm(candidate.city)&&norm(l.uf)===norm(candidate.uf)&&(!phoneNumber(l.phone)||!phoneNumber(candidate.phone)||phoneNumber(l.phone)===phoneNumber(candidate.phone))));
}
export function canContact(l){return !!l&&!l.archived&&l.consent==='yes'&&!!l.consentNote.trim()&&!!phoneNumber(l.phone)}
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
 return {contacts:leads.length,active:leads.filter(l=>!['cliente','encerrado'].includes(l.stage)).length,won,lost,winRate:won+lost?Math.round(won/(won+lost)*100):null,dueTasks:s.tasks.filter(t=>!t.done&&t.dueDate<=day).length,overdueTasks:s.tasks.filter(t=>!t.done&&t.dueDate<day).length,outstanding:s.receivables.reduce((n,r)=>n+remaining(s,r),0),overdueAmount:s.receivables.filter(r=>r.dueDate<day).reduce((n,r)=>n+remaining(s,r),0),received:s.payments.reduce((n,p)=>n+p.amountCents,0),openProjects:s.projects.filter(p=>!['entregue','pausado'].includes(p.status)).length};
}
export function csv(leads){const fields=['name','person','phone','email','city','uf','niche','stage','pain','goal','consent','consentNote','source','sourceUrl','checkedAt'];const cell=v=>{let text=String(v??'');if(/^[\s]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"'};return '\ufeff'+[fields.map(cell).join(';'),...leads.map(l=>fields.map(f=>cell(l[f])).join(';')),cell(ATTRIBUTION)].join('\r\n')}
export function calendar(tasks){const escape=v=>String(v).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Clicau//Agenda//PT-BR','CALSCALE:GREGORIAN'];for(const t of tasks.filter(t=>!t.done&&validDate(t.dueDate))){const end=new Date(t.dueDate+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+1);lines.push('BEGIN:VEVENT','UID:'+escape(t.id)+'@clicau','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z'),'DTSTART;VALUE=DATE:'+t.dueDate.replace(/-/g,''),'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replace(/-/g,''),'SUMMARY:'+escape(t.title),'END:VEVENT')}lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n'}
export function exportBackup(state){return {app:'clicau-crm',version:2,exportedAt:new Date().toISOString(),attribution:ATTRIBUTION,state}}
export function parseBackup(raw){if(raw?.version===1&&Array.isArray(raw.leads))return fromLegacy(raw.leads,raw.proposal);if(raw?.version===2&&raw?.state&&Array.isArray(raw.state.leads))return normalizeState(raw.state);throw Error('Este arquivo não é um backup reconhecido da Clicau.')}
export function mergeBackup(current,incoming){
 const out=normalizeState(current),other=normalizeState(incoming),leadMap=new Map(),projectMap=new Map(),proposalMap=new Map(),receivableMap=new Map();let added=0,skipped=0;
 for(const l of other.leads){const duplicate=findDuplicate(out.leads,l);if(duplicate){leadMap.set(l.id,duplicate.id);skipped++;continue}out.leads.push(l);leadMap.set(l.id,l.id);added++}
 const remap=(collection,map,extra={})=>{for(const raw of other[collection]){const existing=out[collection].find(x=>x.id===raw.id);if(existing){map?.set(raw.id,existing.id);continue}const item={...raw};if(item.leadId)item.leadId=leadMap.get(item.leadId)||item.leadId;for(const [key,mapping]of Object.entries(extra))if(item[key])item[key]=mapping.get(item[key])||item[key];out[collection].push(item);map?.set(item.id,item.id)}};
 remap('proposals',proposalMap);remap('projects',projectMap,{proposalId:proposalMap});remap('tasks');remap('receivables',receivableMap,{projectId:projectMap});remap('payments',null,{receivableId:receivableMap});remap('activities');
 for(const campaign of other.campaigns)if(!out.campaigns.some(c=>c.id===campaign.id))out.campaigns.push({...campaign,recipients:campaign.recipients.map(r=>({...r,leadId:leadMap.get(r.leadId)||r.leadId}))});
 for(const key of ['provider','providerDoc','providerAddress','providerContact'])if(!out.settings[key]?.trim()&&other.settings[key])out.settings[key]=other.settings[key];
 return {state:normalizeState(out),added,skipped};
}
export function renderMessage(text,values={}){return text.replace(/\[([^\]]+)\]/g,(match,key)=>String(values[key]??'').trim()||match)}
export function missingVariables(text){return [...new Set([...text.matchAll(/\[([^\]]+)\]/g)].map(x=>x[1]))]}
