import {icon} from './crm-icons.js?v=20261206-contato';
import {esc,norm,safeUrl,normalizeLead,findDuplicate,activity,phoneNumber,formatPhone,isMobile,isDiscarded,discardLead,undoDiscard} from './crm-core.js?v=20261206-contato';
import {prepareCampaign,DEFAULT_APPROACH} from './crm-outreach.js?v=20261206-contato';
export async function initResearch({getState,onSave,toast}){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let results=[],catalog={cities:[],niches:[]},citiesByUf=new Map(),lastSearch=null,page=1,nameTimer=0;
const prepareButton=$('#prepare-approaches');
function leadIndex(){
 const byId=new Map(),byKey=new Map();
 for(const lead of getState().leads||[]){
  byId.set(lead.id,lead);
  const key=norm(lead.name)+'|'+norm(lead.city)+'|'+norm(lead.uf);
  if(!byKey.has(key))byKey.set(key,[]);
  byKey.get(key).push(lead);
 }
 return {byId,byKey};
}
function savedFor(index,candidate){
 if(index.byId.has(candidate.id))return index.byId.get(candidate.id);
 const key=norm(candidate.name)+'|'+norm(candidate.city)+'|'+norm(candidate.uf);
 return (index.byKey.get(key)||[]).find(lead=>!phoneNumber(lead.phone)||!phoneNumber(candidate.phone)||phoneNumber(lead.phone)===phoneNumber(candidate.phone));
}
function approachable(index,candidate){
 if(!isMobile(candidate.phone)||candidate.whatsapp==='no'||isDiscarded(getState(),candidate))return false;
 const saved=savedFor(index,candidate);
 return !saved||(saved.whatsapp!=='no'&&!isDiscarded(getState(),saved));
}
function filteredResults(){
 const index=leadIndex(),query=norm($('#research-name')?.value??''),missingOnly=$('#missing-only')?.checked;
 return results.filter(x=>(!missingOnly||x.websiteStatus==='missing')&&approachable(index,x)&&(!query||norm(x.name).includes(query)));
}
function updateSaved(){const n=getState().leads.filter(l=>!l.archived).length;$('#saved-total').textContent=n;$('#saved-chip').hidden=!n}
function prepare(navigate=false){if(!lastSearch)return;try{const out=prepareCampaign(getState(),filteredResults(),{city:lastSearch.city.name,uf:lastSearch.city.uf,niche:lastSearch.niche,nicheId:lastSearch.nicheId},getState().settings.outreachTemplate||DEFAULT_APPROACH);if(out.added)onSave();toast(out.added?out.added+(out.added===1?' mensagem pronta em Campanhas.':' mensagens prontas em Campanhas.'):'Nenhuma mensagem nova.');if(navigate&&out.added)location.hash='campanhas'}catch(e){toast(e.message)}}
prepareButton.onclick=()=>prepare(true);
function citySuggestions(){
 const q=norm($('#city').value),box=$('#city-suggestions');
 if(q.length<2){box.hidden=true;$('#city').setAttribute('aria-expanded','false');return}
 const starts=[],contains=[];
 for(const city of citiesByUf.get($('#uf').value)||[]){
  if(city.name===$('#city').value)continue;
  if(city._norm.startsWith(q))starts.push(city);
  else if(city._norm.includes(q))contains.push(city);
  if(starts.length>=8)break;
 }
 const list=[...starts,...contains].slice(0,8);
 box.innerHTML=list.map(c=>'<button type="button" role="option" data-city="'+esc(c.name)+'">'+esc(c.name)+'</button>').join('');
 box.hidden=!list.length;$('#city').setAttribute('aria-expanded',String(!!list.length));
 box.querySelectorAll('[data-city]').forEach(b=>b.onclick=()=>{$('#city').value=b.dataset.city;box.hidden=true;$('#city').setAttribute('aria-expanded','false');$('#city').setCustomValidity('')});
}
function updateCities(){const box=$('#city-suggestions');if(box)box.hidden=true}
function selectedCity(){const q=norm($('#city').value);return (citiesByUf.get($('#uf').value)||[]).find(c=>c._norm===q)}
$('#uf').addEventListener('change',()=>{updateCities();$('#city').value=''});$('#city').addEventListener('input',()=>{citySuggestions()});$('#city').addEventListener('focus',citySuggestions);$('#city').addEventListener('keydown',e=>{if(e.key==='Escape'){$('#city-suggestions').hidden=true;$('#city').setAttribute('aria-expanded','false')}});document.addEventListener('click',e=>{if(!e.target.closest('.city-wrap')){$('#city-suggestions').hidden=true;$('#city').setAttribute('aria-expanded','false')}});
$$('[data-preset]').forEach(el=>el.addEventListener('click',()=>{const c=catalog.cities.find(c=>c.id===Number(el.dataset.preset));if(c){$('#uf').value=c.uf;updateCities();$('#city').value=c.name;$('#search-form').requestSubmit()}}));
const researchKey=(city,niche)=>'clicau-research-v2:'+city.id+':'+niche;
function savedResearch(key){const data=load(key,null);return data&&Array.isArray(data.results)&&Date.now()-Date.parse(data.queriedAt)<7*86400000?data:null}
function rememberResearch(key,data){try{const keys=Object.keys(localStorage).filter(k=>k.startsWith('clicau-research-v2:'));if(keys.length>=24&&!keys.includes(key)){keys.sort((a,b)=>Date.parse(load(a,{}).queriedAt||0)-Date.parse(load(b,{}).queriedAt||0));localStorage.removeItem(keys[0])}localStorage.setItem(key,JSON.stringify(data))}catch{}}
function showResearch(data){
 lastSearch=data;results=Array.isArray(data.results)?data.results:[];page=1;$('#results-panel').hidden=false;updateSaved();
 $('#result-total').textContent=results.length;$('#result-missing').textContent=results.filter(x=>x.websiteStatus==='missing').length;
 $('#results-title').textContent=data.niche+' · '+data.city.name+'/'+data.city.uf;
 $('#search-status').innerHTML='';
 renderResults();
}
$('#search-form').addEventListener('submit',async event=>{
 event.preventDefault();const city=selectedCity();
 if(!city){$('#city').setCustomValidity('Escolha uma cidade.');$('#city').reportValidity();return}
 $('#city').setCustomValidity('');$('#research-name').value='';const niche=$('#niche').value,key=researchKey(city,niche),button=$('#search-btn');
 button.disabled=true;prepareButton.disabled=true;for(const id of ['#niche','#uf','#city'])$(id).disabled=true;button.innerHTML='<span class="spinner"></span> Buscando…';$('#search-status').innerHTML='';
 try{
  const r=await fetch('/api/search?city='+city.id+'&niche='+encodeURIComponent(niche),{signal:AbortSignal.timeout(90000)});
  let data=null;try{data=await r.json()}catch{}if(!r.ok||!data)throw Error(data?.error||'Busca indisponível agora. Tente de novo.');rememberResearch(key,data);showResearch(data);
 }catch(e){
  const previous=savedResearch(key);
  if(previous){showResearch({...previous,cached:true,offline:true});return}
  results=[];lastSearch=null;prepareButton.disabled=true;$('#results-panel').hidden=true;for(const id of ['#result-total','#result-missing'])$(id).textContent='—';
  $('#results-title').textContent=(catalog.niches.find(n=>n.id===niche)?.label||'Pesquisa')+' · '+city.name+'/'+city.uf;
  $('#search-status').innerHTML='<p class="status-line error" role="alert">'+esc(e.name==='TimeoutError'?'Demorou demais.':e.message)+'</p>';
  $('#results').innerHTML='<div class="search-empty"><strong>Busca falhou.</strong><span>Confira a cidade e tente de novo.</span></div>';prepareButton.textContent='Preparar mensagens';
 }finally{button.disabled=false;prepareButton.disabled=!lastSearch||!filteredResults().length;for(const id of ['#niche','#uf','#city'])$(id).disabled=false;button.innerHTML='Buscar'}
});
$('#city').addEventListener('input',()=>$('#city').setCustomValidity(''));$('#missing-only').addEventListener('change',()=>{page=1;if(lastSearch)renderResults()});
$('#research-name').addEventListener('input',()=>{clearTimeout(nameTimer);nameTimer=setTimeout(()=>{page=1;if(lastSearch)renderResults()},120)});
function discardOne(candidate){
 const token=discardLead(getState(),candidate);
 if(!token){renderResults();return}
 onSave();
 toast('Descartado. Não volta nas próximas buscas.',{actionLabel:'Desfazer',ms:10000,onAction:()=>{if(undoDiscard(getState(),token)){onSave();toast('Descarte desfeito.')}}});
}
function renderResults(){
 const filtered=filteredResults(),index=leadIndex();prepareButton.disabled=!filtered.length;prepareButton.textContent='Preparar mensagens ('+filtered.length+')';
 $('#results-count').textContent=filtered.length+(filtered.length===1?' empresa':' empresas');
 if(!filtered.length){const sv=$('#save-visible');sv.disabled=true;sv.textContent='Salvar da tela';$('#results').innerHTML='<div class="search-empty"><strong>Nenhum resultado.</strong><span>Troque a cidade ou desmarque Sem página.</span></div>';return}
 const pages=Math.ceil(filtered.length/12);page=Math.min(Math.max(1,page),pages);
 $('#results').innerHTML='<div class="result-grid">'+filtered.slice((page-1)*12,page*12).map(x=>{
 const saved=savedFor(index,x),q=encodeURIComponent(x.name+' '+x.city+' '+x.uf),badge={social:'Rede social',website:'Site'}[x.websiteStatus],site=safeUrl(x.website);
 return '<article class="result-card"><div class="result-main"><div class="result-top"><h3>'+esc(x.name)+'</h3>'+(badge?'<span class="badge '+(x.websiteStatus==='website'?'badge-site':'badge-social')+'">'+badge+'</span>':'')+'</div>'+(x.address?'<p class="result-address">'+esc(x.address)+'</p>':'')+'<p class="result-phone"><button type="button" class="phone-link" data-whatsapp="'+esc(phoneNumber(x.phone))+'" aria-label="Abrir WhatsApp de '+esc(x.name)+'">'+esc(formatPhone(x.phone))+'</button></p></div><div class="result-foot"><div class="links"><a href="https://www.google.com/maps/search/?api=1&query='+q+'" target="_blank" rel="noopener">Maps</a>'+(site?'<a href="'+esc(site)+'" target="_blank" rel="noopener">'+(x.websiteStatus==='social'?'Rede social':'Site')+'</a>':'<a href="https://www.google.com/search?q='+q+'%20site%20oficial" target="_blank" rel="noopener">Procurar site</a>')+'</div><div class="result-actions-old"><button type="button" class="secondary result-discard" data-discard="'+esc(x.id)+'" aria-label="Descartar '+esc(x.name)+'">Descartar</button><button type="button" class="'+(saved?'saved-btn':'blue')+'" data-save="'+esc(x.id)+'" '+(saved?'disabled':'')+'>'+(saved?'Contato salvo':'Salvar contato')+'</button></div></div></article>'
 }).join('')+'</div><div class="pagination"><button class="secondary" id="research-prev" '+(page===1?'disabled':'')+'>Anterior</button><span>'+page+' / '+pages+'</span><button class="secondary" id="research-next" '+(page===pages?'disabled':'')+'>Próxima</button></div>';
 const save=list=>{let added=0;const state=getState(),saveIndex=leadIndex();for(const x of list){if(!approachable(saveIndex,x)||savedFor(saveIndex,x))continue;state.leads.push(normalizeLead({...x,stage:'pesquisar',consent:'unknown',verified:'pending',createdAt:new Date().toISOString()}));activity(state,x.id,'Salva da pesquisa.','cadastro');added++}if(added)onSave();updateSaved();renderResults();toast(added?added+(added===1?' contato salvo.':' contatos salvos.'):'Já estava salvo.')};
 $$('[data-save]').forEach(b=>b.onclick=()=>save(results.filter(x=>x.id===b.dataset.save)));
 $$('[data-discard]').forEach(b=>b.onclick=()=>discardOne(results.find(x=>x.id===b.dataset.discard)));
 const visible=filtered.slice((page-1)*12,page*12),unsaved=visible.filter(x=>!savedFor(index,x)).length,saveVisible=$('#save-visible');saveVisible.disabled=!unsaved;saveVisible.textContent=unsaved?'Salvar '+unsaved+' da tela':'Tela salva';saveVisible.onclick=()=>save(visible);$('#research-prev').onclick=()=>{page--;renderResults()};$('#research-next').onclick=()=>{page++;renderResults()};
}
try{
 const r=await fetch('/api/catalog');if(!r.ok)throw Error();catalog=await r.json();
 citiesByUf=new Map();
 for(const city of catalog.cities||[]){city._norm=norm(city.name);if(!citiesByUf.has(city.uf))citiesByUf.set(city.uf,[]);citiesByUf.get(city.uf).push(city)}
 $('#niche').innerHTML=catalog.niches.map(n=>'<option value="'+esc(n.id)+'">'+esc(n.label)+'</option>').join('');
 $('#uf').innerHTML=[...citiesByUf.keys()].sort().map(u=>'<option '+(u==='SP'?'selected':'')+'>'+u+'</option>').join('');
 updateCities();$('#city').value='Campinas';
}catch{$('#search-status').innerHTML='<p class="status-line error" role="alert">Catálogo indisponível.</p>';$('#search-btn').disabled=true}
return {refresh:()=>{if(lastSearch)renderResults()}};
}
