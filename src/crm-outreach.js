import {icon} from './crm-icons.js';
import {activity,esc,findDuplicate,missingVariables,normalizeLead,phoneNumber,renderMessage,uid} from './crm-core.js';

// Deliberately has no delivery transport. Changing settings or importing a backup
// cannot lift the owner's explicit stop on WhatsApp communication.
export const DELIVERY_LOCKED = true;
export const DEFAULT_APPROACH = 'Olá, equipe da [empresa]! Sou o Cauã, da Clicau. Criamos páginas para apresentar serviços e facilitar pedidos de orçamento. Posso mostrar uma ideia para o negócio de vocês em [cidade]? Se não tiver interesse, é só me avisar.';

export function recipientIssue(lead){
 if(!lead)return 'Contato não encontrado';
 if(lead.archived)return 'Contato arquivado';
 if(lead.consent==='no')return 'Não contatar: recusa registrada';
 if(!phoneNumber(lead.phone))return 'Conferir telefone';
 if(lead.consent!=='yes'||!lead.consentNote?.trim())return 'Registrar autorização de contato';
 return '';
}
export function approachText(template,lead){
 const text=renderMessage(template,{empresa:lead.name,cidade:lead.city,servico:lead.niche});
 if(!text.trim())throw Error('Escreva o modelo da abordagem.');
 if(text.length>2000)throw Error('Use uma abordagem de até 2.000 caracteres.');
 if(missingVariables(text).length)throw Error('Complete os dados ou ajuste as variáveis: '+missingVariables(text).join(', ')+'.');
 return text;
}
export function prepareCampaign(state,companies,context,template=DEFAULT_APPROACH){
 if(!Array.isArray(companies)||!companies.length)throw Error('Faça uma pesquisa e escolha os filtros primeiro.');
 if(companies.length>160)throw Error('Prepare até 160 empresas por campanha.');
 if(state.campaigns.length>=200)throw Error('O limite é de 200 campanhas. Exporte um backup para preservar seu histórico.');
 const phones=new Set(),ids=new Set();
 for(const c of state.campaigns.filter(c=>!c.archived))for(const r of c.recipients){ids.add(r.leadId);if(r.phone)phones.add(r.phone)}
 // Validate the whole batch before mutating the workspace.
 const pending=[],newLeads=[];let duplicateCount=0;
 for(const company of companies){
  const existing=findDuplicate([...state.leads,...newLeads],company);
  const lead=existing||normalizeLead({...company,id:company.id||uid('lead'),consent:'unknown',stage:'pesquisar',verified:'pending',createdAt:new Date().toISOString()});
  const phone=phoneNumber(lead.phone);
  if(ids.has(lead.id)||(phone&&phones.has(phone))){duplicateCount++;continue}
  const message=approachText(template,lead);
  pending.push({id:uid('draft'),leadId:lead.id,name:lead.name,phone,message});
  if(!existing)newLeads.push(lead);
  ids.add(lead.id);if(phone)phones.add(phone);
 }
 if(!pending.length)return {campaign:null,added:0,duplicateCount};
 if(state.leads.length+newLeads.length>5000)throw Error('O funil atingiu o limite de 5.000 contatos.');
 const campaign={id:uid('campaign'),name:context.niche+' · '+context.city+'/'+context.uf,city:context.city,uf:context.uf,niche:context.niche,nicheId:context.nicheId||'',template,createdAt:new Date().toISOString(),archived:false,status:'draft',recipients:pending};
 state.leads.push(...newLeads);state.campaigns.push(campaign);
 activity(state,'','Campanha preparada como rascunho: '+campaign.name+' · '+pending.length+' abordagens. Nenhuma mensagem enviada.','campanha');
 return {campaign,added:pending.length,duplicateCount};
}
export function campaignCSV(campaign,state){
 const cell=v=>'"'+String(v??'').replace(/^[\s]*([=+\-@])/,"'$1").replace(/"/g,'""')+'"';
 return '\ufeff'+[['Empresa','Telefone','Mensagem','Pendência','Envio'],...campaign.recipients.map(r=>[r.name,r.phone,r.message,recipientIssue(state.leads.find(l=>l.id===r.leadId))||'Revisar mensagem e modelo aprovado','Bloqueado pelo proprietário'])].map(row=>row.map(cell).join(';')).join('\r\n');
}
export function initCampaigns({getState,onSave,toast,download}){
 const $=s=>document.querySelector(s);let selected='',showArchived=false;
 function render(){
  const state=getState(),all=state.campaigns,list=all.filter(c=>c.archived===showArchived);
  if(!list.some(c=>c.id===selected))selected=list.at(-1)?.id||'';
  $('#campaign-select').innerHTML='<option value="">Escolha uma campanha</option>'+list.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+' ('+c.recipients.length+')</option>').join('');$('#campaign-select').value=selected;
  $('#campaign-count').textContent=all.filter(c=>!c.archived).reduce((n,c)=>n+c.recipients.length,0);
  const c=list.find(c=>c.id===selected);
  $('#campaign-export').disabled=!c;$('#campaign-archive').disabled=!c;$('#campaign-archive').textContent=showArchived?'Restaurar rascunho':'Arquivar rascunho';
  $('#campaign-detail').innerHTML=c?'<div class="campaign-summary"><b>'+esc(c.name)+'</b><span>'+c.recipients.length+' '+(c.recipients.length===1?'rascunho':'rascunhos')+' · '+new Date(c.createdAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</span></div><div class="draft-list">'+c.recipients.map(r=>{
   const lead=state.leads.find(l=>l.id===r.leadId),issue=recipientIssue(lead);
   return '<article class="draft-card"><div class="card-top"><h3>'+esc(r.name)+'</h3><span class="badge '+(issue?'warm':'blue-badge')+'">'+esc(issue||'Autorização registrada · envio bloqueado')+'</span></div><p class="muted small">'+esc(r.phone||'Telefone a conferir')+'</p><p class="message-text">'+esc(r.message)+'</p><div class="button-row"><button class="secondary" data-action="edit-lead" data-id="'+esc(r.leadId)+'">Revisar contato</button></div><details class="draft-editor"><summary>Editar mensagem deste rascunho</summary><form data-draft-form="'+esc(r.id)+'"><label>Texto para '+esc(r.name)+'<textarea name="message" rows="5" maxlength="2000" required>'+esc(r.message)+'</textarea></label><button class="blue" type="submit">Salvar rascunho</button></form></details></article>';
  }).join('')+'</div>':'<div class="empty-state"><div class="empty-icon">'+icon('campaigns')+'</div><h3>'+ (showArchived?'Nenhum rascunho arquivado.':'Suas abordagens começam na pesquisa.')+'</h3><p>Escolha nicho e cidade em Buscar empresas e clique em Preparar abordagens. Os textos ficam salvos aqui para revisão.</p><button class="blue" data-tab="buscar">Buscar empresas</button></div>';
  $('#campaign-detail').querySelectorAll('[data-draft-form]').forEach(form=>form.onsubmit=e=>{e.preventDefault();try{const text=form.elements.message.value.trim();if(!text||text.length>2000||missingVariables(text).length)throw Error('Escreva até 2.000 caracteres e complete os campos entre colchetes.');const recipient=c.recipients.find(r=>r.id===form.dataset.draftForm);recipient.message=text;onSave();toast('Rascunho atualizado. Nenhuma mensagem enviada.')}catch(err){toast(err.message)}});
  if(!$('#approach-template').matches(':focus'))$('#approach-template').value=state.settings.outreachTemplate||DEFAULT_APPROACH;
 }
 $('#campaign-select').onchange=e=>{selected=e.target.value;render()};
 $('#campaign-archived').onchange=e=>{showArchived=e.target.checked;render()};
 $('#campaign-export').onclick=()=>{const c=getState().campaigns.find(c=>c.id===selected);if(c)download('clicau-rascunhos.csv',campaignCSV(c,getState()),'text/csv;charset=utf-8')};
 $('#campaign-archive').onclick=()=>{const state=getState(),c=state.campaigns.find(c=>c.id===selected);if(c){if(c.archived&&state.campaigns.some(other=>other.id!==c.id&&!other.archived&&other.recipients.some(r=>c.recipients.some(x=>x.leadId===r.leadId||x.phone&&x.phone===r.phone)))){toast('Já existe rascunho ativo para estes contatos. Arquive-o antes de restaurar este.');return}c.archived=!c.archived;onSave();render();toast(c.archived?'Rascunho arquivado.':'Rascunho restaurado.')}};
 $('#approach-form').onsubmit=e=>{e.preventDefault();try{const value=$('#approach-template').value.trim();approachText(value,{name:'Empresa',city:'Cidade',niche:'Serviço'});getState().settings.outreachTemplate=value;onSave();toast('Modelo salvo. Será usado nos próximos rascunhos.')}catch(err){toast(err.message)}};
 return {render};
}
