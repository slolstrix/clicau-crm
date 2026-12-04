// Owner instruction dated 2026-10-22: no WhatsApp messages until expressly
// authorized. No network request, scheduler, token, or setting can bypass this.
export function whatsappApi(request){
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 const url=new URL(request.url);
 if(request.method==='GET'&&url.pathname==='/api/whatsapp/status')return Response.json({connected:false,deliveryEnabled:false,ownerLocked:true,mode:'drafts',reason:'Envio bloqueado pelo proprietário. Apenas rascunhos são preparados.'},{headers});
 return Response.json({error:'Envio bloqueado pelo proprietário. Aguarde autorização expressa e conexão do WhatsApp da Clicau.',code:'OWNER_DELIVERY_LOCK',deliveryEnabled:false},{status:423,headers});
}
