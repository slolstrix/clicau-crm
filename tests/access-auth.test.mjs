import test from 'node:test';
import assert from 'node:assert/strict';
import {authenticatedUser} from '../src/access-auth.mjs';

const b64url = bytes => Buffer.from(bytes).toString('base64url');
async function fixture(email='owner@example.com') {
  const pair = await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  jwk.kid = 'test-key'; jwk.alg = 'RS256'; jwk.use = 'sig';
  const header = b64url(new TextEncoder().encode(JSON.stringify({alg:'RS256',kid:'test-key',typ:'JWT'})));
  const payload = b64url(new TextEncoder().encode(JSON.stringify({iss:'https://team.cloudflareaccess.com',aud:'aud-test',email,exp:Math.floor(Date.now()/1000)+3600})));
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(header+'.'+payload));
  return {token:header+'.'+payload+'.'+b64url(new Uint8Array(signature)),fetchImpl:async()=>Response.json({keys:[jwk]})};
}
const env={CRM_CLOUD:'1',ACCESS_TEAM_DOMAIN:'https://team.cloudflareaccess.com',ACCESS_AUD:'aud-test',ACCESS_ALLOWED_EMAIL:'owner@example.com'};

test('Access válido libera somente o e-mail permitido',async()=>{
  const {token,fetchImpl}=await fixture();
  const req=new Request('https://crm.example/studio',{headers:{'Cf-Access-Jwt-Assertion':token}});
  assert.deepEqual(await authenticatedUser(req,env,fetchImpl),{userId:'owner',email:'owner@example.com',mode:'cloud'});
});

test('Access recusa outro e-mail e cabeçalho forjado',async()=>{
  const {token,fetchImpl}=await fixture('other@example.com');
  const req=new Request('https://crm.example/studio',{headers:{'Cf-Access-Jwt-Assertion':token}});
  assert.equal(await authenticatedUser(req,env,fetchImpl),null);
  const forged=new Request('https://crm.example/studio',{headers:{'oai-authenticated-user-id':'owner'}});
  assert.equal(await authenticatedUser(forged,{...env,CRM_LOCAL_PREVIEW:'1'},fetchImpl),null);
});
