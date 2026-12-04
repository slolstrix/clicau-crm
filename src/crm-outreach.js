import {icon} from './crm-icons.js';
import {activity,esc,findDuplicate,missingVariables,normalizeLead,phoneNumber,renderMessage,uid} from './crm-core.js';
import {t} from './i18n.js';

// Deliberately has no delivery transport. Changing settings or importing a backup
// cannot lift the owner's explicit stop on WhatsApp communication.
export const DELIVERY_LOCKED = true;
export const DEFAULT_APPROACH = 'Olá, equipe da [empresa]! Sou o Cauã, da Clicau. Criamos páginas para apresentar serviços e facilitar pedidos de orçamento. Posso mostrar uma ideia para o negócio de vocês em [cidade]? Se não tiver interesse, é só me avisar.';

export function recipientIssue(lead){
 if(!lead)return t('outreach.issueNotFound');
 if(lead.archived)return t('outreach.issueArchived');
 if(lead.consent==='no')return t('outreach.issueRefused');
 if(!phoneNumber(lead.phone))return t('outreach.issuePhone');
 if(lead.consent!=='yes'||!lead.consentNote?.trim())return t('outreach.issueAuth');
 return '';
}
export function approachText(template,lead){
 const text=renderMessage(template,{empresa:lead.name,cidade:lead.city,servico:lead.niche});
 if(!text.trim())throw Error(t('outreach.errTemplate'));
 if(text.length>2000)throw Error(t('outreach.errTooLong'));
 if(missingVariables(text).length)throw Error(t('outreach.errVars',{vars:missingVariables(text).join(', ')}));
 return text;
}
export function prepareCampaign(state,companies,context,template=DEFAULT_APPROACH){
 if(!Array.isArray(companies)||!companies.length)throw Error(t('outreach.errSearchFirst'));
 if(companies.length>160)throw Error(t('outreach.errTooMany'));
 if(state.campaigns.length>=200)throw Error(t('outreach.errCampaignLimit'));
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
 if(state.leads.length+newLeads.length>5000)throw Error(t('outreach.errLeadLimit'));
 const campaign={id:uid('campaign'),name:context.niche+' · '+context.city+'/'+context.uf,city:context.city,uf:context.uf,niche:context.niche,nicheId:context.nicheId||'',template,createdAt:new Date().toISOString(),archived:false,status:'draft',recipients:pending};
 state.leads.push(...newLeads);state.campaigns.push(campaign);
 activity(state,'','Campanha preparada como rascunho: '+campaign.name+' · '+pending.length+' abordagens. Nenhuma mensagem enviada.','campanha');
 return {campaign,added:pending.length,duplicateCount};
}
export function campaignCSV(campaign,state){
 const cell=v=>'"'+String(v??'').replace(/^[\s]*([=+\-@])/,"'$1").replace(/"/g,'""')+'"';
 return '\ufeff'+[[t('outreach.csvCompany'),t('outreach.csvPhone'),t('outreach.csvMessage'),t('outreach.csvIssue'),t('outreach.csvSend')],...campaign.recipients.map(r=>[r.name,r.phone,r.message,recipientIssue(state.leads.find(l=>l.id===r.leadId))||t('outreach.csvReview'),t('outreach.csvBlocked')])].map(row=>row.map(cell).join(';')).join('\r\n');
}
export function initCampaigns({getState,onSave,toast,download}){
 const $=s=>document.querySelector(s);let selected='',showArchived=false;
 function render(){
  const state=getState(),all=state.campaigns,list=all.filter(c=>c.archived===showArchived);
  if(!list.some(c=>c.id===selected))selected=list.at(-1)?.id||'';
  $('#campaign-select').innerHTML='<option value="">'+t('campaign.choose')+'</option>'+list.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+' ('+c.recipients.length+')</option>').join('');$('#campaign-select').value=selected;
  $('#campaign-count').textContent=all.filter(c=>!c.archived).reduce((n,c)=>n+c.recipients.length,0);
  const c=list.find(c=>c.id===selected);
  $('#campaign-export').disabled=!c;$('#campaign-archive').disabled=!c;$('#campaign-archive').textContent=t(showArchived?'campaign.restore':'campaign.archive');
  $('#campaign-detail').innerHTML=c?'<div class="campaign-summary"><b>'+esc(c.name)+'</b><span>'+c.recipients.length+' '+t(c.recipients.length===1?'campaign.draftOne':'campaign.draftMany')+' · '+new Date(c.createdAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+'</span></div><div class="draft-list">'+c.recipients.map(r=>{
   const lead=state.leads.find(l=>l.id===r.leadId),issue=recipientIssue(lead);
   return '<article class="draft-card"><div class="card-top"><h3>'+esc(r.name)+'</h3><span class="badge '+(issue?'warm':'blue-badge')+'">'+esc(issue||t('campaign.authBlocked'))+'</span></div><p class="muted small">'+esc(r.phone||t('campaign.phoneToCheck'))+'</p><p class="message-text">'+esc(r.message)+'</p><div class="button-row"><button class="secondary" data-action="edit-lead" data-id="'+esc(r.leadId)+'">'+t('campaign.reviewContact')+'</button></div><details class="draft-editor"><summary>'+t('campaign.editDraft')+'</summary><form data-draft-form="'+esc(r.id)+'"><label>'+t('campaign.textFor',{name:esc(r.name)})+'<textarea name="message" rows="5" maxlength="2000" required>'+esc(r.message)+'</textarea></label><button class="blue" type="submit">'+t('campaign.saveDraft')+'</button></form></details></article>';
  }).join('')+'</div>':'<div class="empty-state"><div class="empty-icon">'+icon('campaigns')+'</div><h3>'+(showArchived?t('campaign.noArchived'):t('campaign.startSearch'))+'</h3><p>'+t('campaign.startSearchDesc')+'</p><button class="blue" data-tab="buscar">'+t('tab.search')+'</button></div>';
  $('#campaign-detail').querySelectorAll('[data-draft-form]').forEach(form=>form.onsubmit=e=>{e.preventDefault();try{const text=form.elements.message.value.trim();if(!text||text.length>2000||missingVariables(text).length)throw Error(t('campaign.errDraft'));const recipient=c.recipients.find(r=>r.id===form.dataset.draftForm);recipient.message=text;onSave();toast(t('campaign.draftSaved'))}catch(err){toast(err.message)}});
  if(!$('#approach-template').matches(':focus'))$('#approach-template').value=state.settings.outreachTemplate||DEFAULT_APPROACH;
 }
 $('#campaign-select').onchange=e=>{selected=e.target.value;render()};
 $('#campaign-archived').onchange=e=>{showArchived=e.target.checked;render()};
 $('#campaign-export').onclick=()=>{const c=getState().campaigns.find(c=>c.id===selected);if(c)download('clicau-rascunhos.csv',campaignCSV(c,getState()),'text/csv;charset=utf-8')};
 $('#campaign-archive').onclick=()=>{const state=getState(),c=state.campaigns.find(c=>c.id===selected);if(c){if(c.archived&&state.campaigns.some(other=>other.id!==c.id&&!other.archived&&other.recipients.some(r=>c.recipients.some(x=>x.leadId===r.leadId||x.phone&&x.phone===r.phone)))){toast(t('campaign.errActiveExists'));return}c.archived=!c.archived;onSave();render();toast(t(c.archived?'campaign.archived':'campaign.restored'))}};
 $('#approach-form').onsubmit=e=>{e.preventDefault();try{const value=$('#approach-template').value.trim();approachText(value,{name:'Empresa',city:'Cidade',niche:'Serviço'});getState().settings.outreachTemplate=value;onSave();toast(t('campaign.templateSaved'))}catch(err){toast(err.message)}};
 return {render};
}
