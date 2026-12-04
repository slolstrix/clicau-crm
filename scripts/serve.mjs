import http from 'node:http';import {readFile,stat} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {resolve,dirname} from 'node:path';import {spawn} from 'node:child_process';
import {localDB} from './local-db.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
let worker,modified=0;async function loadWorker(){const file=await stat('worker/index.js');if(file.mtimeMs!==modified){const code=await readFile('worker/index.js','utf8');worker=(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).default;modified=file.mtimeMs}return worker}
await loadWorker();
const port=Number(process.env.CLICAU_PORT)||5199;
const DB=localDB('.local/crm.sqlite');
const server=http.createServer(async(req,res)=>{try{
 const host=req.headers.host;if(!['localhost:'+port,'127.0.0.1:'+port].includes(host)){res.writeHead(403);res.end('Host inválido');return}
 if(req.headers.origin&&!['http://localhost:'+port,'http://127.0.0.1:'+port].includes(req.headers.origin)){res.writeHead(403);res.end('Origem inválida');return}
 if(req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);res.end('Origem inválida');return}
 const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(!k.startsWith('oai-')&&v)headers.set(k,Array.isArray(v)?v.join(', '):v);
 // Preview identity is injected only here, never in the deployable Worker.
 headers.set('oai-authenticated-user-id','local-preview');const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>3e6){res.writeHead(413);res.end('Arquivo muito grande');return}chunks.push(chunk)}
 const body=['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks);
 const response=await (await loadWorker()).fetch(new Request('http://'+host+req.url,{method:req.method,headers,body}),{...process.env,DB,CRM_LOCAL_PREVIEW:'1'},{});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
 }catch(e){res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Falha interna. Reabra o aplicativo.'}));console.error(e.message)}});
server.on('error',async e=>{if(e.code==='EADDRINUSE'){try{const r=await fetch('http://127.0.0.1:'+port+'/api/health');const data=await r.json();if(data.app==='clicau'){console.log('Clicau já está aberta em http://127.0.0.1:'+port+'/studio');if(process.argv.includes('--open'))openBrowser();process.exit(0)}}catch{}console.error('Porta '+port+' ocupada por outro programa. Defina CLICAU_PORT para outra porta.');process.exit(1)}throw e});
function openBrowser(){if(process.platform==='win32')spawn('cmd.exe',['/c','start','','http://127.0.0.1:'+port+'/studio'],{windowsHide:true,stdio:'ignore'}).unref()}
server.listen(port,'127.0.0.1',()=>{console.log('Clicau pronta: http://127.0.0.1:'+port+'/studio');if(process.argv.includes('--open'))openBrowser()});
