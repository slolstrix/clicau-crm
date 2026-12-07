import {icon} from './crm-icons.js?v=20261206-hotfix3';
import {STAGES,PROJECT_STAGES,CHECKLIST,esc,norm,safeUrl,phoneNumber,formatPhone,today,dateBR,validDate,money,cents,uid,normalizeLead,normalizeState,findDuplicate,canContact,activity,nextTask,received,remaining,recordPayment,metrics,csv,calendar,exportBackup,parseBackup,mergeBackup,renderMessage,missingVariables,semWhatsapp,deleteLead,ensureProposalReceivable,approachForLead,approachesOn,approachLimit,recordApproach,undoApproach} from './crm-core.js?v=20261206-hotfix3';
import {CRMStore} from './crm-store.js?v=20261206-hotfix3';
import {documentHTML,DEFAULT_SCOPE,DEFAULT_HOSTING} from './crm-documents.js?v=20261206-hotfix3';
import {tourSteps} from './i18n.js?v=20261206-hotfix3';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store=new CRMStore(renderStorage),state=()=>store.state;let research,campaigns,researchLoading,campaignsLoading,flow=[],flowLoading,leadNames=new Map(),messageLeadSignature='',messageValues={},selectedMessage='',currentTab='visao',listView=true,editorKind='',editorId='',editorContext='',ready=false,asaasConnected=null,asaasRefreshing=false,asaasLastRefresh=0,asaasDialogReceivable='';
const titles={visao:'Início',funil:'Contatos',agenda:'Agenda',projetos:'Projetos',financeiro:'Financeiro',mensagens:'Mensagens',campanhas:'Campanhas',propostas:'Propostas',buscar:'Buscar',ajustes:'Ajustes'};
function toast(text,options={}){const box=$('#toast');box.innerHTML='';const span=document.createElement('span');span.textContent=text;box.append(span);if(options.actionLabel&&options.onAction){const button=document.createElement('button');button.type='button';button.className='toast-action';button.textContent=options.actionLabel;button.onclick=()=>{box.hidden=true;options.onAction()};box.append(button)}box.hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>box.hidden=true,options.ms||5000)}
const btn=(action,label,id='',cls='secondary')=>`<button type="button" class="${cls}" data-action="${action}" ${id?`data-id="${esc(id)}"`:''}${action==='wa-message'?'disabled':''}>${action==='wa-message'?'WhatsApp bloqueado':label}</button>`;
const empty=(title,action='',label='')=>`<div class="compact-empty screen-empty"><span>${esc(title)}</span>${action?btn(action,label,'','secondary'):''}</div>`;
const badge=(text,cls='')=>`<span class="badge ${cls}">${esc(text)}</span>`;
const phoneLink=(phone,name='',leadId='')=>{const n=phoneNumber(phone);return n?`<button type="button" class="phone-link" data-whatsapp="${esc(n)}" ${leadId?`data-lead-id="${esc(leadId)}"`:''} aria-label="Abrir WhatsApp${name?' de '+esc(name):''}">${esc(formatPhone(phone))}</button>`:esc(formatPhone(phone))};
let whatsappChoiceLeadId='';
function openWhatsAppChoice(number,leadId=''){if(store.demo){toast('Demonstração isolada: WhatsApp não abre.');return}const n=phoneNumber(number);if(!n)return;whatsappChoiceLeadId=leadId||'';$('#whatsapp-choice-number').textContent=formatPhone(n);$('#whatsapp-desktop').href='whatsapp://send?phone='+n;$('#whatsapp-web').href='https://web.whatsapp.com/send?phone='+n;renderWhatsAppApproach();const d=$('#whatsapp-choice');if(!d.open)d.showModal()}
function renderWhatsAppApproach(){const box=$('#whatsapp-approach');if(!box)return;const lead=state().leads.find(l=>l.id===whatsappChoiceLeadId);if(!lead||lead.consent==='no'){box.hidden=true;box.innerHTML='';return}const done=approachForLead(state(),lead.id),count=approachesOn(state()).length,limit=approachLimit(state());box.hidden=false;box.innerHTML=done?'<span>Abordagem registrada em '+dateBR(done.date)+'</span>':'<span>Abordagens hoje: <b>'+count+'/'+limit+'</b></span>'+btn('mark-approach','Registrar abordagem',lead.id,'secondary whatsapp-approach-button')}
async function markApproach(id){
 const s=state(),lead=s.leads.find(l=>l.id===id);if(!lead)return;
 if(approachForLead(s,id)){toast('Abordagem já registrada.');renderWhatsAppApproach();return}
 const count=approachesOn(s).length,limit=approachLimit(s);
 if(count>=limit&&!await ask('Limite de hoje atingido',count+'/'+limit+' abordagens. Registrar mesmo assim?','Registrar'))return;
 const result=recordApproach(s,id);commit(result.count>=result.limit?'Limite de hoje atingido: '+result.count+'/'+result.limit+'.':result.count>=result.limit-1?'Perto do limite: '+result.count+'/'+result.limit+'.':'Abordagem registrada: '+result.count+'/'+result.limit+'.');
 renderWhatsAppApproach();if($('#editor').open&&editorKind==='lead-view')openLead(id);
}
const leadName=id=>leadNames.get(id)||state().leads.find(l=>l.id===id)?.name||'Sem contato';
const phoneCell=l=>!l.phone?'':semWhatsapp(l)?'<a class="phone-link" href="tel:+'+phoneNumber(l.phone)+'">'+esc(formatPhone(l.phone))+'</a>':phoneLink(l.phone,l.name,l.id);
const daysSince=iso=>{const t=Date.parse(iso||'');return Number.isNaN(t)?null:Math.floor((Date.now()-t)/86400000)};
function paradoDias(s,l,lastActivity){if(['cliente','encerrado'].includes(l.stage))return 0;const last=lastActivity??s.activities.filter(a=>a.leadId===l.id).map(a=>a.createdAt).sort().at(-1)??l.createdAt;const d=daysSince(last);return d!=null&&d>=7?d:0}
function leadWorkIndex(s){const next=new Map(),last=new Map();for(const t of s.tasks){if(t.done||!t.leadId)continue;const current=next.get(t.leadId);if(!current||t.dueDate<current.dueDate)next.set(t.leadId,t)}for(const a of s.activities){if(!a.leadId)continue;const current=last.get(a.leadId);if(!current||a.createdAt>current)last.set(a.leadId,a.createdAt)}return {next,last}}
const leadSearchCache=new WeakMap();
function leadSearchText(l){const fields=[l.name,l.person,l.city,l.niche,l.pain,l.notes],cached=leadSearchCache.get(l);if(cached&&cached.fields.every((v,i)=>v===fields[i]))return cached.text;const text=norm(fields.join(' '));leadSearchCache.set(l,{fields,text});return text}
const activeLeads=()=>state().leads.filter(l=>!l.archived);
function commit(message){store.save();renderCurrent();if(message)toast(message)}
function download(name,body,type='application/json'){const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function backup(){download('clicau-crm-'+today()+'.json',JSON.stringify(exportBackup(state()),null,2));toast('Backup baixado.')}
function setMenu(open,restore=false){$('#sidebar').inert=!open&&innerWidth<=800;$('#sidebar').classList.toggle('open',open);$('#mobile-menu').setAttribute('aria-expanded',String(open));$('#menu-backdrop').hidden=!open;document.body.classList.toggle('menu-open',open);$('#main-content').inert=open;if(open)$('#close-menu').focus();else if(restore)$('#mobile-menu').focus()}
function tab(name){
 if(name==='main-content'){const main=$('#main-content');main.setAttribute('tabindex','-1');main.focus();return}
 if(!titles[name])name='visao';const fromMenu=$('#sidebar').classList.contains('open');currentTab=name;
 $$('.tab-panel').forEach(p=>p.hidden=p.id!=='tab-'+name);
 $$('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===name);if(b.classList.contains('nav-item')){if(b.dataset.tab===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');b.setAttribute('aria-controls','tab-'+b.dataset.tab)}});
 location.hash=name;setMenu(false);const group=$('#tools-nav');if(group&&['mensagens','campanhas','buscar','ajustes'].includes(name))group.open=true;document.title='Clicau CRM — '+titles[name];renderCurrent();if(name==='buscar')void ensureResearch();if(name==='campanhas')void ensureCampaigns();if(name==='mensagens')void ensureFlow();if(['financeiro','ajustes'].includes(name)&&asaasConnected===null)void loadAsaasStatus();
 window.scrollTo(0,0);if(fromMenu){const heading=$('#tab-'+name+' h1');heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}
}
function renderStorage(){
 let actions=store.demo?'<span class="badge">Demonstração · dados fictícios</span><a class="button compact secondary" href="/studio">Voltar ao CRM real</a>':'';if(store.mode==='signin')actions='<a class="button compact blue" href="/signin-with-chatgpt?return_to=/studio" target="_top">Entrar</a>';if(store.pending||store.localFailed)actions+=btn('backup','Baixar cópia');if(store.pending&&!store.conflict)actions+=btn('retry','Sincronizar');if(store.conflict)actions+=btn('reload-cloud','Recarregar');if(store.mode==='cloud'&&actions)actions+='<a class="text-button" href="/signout-with-chatgpt?return_to=/studio" target="_top">Sair</a>';
 $('#storage-banner').hidden=!actions;
 $('#storage-banner').innerHTML=actions?`<div class="button-row">${actions}</div>`:'';
}
const metric=(label,value,caption,accent=false,cls='')=>`<article class="metric ${accent?'accent':''} ${cls}"><span>${esc(label)}</span><strong>${esc(value)}</strong>${caption?`<small>${esc(caption)}</small>`:''}</article>`;
function taskRows(tasks,compact=false){return tasks.length?tasks.map(t=>`<article class="list-row task-row ${t.done?'completed':''}"><button class="task-check" data-action="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done?'Reabrir':'Concluir'} tarefa ${esc(t.title)}">${t.done?icon('check'):''}</button><button class="row-main text-button" data-action="edit-task" data-id="${esc(t.id)}"><b>${esc(t.title)}</b><small>${esc(leadName(t.leadId))}</small></button><div class="row-end">${badge(t.done?'Concluída':(t.dueDate<today()?'Atrasada · ':t.dueDate===today()?'Hoje · ':'')+dateBR(t.dueDate),!t.done&&t.dueDate<today()?'danger':t.dueDate===today()?'blue-badge':'')}${!compact&&t.priority==='alta'?badge('Prioridade alta','warm'):''}</div></article>`).join(''):empty('Nenhum retorno aqui.')}
function renderOverview(){
 const s=state(),leads=activeLeads(),day=today();
 const due=s.tasks.filter(t=>!t.done&&t.dueDate<=day).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||['alta','normal','baixa'].indexOf(a.priority)-['alta','normal','baixa'].indexOf(b.priority));
 const projectsAll=s.projects.filter(p=>!['entregue','pausado'].includes(p.status));
 const projects=projectsAll.filter(p=>p.dueDate&&p.dueDate<=day).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
 const work=leadWorkIndex(s);const without=leads.filter(l=>!['cliente','encerrado'].includes(l.stage)&&!work.next.has(l.id));
 const m=metrics(s);
 const stat=(tab,value,label,alert)=>'<button type="button" class="home-stat'+(alert?' is-alert':'')+'" data-tab="'+tab+'"><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span>'+(alert?'<em>'+esc(alert)+'</em>':'')+'</button>';
 const summary='<section class="home-summary" aria-label="Resumo">'
  +stat('funil',leads.length,'Contatos')
  +stat('agenda',due.length,'Retornos',m.overdueTasks?m.overdueTasks+(m.overdueTasks===1?' atrasado':' atrasados'):'')
  +stat('projetos',projectsAll.length,'Projetos ativos')
  +stat('financeiro',money(m.outstanding),'A receber',m.overdueAmount>0?money(m.overdueAmount)+' vencido':'')
  +'</section>';
 const start='<div class="button-row">'+btn('new-lead','Novo contato','','blue')+'<button type="button" class="home-ghost" data-tab="buscar">Buscar empresas</button></div>';
 const approachCount=approachesOn(s,day).length,approachMax=approachLimit(s,day),lastApproach=[...approachesOn(s,day)].at(-1);
 const approachPanel='<section class="approach-panel'+(approachCount>=approachMax?' is-limit':approachCount>=approachMax-1?' is-near':'')+'" aria-label="Abordagens de hoje"><div class="approach-main"><span>Abordagens hoje</span><strong>'+approachCount+'/'+approachMax+'</strong></div><div class="approach-progress" role="progressbar" aria-label="Abordagens de hoje" aria-valuemin="0" aria-valuemax="'+approachMax+'" aria-valuenow="'+Math.min(approachCount,approachMax)+'"><i style="width:'+Math.min(100,approachMax?approachCount/approachMax*100:0)+'%"></i></div>'+(lastApproach?btn('undo-approach','Desfazer última',lastApproach.id,'secondary approach-undo'):'')+'</section>';
 const funnelCounts=Object.fromEntries(Object.keys(STAGES).map(k=>[k,0]));
 leads.forEach(l=>{if(l.stage in funnelCounts)funnelCounts[l.stage]++});
 const funnelMax=Math.max(1,...Object.values(funnelCounts));
 const funnel='<section class="home-funnel" aria-label="Funil"><h2>Funil</h2><div class="home-funnel-grid">'
  +Object.entries(STAGES).map(([key,label])=>{const n=funnelCounts[key];return '<button type="button" class="home-funnel-stage'+(n?'':' is-zero')+'" data-tab="funil" data-stage="'+key+'" style="--p:'+Math.round(n/funnelMax*100)+'%" aria-label="'+esc(label)+': '+n+(n===1?' contato':' contatos')+'"><strong>'+n+'</strong><span>'+esc(label)+'</span></button>'}).join('')
  +'</div></section>';
 if(!leads.length&&!due.length&&!projectsAll.length){
  $('#overview').innerHTML='<section class="home-hero"><img src="/assets/simbolo.svg" alt=""><h2>Pronto para começar.</h2>'+start+'</section>'+approachPanel+funnel;return}
 const focus=due[0];
 $('#overview').innerHTML=summary+approachPanel
  +(focus?'<section class="home-focus'+(focus.dueDate<day?' is-overdue':'')+'"><span class="badge blue-badge">'+(focus.dueDate<day?'Retorno atrasado':'Próxima ação')+'</span><h2>'+esc(focus.title)+'</h2><p>'+esc(leadName(focus.leadId))+' · '+dateBR(focus.dueDate)+'</p><div class="button-row">'+(focus.leadId?btn('edit-lead','Abrir',focus.leadId,'blue'):btn('edit-task','Abrir',focus.id,'blue'))+btn('toggle-task','Concluir',focus.id)+'</div></section>'
        :'<section class="home-hero home-hero--calm"><h2>Nada para hoje.</h2>'+start+'</section>')
  +funnel
  +(due.length>1?'<section class="home-section"><h2>Hoje e atrasados <span class="home-count">'+(due.length-1)+'</span></h2><div class="home-rows">'+taskRows(due.slice(1,6),true)+'</div></section>':'')
  +(without.length?'<section class="home-section"><h2>Sem retorno <span class="home-count">'+without.length+'</span></h2><div class="record-list">'+without.slice(0,5).map(l=>'<div class="record-row"><span><b>'+esc(l.name)+'</b><small>'+esc(STAGES[l.stage])+'</small></span>'+btn('edit-lead','Abrir',l.id)+'</div>').join('')+'</div></section>':'')
  +(projects.length?'<section class="home-section"><h2>Entregas <span class="home-count">'+projects.length+'</span></h2><div class="record-list">'+projects.slice(0,5).map(p=>'<div class="record-row"><span><b>'+esc(p.name)+'</b><small'+(p.dueDate<day?' class="is-late"':'')+'>'+esc(PROJECT_STAGES[p.status])+' · '+dateBR(p.dueDate)+'</small></span>'+btn('edit-project','Abrir',p.id)+'</div>').join('')+'</div></section>':'');
}
function filteredLeads(){const query=norm($('#lead-filter').value),stage=$('#stage-filter').value,priority=$('#priority-filter').value,archive=$('#archived-filter').checked;return state().leads.filter(l=>l.archived===archive&&(!stage||l.stage===stage)&&(!priority||l.priority===priority)&&(!query||leadSearchText(l).includes(query)))}
function leadCard(l,t,parado){
 return '<article class="lead-card">'+(l.consent==='no'?'<div class="card-top">'+badge('Não contatar','danger')+'</div>':'')+'<button class="text-button card-name" data-action="edit-lead" data-id="'+esc(l.id)+'">'+esc(l.name)+'</button>'+(l.phone?'<p class="contact-phone">'+phoneCell(l)+'</p>':'')+(l.pain?'<p class="pain">'+esc(l.pain)+'</p>':'')+'<div class="next-action '+(t&&t.dueDate<today()?'late':'')+'">'+(t?(t.dueDate<today()?'Atrasado · ':'')+dateBR(t.dueDate)+' · '+esc(t.title):parado?'Parado há '+parado+' dias · Sem retorno':'Sem retorno')+'</div><div class="button-row lead-card-actions">'+btn('delete-lead','Excluir',l.id,'secondary lead-delete')+'</div></article>';
}
function renderPipeline(){
 const s=state(),list=filteredLeads(),work=leadWorkIndex(s);let active=0;for(const l of s.leads)if(!l.archived)active++;
 $('#lead-count').textContent=active;$('#saved-total').textContent=active;
 const day=today();let late=0;for(const t of s.tasks)if(!t.done&&t.dueDate<day)late++;
 $('#contacts-summary').textContent=active?(active+(active===1?' contato':' contatos')+(late?' · '+late+(late===1?' retorno atrasado':' retornos atrasados'):'')):'Nenhum contato';
 $('#view-toggle').textContent=listView?'Colunas':'Lista';
 if(!list.length){$('#pipeline').innerHTML=s.leads.length?empty('Nada aqui.'):empty('Nenhum contato.');return}
 if(listView){$('#pipeline').innerHTML='<div class="record-list contact-list">'+list.map(l=>{const t=work.next.get(l.id),parado=t?0:paradoDias(s,l,work.last.get(l.id));return '<article class="record-row"><button class="row-main text-button" data-action="edit-lead" data-id="'+esc(l.id)+'"><b>'+esc(l.name)+'</b><small>'+esc([STAGES[l.stage],l.city].filter(Boolean).join(' · '))+'</small></button><span class="contact-phone">'+phoneCell(l)+'</span><span class="contact-return '+(t&&t.dueDate<day?'late':'')+'">'+(t?(t.dueDate<day?'Atrasado · ':'')+dateBR(t.dueDate)+' · '+esc(t.title):parado?'Parado há '+parado+' dias':'Sem retorno')+'</span>'+btn('delete-lead','Excluir',l.id,'secondary lead-delete')+'</article>'}).join('')+'</div>';return}
 const stageFilter=$('#stage-filter').value,groups=new Map(Object.keys(STAGES).map(k=>[k,[]]));
 for(const l of list)groups.get(l.stage)?.push(l);
 $('#pipeline').innerHTML='<div class="pipeline">'+Object.entries(STAGES).filter(([key])=>!stageFilter||key===stageFilter).map(([key,label])=>{const items=groups.get(key)||[];return '<section class="pipeline-column"><div class="column-heading"><span class="stage-dot stage-'+key+'"></span><h2>'+esc(label)+'</h2><b>'+items.length+'</b></div>'+items.map(l=>leadCard(l,work.next.get(l.id),paradoDias(s,l,work.last.get(l.id)))).join('')+'</section>'}).join('')+'</div>';
}
function renderTasks(){const day=today(),open=state().tasks.filter(t=>!t.done),late=open.filter(t=>t.dueDate<day).length,due=open.filter(t=>t.dueDate===day).length;$('#agenda-summary').textContent=open.length?(open.length+(open.length===1?' retorno aberto':' retornos abertos')+(due?' · '+due+' hoje':'')+(late?' · '+late+(late===1?' atrasado':' atrasados'):'')):'Nada aberto';const f=$('#task-filter').value,list=state().tasks.filter(t=>f==='concluidas'?t.done:!t.done&&(f==='hoje'?t.dueDate===day:f==='atrasadas'?t.dueDate<day:f==='futuras'?t.dueDate>day:true)).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||(['alta','normal','baixa'].indexOf(a.priority)-['alta','normal','baixa'].indexOf(b.priority)));$('#task-list').innerHTML=list.length?'<div class="panel">'+taskRows(list)+'</div>':taskRows(list)}
function renderProjects(){const active=state().projects.filter(p=>!['entregue','pausado'].includes(p.status)).length;$('#projects-summary').textContent=state().projects.length?(active+(active===1?' projeto ativo':' projetos ativos')):'Nenhum projeto';const filter=$('#project-filter').value,projects=state().projects.filter(p=>!filter||p.status===filter);$('#project-list').innerHTML=projects.length?projects.map(p=>{const done=p.checklist.filter(Boolean).length,client=p.leadId?leadName(p.leadId):'',due=validDate(p.dueDate)?p.dueDate:'',overdue=due&&due<today()&&p.status!=='entregue',badgeCls=p.status==='entregue'?'success':p.status==='pausado'?'':'blue-badge';return `<article class="panel project-card" data-status="${esc(p.status)}"><div class="card-top">${badge(PROJECT_STAGES[p.status],badgeCls)}</div><h2 title="${esc(p.name)}">${esc(p.name)}</h2>${client?`<p class="muted small" title="${esc(client)}">${esc(client)}</p>`:''}${p.valueCents!=null||due?`<dl class="card-meta">${p.valueCents!=null?`<div><dt>Valor</dt><dd>${money(p.valueCents)}</dd></div>`:''}${due?`<div><dt>Entrega</dt><dd${overdue?' class="is-overdue"':''}>${dateBR(due)}${overdue?' · atrasado':''}</dd></div>`:''}</dl>`:''}<div class="progress-label"><span>Checklist</span><b>${done}/${CHECKLIST.length}</b></div><div class="progress-track${done===CHECKLIST.length?' is-complete':''}" role="progressbar" aria-label="Checklist" aria-valuemin="0" aria-valuemax="${CHECKLIST.length}" aria-valuenow="${done}"><i style="width:${done/CHECKLIST.length*100}%"></i></div><div class="button-row">${btn('edit-project','Abrir projeto',p.id)}${safeUrl(p.previewUrl)?`<a href="${esc(safeUrl(p.previewUrl))}" target="_blank" rel="noopener" class="button secondary">Prévia</a>`:''}</div></article>`}).join(''):empty('Nenhum projeto aqui.')}

