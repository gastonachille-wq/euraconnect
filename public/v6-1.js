/* V6.1 — corrections incrémentales, sans réécriture des vues historiques. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clean=x=>String(x??'').trim();
 const key=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const dataset=()=>window.DATA;
 const getPeople=()=>[...new Set([...Object.keys(typeof ODJN!=='undefined'?ODJN:{}),...(DATA.prospects||[]).map(x=>x.odj),...(DATA.projects||[]).map(x=>x.odj),...(DATA.prospects||[]).map(x=>x.referent),...(DATA.projects||[]).map(x=>x.referent)].map(clean).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
 const speakerLabel=x=>(typeof ODJN!=='undefined' ? ODJN[x] : null)||x;
 const items=()=>[
  ...(DATA.prospects||[]).filter(x=>clean(x.odj)).map(x=>({kind:'prospects',id:x.id,owner:clean(x.odj),name:x.nom_sponsor||'Prospect sans nom',status:x.statut||'',comment:x.commentaire||'',title:'Prospect'})),
  ...(DATA.projects||[]).filter(x=>clean(x.odj)).map(x=>({kind:'projets',id:x.id,owner:clean(x.odj),name:x.nom_projet||'Projet sans nom',status:x.priorite||'',comment:x.commentaires||'',title:'Projet'}))];
 async function setSpeaker(kind,id,owner){
  const row=(kind==='prospects'?DATA.prospects:DATA.projects).find(x=>String(x.id)===String(id));
  if(!row)return;
  const next=clean(owner).slice(0,120),previous=row.odj||'';
  if(previous===next)return;
  try{
   // L'affectation d'un intervenant est enregistrée dans la colonne odj d'origine, sans migration.
   await window.CRM_BRIDGE.v6Patch(kind,id,{odj:next});row.odj=next;
   renderODJ();renderDashboard();toast(next?'Intervenant ODJ mis à jour':'Sujet retiré de l’ODJ');
  }catch(e){toast('ODJ non enregistré : '+e.message)}
 }
 function selector(item){const opts=getPeople().filter(x=>x!==item.owner).slice(0,80);
  return `<div class="v61-assignment"><label>Intervenant<select data-v61-speaker="${esc(item.kind)}" data-id="${esc(item.id)}" aria-label="Intervenant du sujet ${esc(item.name)}"><option value="${esc(item.owner)}">${esc(speakerLabel(item.owner))}</option>${opts.map(p=>`<option value="${esc(p)}">${esc(speakerLabel(p))}</option>`).join('')}<option value="__custom">Autre intervenant…</option><option value="">Retirer de l'ODJ</option></select></label></div>`;
 }
 function renderDynamicODJ(){
  const target=$('odjView');if(!target)return;
  const records=items();const odjKpi=$('kODJ')?.closest('button');if(odjKpi)odjKpi.hidden=!records.length;
  const intro=$('v61OdjIntro');if(intro)intro.textContent=`${records.length} sujet${records.length>1?'s':''} inscrit${records.length>1?'s':''} · seuls les sujets renseignés sont affichés`;
  if(!records.length){target.innerHTML='';return} // pas de colonnes vides ni de tableau fantôme
  const content=x=>`<div class="v61-odj-row"><button type="button" class="v61-odj-open" data-v61-open="${esc(x.kind)}" data-id="${esc(x.id)}"><span class="v61-topic-kind">${esc(x.title)}</span><strong>${esc(x.name)}</strong>${x.status?`<small>${esc(x.status)}</small>`:''}${x.comment?`<span class="v61-topic-note">${esc(x.comment)}</span>`:''}</button>${selector(x)}</div>`;
  if(typeof odjView!=='undefined'&&odjView==='table'){
   target.innerHTML=`<div class="v61-odj-stack">${records.map(x=>`<div class="v61-odj-table-item"><span class="v61-speaker">${esc(speakerLabel(x.owner))}</span>${content(x)}</div>`).join('')}</div>`;
  }else{
   const people=[...new Set(records.map(x=>x.owner))];
   target.innerHTML=`<div class="v61-odj-grid">${people.map(person=>`<section class="v61-odj-group"><div class="v61-odj-heading"><h3>${esc(speakerLabel(person))}</h3><span>${records.filter(x=>x.owner===person).length} sujet(s)</span></div>${records.filter(x=>x.owner===person).map(content).join('')}</section>`).join('')}</div>`;
  }
  target.querySelectorAll('[data-v61-speaker]').forEach(select=>select.addEventListener('change',async()=>{
   let owner=select.value;
   if(owner==='__custom'){
    const entered=prompt('Nom de la personne qui présente ce sujet en ODJ :');
    if(entered===null){renderODJ();return}
    owner=entered.trim();if(!owner){toast('Renseigner un nom ou utiliser « Retirer de l’ODJ ».');renderODJ();return}
   }
   await setSpeaker(select.dataset.v61Speaker,select.dataset.id,owner);
  }));
  target.querySelectorAll('[data-v61-open]').forEach(b=>b.addEventListener('click',()=>{
   if(b.dataset.v61Open==='prospects')openProspect(b.dataset.id);else openProject(b.dataset.id);
  }));
 }
 const previousODJ=renderODJ;
 renderODJ=renderDynamicODJ;
 // Alimente une affectation libre depuis les fiches d'origine (le handler d'enregistrement continue d'utiliser #fODJ / #jODJ).
 const oldProspect=openProspect,oldProject=openProject;
 function makeSpeakerEditable(){for(const id of ['fODJ','jODJ']){
  const current=$(id);if(!current||current.tagName!=='SELECT')continue;
  const input=document.createElement('input');input.id=id;input.type='text';input.maxLength=120;input.setAttribute('list','v61-speakers-list');input.placeholder='Intervenant à saisir';input.value=current.value;
  current.replaceWith(input);
 }
 if(!$('v61-speakers-list')){const list=document.createElement('datalist');list.id='v61-speakers-list';list.innerHTML=getPeople().map(p=>`<option value="${esc(p)}">${esc(speakerLabel(p))}</option>`).join('');$('drawerBody')?.appendChild(list)}
 }
 openProspect=function(...args){const ret=oldProspect(...args);makeSpeakerEditable();return ret};
 openProject=function(...args){const ret=oldProject(...args);makeSpeakerEditable();return ret};
 const oldDashboard=renderDashboard;
 renderDashboard=function(...args){const ret=oldDashboard(...args);const count=items().length,k=$('kODJ')?.closest('button');if(k)k.hidden=count===0;return ret};
 const odjHead=$('sec-odj')?.querySelector('.section-head');if(odjHead){const info=document.createElement('p');info.id='v61OdjIntro';info.className='meta';info.textContent='Seuls les sujets inscrits apparaissent';odjHead.insertAdjacentElement('afterend',info)}
 // Logo officiel : ressource SVG fournie par Eurasanté, repli textuel en cas d'indisponibilité réseau.
 const brand=$('brand');if(brand){
  const fallback=document.createElement('span');fallback.className='v61-logo-fallback';fallback.textContent='EURASANTÉ';
  const logo=document.createElement('img');logo.className='v61-logo';logo.alt='Logo officiel Eurasanté';logo.hidden=true;
  logo.onload=()=>{logo.hidden=false;fallback.hidden=true};logo.onerror=()=>{logo.hidden=true;fallback.hidden=false};
  brand.prepend(fallback);brand.prepend(logo);
  logo.src='https://www.eurasante.com/wp-content/uploads/2020/09/ES-couleur-horizontal.svg';logo.loading='eager';logo.decoding='async';
 }
 // L'affectation cluster est identifiée par la valeur, sans changer les tables Supabase.
 const ctrl=$('v6Cluster')||$('v6ClusterSelect');if(ctrl){const paint=()=>{document.documentElement.dataset.cluster=ctrl.value||'all'};ctrl.addEventListener('change',paint);paint()}
 const admin=$('sec-admin');if(admin){
  const box=document.createElement('section');box.className='card v61-data-console';box.id='v61DataConsole';
  box.innerHTML=`<div class="v61-console-head"><div><h2>Centre de données Excel</h2><p class="meta">Exports ciblés à colonnes fixes et import de réinitialisation contrôlé</p></div><span class="v61-mark">V6.1</span></div>
   <div class="v61-console-grid"><div class="v61-console-panel"><h3>Exporter les données</h3><p class="meta">Choisir les jeux de données. Les colonnes, leur ordre et leur intitulé restent fixes.</p><div id="v61ExportScopes" class="v61-checks"></div>
    <div class="v61-export-filters"><label>Cluster<select id="v61ExportCluster"><option value="">Tous les clusters</option><option value="eurasante">Eurasanté</option><option value="eurasenior">Eurasenior</option><option value="vivalley">Vivalley</option><option value="euralimentaire">Euralimentaire</option></select></label><label>Référent<input id="v61ExportRef" placeholder="Tous les référents"></label></div>
    <button type="button" class="btn primary" id="v61ExportGo">Exporter ma sélection (.xlsx)</button><small class="meta">L'ODJ vide ne génère pas de feuille.</small></div>
   <div class="v61-console-panel"><h3>Réinitialiser avec un fichier Excel</h3><p class="meta">Remplacement d'un périmètre choisi, après sauvegarde, contrôle du classeur et confirmation. Les conventions restent préservées.</p>
    <label>Classeur .xlsx<input type="file" id="v61ResetFile" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
    <label>Périmètre<select id="v61ResetScope"><option value="prospects">Prospects</option><option value="projets">Projets</option></select></label>
    <div id="v61ResetPreview" aria-live="polite"></div>
    <p class="v61-critical">Un remplacement complet exige une autorisation administrateur SQL dédiée. Les liens existants sont protégés : s'ils empêchent la suppression, toute l'opération est annulée.</p>
    <button type="button" class="btn" id="v61ResetTemplate">Télécharger le modèle Excel</button></div></div>`;
  admin.appendChild(box);
 }
 document.documentElement.classList.add('v61-enabled');
 window.CRM_V61={items,setSpeaker};
 // Re-rendre la vue si elle est ouverte après toute synchronisation.
 renderODJ();
})();
