// Regenera data/overture-files.json a partir do catálogo STAC oficial.
// Edições antigas do Overture são removidas do S3/Azure após ~60 dias;
// rode isto quando a busca começar a falhar por arquivo inexistente (404).
import {writeFile} from 'node:fs/promises';
const BRAZIL=[-74,-34,-34,6];
const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
async function getJson(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('STAC '+r.status+' em '+url);
 if(!/json/i.test(r.headers.get('content-type')||''))throw Error('STAC devolveu formato inesperado em '+url);
 return r.json();
}
const catalog=await getJson('https://stac.overturemaps.org/catalog.json');
const release=catalog.latest;
if(!release)throw Error('Catálogo STAC sem edição latest.');
const collection=await getJson('https://stac.overturemaps.org/'+release+'/places/place/collection.json');
const items=collection.links.filter(l=>l.rel==='item').map(l=>l.href);
const files=[];
for(const href of items){
 const item=await getJson(href);
 if(!intersects(item.bbox,BRAZIL))continue;
 files.push({bbox:item.bbox,url:item.assets.aws.href,alternate:item.assets.azure.href,size:item.assets.aws['file:size']});
}
if(!files.length)throw Error('Nenhum arquivo de places cobre o Brasil na edição '+release);
await writeFile(new URL('../data/overture-files.json',import.meta.url),JSON.stringify({release,files})+'\n');
console.log('Manifesto Overture atualizado:',release,files.length,'arquivos.');
