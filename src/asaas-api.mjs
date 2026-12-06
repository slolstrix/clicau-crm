// Integração Asaas executada somente no servidor. A chave nunca é devolvida
// ao navegador, registrada em log ou gravada no estado do CRM.
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const clean=(value,max=500)=>String(value??'').trim().slice(0,max);
const digits=value=>String(value??'').replace(/\D/g,'');
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;

export function asaasEnvironment(env={}){
 const key=clean(env.ASAAS_API_KEY,500);
 if(key.startsWith('$aact_hmlg_'))return 'sandbox';
 if(key.startsWith('$aact_prod_'))return 'production';
 return clean(env.ASAAS_ENV,30).toLowerCase()==='sandbox'?'sandbox':'production';
}
function baseUrl(env){return asaasEnvironment(env)==='sandbox'?'https://api-sandbox.asaas.com/v3':'https://api.asaas.com/v3'}
function authorized(request,env){
 return env.CRM_LOCAL_PREVIEW==='1'||Boolean(request.headers.get('oai-authenticated-user-id'));
}
async function upstream(env,fetchImpl,path,options={}){
 let response;
 try{
  response=await fetchImpl(baseUrl(env)+path,{
   ...options,
   headers:{'Content-Type':'application/json','User-Agent':'Clicau CRM','access_token':clean(env.ASAAS_API_KEY,500),...(options.headers||{})},
   signal:options.signal||AbortSignal.timeout(20000),
  });
 }catch{
  const error=new Error('Não foi possível falar com o Asaas agora. Tente novamente.');
  error.status=503;throw error;
 }
 let data=null;
 try{data=await response.json()}catch{}
 if(!response.ok){
  const detail=clean(data?.errors?.[0]?.description||data?.message||'',300);
  let message='O Asaas recusou a solicitação. Confira os dados e tente novamente.';
  if(response.status===401||response.status===403)message='A chave do Asaas não foi aceita. Gere uma nova chave e salve em Ajustes.';
  else if(/cpf|cnpj/i.test(detail))message='O Asaas pediu CPF/CNPJ do cliente. Preencha no contato e tente novamente.';
  else if(detail)message=detail;
  const error=new Error(message);error.status=response.status===401||response.status===403?401:502;throw error;
 }
 return data||{};
}
const first=data=>Array.isArray(data?.data)?data.data[0]||null:null;
async function findByExternalReference(env,fetchImpl,resource,externalReference){
 const data=await upstream(env,fetchImpl,`/${resource}?externalReference=${encodeURIComponent(externalReference)}&limit=1`);
 return first(data);
}
async function withPix(env,fetchImpl,payment){
 const result={
  id:clean(payment.id,100),
  customerId:clean(payment.customer,100),
  status:clean(payment.status,50),
  valueCents:Number.isFinite(Number(payment.value))?Math.round(Number(payment.value)*100):null,
  dueDate:clean(payment.dueDate,20),
  invoiceUrl:clean(payment.invoiceUrl,1000),
  pixPayload:'',
  pixQrCodeImage:'',
 };
 if(['PENDING','OVERDUE'].includes(result.status)){
  try{
   const pix=await upstream(env,fetchImpl,`/payments/${encodeURIComponent(result.id)}/pixQrCode`);
   result.pixPayload=clean(pix.payload,2000);
   result.pixQrCodeImage=clean(pix.encodedImage,200000);
  }catch{
   result.pixWarning='A cobrança foi criada, mas o QR Pix não carregou. Abra a fatura.';
  }
 }
 return result;
}
async function createCharge(request,env,fetchImpl){
 let body;
 try{body=await request.json()}catch{return json({error:'Dados da cobrança inválidos.'},400)}
 const externalReference=clean(body.externalReference,100);
 const customerReference=clean(body.customer?.externalReference,100);
 const name=clean(body.customer?.name,180);
 const phone=digits(body.customer?.phone);
 const cpfCnpj=digits(body.customer?.cpfCnpj);
 const valueCents=body.valueCents;
 const dueDate=clean(body.dueDate,20);
 const description=clean(body.description,500);
 if(!externalReference||!customerReference||!name)return json({error:'Vincule um cliente à conta para cobrar no Asaas.'},400);
 if(!Number.isSafeInteger(valueCents)||valueCents<=0)return json({error:'Informe um valor válido para a cobrança.'},400);
 if(!validDate(dueDate))return json({error:'Confira o vencimento da cobrança.'},400);
 if(cpfCnpj&&![11,14].includes(cpfCnpj.length))return json({error:'Confira o CPF/CNPJ do cliente.'},400);

 const existing=await findByExternalReference(env,fetchImpl,'payments',externalReference);
 if(existing)return json({charge:await withPix(env,fetchImpl,existing),existing:true});

 let customer=await findByExternalReference(env,fetchImpl,'customers',customerReference);
 if(!customer){
  const payload={name,externalReference:customerReference,notificationDisabled:true};
  if(phone)payload.mobilePhone=phone.startsWith('55')&&phone.length>11?phone.slice(2):phone;
  if(cpfCnpj)payload.cpfCnpj=cpfCnpj;
  customer=await upstream(env,fetchImpl,'/customers',{method:'POST',body:JSON.stringify(payload)});
 }
 const payment=await upstream(env,fetchImpl,'/payments',{method:'POST',body:JSON.stringify({
  customer:customer.id,
  billingType:'PIX',
  value:valueCents/100,
  dueDate,
  description,
  externalReference,
 })});
 return json({charge:await withPix(env,fetchImpl,payment),existing:false},201);
}
async function readCharge(url,env,fetchImpl){
 const id=clean(url.searchParams.get('id'),100);
 const externalReference=clean(url.searchParams.get('externalReference'),100);
 let payment=null;
 if(id)payment=await upstream(env,fetchImpl,`/payments/${encodeURIComponent(id)}`);
 else if(externalReference)payment=await findByExternalReference(env,fetchImpl,'payments',externalReference);
 else return json({error:'Cobrança não informada.'},400);
 if(!payment)return json({error:'Cobrança não encontrada no Asaas.'},404);
 return json({charge:await withPix(env,fetchImpl,payment)});
}

export async function asaasApi(request,env={},fetchImpl=fetch){
 const url=new URL(request.url),path=url.pathname;
 if(!authorized(request,env))return json({error:'Acesse o CRM local para usar o Asaas.'},401);
 const connected=Boolean(clean(env.ASAAS_API_KEY,500));
 if(path==='/api/asaas/status'&&request.method==='GET'){
  return json({connected,environment:connected?asaasEnvironment(env):null});
 }
 if(path==='/api/asaas/webhook'){
  // Estrutura reservada: o CRM local não tem endereço público para receber
  // webhooks. A conferência atual é feita pela API ao abrir o Financeiro.
  return json({error:'Webhook ainda não ativo no CRM local.'},501);
 }
 if(!connected)return json({error:'Asaas não conectado. Salve a chave em Ajustes.',code:'ASAAS_NOT_CONNECTED'},409);
 try{
  if(path==='/api/asaas/charge'&&request.method==='POST')return await createCharge(request,env,fetchImpl);
  if(path==='/api/asaas/charge'&&request.method==='GET')return await readCharge(url,env,fetchImpl);
  return json({error:'Rota Asaas não encontrada.'},404);
 }catch(error){
  return json({error:error.message||'Não foi possível concluir no Asaas.'},error.status||502);
 }
}
