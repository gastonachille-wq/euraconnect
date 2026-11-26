/* EURASANTE CRM V6 : extension progressive de la V5.2, sans modification du schema existant.
   Les champs cluster/prochaine_action ne sont transmis QUE lorsque les colonnes existent. */
(() => {
'use strict';
const el=id=>document.getElementById(id);
const enc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const day=()=>window.CRM_BRIDGE.localDay();
const plus=(iso,n)=>{const d=new Date(String(iso).slice(0,10)+'T12:00:00');d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'})};
const clusters=[['','Tous clusters'],['eurasante','Eurasanté'],['euralimentaire','Euralimentaire'],['vivalley','Vivalley'],['eurasenior','Eurasenior']];
let cluster='',myOnly=false,myRef='',draftDirty=false,allowClose=false,lastForm='',role='';
const hasCol=(table,column)=>{const a=table==='partenariats'?(DATA.partnerships?.partenariats||[]):table==='organisations'?(DATA.relations?.organisations||[]):table==='projets'?DATA.projects:DATA.prospects;return a.some(x=>Object.prototype.hasOwnProperty.call(x,column))};
const canExtra=(table,column)=>hasCol(table,column);
const extra=(table,prefix)=>{
 const result={};if(canExtra(table,'cluster')&&el('v6'+prefix+'Cluster'))result.cluster=el('v6'+prefix+'Cluster').value||null;
 if(table==='prospects'&&canExtra(table,'prochaine_action')){
  result.prochaine_action=el('v6ProspectNext')?.value.trim()||null;
  result.prochaine_action_date=el('v6ProspectNextDate')?.value||null;
 }
 return result;
};
window.CRM_V6={prospectFields:()=>extra('prospects','Prospect'),projectFields:()=>extra('projets','Project'),partnershipFields:()=>extra('partenariats','Partnership'),columnReady:canExtra};
const scoped=x=>!cluster||x.cluster===cluster;
const mine=(x,field='referent')=>!myOnly||!!myRef&&clean(x[field])===clean(myRef);
const scopedRow=(x,field='referent')=>scoped(x)&&mine(x,field);
const origBaseFilter=baseFilter;
baseFilter=function(arr,q,ref,project,status){return origBaseFilter(arr,q,ref,project,status).filter(x=>scopedRow(x))};
const origProjectFiltered=projectFiltered;
projectFiltered=function(){return origProjectFiltered().filter(x=>scopedRow(x))};
const origPartFilterRows=partFilterRows;
partFilterRows=function(){return origPartFilterRows().filter(x=>scopedRow(x,'referent_interne'))};
const origDashboard=renderDashboard;
renderDashboard=function(){
 const original=DATA;
 DATA={...original,
   prospects:original.prospects.filter(x=>scopedRow(x)),
   projects:original.projects.filter(x=>scopedRow(x)),
   sourcing:original.sourcing,
   partnerships:{...original.partnerships,partenariats:(original.partnerships?.partenariats||[]).filter(x=>scopedRow(x,'referent_interne')),
      actions:(original.partnerships?.actions||[]).filter(a=>{const p=(original.partnerships?.partenariats||[]).find(x=>String(x.id)===String(a.partenariat_id));return (!p||scopedRow(p,'referent_interne'))&&(!myOnly||clean(a.responsable)===clean(myRef)||p&&mine(p,'referent_interne'))})},
   relations:{...original.relations,rdv:(original.relations?.rdv||[]).filter(x=>!myOnly||!x.referent||mine(x))}
 };
 try{origDashboard();enhanceToday();enhanceFunnel()}finally{DATA=original}
};
function enhanceFunnel(){
 const funnel=el('funnel');if(!funnel)return;
 const visible=DATA.prospects.filter(x=>scopedRow(x));
 const stages=STATUS.map(st=>visible.filter(x=>x.statut===st.v));
 [...funnel.querySelectorAll('.funnel-link')].forEach((b,i)=>{
   const items=stages[i]||[],amount=items.reduce((n,x)=>n+(Number(x.montant)||0),0);
   const previous=stages[i-1]?.length||0;const pct=i>0&&previous?`${Math.round(items.length/previous*100)} % du volume de l'étape précédente`:'Point de départ';
   const p=document.createElement('div');p.className='v6-funnel-metrics';p.textContent=`${amount.toLocaleString('fr-FR')} € · ${pct}`;b.appendChild(p);
 });
}
function enhanceToday(){
 const box=el('todayContent');if(!box)return;
 box.querySelectorAll('[data-today-done]').forEach(done=>{
   const button=document.createElement('button');button.type='button';button.className='btn mini-btn v6-delay';button.textContent='Reporter +7 j';button.title='Replanifier cette tâche dans 7 jours';
   button.addEventListener('click',async ev=>{
    ev.preventDefault();ev.stopPropagation();const item=(DATA.partnerships?.actions||[]).find(a=>String(a.id)===done.dataset.todayDone);if(!item)return;
    const old=item.date_planification||item.echeance||day(),key=item.date_planification?'date_planification':'echeance';
    button.disabled=true;
    try{await updatePartAction(item.id,{[key]:plus(old,7)},{quiet:true});renderDashboard();undoToast('Tâche reportée de 7 jours',()=>updatePartAction(item.id,{[key]:old}))}
    catch(e){button.disabled=false;toast(e.message)}
   });done.insertAdjacentElement('afterend',button);
 });
 // Prochaine action commerciale : exploite les champs additionnels uniquement si disponibles.
 const prospective=DATA.prospects.filter(p=>p.prochaine_action&&p.prochaine_action_date&&p.prochaine_action_date<=plus(day(),7));
 if(prospective.length){const block=document.createElement('section');block.className='today-col v6-next';block.innerHTML=`<h3>Prochaines actions commerciales <span class="today-count">${prospective.length}</span></h3><div class="today-list">${prospective.slice(0,5).map(p=>`<button class="today-open today-full" type="button" data-ui-action="prospect" data-id="${enc(p.id)}"><b>${enc(p.nom_sponsor)}</b><small>${enc(p.prochaine_action)} · ${enc(p.prochaine_action_date)}</small></button>`).join('')}</div>`;box.appendChild(block)}
 const sub=el('todayTitle')?.closest('.today-head')?.querySelector('.meta');if(sub)sub.textContent=(myOnly?'Mes dossiers':'Vue équipe')+(cluster?' · '+clusters.find(x=>x[0]===cluster)?.[1]:'')+' · échéances et dossiers à reprendre';
}
let toastTimer=0;
function undoToast(message,undo){
 const t=el('toast');if(!t)return;clearTimeout(window.__toastTimer);clearTimeout(toastTimer);
 t.replaceChildren(document.createTextNode(message+'  '));
 const b=document.createElement('button');b.type='button';b.className='v6-undo-btn';b.textContent='Annuler';b.onclick=async()=>{b.disabled=true;try{await undo();renderAll();toast('Modification annulée')}catch(e){toast('Annulation impossible : '+e.message)}};t.appendChild(b);
 t.classList.add('show');toastTimer=setTimeout(()=>t.classList.remove('show'),6000);
}
const origMove=movePipelineStatus;
movePipelineStatus=async function(id,status){const x=DATA.prospects.find(x=>String(x.id)===String(id));const previous=x?.statut;if(!x||status===previous)return;await origMove(id,status);if(x.statut===status)undoToast('Étape commerciale modifiée',()=>origMove(id,previous))};
const origActionUpdate=updatePartAction;
updatePartAction=async function(id,patch,options={}){
 const x=(DATA.partnerships?.actions||[]).find(a=>String(a.id)===String(id)),previous=x&&patch.statut&&x.statut!==patch.statut?x.statut:null;
 const result=await origActionUpdate(id,patch,options);
 if(previous&&x?.statut===patch.statut&&!options.quiet)undoToast('Statut de tâche modifié',()=>origActionUpdate(id,{statut:previous}));
 return result;
};
function titleGroup(id){return ['pipeline','prospects','sourcing','odj'].includes(id)?'prospection':id==='relations'?'ecosystem':id==='admin'?'settings':id};
const navRoot=el('nav');
function buildV6Nav(){
 navRoot.innerHTML=`<button type="button" data-v6nav="dashboard" data-v6sec="dashboard">${NAV_ICONS.dashboard}<span>Cockpit</span></button>
 <div class="v6-navgroup"><button type="button" data-v6nav="prospection" aria-expanded="false">${NAV_ICONS.pipeline}<span>Prospection</span><span aria-hidden="true">⌄</span></button><div class="v6-submenu" role="group" aria-label="Prospection">${[['pipeline','Pipeline'],['prospects','Prospects'],['sourcing','Sourcing'],['odj','ODJ Comité']].map(([id,name])=>`<button type="button" data-v6sec="${id}">${enc(name)}</button>`).join('')}</div></div>
 <button type="button" data-v6nav="projects" data-v6sec="projects">${NAV_ICONS.projects}<span>Projets</span></button>
 <button type="button" data-v6nav="ecosystem" data-v6sec="relations">${NAV_ICONS.relations||'◇'}<span>Écosystème</span></button>
 <button type="button" data-v6nav="partnerships" data-v6sec="partnerships">${NAV_ICONS.partnerships}<span>Partenariats</span></button>`;
 navRoot.addEventListener('click',ev=>{
  const section=ev.target.closest('[data-v6sec]');if(section){showSection(section.dataset.v6sec);navRoot.querySelectorAll('[aria-expanded]').forEach(b=>b.setAttribute('aria-expanded','false'));return}
  const group=ev.target.closest('[data-v6nav="prospection"]');if(group){const opened=group.getAttribute('aria-expanded')==='true';group.setAttribute('aria-expanded',String(!opened))}
 });
}
function updateNav(id){navRoot.querySelectorAll('[data-v6nav]').forEach(b=>{const yes=b.dataset.v6nav===titleGroup(id);b.classList.toggle('active',yes);if(yes)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});}
let fromHistory=false;
const origShow=showSection;
showSection=function(id){if(!el('sec-'+id))return;origShow(id);updateNav(id);closeMenu();if(!fromHistory){const hash=routeHash(id);if(location.hash!==hash){try{history.pushState(null,'',hash)}catch{/* navigateur de recette about:blank */}}}};
function routeHash(id){return '#/'+id+(id==='partnerships'&&el('partnershipStatus')?.value?'?statut='+encodeURIComponent(el('partnershipStatus').value):'')}
function routeFromUrl(){const match=location.hash.match(/^#\/([a-z]+)(?:\?(.*))?/);if(!match)return;const id=match[1];if(!el('sec-'+id))return;fromHistory=true;try{if(id==='partnerships'&&match[2]){const u=new URLSearchParams(match[2]);if(el('partnershipStatus'))el('partnershipStatus').value=u.get('statut')||'';}showSection(id)}finally{fromHistory=false}}
window.addEventListener('popstate',routeFromUrl);window.addEventListener('hashchange',routeFromUrl);
const userbox=document.querySelector('.userbox');
function closeMenu(){el('v6AccountMenu')?.classList.remove('open')}
function buildToolbar(){
 const custom=document.createElement('div');custom.className='v6-controls';custom.innerHTML=`<label class="v6-cluster-label" title="Filtrer par cluster"><span>Cluster</span><select id="v6Cluster" aria-label="Cluster">${clusters.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label><button type="button" class="btn v6-my" id="v6Mine" aria-pressed="false">Mes dossiers</button><button type="button" class="btn v6-search-trigger" id="v6SearchOpen" title="Rechercher partout (Ctrl+K)">⌕ <span>Rechercher</span> <kbd>Ctrl K</kbd></button>`;
 userbox.parentElement.insertBefore(custom,userbox);
 const account=document.createElement('div');account.className='v6-account';account.innerHTML='<button type="button" class="btn" id="v6AccountBtn" aria-expanded="false" aria-label="Menu utilisateur"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-4 2.8-6.4 7-6.4s7 2.4 7 6.4"/></svg><span>Compte</span></button><div class="v6-account-menu" id="v6AccountMenu"><div class="v6-account-title" id="v6AccountName"></div><div class="meta" id="v6RoleLabel">Accès Supabase</div><button type="button" data-account="profile">Mon profil et mot de passe</button><button type="button" data-account="admin">Import / Export</button><button type="button" data-account="refresh">Actualiser</button><button type="button" data-account="mine">Mes dossiers / équipe</button><button type="button" data-account="quit">Se déconnecter</button></div>';
 userbox.appendChild(account);
 el('v6AccountBtn').onclick=()=>{const m=el('v6AccountMenu');m.classList.toggle('open');el('v6AccountBtn').setAttribute('aria-expanded',String(m.classList.contains('open')))};
 account.addEventListener('click',ev=>{const action=ev.target.closest('[data-account]')?.dataset.account;if(!action)return;closeMenu();if(action==='profile')el('accountOpen')?.click();if(action==='admin')showSection('admin');if(action==='refresh')el('refreshBtn').click();if(action==='quit')el('logoutBtn').click();if(action==='mine')el('v6Mine').click()});
 document.addEventListener('click',e=>{if(!e.target.closest('.v6-account'))closeMenu();if(!e.target.closest('.v6-navgroup'))navRoot.querySelector('[data-v6nav="prospection"]')?.setAttribute('aria-expanded','false')});
 el('v6Cluster').onchange=e=>{cluster=e.target.value;refreshScope()};
 el('v6Mine').onclick=async()=>{
  if(myOnly){myOnly=false;refreshScope();return}
  const refs=[...new Set([...DATA.prospects.map(x=>x.referent),...DATA.projects.map(x=>x.referent),...(DATA.partnerships?.partenariats||[]).map(x=>x.referent_interne)].filter(Boolean))].sort();
  const email=el('userEmail').textContent||'';
  const saved=localStorage.getItem('eurasante.crm.v6.ref.'+email)||'';
  const proposed=refs.find(r=>clean(r)===clean(saved));
  if(proposed){myRef=proposed;myOnly=true;refreshScope();return}
  const selected=await askChoice('Associer mon compte', 'Sélectionner ton nom de référent. Ce réglage est conservé dans ce navigateur, sans modifier Supabase.',refs);
  if(selected){myRef=selected;myOnly=true;localStorage.setItem('eurasante.crm.v6.ref.'+email,selected);refreshScope()}
 };
 el('v6SearchOpen').onclick=openSearch;
}
function refreshScope(){el('v6Mine').classList.toggle('active',myOnly);el('v6Mine').setAttribute('aria-pressed',String(myOnly));el('v6Mine').textContent=myOnly?`Mes dossiers · ${myRef}`:'Mes dossiers';renderAll();if(el('sec-relations')?.classList.contains('active'))renderRelations()}
// Contrôle direct du cockpit : pas de double clic, annulation possible pendant 6 s.
el('todayContent')?.addEventListener('click',async ev=>{
 const btn=ev.target.closest('[data-today-done]');if(!btn)return;
 ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
 const action=(DATA.partnerships?.actions||[]).find(x=>String(x.id)===String(btn.dataset.todayDone));if(!action)return;
 const before=action.statut;btn.disabled=true;
 try{await updatePartAction(action.id,{statut:'realise'},{quiet:true});renderDashboard();undoToast('Tâche clôturée',()=>updatePartAction(action.id,{statut:before}))}
 catch(e){btn.disabled=false;toast(e.message)}
},true);
const originalLoad=loadData;
loadData=async function(...args){const r=await originalLoad(...args);const ready=['prospects','projets','partenariats','organisations'].some(t=>hasCol(t,'cluster'));const selector=el('v6Cluster');if(selector){selector.disabled=!ready;selector.title=ready?'Filtrer par cluster':'Installer la migration SQL 01_V6_CLUSTERS_PROCHAINES_ACTIONS.sql';if(!ready&&cluster){cluster='';selector.value=''}}el('v6AccountName').textContent=el('userEmail').textContent; if(location.hash&&!window.__v6RouteRestored){window.__v6RouteRestored=true;setTimeout(routeFromUrl,30)}return r};
const originalLogout=logout;
logout=async function(...args){sessionStorage.removeItem('eurasante.crm.v6.draft');myOnly=false;myRef='';role='';return originalLogout(...args)};
const originalOpen= openDrawer;
openDrawer=function(...args){const r=originalOpen(...args);draftDirty=false;allowClose=false;lastForm=el('drawerTitle')?.textContent||'';restoreDraft();enhanceDrawer();return r};
const originalClose=closeDrawer;
closeDrawer=function(...args){if(draftDirty&&!allowClose&&!window.confirm('Des modifications ne sont pas enregistrées. Fermer sans enregistrer ?'))return;draftDirty=false;sessionStorage.removeItem('eurasante.crm.v6.draft');return originalClose(...args)};
const oldApi=api;
api=async function(path,opt={}){const result=await oldApi(path,opt);if(/\/(add|update|save|delete)$/.test(path)&&!path.includes('status')){allowClose=true;sessionStorage.removeItem('eurasante.crm.v6.draft')}return result};
function enhanceDrawer(){
 el('drawer')?.setAttribute('role','dialog');el('drawer')?.setAttribute('aria-modal','true');el('drawer')?.setAttribute('aria-label',lastForm);
 const b=el('drawerBody');b.querySelectorAll('input').forEach(x=>{if(['fName','jName','pfName','paTitle'].includes(x.id)){x.required=true;x.closest('label')?.classList.add('v6-required')}});
 const found=b.querySelector('input,select,textarea,button');if(found)setTimeout(()=>found.focus({preventScroll:true}),0);
}
let saveDraftTimer;
document.addEventListener('input',e=>{if(!el('drawer')?.classList.contains('open')||!e.target.closest('#drawerBody'))return;draftDirty=true;clearTimeout(saveDraftTimer);saveDraftTimer=setTimeout(saveDraft,450);if(e.target.id==='fName')scanDoubles(e.target)},true);
document.addEventListener('change',e=>{if(el('drawer')?.classList.contains('open')&&e.target.closest('#drawerBody')){draftDirty=true;clearTimeout(saveDraftTimer);saveDraftTimer=setTimeout(saveDraft,450)}},true);
function saveDraft(){const body=el('drawerBody');if(!body||!draftDirty)return;const fields=[...body.querySelectorAll('input:not([type=file]):not([type=password]),textarea,select')].filter(x=>x.id&&(!x.type||x.type!=='checkbox')).map(x=>[x.id,x.value]);try{sessionStorage.setItem('eurasante.crm.v6.draft',JSON.stringify({at:Date.now(),title:lastForm,fields}))}catch{}}
function restoreDraft(){let saved;try{saved=JSON.parse(sessionStorage.getItem('eurasante.crm.v6.draft')||'null')}catch{}if(!saved||Date.now()-saved.at>12*3600000||saved.title!==lastForm)return;
 if(window.confirm('Un brouillon récent existe pour cette fiche. Restaurer les champs saisis ?')){queueMicrotask(()=>{saved.fields.forEach(([id,val])=>{const input=el(id);if(input&&input.type!=='file')input.value=val});draftDirty=true})}
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&el('drawer')?.classList.contains('open')){const b=el('drawerBody')?.querySelector('[id^="save"], [id^="pjApply"]');if(b&&!b.disabled){e.preventDefault();b.click()}}
 if(e.key==='Escape'&&el('drawer')?.classList.contains('open')){e.preventDefault();closeDrawer()}
 if(e.key==='Tab'&&el('drawer')?.classList.contains('open')){const items=[...el('drawer').querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]')].filter(x=>x.getClientRects().length);if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
});
function clusterField(prefix,table,x){
 const supported=hasCol(table,'cluster');if(!supported)return `<p class="meta v6-sql-hint">Clusters : exécuter d'abord la migration SQL V6 pour activer l'affectation.</p>`;
 return `<label>Cluster<select id="v6${prefix}Cluster">${clusters.map(([v,l])=>`<option value="${v}" ${v===(x?.cluster||'')?'selected':''}>${l}</option>`).join('')}</select></label>`;
}
function addExtraToDrawer(html){const form=el('drawerBody')?.querySelector('.formgrid');if(form)form.insertAdjacentHTML('beforeend',html)}
const origProspectOpen=openProspect;
openProspect=function(id,newOne=false){origProspectOpen(id,newOne);const x=DATA.prospects.find(x=>String(x.id)===String(id))||{};
 addExtraToDrawer(clusterField('Prospect','prospects',x)+(hasCol('prospects','prochaine_action')?`<label class="span2">Prochaine action<input id="v6ProspectNext" maxlength="200" value="${enc(x.prochaine_action||'')}"></label><label>Date de prochaine action<input type="date" id="v6ProspectNextDate" value="${enc(x.prochaine_action_date||'')}"></label>`:''));
 if(newOne){const name=el('fName');if(name){name.addEventListener('input',()=>scanDoubles(name));scanDoubles(name)}}
};
function scanDoubles(input){const name=clean(input.value);let c=el('v6Duplicates');if(!c){c=document.createElement('div');c.id='v6Duplicates';c.className='v6-duplicates';input.closest('label')?.appendChild(c)}if(name.length<3){c.textContent='';return}const hits=DATA.prospects.filter(x=>{const n=clean(x.nom_sponsor);return n===name||n.startsWith(name)||name.startsWith(n)}).slice(0,4);c.innerHTML=hits.length?`<div>Fiches potentiellement similaires :</div>${hits.map(x=>`<button type="button" data-open-id="${enc(x.id)}">${enc(x.nom_sponsor)} · Ouvrir</button>`).join('')}`:'';c.querySelectorAll('[data-open-id]').forEach(b=>b.onclick=()=>{if(draftDirty&&!confirm('Ouvrir la fiche existante et abandonner la saisie en cours ?'))return;allowClose=true;closeDrawer();openProspect(b.dataset.openId)})}
const origProjectOpen=openProject;
openProject=function(id,newOne=false){origProjectOpen(id,newOne);const x=DATA.projects.find(x=>String(x.id)===String(id))||{};addExtraToDrawer(clusterField('Project','projets',x))};
const origPartOpen=openPartnershipForm;
openPartnershipForm=function(id='',newOne=false){origPartOpen(id,newOne);const x=(DATA.partnerships?.partenariats||[]).find(x=>String(x.id)===String(id))||{};addExtraToDrawer(clusterField('Partnership','partenariats',x))};
// Recherche locale, accent-insensible. Aucun transfert de données à un tiers.
let searchOpen=false,searchIndex=0,searchResults=[];
const searchLayer=document.createElement('div');searchLayer.className='v6-search-layer';searchLayer.id='v6SearchLayer';searchLayer.innerHTML='<div class="v6-search-dialog" role="dialog" aria-modal="true" aria-label="Recherche CRM"><div class="v6-search-top"><span>⌕</span><input id="v6SearchQ" autocomplete="off" placeholder="Rechercher prospect, projet, partenaire, organisation, contact…" aria-label="Recherche transversale"><button class="btn" id="v6SearchClose">Échap</button></div><div class="v6-search-list" id="v6SearchResults"></div><div class="v6-search-help">↑ ↓ pour parcourir · Entrée pour ouvrir · Échap pour fermer</div></div>';
document.body.appendChild(searchLayer);
function records(){const data=[['Prospect',DATA.prospects,x=>x.nom_sponsor,'prospect'],['Projet',DATA.projects,x=>x.nom_projet,'project'],['Partenariat',DATA.partnerships?.partenariats||[],x=>x.partenaire,'partnership-detail'],['Organisation',DATA.relations?.organisations||[],x=>x.nom||x.nom_organisation||x.raison_sociale,'relations'],['Contact',DATA.relations?.contacts||[],x=>[x.prenom,x.nom].filter(Boolean).join(' '),'relations']];return data.flatMap(([type,arr,display,action])=>arr.map(x=>({type,id:x.id,text:display(x)||'',search:clean([display(x),x.referent,x.referent_interne,x.email,x.fonction].join(' ')),action,record:x}))).filter(x=>x.text)}
function drawSearch(){const q=clean(el('v6SearchQ').value);searchResults=records().filter(x=>!q||x.search.includes(q)).slice(0,35);searchIndex=Math.min(searchIndex,Math.max(searchResults.length-1,0));el('v6SearchResults').innerHTML=searchResults.map((x,i)=>`<button type="button" class="v6-result ${i===searchIndex?'sel':''}" data-v6-result="${i}"><span class="v6-result-icon">${enc(x.type.slice(0,1))}</span><span><b>${enc(x.text)}</b><small>${enc(x.type)}</small></span><span aria-hidden="true">↵</span></button>`).join('')||'<p class="meta v6-no-results">Aucun résultat trouvé.</p>'}
function openSearch(){searchOpen=true;searchIndex=0;searchLayer.classList.add('open');el('v6SearchQ').value='';drawSearch();el('v6SearchQ').focus()}
function closeSearch(){searchOpen=false;searchLayer.classList.remove('open')}
function chooseSearch(i){const x=searchResults[i];if(!x)return;closeSearch();if(x.action==='relations'){showSection('relations');const q=el('relationQ');if(q){q.value=x.text;renderRelations()}}else{if(x.action==='prospect')openProspect(x.id);if(x.action==='project')openProject(x.id);if(x.action==='partnership-detail')openPartnershipDetail(x.id);}}
searchLayer.addEventListener('click',e=>{if(e.target===searchLayer||e.target.closest('#v6SearchClose'))closeSearch();const b=e.target.closest('[data-v6-result]');if(b)chooseSearch(Number(b.dataset.v6Result))});el('v6SearchQ').addEventListener('input',()=>{searchIndex=0;drawSearch()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchOpen?closeSearch():openSearch();return}if(!searchOpen)return;if(e.key==='Escape'){e.preventDefault();closeSearch()}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();searchIndex=(searchIndex+(e.key==='ArrowDown'?1:-1)+Math.max(1,searchResults.length))%Math.max(1,searchResults.length);drawSearch()}if(e.key==='Enter'){e.preventDefault();chooseSearch(searchIndex)}},true);
function buildMobile(){const bar=document.createElement('nav');bar.className='v6-mobile-nav';bar.setAttribute('aria-label','Navigation mobile');bar.innerHTML=[['dashboard','Cockpit','⌂'],['prospects','Prospection','◎'],['relations','Écosystème','◇'],['partnerships','Partenariats','▣'],['admin','Plus','☰']].map(([id,label,icon])=>`<button type="button" data-v6sec="${id}"><span aria-hidden="true">${icon}</span><small>${label}</small></button>`).join('');document.body.appendChild(bar);bar.onclick=e=>{const b=e.target.closest('[data-v6sec]');if(b)showSection(b.dataset.v6sec)};
 const plusBtn=document.createElement('button');plusBtn.className='v6-fab';plusBtn.id='v6Fab';plusBtn.type='button';plusBtn.textContent='+';plusBtn.setAttribute('aria-label','Créer rapidement');document.body.appendChild(plusBtn);plusBtn.onclick=()=>{const options=[['Prospect',()=>openProspect('',true)],['Projet',()=>openProject('',true)],['Convention',()=>openPartnershipForm('',true)],['Tâche',()=>openGlobalPartActionForm()]];const box=document.createElement('div');box.className='v6-fab-pop';box.innerHTML=options.map(([name],i)=>`<button type="button" data-fab="${i}">+ ${name}</button>`).join('');document.querySelector('.v6-fab-pop')?.remove();document.body.appendChild(box);box.onclick=e=>{const b=e.target.closest('[data-fab]');if(!b)return;box.remove();options[Number(b.dataset.fab)][1]()}}
}
function initPartFilters(){const row=document.querySelector('.partnership-toolbar');if(!row)return;const search=el('partnershipQ');const fields=[...row.querySelectorAll('select')];fields.forEach(x=>x.classList.add('v6-part-filter'));const toggle=document.createElement('button');toggle.type='button';toggle.className='btn';toggle.id='v6FilterToggle';toggle.textContent='Filtres';row.insertBefore(toggle,search.nextSibling);const active=document.createElement('div');active.className='v6-active-filters';active.id='v6ActiveFilters';row.insertAdjacentElement('afterend',active);
 const update=()=>{const selected=fields.filter(x=>!!x.value);toggle.textContent=`Filtres (${selected.length})`;active.innerHTML=selected.map(x=>`<button type="button" data-clear="${enc(x.id)}">${enc(x.selectedOptions[0]?.textContent||x.value)} ×</button>`).join('')+(selected.length?'<button type="button" data-clear="all">Réinitialiser</button>':'')};
 toggle.onclick=()=>row.classList.toggle('v6-filters-open');active.onclick=e=>{const b=e.target.closest('[data-clear]');if(!b)return;if(b.dataset.clear==='all'){fields.forEach(x=>x.value='')}else el(b.dataset.clear).value='';partnershipFacet.service='';partnershipFacet.device='';renderPartnerships();update()};fields.forEach(x=>x.addEventListener('change',()=>{update();if(el('sec-partnerships').classList.contains('active'))(()=>{try{history.replaceState(null,'',routeHash('partnerships'))}catch{/* URL non navigable en recette */}})()}));
 const originalRender=renderPartnerships;renderPartnerships=function(...args){const r=originalRender(...args);update();return r};update();
}
// Ajout d'un historique uniquement si la table "journal" et sa politique de lecture existent.
const origDetail=openPartnershipDetail;
openPartnershipDetail=function(id){origDetail(id);injectHistory('partenariats',id)};
const previousProspectOpen=openProspect;
openProspect=function(id,newOne=false){previousProspectOpen(id,newOne);if(!newOne)injectHistory('prospects',id)};
const prevProjectOpen=openProject;
openProject=function(id,newOne=false){prevProjectOpen(id,newOne);if(!newOne)injectHistory('projets',id)};
async function injectHistory(table,id){if(!id)return;const body=el('drawerBody');if(!body)return;const area=document.createElement('section');area.className='v6-history';area.innerHTML='<details><summary>Historique des modifications</summary><div class="v6-history-body">Chargement…</div></details>';body.appendChild(area);area.querySelector('details').addEventListener('toggle',async e=>{if(!e.target.open||area.dataset.loaded)return;area.dataset.loaded='1';const dest=area.querySelector('.v6-history-body');try{const rows=await window.CRM_BRIDGE.v6Read('journal',`select=at,action,table_name,user_id,avant,apres&table_name=eq.${encodeURIComponent(table)}&row_id=eq.${encodeURIComponent(id)}&order=at.desc&limit=50`);dest.innerHTML=Array.isArray(rows)&&rows.length?rows.map(x=>`<div class="v6-history-item"><b>${enc(x.action||'Modification')}</b> <small>${enc(new Date(x.at).toLocaleString('fr-FR'))}</small><div class="meta">Compte : ${enc(x.user_id||'Non identifié')}</div></div>`).join(''):'Aucune modification enregistrée.'}catch{dest.innerHTML='Journal indisponible. Vérifier la migration SQL et les droits de lecture.'}})}
function configurePage(){buildV6Nav();buildToolbar();buildMobile();initPartFilters();el('toast').setAttribute('aria-live','polite');if(location.hash)routeFromUrl();/* Version intentionally hidden from the header */}
configurePage();
})();
