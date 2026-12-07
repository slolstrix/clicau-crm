import test from 'node:test';
import assert from 'node:assert/strict';
import {asaasApi,asaasEnvironment} from '../src/asaas-api.mjs';
import {normalizeState} from '../src/crm-core.js';

const env={CRM_LOCAL_PREVIEW:'1',ASAAS_API_KEY:'$aact_hmlg_chave-de-teste-sem-valor-real'};
const request=(path,method='GET',body)=>new Request('http://127.0.0.1'+path,{method,headers:{'Content-Type':'application/json','oai-authenticated-user-id':'local-preview'},body:body?JSON.stringify(body):undefined});
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','oai-authenticated-user-id':'local-preview'}});

test('status não expõe a chave e reconhece sandbox pelo prefixo',async()=>{
 assert.equal(asaasEnvironment(env),'sandbox');
 const result=await asaasApi(request('/api/asaas/status'),env,async()=>{throw Error('não deve chamar rede')});
 assert.equal(result.status,200);
 const data=await result.json();
 assert.deepEqual(data,{connected:true,environment:'sandbox'});
 assert.ok(!JSON.stringify(data).includes(env.ASAAS_API_KEY));
 const disconnected=await asaasApi(request('/api/asaas/charge','POST',{}),{CRM_LOCAL_PREVIEW:'1'},async()=>{throw Error('não deve chamar rede')});
 assert.equal(disconnected.status,409);
 assert.equal((await disconnected.json()).code,'ASAAS_NOT_CONNECTED');
});

test('cria cliente e cobrança Pix integral com idempotência por externalReference',async()=>{
 const calls=[];
 const fetchMock=async(url,options={})=>{
  calls.push({url:String(url),options});
  assert.equal(options.headers.access_token,env.ASAAS_API_KEY);
  if(String(url).includes('/payments?externalReference='))return response({data:[]});
  if(String(url).includes('/customers?externalReference='))return response({data:[]});
  if(String(url).endsWith('/customers')){
   const body=JSON.parse(options.body);
   assert.equal(body.name,'Clínica Exemplo');
   assert.equal(body.mobilePhone,'16999999999');
   assert.equal(body.cpfCnpj,'12345678000199');
   assert.equal(body.notificationDisabled,true);
   assert.equal(body.externalReference,'clicau-lead:lead-1');
   return response({id:'cus_teste'});
  }
  if(String(url).endsWith('/payments')){
   const body=JSON.parse(options.body);
   assert.deepEqual(body,{customer:'cus_teste',billingType:'PIX',value:500,dueDate:'2026-12-20',description:'Landing page',externalReference:'clicau-receivable:conta-1'});
   return response({id:'pay_teste',customer:'cus_teste',status:'PENDING',value:500,dueDate:'2026-12-20',invoiceUrl:'https://asaas.example/fatura'});
  }
  if(String(url).endsWith('/payments/pay_teste/pixQrCode'))return response({payload:'pix-copia-e-cola',encodedImage:'iVBORw0KGgo='});
  throw Error('URL inesperada '+url);
 };
 const result=await asaasApi(request('/api/asaas/charge','POST',{
  externalReference:'clicau-receivable:conta-1',
  customer:{externalReference:'clicau-lead:lead-1',name:'Clínica Exemplo',phone:'+55 16 99999-9999',cpfCnpj:'12.345.678/0001-99'},
  valueCents:50000,dueDate:'2026-12-20',description:'Landing page',
 }),env,fetchMock);
 assert.equal(result.status,201);
 const data=await result.json();
 assert.equal(data.existing,false);
 assert.equal(data.charge.id,'pay_teste');
 assert.equal(data.charge.valueCents,50000);
 assert.equal(data.charge.pixPayload,'pix-copia-e-cola');
 assert.ok(calls[0].url.startsWith('https://api-sandbox.asaas.com/v3/'));
});

test('clique repetido reutiliza cobrança existente sem criar outra',async()=>{
 let creates=0;
 const fetchMock=async(url,options={})=>{
  if(String(url).includes('/payments?externalReference='))return response({data:[{id:'pay_existente',customer:'cus_teste',status:'PENDING',value:500,dueDate:'2026-12-20',invoiceUrl:'https://asaas.example/fatura'}]});
  if(String(url).endsWith('/pixQrCode'))return response({payload:'pix-existente',encodedImage:''});
  creates++;throw Error('não deve criar');
 };
 const result=await asaasApi(request('/api/asaas/charge','POST',{
  externalReference:'clicau-receivable:conta-1',
  customer:{externalReference:'clicau-lead:lead-1',name:'Clínica Exemplo'},
  valueCents:50000,dueDate:'2026-12-20',description:'Landing page',
 }),env,fetchMock);
 assert.equal(result.status,200);
 assert.equal((await result.json()).existing,true);
 assert.equal(creates,0);
});

test('consulta status pago e preserva campos Asaas no estado',async()=>{
 const fetchMock=async(url)=>{
  assert.ok(String(url).endsWith('/payments/pay_teste'));
  return response({id:'pay_teste',customer:'cus_teste',status:'RECEIVED',value:500,dueDate:'2026-12-20',invoiceUrl:'https://asaas.example/fatura'});
 };
 const result=await asaasApi(request('/api/asaas/charge?id=pay_teste'),env,fetchMock);
 assert.equal(result.status,200);
 assert.equal((await result.json()).charge.status,'RECEIVED');
 const state=normalizeState({leads:[{id:'lead-1',name:'Clínica Exemplo',cpfCnpj:'12345678000199'}],receivables:[{id:'conta-1',leadId:'lead-1',title:'Landing page',amountCents:50000,dueDate:'2026-12-20',asaasId:'pay_teste',asaasStatus:'RECEIVED',asaasValueCents:50000,asaasPixPayload:'pix'}]});
 assert.equal(state.leads[0].cpfCnpj,'12345678000199');
 assert.equal(state.receivables[0].asaasId,'pay_teste');
 assert.equal(state.receivables[0].asaasStatus,'RECEIVED');
 assert.equal(state.settings.deposit,100);
});

test('erro do Asaas vira mensagem limpa sem vazar chave',async()=>{
 const fetchMock=async()=>response({errors:[{description:'invalid access token '+env.ASAAS_API_KEY}]},401);
 const result=await asaasApi(request('/api/asaas/charge?id=pay_teste'),env,fetchMock);
 assert.equal(result.status,401);
 const text=await result.text();
 assert.match(text,/chave do Asaas não foi aceita/);
 assert.ok(!text.includes(env.ASAAS_API_KEY));
});
