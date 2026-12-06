import {icon} from './crm-icons.js?v=20261206-contato';
import {activity,esc,findDuplicate,formatPhone,isDiscarded,isMobile,missingVariables,normalizeLead,phoneNumber,renderMessage,uid} from './crm-core.js?v=20261206-contato';

// Deliberately has no delivery transport. Changing settings or importing a backup
// cannot lift the owner's explicit stop on WhatsApp communication.
export const DELIVERY_LOCKED = true;
export const DEFAULT_APPROACH = 'Olá, equipe da [empresa]! Sou da Clicau. Criamos páginas para apresentar serviços e facilitar pedidos de orçamento. Posso mostrar uma ideia para o negócio de vocês em [cidade]? Se não tiver interesse, é só me avisar.';

export function recipientIssue(lead,state){
 if(!lead)return 'Sem contato';
 if(state&&isDiscarded(state,lead))return 'Descartado';
 if(lead.archived)return 'Contato arquivado';
 if(lead.consent==='no')return 'Não contatar: recusa registrada';
 if(!phoneNumber(lead.phone))return 'Sem telefone';
 if(lead.whatsapp==='no'||!isMobile(lead.phone))return 'Sem WhatsApp';
 if(lead.consent!=='yes'||!lead.consentNote?.trim())return 'Registrar autorização';
 return '';
}
export function approachText(template,lead){
 const text=renderMessage(template,{empresa:lead.name,cidade:lead.city,servico:lead.niche});
 if(!text.trim())throw Error('Escreva o modelo.');
 if(text.length>2000)throw Error('Máximo 2.000 caracteres.');
 if(missingVariables(text).length)throw Error('Falta: '+missingVariables(text).join(', '));
 return text;
}
export function prepareCampaign(state,companies,context,template=DEFAULT_APPROACH){
 if(!Array.isArray(companies)||!companies.length)throw Error('Busque primeiro.');
 if(companies.length>160)throw Error('Máximo 160 por campanha.');
 if(state.campaigns.length>=200)throw Error('Limite de campanhas.');
 const phones=new Set(),ids=new Set();
 for(const c of state.campaigns.filter(c=>!c.archived))for(const r of c.recipients){ids.add(r.leadId);if(r.phone)phones.add(r.phone)}
 // Validate the whole batch before mutating the workspace.
 const pending=[],newLeads=[];let duplicateCount=0,skippedNoWhatsapp=0,skippedDiscarded=0;
 for(const company of companies){
  const existing=findDuplicate([...state.leads,...newLeads],company);
  const lead=existing||normalizeLead({...company,id:company.id||uid('lead'),consent:'unknown',stage:'pesquisar',verified:'pending',createdAt:new Date().toISOString()});
  const phone=phoneNumber(lead.phone);
  if(isDiscarded(state,company)||isDiscarded(state,lead)){skippedDiscarded++;continue}
  if(lead.whatsapp==='no'||company.whatsapp==='no'||!isMobile(lead.phone)){skippedNoWhatsapp++;continue}
  if(ids.has(lead.id)||(phone&&phones.has(phone))){duplicateCount++;continue}
  const message=approachText(template,lead);
  pending.push({id:uid('draft'),leadId:lead.id,name:lead.name,phone,message});
  if(!existing)newLeads.push(lead);
  ids.add(lead.id);if(phone)phones.add(phone);
 }
 if(!pending.length)return {campaign:null,added:0,duplicateCount,skippedNoWhatsapp,skippedDiscarded};
 if(state.leads.length+newLeads.length>5000)throw Error('Limite de contatos.');
 const campaign={id:uid('campaign'),name:context.niche+' · '+context.city+'/'+context.uf,city:context.city,uf:context.uf,niche:context.niche,nicheId:context.nicheId||'',template,createdAt:new Date().toISOString(),archived:false,status:'draft',recipients:pending};
 state.leads.push(...newLeads);state.campaigns.push(campaign);
 activity(state,'','Mensagens preparadas: '+campaign.name+' · '+pending.length,'campanha');
 return {campaign,added:pending.length,duplicateCount,skippedNoWhatsapp,skippedDiscarded};
}
export function campaignCSV(campaign,state){
 const cell=v=>'"'+String(v??'').replace(/^[\s]*([=+\-@])/,"'$1").replace(/"/g,'""')+'"';
 return '\ufeff'+[['Empresa','Telefone','Mensagem','Pendência','Situação'],...campaign.recipients.map(r=>[r.name,r.phone,r.message,recipientIssue(state.leads.find(l=>l.id===r.leadId),state)||'Revisar','Não enviada'])].map(row=>row.map(cell).join(';')).join('\r\n');
}
export function initCampaigns({getState,onSave,toast,download}){
 const $=s=>document.querySelector(s);let selected='',showArchived=false;
 function render(){
  const state=getState(),all=state.campaigns,list=all.filter(c=>c.archived===showArchived);
  if(!list.some(c=>c.id===selected))selected=list.at(-1)?.id||'';
  $('#campaign-select').innerHTML='<option value="">Selecionar</option>'+list.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+' ('+c.recipients.length+')</option>').join('');$('#campaign-select').value=selected;
  $('#campaign-count').textContent=all.filter(c=>!c.archived).reduce((n,c)=>n+c.recipients.length,0);
  const c=list.find(c=>c.id===selected);
  $('#campaign-export').disabled=!c;$('#campaign-archive').disabled=!c;$('#campaign-archive').textContent=showArchived?'Restaurar campanha':'Arquivar campanha';
  const prepared=all.filter(c=>!c.archived).reduce((n,c)=>n+c.recipients.length,0);const summary=$('#campaigns-summary');if(summary)summary.textContent=prepared?prepared+(prepared===1?' mensagem preparada':' mensagens preparadas'):'Nenhuma mensagem preparada';
  $('#campaign-detail').innerHTML=c?'<div class="campaign-summary"><b>'+esc(c.name)+'</b><span>'+c.recipients.length+' '+(c.recipients.length===1?'mensagem preparada':'mensagens preparadas')+' · '+new Date(c.createdAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})+'</span></div><div class="draft-list">'+c.recipients.map(r=>{
   const lead=state.leads.find(l=>l.id===r.leadId),issue=recipientIssue(lead,state);
   return '<article class="draft-card"><div class="card-top"><h3>'+esc(r.name)+'</h3>'+(issue?'<span class="badge warm">'+esc(issue)+'</span>':'')+'</div>'+(phoneNumber(r.phone)?'<p class="muted small"><button type="button" class="phone-link" data-whatsapp="'+esc(phoneNumber(r.phone))+'" aria-label="Abrir WhatsApp de '+esc(r.name)+'">'+esc(formatPhone(r.phone))+'</button></p>':r.phone?'<p class="muted small">'+esc(r.phone)+'</p>':'')+'<p class="message-text">'+esc(r.message)+'</p><div class="button-row"><button class="secondary" data-action="edit-lead" data-id="'+esc(r.leadId)+'">Abrir contato</button></div><details class="draft-editor"><summary>Editar mensagem</summary><form data-draft-form="'+esc(r.id)+'"><label>Mensagem<textarea name="message" rows="5" maxlength="2000" required>'+esc(r.message)+'</textarea></label><button class="blue" type="submit">Salvar</button></form></details></article>';
  }).join('')+'</div>':'<div class="compact-empty screen-empty"><span>'+(showArchived?'Nada arquivado.':'Nenhuma mensagem preparada.')+'</span>'+(showArchived?'':'<button type="button" class="secondary" data-tab="buscar">Buscar empresas</button>')+'</div>';
  $('#campaign-detail').querySelectorAll('[data-draft-form]').forEach(form=>form.onsubmit=e=>{e.preventDefault();try{const text=form.elements.message.value.trim();if(!text||text.length>2000||missingVariables(text).length)throw Error('Complete os campos.');const recipient=c.recipients.find(r=>r.id===form.dataset.draftForm);recipient.message=text;onSave();toast('Salvo.')}catch(err){toast(err.message)}});
  if(!$('#approach-template').matches(':focus'))$('#approach-template').value=state.settings.outreachTemplate||DEFAULT_APPROACH;
 }
 $('#campaign-select').onchange=e=>{selected=e.target.value;render()};
 $('#campaign-archived').onchange=e=>{showArchived=e.target.checked;render()};
 $('#campaign-export').onclick=()=>{const c=getState().campaigns.find(c=>c.id===selected);if(c)download('clicau-mensagens-preparadas.csv',campaignCSV(c,getState()),'text/csv;charset=utf-8')};
 $('#campaign-archive').onclick=()=>{const state=getState(),c=state.campaigns.find(c=>c.id===selected);if(c){if(c.archived&&state.campaigns.some(other=>other.id!==c.id&&!other.archived&&other.recipients.some(r=>c.recipients.some(x=>x.leadId===r.leadId||x.phone&&x.phone===r.phone)))){toast('Já existe mensagem preparada ativa.');return}c.archived=!c.archived;onSave();render();toast(c.archived?'Arquivado.':'Restaurado.')}};
 $('#approach-form').onsubmit=e=>{e.preventDefault();try{const value=$('#approach-template').value.trim();approachText(value,{name:'Empresa',city:'Cidade',niche:'Serviço'});getState().settings.outreachTemplate=value;onSave();toast('Modelo salvo.')}catch(err){toast(err.message)}};
 return {render};
}
