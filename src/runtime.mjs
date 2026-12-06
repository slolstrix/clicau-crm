import {whatsappApi} from './whatsapp-api.mjs';
import {readPlaces} from './overture.mjs';
import {crmApi} from './crm-api.mjs';
import {asaasApi} from './asaas-api.mjs';
const memory = new Map(), sourceHealth = new Map();
const FRESH_MS = 3600000, RETAIN_MS = 7*86400000;
for(const research of SAVED_RESEARCH){memory.set('search:'+research.city.id+':'+(research.nicheId||'beleza'),{time:Date.parse(research.queriedAt),data:research})}
let busy = false, nextSearch = 0;
const NICHES = [
 {id:'beleza',label:'Salões e barbearias',tags:[['shop','hairdresser']]},
 {id:'estetica',label:'Estética e beleza',tags:[['shop','beauty']]},
 {id:'barbearia',label:'Barbearias',tags:[['shop','hairdresser']]},
 {id:'automotiva',label:'Estética automotiva / lava-rápidos',tags:[['amenity','car_wash']]},
 {id:'oficina',label:'Oficinas mecânicas',tags:[['shop','car_repair']]},
 {id:'restaurante',label:'Restaurantes',tags:[['amenity','restaurant']]},
 {id:'cafeteria',label:'Cafeterias',tags:[['amenity','cafe']]},
 {id:'padaria',label:'Padarias e confeitarias',tags:[['shop','bakery'],['shop','pastry']]},
 {id:'pet',label:'Pet shops e veterinárias',tags:[['shop','pet'],['amenity','veterinary']]},
 {id:'academia',label:'Academias',tags:[['leisure','fitness_centre']]},
 {id:'dentista',label:'Dentistas',tags:[['amenity','dentist'],['healthcare','dentist']]},
 {id:'clinica',label:'Clínicas',tags:[['amenity','clinic'],['amenity','doctors']]},
 {id:'arquitetura',label:'Arquitetos',tags:[['office','architect']]},
 {id:'contabilidade',label:'Contabilidades',tags:[['office','accountant']]},
 {id:'imobiliaria',label:'Imobiliárias',tags:[['office','estate_agent']]},
 {id:'pousada',label:'Pousadas e hotéis',tags:[['tourism','hotel'],['tourism','guest_house']]},
 {id:'floricultura',label:'Floriculturas',tags:[['shop','florist']]},
 {id:'construcao',label:'Materiais de construção',tags:[['shop','doityourself'],['shop','hardware']]},
 {id:'moveis',label:'Lojas de móveis',tags:[['shop','furniture']]},
 {id:'eletricista',label:'Eletricistas',tags:[['craft','electrician']]},
 {id:'arcondicionado',label:'Ar-condicionado',tags:[['craft','hvac']]},
 {id:'marcenaria',label:'Marcenarias',tags:[['craft','carpenter']]},
 {id:'fotografia',label:'Fotógrafos',tags:[['craft','photographer'],['shop','photo']]},
 {id:'moda',label:'Lojas de roupas',tags:[['shop','clothes']]},
 {id:'informatica',label:'Informática e assistência',tags:[['shop','computer'],['shop','mobile_phone']]}
];
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
function normalized(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function insideRing(p,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))yes=!yes}return yes}
function inGeometry(p,g){const polygons=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];return polygons.some(poly=>insideRing(p,poly[0])&&!poly.slice(1).some(r=>insideRing(p,r)))}
function cleanUrl(value){if(!value)return '';try{let s=String(value).split(';')[0].trim();if(!/^https?:\/\//i.test(s))s='https://'+s;const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
function websiteKind(url){if(!url)return 'missing';try{const h=new URL(url).hostname.replace(/^www\./,'');return /(^|\.)(instagram\.com|facebook\.com|wa\.me|linktr\.ee|tiktok\.com|whatsapp\.com)$/.test(h)?'social':'website'}catch{return 'missing'}}
async function upstream(url,options={}){const isIBGE=new URL(url).hostname==='servicodados.ibge.gov.br';const headers=isIBGE?{'Accept':'application/json'}:{'User-Agent':'ClicauStudio/1.1 (single-user business research; open-source CRM)','Accept':'application/json'};const r=await fetch(url,{...options,headers:{...headers,...options.headers},signal:AbortSignal.timeout(isIBGE?15000:30000)});const fail=(status,transient)=>{const e=new Error(status===429?'A fonte está limitando consultas. Aguarde alguns minutos ou confira no Maps.':'A consulta automática está indisponível agora. Você pode continuar a pesquisa no Google Maps.');e.status=503;e.upstreamStatus=status;e.transient=transient;return e};if(!r.ok){console.error('Fonte indisponível:',new URL(url).hostname,r.status);await r.body?.cancel();throw fail(r.status,[500,502,503,504].includes(r.status))}const type=r.headers.get('content-type')||'';if(!/json/i.test(type)){console.error('Fonte devolveu formato inesperado:',new URL(url).hostname,r.status,type);await r.body?.cancel();throw fail(r.status,true)}try{return await r.json()}catch{console.error('Fonte devolveu JSON inválido:',new URL(url).hostname);throw fail(r.status,true)}}
// Both operators explicitly allow use in any project. Do not depend on the
// overloaded FOSSGIS endpoint for this commercial app (see docs/SEARCH_FIX.md).
async function querySource(query,env){
 const endpoints=env.OVERPASS_URL?[env.OVERPASS_URL]:['https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter'];
 let failure;
 for(const endpoint of endpoints){
  if((sourceHealth.get(endpoint)||0)>Date.now())continue;
  try{const data=await upstream(endpoint,{method:'POST',body:new URLSearchParams({data:query})});
   if(!Array.isArray(data.elements)||data.remark){const e=Error('A fonte não concluiu a consulta. Você pode conferir as empresas no Maps.');e.transient=true;throw e}
   sourceHealth.delete(endpoint);return {data,provider:new URL(endpoint).hostname};
  }catch(e){failure=e;sourceHealth.set(endpoint,Date.now()+120000);
   // A limit or access rejection is not an invitation to retry elsewhere.
   if(!(e.transient||e.name==='TimeoutError'||e.name==='TypeError'))throw e;
  }
 }
 throw failure||Error('A fonte está em pausa após uma falha. Aguarde alguns minutos ou pesquise no Maps.');
}
function edgeKey(request,key){const url=new URL(request.url);url.pathname='/_clicau-cache/search-v3/'+key;url.search='';return new Request(url)}
async function readResearch(request,key){
 let cached=memory.get(key);
 try{const response=await globalThis.caches?.default?.match(edgeKey(request,key));if(response){const data=await response.json();const time=Date.parse(data.queriedAt);if(Number.isFinite(time)&&(!cached||time>cached.time))cached={time,data}}}catch{}
 if(cached&&Date.now()-cached.time<RETAIN_MS){memory.set(key,cached);return cached}
 return null;
}
async function saveResearch(request,key,data){
 memory.set(key,{time:Date.parse(data.queriedAt),data});
 try{await globalThis.caches?.default?.put(edgeKey(request,key),new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age='+RETAIN_MS/1000}}))}catch{}
}
async function overtureResearch(city,niche,geo){
 const data=await readPlaces(geo,niche.id,(point,area)=>area.features.some(f=>inGeometry(point,f.geometry)));
 const seen=new Set(),results=[];
 for(const row of data.rows){
  const [lon,lat]=row.point,key=normalized(row.names.primary)+':'+Math.round(lat*1000)+':'+Math.round(lon*1000);
  if(seen.has(key))continue;seen.add(key);
  const websites=(row.websites||[]).map(cleanUrl).filter(Boolean),website=websites.find(u=>websiteKind(u)==='website')||websites[0]||'';
  const address=(row.addresses||[]).find(a=>a.country==='BR')||row.addresses?.[0]||{};
  results.push({id:'overture:'+row.id,name:row.names.primary,city:city.name,uf:city.uf,niche:niche.label,phone:row.phones?.[0]||'',website,websiteStatus:websiteKind(website),social:cleanUrl(row.socials?.[0]||websites.find(u=>websiteKind(u)==='social')),email:row.emails?.[0]||'',address:address.freeform||'',lat,lon,source:'Overture Maps',sourceId:row.id,sourceRelease:data.release,sourceUrl:'https://explore.overturemaps.org/?layers=place&feature=places.place.'+encodeURIComponent(row.id)+'#18/'+lat+'/'+lon,checkedAt:new Date().toISOString()});
 }
 results.sort((a,b)=>(a.websiteStatus==='website')-(b.websiteStatus==='website')||Boolean(b.phone)-Boolean(a.phone)||a.name.localeCompare(b.name,'pt-BR'));
 return {city,nicheId:niche.id,niche:niche.label,results:results.slice(0,160),cached:false,source:'Overture Maps',provider:'Overture Maps / AWS S3',sourceTime:data.release.slice(0,10)+'T00:00:00Z',sourceRelease:data.release,queriedAt:new Date().toISOString(),limited:data.limited,notice:'Fonte: Overture Maps, edição '+data.release+'. Cobertura variável. Site não cadastrado não comprova ausência de site. Telefone não confirma WhatsApp.'};
}
async function geometry(city){const key='geo:'+city.id;let cached=memory.get(key);if(cached&&Date.now()-cached.time<86400000)return cached.data;const data=await upstream('https://servicodados.ibge.gov.br/api/v3/malhas/municipios/'+city.id+'?formato=application/vnd.geo+json&qualidade=minima');if(!data.features?.length)throw Error('Limite municipal indisponível no IBGE.');const points=[];function walk(a){if(typeof a[0]==='number'){points.push(a);return}for(const b of a)walk(b)}for(const f of data.features)walk(f.geometry.coordinates);const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);const result={features:data.features,bbox:[Math.min(...ys),Math.min(...xs),Math.max(...ys),Math.max(...xs)]};if(memory.size>100)memory.clear();memory.set(key,{time:Date.now(),data:result});return result}
async function search(request,env={}){
 const url=new URL(request.url);const id=Number(url.searchParams.get('city'));const niche=NICHES.find(n=>n.id===url.searchParams.get('niche'));const city=CITIES.find(c=>c.id===id);
 if(!city||!niche)return json({error:'Selecione uma cidade brasileira e um nicho da lista.'},400);
 const cacheKey='search:'+id+':'+niche.id;const cached=await readResearch(request,cacheKey);if(cached&&Date.now()-cached.time<FRESH_MS)return json({...cached.data,cached:true});
 if(busy||Date.now()<nextSearch)return json({error:'Uma pesquisa por vez. Aguarde alguns segundos e tente novamente.'},429);
 busy=true;nextSearch=Date.now()+10000;
 try{
  const geo=await geometry(city);
  if(env.RESEARCH_SOURCE!=='osm'){
   try{const result=await overtureResearch(city,niche,geo);await saveResearch(request,cacheKey,result);return json(result)}
   catch(e){console.error('Leitura da base aberta indisponível:',e.message)}
  }
  const bbox=geo.bbox.join(',');
  const query='[out:json][timeout:25];('+niche.tags.map(([k,v])=>'nwr["'+k+'"="'+v+'"]["name"]('+bbox+');').join('')+');out center tags 160;';
  const {data,provider}=await querySource(query,env);
  const results=[];const seen=new Set();
  for(const e of data.elements||[]){const t=e.tags||{};const lat=e.lat??e.center?.lat,lon=e.lon??e.center?.lon;if(!t.name||!Number.isFinite(lat)||!Number.isFinite(lon))continue;if(!geo.features.some(f=>inGeometry([lon,lat],f.geometry)))continue;
   const phone=t['contact:phone']||t.phone||t['contact:mobile']||t.mobile||'';const key=normalized(t.name)+':'+Math.round(lat*1000)+':'+Math.round(lon*1000);if(seen.has(key))continue;seen.add(key);
   const website=cleanUrl(t.website||t['contact:website']||t.url);const social=cleanUrl(t['contact:instagram']||t['contact:facebook']);
   results.push({id:'osm:'+e.type+':'+e.id,name:t.name,city:city.name,uf:city.uf,niche:niche.label,phone,website,websiteStatus:websiteKind(website),social,email:t['contact:email']||t.email||'',address:[t['addr:street'],t['addr:housenumber'],t['addr:suburb']].filter(Boolean).join(', '),lat,lon,source:'OpenStreetMap',sourceUrl:'https://www.openstreetmap.org/'+e.type+'/'+e.id,checkedAt:new Date().toISOString()});
  }
  results.sort((a,b)=>(a.websiteStatus==='website')-(b.websiteStatus==='website')||Boolean(b.phone)-Boolean(a.phone)||a.name.localeCompare(b.name,'pt-BR'));
  const result={city,nicheId:niche.id,niche:niche.label,results,cached:false,provider,sourceTime:data.osm3s?.timestamp_osm_base||null,queriedAt:new Date().toISOString(),limited:(data.elements?.length||0)>=160,notice:'Fonte: OpenStreetMap. Cobertura variável. Site não cadastrado não comprova ausência de site. Telefone não confirma WhatsApp.'};
  await saveResearch(request,cacheKey,result);return json(result);
 }catch(e){if(cached)return json({...cached.data,cached:true,offline:true,warning:'A fonte não respondeu agora. Exibindo a pesquisa real anterior, com a data original.'});return json({error:e.name==='TimeoutError'?'A fonte demorou além do limite. Isso não significa que não existam empresas. Confira no Google Maps.':e.message||'Não foi possível concluir a consulta. Confira no Google Maps.',canUseMaps:true},e.status||503)}finally{busy=false;nextSearch=Date.now()+5000}
}
export async function route(request,env={},ctx={}){
 const url=new URL(request.url),path=url.pathname;
 if(path==='/api/whatsapp'||path.startsWith('/api/whatsapp/'))return whatsappApi(request);
 if(path.startsWith('/api/asaas/'))return asaasApi(request,env);
 if(path==='/api/health')return json({app:'clicau',version:'2.0.0'});
 if(path==='/api/crm'){try{return await crmApi(request,env)}catch{return Response.json({error:'O armazenamento está indisponível. Sua cópia local foi preservada.'},{status:503,headers:{'Cache-Control':'private, no-store'}})}}
 if(path==='/api/search'){if(request.method!=='GET')return json({error:'Método não permitido'},405);return search(request,env)}
 if(path==='/api/catalog')return new Response(JSON.stringify({niches:NICHES,cities:CITIES}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=86400, stale-while-revalidate=604800','X-Content-Type-Options':'nosniff'}});
 const aliases={'/':'/index.html','/studio':'/studio.html','/studio/':'/studio.html','/kit':'/kit.html','/demo/auto':'/auto.html','/demo/clima':'/clima.html','/demo/forno':'/forno.html'};
 const entry=ASSETS[aliases[path]||path];if(!entry)return new Response('Página não encontrada',{status:404});
 const headers={'Content-Type':entry.type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':entry.type.startsWith('text/html')?'no-cache':url.searchParams.has('v')?'public, max-age=31536000, immutable':'public, max-age=3600, stale-while-revalidate=86400'};
 if(/studio|kit/.test(path))headers['X-Robots-Tag']='noindex, nofollow';
 let body=entry.base64?Uint8Array.from(atob(entry.body),c=>c.charCodeAt(0)):entry.body;
 return new Response(body,{headers});
}
export default {fetch:route};
