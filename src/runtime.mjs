import {whatsappApi} from './whatsapp-api.mjs';
import {readPlaces} from './overture.mjs';
import {crmApi} from './crm-api.mjs';
import {asaasApi} from './asaas-api.mjs';
import {authenticatedUser} from './access-auth.mjs';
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
