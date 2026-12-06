import {emptyState,normalizeState,fromLegacy} from './crm-core.js?v=20261206-contato';
import {demoState} from './crm-demo.js?v=20261206-contato';
const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
export class CRMStore {
 constructor(notify){this.state=emptyState();this.notify=notify;this.mode='loading';this.status='';this.revision=0;this.seq=0;this.savedSeq=0;this.pending=false;this.key='clicau-crm-v2:local';this.conflict=false;this.localFailed=false}
 emit(){this.notify?.(this)}
 async init(){
  this.demo=new URLSearchParams(location.search).get('demo')==='1';
  if(this.demo){this.key='clicau-crm-v2:demo';this.mode='demo';this.state=normalizeState(read(this.key)?.state||demoState());this.status='';this.emit();return}
  try{
   const r=await fetch('/api/crm',{cache:'no-store'}),data=await r.json();if(!r.ok&&r.status!==401)throw Error();
   this.mode=data.mode;
   if(data.authenticated&&data.cloudAvailable){
    this.userId=data.userId;this.key='clicau-crm-v2:'+data.userId;this.revision=data.revision||0;
    const cached=read(this.key);
    if(cached?.pending){this.state=normalizeState(cached.state);this.pending=true;this.seq=1;this.savedSeq=0;if(cached.revision!==this.revision){this.conflict=true;this.status='Conflito'}else this.status=''}
    else {this.state=normalizeState(data.state||emptyState());this.status=''}
   }else{this.mode=data.mode==='signin'?'signin':'local';this.state=normalizeState(read(this.key)?.state||emptyState());this.status=''}
  }catch{this.mode='local';this.state=normalizeState(read(this.key)?.state||emptyState());this.status=''}
  this.emit();if(this.pending&&!this.conflict)this.flush();
 }
 cache(){try{localStorage.setItem(this.key,JSON.stringify({state:this.state,revision:this.revision,pending:this.pending}));this.localFailed=false}catch{this.localFailed=true;this.status='Erro ao salvar'}}
 save(){this.state.updatedAt=new Date().toISOString();this.seq++;this.pending=!!this.userId;this.status=this.userId?'Salvando…':'';this.cache();this.emit();clearTimeout(this.timer);if(this.userId&&!this.conflict)this.timer=setTimeout(()=>this.flush(),400)}
 async flush(){
  if(this.saving||!this.userId||!this.pending||this.conflict)return;this.saving=true;const seq=this.seq;
  try{
   const r=await fetch('/api/crm',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:this.revision,state:this.state})});const data=await r.json();
   if(r.status===409){this.conflict=true;throw Error(data.error)}if(!r.ok)throw Error(data.error||'Erro ao sincronizar.');
   this.revision=data.revision;this.savedSeq=seq;this.pending=this.seq!==seq;this.status=this.pending?'Salvando…':'';
  }catch(e){this.status=this.conflict?'Conflito':(e.message||'Sem conexão')}
  finally{this.saving=false;this.cache();this.emit();if(this.pending&&!this.conflict&&this.savedSeq===seq)setTimeout(()=>this.flush(),400)}
 }
 async reload(){
  if(!this.userId)return;const r=await fetch('/api/crm',{cache:'no-store'});if(!r.ok)throw Error('Erro ao reler.');const d=await r.json();
  this.state=normalizeState(d.state||emptyState());this.revision=d.revision||0;this.pending=false;this.conflict=false;this.seq=0;this.savedSeq=0;this.status='';this.cache();this.emit();
 }
 legacy(){const leads=read('clicau-leads-v1'),proposal=read('clicau-proposal-v1');const local=read('clicau-crm-v2:local');return {old:fromLegacy(Array.isArray(leads)?leads:[],proposal),local:this.userId&&local?.state?normalizeState(local.state):null}}
}
