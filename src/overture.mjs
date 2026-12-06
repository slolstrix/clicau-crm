import {parquetMetadataAsync,parquetReadObjects} from 'hyparquet/src/index.js';
import {decompress} from 'fzstd';
import manifest from '../data/overture-files.json' with {type:'json'};

export const release=manifest.release;
const metadataCache=new Map();
const categories={
 beleza:['hair_salon','barber'],estetica:['beauty_salon','nail_salon','skin_care_and_makeup','day_spa'],barbearia:['barber'],
 automotiva:['car_wash','auto_detailing'],oficina:['auto_repair','auto_repair_shop','automotive_repair','auto_electrical_repair','tire_shop'],
 restaurante:['restaurant'],cafeteria:['cafe','coffee_shop'],padaria:['bakery','dessert_shop','patisserie','pastry_shop'],
 pet:['pet_store','veterinarian'],academia:['gym','fitness_center','fitness_centre'],dentista:['dentist','dentistry','general_dentistry','dental_clinic'],
 clinica:['medical_clinic','medical_center','outpatient_care_facility'],arquitetura:['architect','architectural_designer'],contabilidade:['accountant','accounting_service'],
 imobiliaria:['real_estate_agent','real_estate_service','real_estate_agency'],pousada:['hotel','guest_house','bed_and_breakfast','inn'],floricultura:['florist','flowers_and_gifts_store'],
 construcao:['building_supply','building_supply_store','hardware_store'],moveis:['furniture_store'],eletricista:['electrician'],arcondicionado:['hvac_service'],
 marcenaria:['carpenter'],fotografia:['photographer','photography_service','event_photography_service','photography_studio'],moda:['clothing_store'],informatica:['computer_store','it_service_and_computer_repair','mobile_phone_repair']
};
export function matchesNiche(row,id){const values=[row.taxonomy?.primary,...(row.taxonomy?.hierarchy||[])];return (categories[id]||[]).some(c=>values.includes(c))}
const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
export function groupMatches(group,bbox){
 const bounds=Object.fromEntries(group.columns.filter(c=>c.meta_data?.path_in_schema[0]==='bbox').map(c=>[c.meta_data.path_in_schema[1],c.meta_data.statistics]));
 const min=(s)=>s?.min_value??s?.min,max=(s)=>s?.max_value??s?.max;
 return !(min(bounds.xmin)>bbox[2]||max(bounds.xmax)<bbox[0]||min(bounds.ymin)>bbox[3]||max(bounds.ymax)<bbox[1]);
}
export async function range(item,start,end){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end>item.size||end<=start||end-start>20000000)throw Error('Trecho da base fora do limite de leitura.');
 let response=await fetch(item.url,{headers:{Range:'bytes='+start+'-'+(end-1)},signal:AbortSignal.timeout(20000)});
 if(response.status!==206&&item.alternate){await response.body?.cancel();response=await fetch(item.alternate,{headers:{Range:'bytes='+start+'-'+(end-1)},signal:AbortSignal.timeout(20000)})}
 if(response.status!==206){await response.body?.cancel();throw Error('A base aberta não respondeu à leitura por região ('+response.status+').')}
 const data=await response.arrayBuffer();if(data.byteLength!==end-start)throw Error('A base aberta retornou um trecho incompleto.');return data;
}
export async function readPlaces(geo,niche,contains){
 // Overture and Parquet use west,south,east,north; IBGE adapter uses S,W,N,E.
 const bbox=[geo.bbox[1],geo.bbox[0],geo.bbox[3],geo.bbox[2]],results=[];
 let scanned=0,limited=false;
 for(const item of manifest.files.filter(f=>intersects(f.bbox,bbox))){
  const file={byteLength:item.size,slice:(start,end=item.size)=>range(item,start,end)};
  let metadata=metadataCache.get(item.url);if(!metadata){metadata=await parquetMetadataAsync(file);metadataCache.set(item.url,metadata)}
  let start=0;
  for(const group of metadata.row_groups){
   const end=start+Number(group.num_rows);
   if(groupMatches(group,bbox)){
    if(scanned>=12||results.length>=160){limited=true;break}scanned++;
    // One bounded HTTP Range per group keeps requests low and avoids ever
    // downloading a complete country/global Parquet file into the Worker.
    const offsets=group.columns.map(c=>{const m=c.meta_data;return {start:Number(m.dictionary_page_offset??m.data_page_offset),size:Number(m.total_compressed_size)}});
    const from=Math.min(...offsets.map(c=>c.start)),to=Math.max(...offsets.map(c=>c.start+c.size));
    const bytes=await range(item,from,to);
    const local={byteLength:item.size,slice:(a,b=item.size)=>a>=from&&b<=to?bytes.slice(a-from,b-from):file.slice(a,b)};
    const rows=await parquetReadObjects({file:local,metadata,rowStart:start,rowEnd:end,columns:['id','bbox','names','taxonomy','websites','phones','emails','socials','addresses','operating_status','confidence'],compressors:{ZSTD:(input,length)=>decompress(input,new Uint8Array(length))}});
    for(const row of rows){
     if(!matchesNiche(row,niche)||!row.names?.primary||row.operating_status==='permanently_closed'||(row.confidence!=null&&row.confidence<0.5))continue;
     const b=row.bbox;if(!b)continue;const point=[(b.xmin+b.xmax)/2,(b.ymin+b.ymax)/2];
     if(contains(point,geo))results.push({...row,point});
    }
   }
   start=end;
  }
  if(limited)break;
 }
 return {rows:results,limited:limited||results.length>160,release,scanned};
}