function asaasStatusLabel(status){return {PENDING:'Asaas aguardando',OVERDUE:'Asaas vencida',CONFIRMED:'Asaas confirmado',RECEIVED:'Asaas recebido',RECEIVED_IN_CASH:'Asaas recebido',REFUNDED:'Asaas estornada',DELETED:'Asaas cancelada'}[status]||'Asaas'}
function renderAsaasStatus(){
 const label=asaasConnected===null?'Conferindo Asaas':asaasConnected?'Asaas conectado':'Asaas não conectado';
 const main=$('#asaas-status'),settings=$('#asaas-settings-status'),disconnect=$('#asaas-disconnect');
 if(main){main.textContent=label;main.classList.toggle('is-connected',asaasConnected===true)}
 if(settings){settings.textContent=asaasConnected===null?'Conferindo':asaasConnected?'Conectado':'Não conectado';settings.classList.toggle('is-connected',asaasConnected===true)}
 if(disconnect)disconnect.hidden=asaasConnected!==true;
}
async function asaasRequest(path,options={}){
 let response,data={};
 try{response=await fetch(path,{headers:{'Content-Type':'application/json'},...options});data=await response.json().catch(()=>({}))}
 catch{throw Error('Não foi possível falar com o servidor local do CRM.')}
 if(!response.ok){const error=Error(data.error||'Não foi possível concluir no Asaas.');error.code=data.code||'';throw error}
 return data;
}
async function loadAsaasStatus(){
 if(store.demo){asaasConnected=false;renderAsaasStatus();return}
 try{const data=await asaasRequest('/api/asaas/status');asaasConnected=data.connected===true}
 catch{asaasConnected=false}
 renderAsaasStatus();
}
function applyAsaasCharge(r,charge){
 r.asaasId=charge.id||r.asaasId||'';r.asaasCustomerId=charge.customerId||r.asaasCustomerId||'';
 r.asaasStatus=charge.status||r.asaasStatus||'';r.asaasInvoiceUrl=charge.invoiceUrl||r.asaasInvoiceUrl||'';
 r.asaasPixPayload=charge.pixPayload||r.asaasPixPayload||'';r.asaasPixQrCode=charge.pixQrCodeImage||r.asaasPixQrCode||'';
 r.asaasValueCents=charge.valueCents??r.asaasValueCents??null;r.asaasUpdatedAt=new Date().toISOString();
}
function openAsaasCharge(r){
 asaasDialogReceivable=r.id;
 $('#asaas-charge-meta').textContent=leadName(r.leadId)+' · '+money(r.asaasValueCents??remaining(state(),r))+' · vence '+dateBR(r.dueDate);
 const qr=$('#asaas-qr');
 if(r.asaasPixQrCode){qr.src='data:image/png;base64,'+r.asaasPixQrCode;qr.hidden=false}else{qr.removeAttribute('src');qr.hidden=true}
 $('#asaas-copy-pix').disabled=!r.asaasPixPayload;
 const invoice=$('#asaas-invoice');invoice.href=safeUrl(r.asaasInvoiceUrl)||'#';invoice.hidden=!safeUrl(r.asaasInvoiceUrl);
 const dialog=$('#asaas-charge');if(!dialog.open)dialog.showModal();
}
async function chargeAsaas(id){if(store.demo){toast('Demonstração isolada: cobrança desativada.');return}
 const s=state(),r=s.receivables.find(x=>x.id===id),lead=s.leads.find(x=>x.id===r?.leadId);
 if(!r||remaining(s,r)<=0)return;
 if(!lead){toast('Vincule um cliente à conta para cobrar no Asaas.');return}
 if(asaasConnected===null)await loadAsaasStatus();
 if(!asaasConnected){toast('Asaas não conectado.');tab('ajustes');return}
 const value=remaining(s,r),dueDate=r.dueDate<today()?today():r.dueDate;
 if(!await ask('Cobrar no Asaas?',lead.name+' · '+money(value)+' · vence '+dateBR(dueDate),'Cobrar'))return;
 const proposal=[...s.proposals].reverse().find(x=>x.leadId===lead.id&&x.clientDoc);
 const data=await asaasRequest('/api/asaas/charge',{method:'POST',body:JSON.stringify({
  externalReference:'clicau-receivable:'+r.id,
  customer:{externalReference:'clicau-lead:'+lead.id,name:lead.name,phone:lead.phone,cpfCnpj:lead.cpfCnpj||proposal?.clientDoc||''},
  valueCents:value,dueDate,description:r.title,
 })});
 applyAsaasCharge(r,data.charge);activity(s,r.leadId,'Cobrança Asaas criada: '+money(value),'financeiro');
 commit(data.existing?'Cobrança já existia no Asaas.':'Cobrança Pix criada.');openAsaasCharge(r);
}
async function refreshAsaasCharge(id,manual=false){
 const s=state(),r=s.receivables.find(x=>x.id===id);
 if(!r?.asaasId)return false;
 const data=await asaasRequest('/api/asaas/charge?id='+encodeURIComponent(r.asaasId));
 applyAsaasCharge(r,data.charge);
 let changed=true;
 if(['RECEIVED','RECEIVED_IN_CASH'].includes(data.charge.status)&&remaining(s,r)>0){
  const value=Math.min(remaining(s,r),data.charge.valueCents||remaining(s,r));
  recordPayment(s,r.id,value,today(),'Asaas');
 }
 if(manual)commit('Status atualizado: '+asaasStatusLabel(data.charge.status)+'.');
 return changed;
}
async function refreshAsaasStatuses(manual=false){
 if(asaasRefreshing||asaasConnected!==true)return;
 const now=Date.now();if(!manual&&now-asaasLastRefresh<60000)return;
 const charged=state().receivables.filter(r=>r.asaasId&&!r.canceled&&remaining(state(),r)>0);
 if(!charged.length)return;
 asaasRefreshing=true;asaasLastRefresh=now;
 try{
  let changed=false;
  for(const r of charged)changed=await refreshAsaasCharge(r.id)||changed;
  if(changed)commit(manual?'Status do Asaas atualizado.':'');
 }catch(error){if(manual)toast(error.message)}
 finally{asaasRefreshing=false}
}
function renderFinance(){
 renderAsaasStatus();if(currentTab==='financeiro')void refreshAsaasStatuses();
 const s=state(),m=metrics(s),f=$('#finance-filter').value,total=s.receivables.filter(r=>!r.canceled).reduce((sum,r)=>sum+r.amountCents,0);
 const pct=total>0?Math.min(100,Math.round(m.received/total*100)):0;
 $('#finance-metrics').innerHTML='<div class="fin-hero-main"><span class="fin-hero-label">Falta receber</span><strong class="fin-hero-value">'+money(m.outstanding)+'</strong><div class="fin-progress" role="progressbar" aria-label="Recebido do combinado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div><small class="fin-hero-caption">'+(total>0?pct+'% recebido':'Nada combinado ainda.')+'</small></div>'
  +'<dl class="fin-hero-side"><div><dt>Combinado</dt><dd>'+money(total)+'</dd></div><div><dt>Recebido</dt><dd'+(m.received>0?' class="is-received"':'')+'>'+money(m.received)+'</dd></div><div><dt>Vencido</dt><dd'+(m.overdueAmount>0?' class="is-overdue"':'')+'>'+money(m.overdueAmount)+'</dd></div></dl>';
 const paidByReceivable=new Map();for(const p of s.payments)paidByReceivable.set(p.receivableId,(paidByReceivable.get(p.receivableId)||0)+p.amountCents);const remainingFast=r=>r.canceled?0:Math.max(0,r.amountCents-(paidByReceivable.get(r.id)||0));const rows=s.receivables.filter(r=>f==='todas'?true:f==='recebidas'?!r.canceled&&remainingFast(r)===0:f==='atrasadas'?remainingFast(r)>0&&r.dueDate<today():remainingFast(r)>0).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
 $('#finance-count').textContent=rows.length||'';
 $('#receivable-list').innerHTML=rows.length?rows.map(r=>{
  const rem=remainingFast(r),rec=paidByReceivable.get(r.id)||0,overdue=rem>0&&r.dueDate<today(),paid=!r.canceled&&rem===0;
  return '<article class="fin-account'+(overdue?' is-overdue':paid?' is-paid':r.canceled?' is-canceled':'')+'">'
   +'<div class="fin-account-main"><b>'+esc(r.title)+'</b><small>'+esc(leadName(r.leadId))+'</small>'
   +(r.canceled?badge('Cancelada'):paid?badge('Recebida','success'):r.asaasId?badge(asaasStatusLabel(r.asaasStatus),r.asaasStatus==='OVERDUE'?'danger':'blue-badge'):'')
   +(rec>0&&rem>0?'<div class="fin-account-progress" role="progressbar" aria-label="Recebido desta conta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.min(100,Math.round(rec/r.amountCents*100))+'"><i style="width:'+Math.min(100,Math.round(rec/r.amountCents*100))+'%"></i></div>':'')
   +'</div>'
   +'<div class="fin-account-due">'+badge((overdue?'Vencida · ':'')+dateBR(r.dueDate),overdue?'danger':'')+'</div>'
   +'<div class="fin-account-amount"><strong>'+money(rem>0?rem:r.amountCents)+'</strong>'+(rem>0&&rec>0?'<small>de '+money(r.amountCents)+'</small>':'')+'</div>'
   +((rem>0||(!r.canceled&&!rec))?'<div class="button-row fin-actions">'+(rem>0&&!r.asaasId?btn('asaas-charge','Cobrar no Asaas',r.id,'blue'):'')+(rem>0&&r.asaasId?btn('asaas-open','Ver Pix',r.id,'blue')+btn('asaas-refresh','Atualizar',r.id):'')+(rem>0?btn('payment','Recebi',r.id,r.asaasId?'secondary':'secondary'):'')+(!r.canceled&&!rec&&!r.asaasId?btn('cancel-receivable','Cancelar',r.id,'fin-ghost-danger'):'')+'</div>':'')
   +'</article>';
 }).join(''):'<div class="fin-empty screen-empty"><span>'+(s.receivables.length?'Nada neste filtro.':'Nenhuma conta ainda.')+'</span>'+'</div>';
 $('#payment-count').textContent=s.payments.length||'';
 const receivableTitles=new Map(s.receivables.map(r=>[r.id,r.title]));$('#payment-list').innerHTML=s.payments.length?[...s.payments].reverse().map(p=>'<div class="fin-payment"><div class="fin-payment-main"><b>'+money(p.amountCents)+'</b><small>'+esc(receivableTitles.get(p.receivableId)||'Conta')+' · '+dateBR(p.date)+(p.note?' · '+esc(p.note):'')+'</small></div>'+btn('reverse-payment','Corrigir',p.id,'fin-ghost')+'</div>').join(''):'<p class="fin-empty">Nada recebido ainda.</p>';
}
function populateLeadSelect(select,emptyText='Nenhum'){const signature=emptyText+'\u0000'+state().leads.map(l=>l.id+'\u0001'+l.name+'\u0001'+(l.archived?1:0)).join('\u0002');if(signature===messageLeadSignature)return;messageLeadSignature=signature;const value=select.value;select.innerHTML=`<option value="">${esc(emptyText)}</option>`+state().leads.map(l=>`<option value="${esc(l.id)}">${esc(l.name)}${l.archived?' (arquivado)':''}</option>`).join('');select.value=value}
function valuesForLead(){const l=state().leads.find(l=>l.id===$('#message-lead').value),v={...messageValues};if(l){v.nome=l.person||v.nome;v.empresa=l.name;v['dificuldade que você contou']=l.pain||v['dificuldade que você contou'];v.serviço=l.niche||v.serviço}return v}
function currentMessage(){return flow.find(m=>m.shortcut===selectedMessage)||flow[0]}
function messageField(key,values){return '<label class="variable-label">'+esc(key)+'<input data-variable="'+esc(key)+'" value="'+esc(values[key]??'')+'"></label>'}
function bindMessageFields(){$$('#tab-mensagens [data-variable]').forEach(input=>input.oninput=()=>{messageValues[input.dataset.variable]=input.value;updateMessagePreview()})}
function updateMessagePreview(){const m=currentMessage();if(!m)return;const values=valuesForLead(),missing=missingVariables(m.text).filter(key=>!String(values[key]??'').trim());$('#message-preview').textContent=renderMessage(m.text,values);const box=$('#message-missing');box.hidden=!missing.length;box.textContent=missing.length?'Falta: '+missing.join(', '):'';const others=[...new Set(flow.flatMap(x=>missingVariables(x.text)))].filter(k=>!missingVariables(m.text).includes(k));const filled=others.filter(k=>String(values[k]??'').trim()).length;$('#message-more-count').textContent=filled?' · '+filled+' preenchido'+(filled>1?'s':''):''}
function renderMessageWork(){const m=currentMessage();if(!m)return;selectedMessage=m.shortcut;const values=valuesForLead(),vars=missingVariables(m.text),others=[...new Set(flow.flatMap(x=>missingVariables(x.text)))].filter(k=>!vars.includes(k));$('#message-title').textContent=m.when||m.shortcut;$('#message-shortcut').textContent='/'+m.shortcut;$('#message-copy').dataset.id=m.shortcut;$('#message-fields').innerHTML=vars.length?vars.map(k=>messageField(k,values)).join(''):'<p class="msg-ready">Pronta para copiar.</p>';$('#message-variables').innerHTML=others.map(k=>messageField(k,values)).join('');bindMessageFields();updateMessagePreview()}
function renderMessageList(){const query=norm($('#message-filter').value).replace(/^\//,''),messages=flow.filter(m=>(m._search||(m._search=norm(m.shortcut+' '+m.when+' '+m.text))).includes(query));$('#messages-summary').textContent=messages.length+(messages.length===1?' modelo':' modelos');$('#message-list').innerHTML=messages.length?messages.map(m=>'<button type="button" role="option" aria-selected="'+String(m.shortcut===selectedMessage)+'" class="msg-model'+(m.shortcut===selectedMessage?' is-on':'')+'" data-message="'+esc(m.shortcut)+'"><span>'+esc(m.when||m.shortcut)+'</span><small>/'+esc(m.shortcut)+'</small></button>').join(''):'<p class="msg-none">Nenhum modelo.</p>'}
function renderMessages(){if(!selectedMessage&&flow.length)selectedMessage=flow[0].shortcut;renderMessageList();renderMessageWork()}
function messageProblems(shortcut){const v=valuesForLead();return missingVariables(flow.find(m=>m.shortcut===shortcut)?.text||'').filter(key=>!String(v[key]??'').trim())}
function messageText(shortcut){return renderMessage(flow.find(m=>m.shortcut===shortcut)?.text||'',valuesForLead())}
function renderProposals(){const open=state().proposals.filter(p=>['rascunho','enviada'].includes(p.status)).length,accepted=state().proposals.filter(p=>p.status==='aceita').length;$('#proposals-summary').textContent=state().proposals.length?((open?open+(open===1?' aberta':' abertas'):'Nenhuma aberta')+(accepted?' · '+accepted+(accepted===1?' aceita':' aceitas'):'')):'Nenhuma proposta';const labels={rascunho:'Rascunho',enviada:'Enviada',aceita:'Aceita',recusada:'Recusada'};$('#proposal-list').innerHTML=state().proposals.length?[...state().proposals].reverse().map(p=>{const client=p.client||(p.leadId?leadName(p.leadId):'');return `<article class="panel project-card" data-status="${esc(p.status)}"><div class="card-top">${badge(labels[p.status]||p.status,'status-'+p.status)}<small class="muted">${esc(p.number)}</small></div><h2 title="${esc(p.project||'Landing page')}">${esc(p.project||'Landing page')}</h2>${client?`<p class="muted" title="${esc(client)}">${esc(client)}</p>`:''}<dl class="card-meta proposal-terms"><div><dt>Valor</dt><dd class="proposal-price${p.priceCents==null?' is-unset':''}">${money(p.priceCents)}</dd></div><div><dt>Prazo</dt><dd>${esc(p.days)} dias</dd></div></dl><div class="button-row">${btn('edit-proposal','Abrir proposta',p.id)}${p.status==='aceita'?btn('project-from-proposal','Criar projeto',p.id,'blue'):''}</div></article>`}).join(''):empty('Nenhuma proposta ainda.')}
function renderSettings(){renderAsaasStatus();const f=$('#settings-form');if(!f.contains(document.activeElement))for(const field of f.elements)if(field.name)field.value=state().settings[field.name]??'';const legacy=store.demo?{old:{leads:[],proposals:[]},local:null}:store.legacy();$('#legacy-import').innerHTML=(legacy.old.leads.length||legacy.old.proposals.length?`<p class="small">${legacy.old.leads.length} contatos · ${legacy.old.proposals.length} propostas</p>${btn('import-legacy','Importar')}`:'')+(legacy.local&&(legacy.local.leads.length||legacy.local.proposals.length)?`${btn('import-local','Importar locais')}`:'')}
function renderCounts(){const s=state();leadNames=new Map(s.leads.map(l=>[l.id,l.name]));let active=0;for(const l of s.leads)if(!l.archived)active++;$('#lead-count').textContent=active;$('#saved-total').textContent=active;const chip=$('#saved-chip');if(chip)chip.hidden=!active;let prepared=0;for(const c of s.campaigns)if(!c.archived)prepared+=c.recipients.length;$('#campaign-count').textContent=prepared}
function renderCurrent(){if(!ready)return;renderCounts();switch(currentTab){case'visao':renderOverview();break;case'funil':renderPipeline();break;case'agenda':renderTasks();break;case'projetos':renderProjects();break;case'financeiro':renderFinance();break;case'mensagens':populateLeadSelect($('#message-lead'),'Selecionar');renderMessages();break;case'propostas':renderProposals();break;case'campanhas':campaigns?.render();break;case'ajustes':renderSettings();break;case'buscar':research?.refresh();break}}
async function ensureResearch(){if(research)return research;if(!researchLoading)researchLoading=import('./crm-research.js?v=20261206-hotfix3').then(m=>m.initResearch({getState:state,onSave:()=>commit(),toast})).then(x=>{research=x;if(currentTab==='buscar')research.refresh();return x}).catch(()=>{researchLoading=null;toast('Buscar indisponível.')});return researchLoading}
async function ensureCampaigns(){if(campaigns)return campaigns;if(!campaignsLoading)campaignsLoading=import('./crm-outreach.js?v=20261206-hotfix3').then(m=>{campaigns=m.initCampaigns({getState:state,onSave:()=>commit(),toast,download});if(currentTab==='campanhas')campaigns.render();return campaigns}).catch(()=>{campaignsLoading=null;toast('Campanhas indisponíveis.')});return campaignsLoading}
async function ensureFlow(){if(flow.length)return flow;if(!flowLoading)flowLoading=fetch('/assets/funil-mensagens.json').then(async r=>{if(!r.ok)throw Error();flow=(await r.json()).messages||[];if(flow.length&&!selectedMessage)selectedMessage=flow[0].shortcut;if(currentTab==='mensagens')renderMessages();return flow}).catch(()=>{flowLoading=null;toast('Mensagens indisponíveis.');return flow});return flowLoading}
const options=(obj,value)=>Object.entries(obj).map(([k,label])=>`<option value="${esc(k)}" ${k===String(value)?'selected':''}>${esc(label)}</option>`).join('');
function field(label,name,value='',type='text',extra=''){return `<label>${label}<input name="${name}" type="${type}" value="${esc(value??'')}" ${extra}></label>`}
function area(label,name,value='',rows=3,extra=''){return `<label>${label}<textarea name="${name}" rows="${rows}" maxlength="4000" ${extra}>${esc(value??'')}</textarea></label>`}
function select(label,name,obj,value=''){return `<label>${label}<select name="${name}" aria-label="${esc(label)}">${options(obj,value)}</select></label>`}
const leadOptions=()=>({'':'Nenhum',...Object.fromEntries(state().leads.map(l=>[l.id,l.name]))});
function editor(kind,title,body,id='',context=''){editorKind=kind;editorId=id;editorContext=context;$('#editor').dataset.kind=kind;$('#editor-title').textContent=title;$('#editor-body').innerHTML=body;$('#editor-error').hidden=true;$('#editor-save').hidden=['help','lead-view'].includes(kind);$('#editor-save').textContent='Salvar';const dialog=$('#editor');if(!dialog.open)dialog.showModal();dialog.scrollTop=0;const target=['lead-view','help'].includes(kind)?$('#editor-title'):$('#editor-body input:not([type=hidden]),#editor-body textarea,#editor-body select');if(target){if(target.tagName==='H2')target.tabIndex=-1;target.focus({preventScroll:true})}}
function contactStatus(s,l,t){
 if(t&&t.dueDate<today())return '<p class="contact-status is-late">Retorno atrasado</p>';
 const parado=paradoDias(s,l);if(parado)return '<p class="contact-status">Parado há '+parado+' dias</p>';
 return '';
}
function openLead(id){
 if(!id){editLead();return}const s=state(),l=s.leads.find(l=>l.id===id);if(!l)return;
 const t=nextTask(s,id),proposals=s.proposals.filter(p=>p.leadId===id),p=proposals.at(-1),accepted=[...proposals].reverse().find(p=>p.status==='aceita'),projects=s.projects.filter(x=>x.leadId===id),project=projects.find(x=>p&&x.proposalId===p.id)||projects.find(x=>!['entregue','pausado'].includes(x.status))||projects.at(-1);
 const notes=s.activities.filter(a=>a.leadId===id),last=[...notes].reverse().find(a=>['conversa','nota'].includes(a.type));
 const proposalLabels={rascunho:'Rascunho',enviada:'Enviada',aceita:'Aceita',recusada:'Recusada'};
 const contextual=l.stage==='encerrado'?btn('edit-lead-fields','Editar etapa',id,'secondary contact-context-action')
  :l.stage==='cliente'?(project?btn('edit-project','Projeto',project.id,'secondary contact-context-action'):accepted?btn('project-from-proposal','Criar projeto',accepted.id,'secondary contact-context-action'):btn('new-project-lead','Criar projeto',id,'secondary contact-context-action'))+btn('receivable-lead','Nova conta',id,'secondary contact-context-action')
  :p&&!['recusada','aceita'].includes(p.status)?btn('accept-proposal','Aceite',p.id,'secondary contact-context-action'):'';
 const otherProposals=proposals.filter(x=>x!==p),otherProjects=projects.filter(x=>x!==project);
 const meta=[l.phone?phoneCell(l):'',badge(STAGES[l.stage],'stage-'+l.stage),l.consent==='no'?badge('Não contatar','danger'):''].filter(Boolean).join('');
 const person=[l.person,l.email].filter(Boolean).map(esc).join(' · ');
 const body='<div class="contact-sheet">'
  +'<div class="contact-meta">'+meta+'</div>'
  +(person?'<p class="contact-person">'+person+'</p>':'')
  +contactStatus(s,l,t)
  +'<div class="contact-actions">'+btn('new-conversation','Conversa',id,'blue')+btn('new-task-lead','Agendar retorno',id)+btn('new-proposal-lead','Nova proposta',id)+'</div>'
  +(l.consent==='no'?'':(()=>{const done=approachForLead(s,id);return '<div class="contact-approach">'+(done?'<span>Abordagem registrada em '+dateBR(done.date)+'</span>'+btn('undo-approach','Desfazer',done.id,'secondary contact-approach-undo'):'<span>Abordagens hoje: <b>'+approachesOn(s).length+'/'+approachLimit(s)+'</b></span>'+btn('mark-approach','Marcar abordagem',id,'secondary'))+'</div>'})())
  +'<section class="contact-summary" aria-label="Resumo do contato"><div class="contact-summary-grid">'
  +'<div class="contact-summary-item"><span>Última conversa</span><b>'+esc(last?last.text:'Nenhuma')+'</b>'+(last?'<small>'+new Date(last.createdAt).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</small>':'')+'</div>'
  +'<div class="contact-summary-item"><span>Próximo retorno</span><b>'+(t?esc(t.title):'Nenhum')+'</b>'+(t?'<small>'+dateBR(t.dueDate)+'</small>'+btn('edit-task','Editar',t.id,'contact-inline-action'):'')+'</div>'
  +'</div>'
  +(p?'<div class="contact-summary-row"><span><small>Proposta '+esc(p.number)+'</small><b>'+money(p.priceCents)+' · '+esc(proposalLabels[p.status]||p.status)+'</b></span>'+btn('edit-proposal','Abrir',p.id,'contact-inline-action')+'</div>':'')
  +(contextual?'<div class="contact-context">'+contextual+'</div>':'')
  +'</section>'
  +((otherProposals.length||otherProjects.length)?'<details class="record-disclosure contact-disclosure"><summary>Outras propostas e projetos</summary><div class="contact-record-list">'+otherProposals.map(x=>'<div class="contact-record"><span><b>'+esc(x.number)+'</b><small>'+esc(proposalLabels[x.status]||x.status)+' · '+money(x.priceCents)+'</small></span>'+btn('edit-proposal','Abrir',x.id,'contact-inline-action')+'</div>').join('')+otherProjects.map(x=>'<div class="contact-record"><span><b>'+esc(x.name)+'</b><small>'+esc(PROJECT_STAGES[x.status])+'</small></span>'+btn('edit-project','Abrir',x.id,'contact-inline-action')+'</div>').join('')+'</div></details>':'')
  +'<details class="record-disclosure contact-disclosure" data-contact-history="'+esc(id)+'"><summary>Histórico ('+notes.length+')</summary><div class="timeline" data-history-body></div>'+btn('new-note','Nota',id)+'</details>'
  +'<details class="record-disclosure contact-disclosure"><summary>Dados</summary><dl class="contact-data"><dt>Necessidade</dt><dd>'+esc(l.pain||'—')+'</dd><dt>Objetivo</dt><dd>'+esc(l.goal||'—')+'</dd><dt>Local</dt><dd>'+esc([l.city,l.uf].filter(Boolean).join('/')||'—')+'</dd><dt>Notas</dt><dd>'+esc(l.notes||'—')+'</dd></dl><div class="button-row contact-data-actions">'+btn('edit-lead-fields','Editar',id)+btn('message-lead','Mensagens',id)+(l.stage!=='encerrado'?btn('lose-lead','Perdido',id):'')+btn('archive-lead',l.archived?'Restaurar':'Arquivar',id)+'</div></details>'
  +'<div class="contact-footer">'+btn('delete-lead','Excluir contato',id,'contact-delete')+btn('close-editor','Fechar','','secondary contact-close')+'</div>'
  +'</div>';
 editor('lead-view',l.name,body,id);
 const history=$('#editor [data-contact-history]');
 if(history)history.addEventListener('toggle',()=>{if(!history.open||history.dataset.loaded)return;history.dataset.loaded='1';history.querySelector('[data-history-body]').innerHTML=[...notes].reverse().map(a=>'<div><small>'+new Date(a.createdAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</small><p>'+esc(a.text)+'</p></div>').join('')},{once:false});
}
function editLead(id=''){
 const l=state().leads.find(l=>l.id===id)||{uf:'SP',stage:'pesquisar',consent:'unknown',priority:'normal',verified:'pending',estimatedCents:null};
 editor('lead',id?'Editar':'Novo contato','<div class="form-grid">'+field('Nome *','name',l.name,'text','required maxlength="180"')+field('WhatsApp','phone',l.phone,'tel','autocomplete="tel" inputmode="tel"')+'</div><details class="record-disclosure" '+(id?'open':'')+'><summary>Mais</summary><div class="form-grid">'+field('Pessoa','person',l.person)+field('CPF/CNPJ','cpfCnpj',l.cpfCnpj)+field('E-mail','email',l.email,'email')+field('Cidade','city',l.city)+field('UF','uf',l.uf,'text','maxlength="2"')+field('Nicho','niche',l.niche)+field('Valor (R$)','estimated',l.estimatedCents==null?'':(l.estimatedCents/100).toFixed(2),'text','inputmode="decimal" ')+select('Etapa','stage',STAGES,l.stage)+select('Prioridade','priority',{alta:'Alta',normal:'Normal',baixa:'Baixa'},l.priority)+'</div>'+area('Necessidade','pain',l.pain,2)+area('Objetivo','goal',l.goal,2)+'<div class="form-grid">'+field('Site','website',l.website,'url','placeholder="https://"')+select('Site','verified',{pending:'A conferir',missing:'Não localizado',social:'Só rede social',exists:'Site próprio'},l.verified)+select('Permissão','consent',{unknown:'Não registrada',yes:'Autorizado',no:'Não contatar'},l.consent)+field('Autorização','consentNote',l.consentNote)+'</div>'+field('Endereço','address',l.address)+field('Fonte','sourceUrl',l.sourceUrl,'url')+area('Notas','notes',l.notes,2)+field('Motivo','lostReason',l.lostReason)+'</details>',id);
}
function openConversation(id){
 const l=state().leads.find(l=>l.id===id);if(!l)return;editor('conversation','Conversa',area('Resumo *','text','',3,'required')+'<div class="form-grid">'+field('Próximo retorno','dueDate','','date')+field('Próxima ação','title')+'</div>','',id);
}
function openTask(id='',leadId=''){const lead=state().leads.find(l=>l.id===leadId);const suggestion=lead?(lead.stage==='proposta'?'Retomar a proposta':lead.stage==='previa'?'Retomar a prévia':'Retomar conversa'):'';const t=state().tasks.find(t=>t.id===id)||{leadId,title:suggestion,dueDate:today(),priority:'normal'};editor('task',id?'Editar retorno':'Agendar retorno','<div class="task-form">'+field('Ação *','title',t.title,'text','required maxlength="200"')+'<div class="due-chips"><button type="button" class="secondary" data-due="0">Hoje</button><button type="button" class="secondary" data-due="1">Amanhã</button><button type="button" class="secondary" data-due="3">Em 3 dias</button><button type="button" class="secondary" data-due="7">Em 7 dias</button></div>'+select('Contato','leadId',leadOptions(),t.leadId)+'<div class="form-grid">'+field('Data *','dueDate',t.dueDate,'date','required')+select('Prioridade','priority',{alta:'Alta',normal:'Normal',baixa:'Baixa'},t.priority)+'</div></div>',id);document.querySelectorAll('[data-due]').forEach(b=>b.onclick=()=>{const d=new Date();d.setDate(d.getDate()+Number(b.dataset.due));$('#editor-form').elements.dueDate.value=today(d)})}
function openProject(id='',leadId='',proposalId=''){
 const proposal=state().proposals.find(p=>p.id===proposalId),lead=state().leads.find(l=>l.id===(proposal?.leadId||leadId));
 const entrega=(()=>{if(!proposal)return '';const base=proposal.acceptedAt&&validDate(proposal.acceptedAt)?new Date(proposal.acceptedAt+'T12:00:00'):new Date();base.setDate(base.getDate()+(proposal.days||7));return today(base)})();
 const p=state().projects.find(p=>p.id===id)||{leadId:proposal?.leadId||leadId,proposalId,name:proposal?.project||(lead?'Landing page — '+lead.name:''),scope:proposal?.scope||DEFAULT_SCOPE,valueCents:proposal?.priceCents??lead?.estimatedCents??50000,dueDate:entrega,status:'materiais',acceptedAt:proposal?.acceptedAt||'',checklist:[]};
 editor('project',id?'Projeto':'Novo projeto','<div class="project-form">'+field('Nome *','name',p.name,'text','required')+'<div class="form-grid">'+select('Cliente','leadId',leadOptions(),p.leadId)+select('Andamento','status',PROJECT_STAGES,p.status)+field('Valor (R$)','value',p.valueCents==null?'':p.valueCents/100,'text','inputmode="decimal" ')+field('Entrega','dueDate',p.dueDate,'date')+'</div>'+area('Escopo','scope',p.scope,4)+'<h3>Checklist</h3><div class="checklist">'+CHECKLIST.map((text,i)=>'<label class="check"><input type="checkbox" name="check-'+i+'" '+(p.checklist[i]?'checked':'')+'>'+text+'</label>').join('')+'</div><details class="record-disclosure"><summary>Mais dados</summary><div class="form-grid">'+field('Aceite','acceptedAt',p.acceptedAt,'date')+field('Contrato','contractSignedAt',p.contractSignedAt,'date')+field('Prévia','previewUrl',p.previewUrl,'url','placeholder="https://"')+field('Publicada','liveUrl',p.liveUrl,'url','placeholder="https://"')+'</div>'+area('Notas','notes',p.notes,3)+'</details></div>',id,proposalId||p.proposalId);
}
function openProposal(id='',leadId=''){const s=state(),l=s.leads.find(l=>l.id===leadId),p=s.proposals.find(p=>p.id===id)||{...s.settings,leadId,client:l?.name||'',clientDoc:l?.cpfCnpj||'',clientRep:l?.person||'',clientContact:l?.email||l?.phone||'',project:l?'Landing page — '+l.name:'Landing page',scope:DEFAULT_SCOPE,hosting:DEFAULT_HOSTING,maintenance:'Não contratada. Alterações futuras mediante orçamento separado.',priceCents:l?.estimatedCents??50000,days:7,validity:7,revisions:2,status:'rascunho',number:'CL-'+today().replaceAll('-','')+'-'+String(s.proposals.length+1).padStart(3,'0')};
 editor('proposal',id?'Proposta':'Nova proposta',`<div class="proposal-form"><div class="form-grid">${select('Contato','leadId',leadOptions(),p.leadId)}${select('Situação','status',{rascunho:'Rascunho',enviada:'Enviada',aceita:'Aceita',recusada:'Recusada'},p.status)}</div>${field('Título *','project',p.project,'text','required')}<div class="form-grid">${field('Valor (R$)','price',p.priceCents==null?'':p.priceCents/100,'text','inputmode="decimal" ')}${field('Prazo (dias)','days',p.days,'number','min="1" max="365" required')}</div>${area('Entregas *','scope',p.scope,4,'required')}<details class="record-disclosure"><summary>Mais dados</summary><div class="form-grid">${field('Número','number',p.number)}${field('Cliente *','client',p.client,'text','required')}${field('Validade (dias)','validity',p.validity,'number','min="1" max="365" required')}${field('Ajustes','revisions',p.revisions,'number','min="0" max="20" required')}${field('CPF/CNPJ','clientDoc',p.clientDoc)}${field('Responsável','clientRep',p.clientRep)}${field('Endereço','clientAddress',p.clientAddress)}${field('Contato','clientContact',p.clientContact)}</div>${area('Hospedagem','hosting',p.hosting,3)}${area('Manutenção','maintenance',p.maintenance,2)}<div class="form-grid">${field('Prestador','provider',p.provider)}${field('CPF/CNPJ do prestador','providerDoc',p.providerDoc)}${field('Endereço do prestador','providerAddress',p.providerAddress)}${field('Contato do prestador','providerContact',p.providerContact)}</div></details><div class="button-row">${btn('preview-proposal','Proposta PDF')}${btn('preview-contract','Contrato PDF')}</div></div>`,id);
 $('#editor-form').elements.leadId.addEventListener('change',e=>{const l=state().leads.find(l=>l.id===e.target.value);if(l)for(const[k,v]of Object.entries({client:l.name,clientRep:l.person,clientContact:l.email||l.phone}))$('#editor-form').elements[k].value=v||''});
}
function openReceivable(leadId=''){const s=state(),proposal=[...s.proposals].reverse().find(p=>p.leadId===leadId&&p.status==='aceita'),related=s.projects.filter(p=>p.leadId===leadId),project=related.find(p=>proposal&&p.proposalId===proposal.id)||(related.length===1?related[0]:null),accounts=s.receivables.filter(r=>!r.canceled&&(project?r.projectId===project.id:r.leadId===leadId)),unregistered=proposal?.priceCents==null?null:Math.max(0,proposal.priceCents-accounts.reduce((n,r)=>n+r.amountCents,0));const projects={'':'Nenhum',...Object.fromEntries(state().projects.map(p=>[p.id,p.name]))};editor('receivable','Nova conta',field('Descrição *','title',proposal?.project||'','text','required')+select('Cliente','leadId',leadOptions(),leadId)+select('Projeto','projectId',projects,project?.id||'')+`<div class="form-grid">${field('Valor (R$) *','amount',unregistered>0?unregistered/100:'','text','required inputmode="decimal"')}${field('Vencimento *','dueDate',today(),'date','required')}</div>`+area('Notas','notes','',2)+(leadId&&accounts.length?'<p class="subtle-note">'+money(accounts.reduce((n,r)=>n+r.amountCents,0))+' já registrado.</p>':''));$('#editor-form').elements.projectId.addEventListener('change',e=>{const p=state().projects.find(p=>p.id===e.target.value);if(p)$('#editor-form').elements.leadId.value=p.leadId})}
function openPayment(id){const r=state().receivables.find(r=>r.id===id);if(r)editor('payment','Recebimento',`<p>${esc(r.title)} · <b>${money(remaining(state(),r))}</b></p><div class="form-grid">${field('Valor (R$) *','amount',remaining(state(),r)/100,'text','required inputmode="decimal"')}${field('Data *','date',today(),'date',`required max="${today()}"`)}</div>${field('Nota','note')}`,'',id)}
function proposalFromForm(){const d=Object.fromEntries(new FormData($('#editor-form')));return {...d,priceCents:cents(d.price),days:Number(d.days),validity:Number(d.validity),revisions:Number(d.revisions)}}
async function saveEditor(e){e.preventDefault();if(['lead-view','help'].includes(editorKind))return;const s=normalizeState(state()),d=Object.fromEntries(new FormData(e.target)),now=new Date().toISOString();try{
 if(editorKind==='lead'){if(!d.name?.trim())throw Error('Informe o nome.');d.name=d.name.trim();if(d.consent==='yes'&&!d.consentNote.trim())throw Error('Registre a autorização.');const old=s.leads.find(l=>l.id===editorId),l=normalizeLead({...old,...d,whatsapp:'yes',id:editorId||uid('manual'),estimatedCents:cents(d.estimated),createdAt:old?.createdAt||now,updatedAt:now});if(findDuplicate(s.leads,l,editorId))throw Error('Já existe.');const samePhone=s.leads.find(x=>x.id!==l.id&&phoneNumber(l.phone)&&phoneNumber(x.phone)===phoneNumber(l.phone));if(samePhone&&!await ask('Telefone repetido',samePhone.name,'Salvar separado'))return;if(old)s.leads[s.leads.indexOf(old)]=l;else s.leads.push(l);activity(s,l.id,old?(old.stage!==l.stage?'Etapa: '+STAGES[old.stage]+'  '+STAGES[l.stage]:'Ficha atualizada.'):'Contato salvo.','cadastro')}
 if(editorKind==='task'){if(!d.title?.trim())throw Error('Informe a ação.');const old=s.tasks.find(t=>t.id===editorId),t={...old,...d,id:editorId||uid('task'),createdAt:old?.createdAt||now,done:old?.done||false,updatedAt:now};if(old)s.tasks[s.tasks.indexOf(old)]=t;else s.tasks.push(t);activity(s,t.leadId,'Tarefa '+(old?'atualizada':'agendada')+': '+t.title+' · '+dateBR(t.dueDate),'tarefa')}
 if(editorKind==='project'){const old=s.projects.find(p=>p.id===editorId),p={...old,...d,id:editorId||uid('project'),proposalId:editorContext,createdAt:old?.createdAt||now,updatedAt:now,valueCents:cents(d.value),checklist:CHECKLIST.map((_,i)=>d['check-'+i]==='on')};if(old)s.projects[s.projects.indexOf(old)]=p;else s.projects.push(p);activity(s,p.leadId,'Projeto '+(old?'atualizado':'criado')+': '+p.name,'projeto')}
 if(editorKind==='proposal'){const old=s.proposals.find(p=>p.id===editorId),p={...old,...proposalFromForm(),id:editorId||uid('proposal'),createdAt:old?.createdAt||now,updatedAt:now};if(p.status==='aceita'&&!(p.priceCents>0))throw Error('Informe o valor.');if(p.status==='aceita'&&!p.acceptedAt)p.acceptedAt=today();if(p.status==='enviada'&&!p.sentAt)p.sentAt=today();const lead=s.leads.find(l=>l.id===p.leadId);if(lead&&lead.consent!=='no'&&['aceita','enviada'].includes(p.status)){const next=p.status==='aceita'?'cliente':'proposta';if(lead.stage!==next){lead.stage=next;activity(s,lead.id,'Etapa: '+p.status,'proposta')}}if(old)s.proposals[s.proposals.indexOf(old)]=p;else s.proposals.push(p);activity(s,p.leadId,'Proposta '+p.number+': '+p.status,'proposta');ensureProposalReceivable(s,p)}
 if(editorKind==='receivable'){const value=cents(d.amount);if(!(value>0))throw Error('Valor inválido.');s.receivables.push({...d,id:uid('receivable'),amountCents:value,canceled:false,createdAt:now});activity(s,d.leadId,'Conta: '+d.title+' · '+money(value),'financeiro')}
 if(editorKind==='payment')recordPayment(s,editorContext,cents(d.amount),d.date,d.note);
 if(editorKind==='conversation'){
  if(!d.text?.trim())throw Error('Escreva o resumo.');
  const l=s.leads.find(l=>l.id===editorContext);activity(s,editorContext,d.text.trim(),'conversa');
  if(l&&['pesquisar','autorizado'].includes(l.stage)&&l.consent!=='no'){l.stage='conversa';l.updatedAt=now};
  if(d.dueDate){s.tasks.push({id:uid('task'),leadId:editorContext,title:d.title?.trim()||'Retomar conversa',dueDate:d.dueDate,priority:'normal',done:false,createdAt:now,updatedAt:now});activity(s,editorContext,'Retorno agendado: '+dateBR(d.dueDate),'tarefa')}
 }
 if(editorKind==='lost'){if(!d.lostReason?.trim())throw Error('Informe o motivo.');const l=s.leads.find(l=>l.id===editorContext);if(l){l.stage='encerrado';l.lostReason=d.lostReason.trim();activity(s,l.id,'Venda encerrada: '+l.lostReason,'etapa')}}
 if(editorKind==='note'){if(!d.text.trim())throw Error('Escreva uma nota.');activity(s,editorContext,d.text)}
 const savedLead=editorKind==='lead'?(editorId||s.leads.at(-1)?.id):['conversation','lost'].includes(editorKind)?editorContext:'';store.state=normalizeState(s);$('#editor').close();commit('Salvo.');if(savedLead)openLead(savedLead);
 }catch(err){$('#editor-error').textContent=err.message;$('#editor-error').hidden=false;$('#editor-error').setAttribute('tabindex','-1');$('#editor-error').focus()}}
function ask(title,description,label='Confirmar'){return new Promise(resolve=>{$('#confirm-content').innerHTML='<h2 id="confirm-title">'+esc(title)+'</h2><p>'+esc(description)+'</p>';$('#confirm-yes').textContent=label;$('#confirm-dialog').showModal();$('#confirm-yes').onclick=()=>{$('#confirm-dialog').close();resolve(true)};$('#confirm-no').onclick=()=>{$('#confirm-dialog').close();resolve(false)};$('#confirm-dialog').oncancel=()=>resolve(false)})}
async function importState(incoming){const merged=mergeBackup(state(),incoming),counts=['tasks','projects','proposals','receivables','payments'].map(k=>({tasks:'tarefas',projects:'projetos',proposals:'propostas',receivables:'contas',payments:'recebimentos'}[k])+': +'+(merged.state[k].length-state()[k].length)).join(' · ');if(await ask('Importar',merged.added+' novos · '+merged.skipped+' existentes · '+counts,'Mesclar')){backup();store.state=merged.state;commit('Importado.')}}
async function action(name,id){const s=state();switch(name){
 case'new-lead':openLead();break;
 case'edit-lead-fields':editLead(id);break;
 case'new-conversation':openConversation(id);break;
 case'mark-approach':await markApproach(id);break;
 case'undo-approach':{if(undoApproach(s,id)){commit('Abordagem desfeita.');renderWhatsAppApproach();if($('#editor').open&&editorKind==='lead-view')openLead(editorId)}break}
 case'lose-lead':editor('lost','Perdido',area('Motivo *','lostReason','',2,'required'),'',id);break;
 case'receivable-lead':openReceivable(id);break;
 case'accept-proposal':{const p=s.proposals.find(p=>p.id===id);if(!p)break;if(p.status==='aceita'){openLead(p.leadId);break}const lead=s.leads.find(l=>l.id===p.leadId);if(lead?.stage==='encerrado'){toast('Confira a etapa.');break}if(!(p.priceCents>0)){toast('Informe o valor.');openProposal(id);break}if(await ask('Aceite?',p.client+' · '+money(p.priceCents),'Confirmar')){p.status='aceita';p.acceptedAt=p.acceptedAt||today();p.updatedAt=new Date().toISOString();const l=s.leads.find(l=>l.id===p.leadId);if(l&&l.consent!=='no')l.stage='cliente';activity(s,p.leadId,'Aceite: '+p.number,'proposta');ensureProposalReceivable(s,p);commit('Aceite salvo. Conta criada no Financeiro.');openLead(p.leadId)}break}
 case'edit-lead':openLead(id);break;case'new-task':openTask();break;case'new-task-lead':openTask('',id);break;case'edit-task':openTask(id);break;
 case'toggle-task':{const t=s.tasks.find(t=>t.id===id);if(t){t.done=!t.done;activity(s,t.leadId,(t.done?'Tarefa concluída: ':'Tarefa reaberta: ')+t.title,'tarefa');commit()}break}
 case'new-project':openProject();break;case'new-project-lead':openProject('',id);break;case'edit-project':openProject(id);break;case'new-proposal':openProposal();break;case'new-proposal-lead':openProposal('',id);break;case'edit-proposal':openProposal(id);break;
 case'project-from-proposal':{const existing=s.projects.find(p=>p.proposalId===id);if(existing)openProject(existing.id);else openProject('','',id);break}
 case'new-receivable':openReceivable();break;case'payment':openPayment(id);break;
 case'asaas-charge':await chargeAsaas(id);break;
 case'asaas-open':{const r=s.receivables.find(x=>x.id===id);if(r)openAsaasCharge(r);break}
 case'asaas-refresh':await refreshAsaasCharge(id,true);break;
 case'cancel-receivable':{const r=s.receivables.find(r=>r.id===id);if(r&&!received(s,r)&&await ask('Cancelar conta?',r.title)){r.canceled=true;activity(s,r.leadId,'Conta cancelada: '+r.title,'financeiro');commit('Cancelada.')}break}
 case'reverse-payment':{const p=s.payments.find(p=>p.id===id),r=s.receivables.find(r=>r.id===p?.receivableId);if(p&&await ask('Corrigir?',money(p.amountCents),'Remover')){s.payments=s.payments.filter(x=>x.id!==id);activity(s,r?.leadId,'Correção: '+money(p.amountCents),'financeiro');commit()}break}
 case'new-note':editor('note','Nota',area('Nota *','text','',4,'required'),'',id);break;
 case'archive-lead':{const l=s.leads.find(l=>l.id===id);if(l&&await ask(l.archived?'Restaurar?':'Arquivar?',l.name)){l.archived=!l.archived;activity(s,l.id,l.archived?'Contato arquivado.':'Contato restaurado.');$('#editor').close();commit()}break}
 case'delete-lead':{const l=s.leads.find(l=>l.id===id);if(l&&await ask('Excluir contato?',l.name+' sai de vez. Tarefas e histórico são apagados. Propostas, projetos e contas ficam sem o contato.','Excluir')){deleteLead(s,id);if($('#editor').open)$('#editor').close();commit('Contato excluído.')}break}
 case'message-lead':$('#editor').close();tab('mensagens');populateLeadSelect($('#message-lead'),'Selecionar');$('#message-lead').value=id;await ensureFlow();renderMessages();break;
 case'copy-message':{const text=messageText(id),problems=messageProblems(id);if(problems.length){toast('Complete os campos.');document.querySelector('#message-fields [data-variable="'+problems[0]+'"]')?.focus();break}try{await navigator.clipboard.writeText(text);toast('Copiado.')}catch{toast('Não copiou.')}break}
 case'wa-message':toast('WhatsApp bloqueado.');break;
 case'preview-proposal':case'preview-contract':{try{const html=documentHTML(proposalFromForm(),name==='preview-contract'),win=window.open('about:blank','_blank');if(!win){toast('Permita a nova aba.');break}win.document.open();win.document.write(html);win.document.close();win.opener=null;toast('Documento aberto.')}catch(e){$('#editor-error').textContent=e.message;$('#editor-error').hidden=false}break}
 case'demo':window.open('/studio?demo=1','_blank','noopener');break;case'backup':backup();break;case'import-backup':$('#import-backup').click();break;case'csv':download('clicau-contatos-'+today()+'.csv',csv(s.leads),'text/csv;charset=utf-8');break;case'ics':download('clicau-agenda.ics',calendar(s.tasks),'text/calendar;charset=utf-8');toast('Arquivo baixado.');break;
 case'retry':await store.flush();break;case'reload-cloud':if(await ask('Recarregar?','','Baixar e recarregar')){backup();await store.reload();renderCurrent()}break;
 case'import-legacy':if(!store.demo)await importState(store.legacy().old);break;case'import-local':if(!store.demo&&store.legacy().local)await importState(store.legacy().local);break;case'close-editor':$('#editor').close();break;
 }}
document.addEventListener('click',event=>{const wa=event.target.closest('[data-whatsapp]');if(wa){openWhatsAppChoice(wa.dataset.whatsapp,wa.dataset.leadId||'');return}const b=event.target.closest('[data-action],[data-tab]');if(!b||!ready||b.disabled)return;if(b.dataset.tab){tab(b.dataset.tab);if(b.dataset.stage){$('#stage-filter').value=b.dataset.stage;renderPipeline()}return}Promise.resolve(action(b.dataset.action,b.dataset.id)).catch(e=>toast(e.message||'Erro.'))});
$('#whatsapp-choice-close').onclick=()=>$('#whatsapp-choice').close();$('#whatsapp-desktop').addEventListener('click',()=>$('#whatsapp-choice').close());$('#whatsapp-web').addEventListener('click',()=>$('#whatsapp-choice').close());$('#whatsapp-choice').addEventListener('click',e=>{if(e.target.id==='whatsapp-choice')e.target.close()});
$('#asaas-charge-close').onclick=()=>$('#asaas-charge').close();$('#asaas-charge').addEventListener('click',e=>{if(e.target.id==='asaas-charge')e.target.close()});
$('#asaas-copy-pix').onclick=async()=>{const r=state().receivables.find(x=>x.id===asaasDialogReceivable);if(!r?.asaasPixPayload)return;try{await navigator.clipboard.writeText(r.asaasPixPayload);toast('Pix copiado.')}catch{toast('Não copiou o Pix.')}};
$('#asaas-key-form').addEventListener('submit',async e=>{e.preventDefault();if(store.demo){toast('Demonstração isolada: chave desativada.');return}const input=$('#asaas-key'),key=input.value.trim();if(!key){toast('Cole a chave do Asaas.');return}try{await asaasRequest('/api/asaas/key',{method:'POST',body:JSON.stringify({key})});input.value='';asaasConnected=true;renderAsaasStatus();toast('Asaas conectado.')}catch(error){toast(error.message)}});
$('#asaas-disconnect').onclick=async()=>{if(store.demo)return;if(!await ask('Remover chave do Asaas?','','Remover'))return;try{await asaasRequest('/api/asaas/key',{method:'DELETE'});asaasConnected=false;renderAsaasStatus();toast('Chave removida.')}catch(error){toast(error.message)}};
$('#editor-form').addEventListener('submit',saveEditor);$('#settings-form').addEventListener('submit',e=>{e.preventDefault();Object.assign(state().settings,Object.fromEntries(new FormData(e.target)));store.state=normalizeState(state());commit('Dados salvos.')});
document.addEventListener('keydown',e=>{if(!$('#sidebar').classList.contains('open'))return;if(e.key==='Escape')setMenu(false,true);if(e.key==='Tab'){const nodes=[...$('#sidebar').querySelectorAll('a,button,summary')].filter(x=>!x.disabled&&x.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});$('#mobile-menu').onclick=()=>setMenu(!$('#sidebar').classList.contains('open'));$('#close-menu').onclick=$('#menu-backdrop').onclick=()=>setMenu(false,true);window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(name!==currentTab)tab(name)});window.addEventListener('resize',()=>{setMenu(false)});$('#view-toggle').onclick=()=>{listView=!listView;$('#view-toggle').textContent=listView?'Colunas':'Lista';renderPipeline()};
let pipelineFrame=0;const schedulePipeline=()=>{if(pipelineFrame)return;pipelineFrame=requestAnimationFrame(()=>{pipelineFrame=0;renderPipeline()})};for(const id of ['lead-filter','stage-filter','priority-filter','archived-filter'])$('#'+id).addEventListener(id==='lead-filter'?'input':'change',schedulePipeline);
$('#task-filter').onchange=renderTasks;$('#project-filter').onchange=renderProjects;$('#finance-filter').onchange=renderFinance;let messageFrame=0;$('#message-filter').oninput=()=>{if(messageFrame)return;messageFrame=requestAnimationFrame(()=>{messageFrame=0;renderMessageList()})};$('#message-list').onclick=e=>{const b=e.target.closest('[data-message]');if(!b)return;selectedMessage=b.dataset.message;$$('#message-list .msg-model').forEach(x=>{const on=x.dataset.message===selectedMessage;x.classList.toggle('is-on',on);x.setAttribute('aria-selected',String(on))});renderMessageWork()};$('#message-lead').onchange=renderMessages;
$('#import-backup').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5e6)throw Error('Arquivo muito grande.');await importState(parseBackup(JSON.parse(await file.text())))}catch(err){toast(err.message||'Erro ao importar.')}e.target.value=''};
window.addEventListener('beforeunload',e=>{if(store.pending){e.preventDefault();e.returnValue=''}});window.addEventListener('online',()=>store.flush());

const DEMO_TOUR_KEY='clicau-demo-tour-seen';let demoTourStep=0;
function demoTourSeen(){try{return localStorage.getItem(DEMO_TOUR_KEY)==='1'}catch{return true}}
function demoTourFinish(){try{localStorage.setItem(DEMO_TOUR_KEY,'1')}catch{}const d=$('#demo-tour');if(d?.open)d.close()}
function demoTourShow(step){demoTourStep=step;const steps=tourSteps(),current=steps[step];if(!current)return demoTourFinish();$('#demo-tour-title').textContent=current.title;$('#demo-tour-text').textContent=current.text;$('#demo-tour-progress').textContent=(step+1)+' de '+steps.length;$('#demo-tour-next').textContent=step===steps.length-1?'Começar':'Continuar';const d=$('#demo-tour');if(!d.open)d.showModal()}
function maybeShowDemoTour(){if(store.demo&&!demoTourSeen())demoTourShow(0)}
$('#demo-tour-next').onclick=()=>{if(demoTourStep>=tourSteps().length-1)demoTourFinish();else demoTourShow(demoTourStep+1)};
$('#demo-tour-skip').onclick=demoTourFinish;
$('#stage-filter').insertAdjacentHTML('beforeend',options(STAGES));$('#project-filter').insertAdjacentHTML('beforeend',options(PROJECT_STAGES));
if(new URLSearchParams(location.search).get('carteira')==='nova'){
 $('#storage-banner').hidden=false;$('#storage-banner').innerHTML='<a class="button secondary" href="/studio">Abrir CRM</a>';
 $('#tab-visao').hidden=true;
}else{
 try{await store.init()}catch{store.mode='local';renderStorage()}
 document.addEventListener('pointerdown',()=>document.documentElement.dataset.input='pointer');document.addEventListener('keydown',()=>document.documentElement.dataset.input='keyboard');
 ready=true;tab(location.hash.slice(1)||'visao');maybeShowDemoTour();
}
