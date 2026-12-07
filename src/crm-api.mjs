import {normalizeState} from './crm-core.js';
import {authenticatedUser} from './access-auth.mjs';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'}});
export async function crmApi(request,env={}){
 if(new URL(request.url).searchParams.get('carteira')==='nova')return reply({error:'Este endereço de carteira não está disponível.'},410);
 const auth=await authenticatedUser(request,env);
 if(!env.DB)return request.method==='GET'?reply({mode:'local',authenticated:!!auth,cloudAvailable:false}):reply({error:'Armazenamento de conta indisponível; mantenha a cópia local.'},503);
 if(!auth)return reply({mode:'signin',authenticated:false,cloudAvailable:true},401);
 const userId=auth.userId;
 const url=new URL(request.url);if(request.headers.get('sec-fetch-site')==='cross-site'||request.headers.has('origin')&&request.headers.get('origin')!==url.origin)return reply({error:'Origem não autorizada.'},403);
 const mode=auth.mode;
 if(request.method==='GET'){
  const row=await env.DB.prepare('SELECT data_json, revision, updated_at FROM crm_workspaces WHERE user_id = ?').bind(userId).first();
  return reply({authenticated:true,cloudAvailable:true,mode,userId,revision:row?.revision||0,state:row?JSON.parse(row.data_json):null});
 }
 if(request.method!=='PUT')return reply({error:'Método não permitido.'},405);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Use um documento JSON.'},415);
 if(Number(request.headers.get('content-length')||0)>1900000)return reply({error:'O CRM excedeu o limite de gravação. Exporte um backup.'},413);
 const text=await request.text();if(text.length>1900000)return reply({error:'Arquivo muito grande.'},413);
 let data;try{data=JSON.parse(text)}catch{return reply({error:'Documento inválido.'},400)}
 if(!Number.isSafeInteger(data.revision)||data.revision<0||data.state?.version!==2||!Array.isArray(data.state.leads))return reply({error:'Confira o formato e a revisão do CRM.'},400);
 const limits={leads:5000,tasks:15000,projects:5000,proposals:5000,receivables:15000,payments:30000,activities:25000};
 for(const [key,limit] of Object.entries(limits))if(!Array.isArray(data.state[key])||data.state[key].length>limit)return reply({error:'Dados incompletos ou acima do limite; a gravação foi interrompida para preservar seus registros.'},400);
 if(data.state.discarded!==undefined&&(!Array.isArray(data.state.discarded)||data.state.discarded.length>5000))return reply({error:'Descartados acima do limite; a gravação foi interrompida para preservar seus registros.'},400);
 if(data.state.campaigns!==undefined&&(!Array.isArray(data.state.campaigns)||data.state.campaigns.length>200||data.state.campaigns.some(c=>!c||!Array.isArray(c.recipients)||c.recipients.length>160)))return reply({error:'Campanhas incompletas ou acima do limite.'},400);
 const s=normalizeState(data.state);s.updatedAt=new Date().toISOString();
 const serialized=JSON.stringify(s);let result;
 if(data.revision===0)result=await env.DB.prepare('INSERT INTO crm_workspaces (user_id, data_json, revision, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(user_id) DO NOTHING RETURNING revision').bind(userId,serialized,s.updatedAt).first();
 else result=await env.DB.prepare('UPDATE crm_workspaces SET data_json = ?, revision = revision + 1, updated_at = ? WHERE user_id = ? AND revision = ? RETURNING revision').bind(serialized,s.updatedAt,userId,data.revision).first();
 if(!result)return reply({error:'Outra aba ou dispositivo salvou uma versão mais recente. Sua cópia local foi preservada.',conflict:true},409);
 return reply({saved:true,revision:result.revision,updatedAt:s.updatedAt});
}
