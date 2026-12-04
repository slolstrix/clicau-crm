import test from 'node:test';import assert from 'node:assert/strict';
import {matchesNiche,groupMatches,range,release} from '../src/overture.mjs';
import manifest from '../src/overture-files.json' with {type:'json'};

test('manifesto Overture é válido e fixado numa edição real do catálogo STAC',()=>{
 assert.match(release,/^\d{4}-\d{2}-\d{2}\.\d+$/);
 assert.equal(manifest.release,release);
 assert.ok(Array.isArray(manifest.files)&&manifest.files.length>0);
 for(const file of manifest.files){
  assert.match(file.url,/^https:\/\/overturemaps-us-west-2\.s3\.us-west-2\.amazonaws\.com\/release\/\d{4}-\d{2}-\d{2}\.\d+\/theme=places\/type=place\/part-\d+-.+\.zstd\.parquet$/);
  assert.ok(Number.isSafeInteger(file.size)&&file.size>0);
  assert.equal(file.bbox.length,4);
  assert.ok(file.bbox.every(Number.isFinite));
  assert.ok(file.bbox[0]<file.bbox[2]&&file.bbox[1]<file.bbox[3]);
 }
});

test('categorias distinguem estética automotiva, salões e barbearias',()=>{
 const row=primary=>({taxonomy:{primary,hierarchy:[]}});
 assert.equal(matchesNiche(row('auto_detailing'),'automotiva'),true);
 assert.equal(matchesNiche(row('car_wash'),'automotiva'),true);
 assert.equal(matchesNiche(row('beauty_salon'),'automotiva'),false);
 assert.equal(matchesNiche(row('hair_salon'),'beleza'),true);
 assert.equal(matchesNiche(row('hair_salon'),'barbearia'),false);
 assert.equal(matchesNiche(row('barber'),'barbearia'),true);
 assert.equal(matchesNiche({taxonomy:{primary:'italian_restaurant',hierarchy:['food_and_drink','restaurant']}},'restaurante'),true);
});
test('estatísticas espaciais excluem grupos de outras regiões sem excluir bordas',()=>{
 const group=(a,b,c,d)=>({columns:[['xmin',a,b],['xmax',a,b],['ymin',c,d],['ymax',c,d]].map(([key,min,max])=>({meta_data:{path_in_schema:['bbox',key],statistics:{min_value:min,max_value:max}}}))});
 const city=[-47.25,-23.07,-46.85,-22.72];
 assert.equal(groupMatches(group(-60,-59,-30,-29),city),false);
 assert.equal(groupMatches(group(-47.3,-47,-23,-22.9),city),true);
 assert.equal(groupMatches(group(-47.25,-47.25,-23.07,-23.07),city),true);
 assert.equal(groupMatches({columns:[]},city),true);
});
test('leitura usa Range e rejeita arquivo inteiro, trechos incompletos e tamanhos excessivos',async()=>{
 const old=globalThis.fetch;let calls=0;
 const file={url:'https://example.test/source.parquet',size:100000000};
 try{
  globalThis.fetch=async(url,options)=>{calls++;assert.equal(options.headers.Range,'bytes=10-13');return new Response(new Uint8Array([1,2,3,4]),{status:206})};
  assert.equal((await range(file,10,14)).byteLength,4);
  await assert.rejects(range(file,0,30000000),/limite/);assert.equal(calls,1);
  globalThis.fetch=async()=>new Response(new Uint8Array([1,2,3,4]),{status:200});await assert.rejects(range(file,10,14),/região/);
  globalThis.fetch=async()=>new Response(new Uint8Array([1]),{status:206});await assert.rejects(range(file,10,14),/incompleto/);
 }finally{globalThis.fetch=old}
});
