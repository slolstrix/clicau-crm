import {icon} from './crm-icons.js';
import {esc,norm,safeUrl,normalizeLead,findDuplicate,activity} from './crm-core.js';
import {t} from './i18n.js';
import {prepareCampaign,DEFAULT_APPROACH} from './crm-outreach.js';
export async function initResearch({getState,onSave,toast}){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let results=[],catalog={cities:[],niches:[]},lastSearch=null,page=1;
const autoPrepare=$('#auto-prepare'),prepareButton=$('#prepare-approaches');
autoPrepare.checked=getState().settings.prepareCampaignOnSearch;
autoPrepare.onchange=()=>{getState().settings.prepareCampaignOnSearch=autoPrepare.checked;onSave();toast(autoPrepare.checked?t('research.autoOn'):t('research.autoOff'))};
function filteredResults(){return results.filter(x=>(!$('#missing-only').checked||x.websiteStatus!=='website')&&(!$('#phone-only').checked||x.phone)&&norm(x.name).includes(norm($('#research-name').value)))}
function prepare(navigate=false){if(!lastSearch)return;try{const out=prepareCampaign(getState(),filteredResults(),{city:lastSearch.city.name,uf:lastSearch.city.uf,niche:lastSearch.niche,nicheId:lastSearch.nicheId},getState().settings.outreachTemplate||DEFAULT_APPROACH);if(out.added)onSave();toast(out.added?t(out.added===1?'research.savedOne':'research.savedMany',{n:out.added,d:out.duplicateCount}):t('research.alreadyDrafts'));if(navigate&&out.added)location.hash='campanhas'}catch(e){toast(e.message)}}
prepareButton.onclick=()=>prepare(true);
function updateCities(){$('#cities').innerHTML=catalog.cities.filter(c=>c.uf===$('#uf').value).map(c=>'<option value="'+esc(c.name)+'"></option>').join('')}
function selectedCity(){return catalog.cities.find(c=>c.uf===$('#uf').value&&norm(c.name)===norm($('#city').value))}
function updateMaps(){const n=catalog.niches.find(n=>n.id===$('#niche').value)?.label||'';$('#maps-search').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(n+' em '+$('#city').value+' '+$('#uf').value)}
$('#uf').addEventListener('change',()=>{updateCities();$('#city').value='';updateMaps()});$('#niche').addEventListener('change',updateMaps);$('#city').addEventListener('input',updateMaps);
$$('[data-preset]').forEach(el=>el.addEventListener('click',()=>{const c=catalog.cities.find(c=>c.id===Number(el.dataset.preset));if(c){$('#uf').value=c.uf;updateCities();$('#city').value=c.name;updateMaps();$('#search-form').requestSubmit()}}));
const researchKey=(city,niche)=>'clicau-research-v2:'+city.id+':'+niche;
function savedResearch(key){const data=load(key,null);return data&&Array.isArray(data.results)&&Date.now()-Date.parse(data.queriedAt)<7*86400000?data:null}
function rememberResearch(key,data){try{const keys=Object.keys(localStorage).filter(k=>k.startsWith('clicau-research-v2:'));if(keys.length>=24&&!keys.includes(key)){keys.sort((a,b)=>Date.parse(load(a,{}).queriedAt||0)-Date.parse(load(b,{}).queriedAt||0));localStorage.removeItem(keys[0])}localStorage.setItem(key,JSON.stringify(data))}catch{}}
function showResearch(data){
 lastSearch=data;results=data.results;page=1;
 $('#result-total').textContent=results.length;$('#result-missing').textContent=results.filter(x=>x.websiteStatus==='missing').length;$('#result-contact').textContent=results.filter(x=>x.phone).length;
 $('#results-title').textContent=data.niche+' · '+data.city.name+'/'+data.city.uf;
 const date=new Date(data.queriedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
 const source=t('research.sourceSuffix',{source:data.source||'OpenStreetMap',release:data.sourceRelease?t('research.edition',{release:data.sourceRelease}):''});
 const title=data.offline?t('research.offlinePrefix'):data.cached?t('research.cachedPrefix'):t('research.donePrefix');
 $('#search-status').innerHTML='<p class="status-line'+(data.offline?' warning':'')+'">'+esc(title+date+source)+' '+(data.limited?t('research.limited'):t('research.coverage'))+'</p>';
 renderResults();
 if(autoPrepare.checked)prepare();
}
$('#search-form').addEventListener('submit',async event=>{
 event.preventDefault();const city=selectedCity();
 if(!city){$('#city').setCustomValidity(t('research.chooseCity'));$('#city').reportValidity();return}
 $('#city').setCustomValidity('');const niche=$('#niche').value,key=researchKey(city,niche),button=$('#search-btn');
 button.disabled=true;prepareButton.disabled=true;for(const id of ['#niche','#uf','#city'])$(id).disabled=true;button.innerHTML='<span class="spinner"></span> '+t('research.searching');$('#search-status').innerHTML='<p class="status-line" role="status">'+t('research.searchingIn',{city:esc(city.name),uf:esc(city.uf)})+'</p>';
 try{
  const r=await fetch('/api/search?city='+city.id+'&niche='+encodeURIComponent(niche),{signal:AbortSignal.timeout(90000)});
  const data=await r.json();if(!r.ok)throw Error(data.error||t('research.notCompleted'));rememberResearch(key,data);showResearch(data);
 }catch(e){
  const previous=savedResearch(key);
  if(previous){showResearch({...previous,cached:true,offline:true});return}
  results=[];lastSearch=null;prepareButton.disabled=true;for(const id of ['#result-total','#result-missing','#result-contact'])$(id).textContent='—';
  $('#results-title').textContent=(catalog.niches.find(n=>n.id===niche)?.label||t('research.searchFallback'))+' · '+city.name+'/'+city.uf;
  $('#search-status').innerHTML='<p class="status-line error" role="alert">'+esc(e.name==='TimeoutError'?t('research.timeout'):e.message)+'</p>';
  $('#results').innerHTML='<div class="empty-state"><div class="empty-icon">'+icon('search')+'</div><h3>'+t('research.continueMaps')+'</h3><p>'+t('research.autoFailed')+'</p><a class="button secondary small" target="_blank" rel="noopener" href="'+esc($('#maps-search').href)+'">'+t('research.searchMaps')+'</a></div>';
 }finally{button.disabled=false;prepareButton.disabled=!lastSearch||!filteredResults().length;for(const id of ['#niche','#uf','#city'])$(id).disabled=false;button.innerHTML=t('btn.search')}
});
$('#city').addEventListener('input',()=>$('#city').setCustomValidity(''));$('#missing-only').addEventListener('change',()=>{page=1;if(lastSearch)renderResults()});$('#phone-only').addEventListener('change',()=>{page=1;if(lastSearch)renderResults()});
$('#results').insertAdjacentHTML('beforebegin','<label class="search-field research-name"><span class="research-filter-icon">'+icon('search')+'</span><input id="research-name" placeholder="'+t('research.filterPlaceholder')+'" aria-label="'+t('research.filterAria')+'"></label>');$('#research-name').oninput=()=>{page=1;if(lastSearch)renderResults()};

function renderResults(){
 const filtered=filteredResults();prepareButton.disabled=!filtered.length;prepareButton.textContent=t(filtered.length===1?'research.prepareOne':'research.prepareMany',{n:filtered.length});
 if(!filtered.length){$('#results').innerHTML='<div class="empty-state"><div class="empty-icon">'+icon('search')+'</div><h3>'+(results.length?t('research.noFiltered'):t('research.noResults'))+'</h3><p>'+t('research.adjustFilters')+'</p></div>';return}
 const pages=Math.ceil(filtered.length/12);page=Math.min(page,pages);
 $('#results').innerHTML='<div class="toolbar"><span>'+t('research.resultsPage',{n:filtered.length,page,pages})+'</span><button class="secondary" id="save-visible">'+t('research.savePage')+'</button></div>'+filtered.slice((page-1)*12,page*12).map(x=>{
 const saved=findDuplicate(getState().leads,x),q=encodeURIComponent(x.name+' '+x.city+' '+x.uf);
 return '<article class="result-card"><div><h3>'+esc(x.name)+'</h3><p class="muted small">'+esc(x.address||t('research.noAddress'))+' · '+esc(x.city)+'/'+esc(x.uf)+'<br>'+t('research.phoneLine',{phone:esc(x.phone||t('research.notProvided'))})+'</p><div class="links"><a href="https://www.google.com/maps/search/?api=1&query='+q+'" target="_blank" rel="noopener">'+t('research.checkMaps')+'</a><a href="https://www.google.com/search?q='+q+'%20site%20oficial" target="_blank" rel="noopener">'+t('research.findSite')+'</a>'+(safeUrl(x.website)?'<a href="'+esc(safeUrl(x.website))+'" target="_blank" rel="noopener">'+t('research.registeredAddress')+'</a>':'')+(safeUrl(x.sourceUrl)?'<a href="'+esc(safeUrl(x.sourceUrl))+'" target="_blank" rel="noopener">'+t('research.sourceLink',{source:esc(x.source||'OpenStreetMap')})+'</a>':'')+'</div></div><div class="result-actions"><span class="badge">'+t({missing:'research.statusMissing',social:'research.statusSocial',website:'research.statusWebsite'}[x.websiteStatus])+'</span><button class="secondary" data-save="'+esc(x.id)+'" '+(saved?'disabled':'')+'>'+(saved?t('research.alreadySaved'):t('research.saveLead'))+'</button></div></article>'
 }).join('')+'<div class="pagination"><button class="secondary" id="research-prev" '+(page===1?'disabled':'')+'>'+t('research.prev')+'</button><span>'+page+' / '+pages+'</span><button class="secondary" id="research-next" '+(page===pages?'disabled':'')+'>'+t('research.next')+'</button></div>';
 const save=list=>{let added=0;const state=getState();for(const x of list){if(findDuplicate(state.leads,x))continue;state.leads.push(normalizeLead({...x,stage:'pesquisar',consent:'unknown',verified:'pending',createdAt:new Date().toISOString()}));activity(state,x.id,'Empresa salva da pesquisa. Confira site, necessidade e permissão de contato.','cadastro');added++}if(added)onSave();$('#saved-total').textContent=state.leads.filter(l=>!l.archived).length;renderResults();toast(t('research.added',{n:added}))};
 $$('[data-save]').forEach(b=>b.onclick=()=>save(results.filter(x=>x.id===b.dataset.save)));
 $('#save-visible').onclick=()=>save(filtered.slice((page-1)*12,page*12));$('#research-prev').onclick=()=>{page--;renderResults()};$('#research-next').onclick=()=>{page++;renderResults()};
}
try{const r=await fetch('/api/catalog');if(!r.ok)throw Error();catalog=await r.json();$('#niche').innerHTML=catalog.niches.map(n=>'<option value="'+esc(n.id)+'">'+esc(n.label)+'</option>').join('');$('#uf').innerHTML=[...new Set(catalog.cities.map(c=>c.uf))].sort().map(u=>'<option '+(u==='SP'?'selected':'')+'>'+u+'</option>').join('');updateCities();$('#city').value='Campinas';updateMaps()}catch{$('#search-status').textContent=t('research.catalogFailed');$('#search-btn').disabled=true}
return {refresh:()=>{autoPrepare.checked=getState().settings.prepareCampaignOnSearch;if(lastSearch)renderResults()}};
}
