import {emptyState,normalizeState,fromLegacy} from './crm-core.js';
const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
export class CRMStore {
 constructor(notify){this.state=emptyState();this.notify=notify;this.mode='loading';this.status='Abrindo seus dados…';this.revision=0;this.seq=0;this.savedSeq=0;this.pending=false;this.key='clicau-crm-v2:local';this.conflict=false;this.localFailed=false}
 emit(){this.notify?.(this)}
 async init(){
  this.demo=new URLSearchParams(location.search).get('demo')==='1';
  if(this.demo){this.key='clicau-crm-v2:demo';this.mode='demo';this.state=normalizeState(read(this.key)?.state||emptyState());this.status='Demonstração · alterações isoladas neste navegador';this.emit();return}
  try{
   const r=await fetch('/api/crm',{cache:'no-store'}),data=await r.json();if(!r.ok&&r.status!==401)throw Error();
   this.mode=data.mode;
   if(data.authenticated&&data.cloudAvailable){
    this.userId=data.userId;this.key='clicau-crm-v2:'+data.userId;this.revision=data.revision||0;
    const cached=read(this.key);
    if(cached?.pending){this.state=normalizeState(cached.state);this.pending=true;this.seq=1;this.savedSeq=0;if(cached.revision!==this.revision){this.conflict=true;this.status='Conflito entre versões · sua cópia está preservada'}else this.status='Há alterações locais para sincronizar'}
    else {this.state=normalizeState(data.state||emptyState());this.status=this.mode==='local-server'?'Salvo neste computador · prévia local':'Sincronizado com sua conta'}
   }else{this.mode=data.mode==='signin'?'signin':'local';this.state=normalizeState(read(this.key)?.state||emptyState());this.status=this.mode==='signin'?'Entre para sincronizar · rascunho neste navegador':'Somente neste navegador · exporte backups'}
  }catch{this.mode='local';this.state=normalizeState(read(this.key)?.state||emptyState());this.status='Sem conexão · rascunho neste navegador. Entre novamente para acessar dados da conta.'}
  this.emit();if(this.pending&&!this.conflict)this.flush();
 }
 cache(){try{localStorage.setItem(this.key,JSON.stringify({state:this.state,revision:this.revision,pending:this.pending}));this.localFailed=false}catch{this.localFailed=true;this.status='Não foi possível salvar uma cópia local. Baixe um backup agora.'}}
 save(){this.state.updatedAt=new Date().toISOString();this.seq++;this.pending=!!this.userId;this.status=this.userId?'Salvando…':this.demo?'Demonstração · salvo apenas neste navegador':'Salvo apenas neste navegador';this.cache();this.emit();clearTimeout(this.timer);if(this.userId&&!this.conflict)this.timer=setTimeout(()=>this.flush(),400)}
 async flush(){
  if(this.saving||!this.userId||!this.pending||this.conflict)return;this.saving=true;const seq=this.seq;
  try{
   const r=await fetch('/api/crm',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:this.revision,state:this.state})});const data=await r.json();
   if(r.status===409){this.conflict=true;throw Error(data.error)}if(!r.ok)throw Error(data.error||'Não foi possível sincronizar.');
   this.revision=data.revision;this.savedSeq=seq;this.pending=this.seq!==seq;this.status=this.pending?'Salvando…':this.mode==='local-server'?'Salvo neste computador · prévia local':'Sincronizado com sua conta';
  }catch(e){this.status=this.conflict?'Conflito entre versões · baixe sua cópia antes de recarregar':(e.message||'Sem conexão')+' Sua cópia local foi preservada.'}
  finally{this.saving=false;this.cache();this.emit();if(this.pending&&!this.conflict&&this.savedSeq===seq)setTimeout(()=>this.flush(),400)}
 }
 async reload(){
  if(!this.userId)return;const r=await fetch('/api/crm',{cache:'no-store'});if(!r.ok)throw Error('Não foi possível reler os dados. Sua cópia continua preservada.');const d=await r.json();
  this.state=normalizeState(d.state||emptyState());this.revision=d.revision||0;this.pending=false;this.conflict=false;this.seq=0;this.savedSeq=0;this.status='Versão salva recarregada';this.cache();this.emit();
 }
 legacy(){const leads=read('clicau-leads-v1'),proposal=read('clicau-proposal-v1');const local=read('clicau-crm-v2:local');return {old:fromLegacy(Array.isArray(leads)?leads:[],proposal),local:this.userId&&local?.state?normalizeState(local.state):null}}
}
