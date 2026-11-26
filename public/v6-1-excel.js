/* EURASANTÉ CRM V6.1 — exports à format fixe et remplacement Excel transactionnel facultatif. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const txt=v=>String(v??'').trim();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const normalize=s=>txt(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
 const cfg={
  prospects:{title:'Prospects',table:'prospects',source:()=>DATA.prospects||[],columns:[['nom_sponsor','Nom du prospect'],['statut','Statut'],['referent','Référent'],['montant','Montant (€)'],['commentaire','Commentaire'],['date_maj','Date MAJ'],['odj','Intervenant ODJ'],['projet_cible','Projet cible']]},
  projets:{title:'Projets',table:'projets',source:()=>DATA.projects||[],columns:[['nom_projet','Nom du projet'],['actif','Actif'],['priorite','Priorité'],['referent','Référent'],['montant_cible','Montant cible (€)'],['date_projet','Date du projet'],['odj','Intervenant ODJ'],['commentaires','Commentaires']]},
  partenariats:{title:'Partenariats',source:()=>DATA.partnerships?.partenariats||[],columns:[['partenaire','Partenaire'],['type_partenariat','Type'],['statut_convention','Statut convention'],['referent_interne','Référent'],['date_debut','Début'],['date_fin','Fin'],['secteur','Secteur'],['source_key','Clé source']]},
  actions:{title:'Actions',source:()=>DATA.partnerships?.actions||[],columns:[['titre','Action'],['responsable','Responsable'],['echeance','Échéance'],['statut','Statut'],['priorite','Priorité'],['partenaire_source_key','Partenariat']]},
  rdv:{title:'RDV',source:()=>DATA.relations?.rdv||[],columns:[['objet','Objet'],['date_rdv','Date'],['lieu','Lieu'],['statut','Statut'],['referent','Référent']]},
  sourcing:{title:'Sourcing',source:()=>DATA.sourcing||[],columns:[['nom_cible','Cible'],['source','Source'],['importe','Importé']]},
  odj:{title:'ODJ',source:()=>[...(DATA.prospects||[]).filter(x=>txt(x.odj)).map(x=>({type:'Prospect',nom:x.nom_sponsor,odj:x.odj,statut:x.statut,referent:x.referent,commentaire:x.commentaire,cluster:x.cluster})),...(DATA.projects||[]).filter(x=>txt(x.odj)).map(x=>({type:'Projet',nom:x.nom_projet,odj:x.odj,statut:x.priorite,referent:x.referent,commentaire:x.commentaires,cluster:x.cluster}))],columns:[['type','Type'],['nom','Sujet'],['odj','Intervenant ODJ'],['referent','Référent'],['statut','Statut / priorité'],['commentaire','Commentaire']]}
 };
 const day=()=>window.CRM_BRIDGE.localDay();
 const scopeBoxes=$('v61ExportScopes');
 if(!scopeBoxes)return;
 scopeBoxes.innerHTML=Object.entries(cfg).map(([id,c])=>`<label><input type="checkbox" data-v61-export="${id}" ${['prospects','projets','partenariats'].includes(id)?'checked':''}>${esc(c.title)}</label>`).join('');
 const cluster=$('v61ExportCluster'),ref=$('v61ExportRef');
 function matched(data,scope){const c=cluster.value,rf=normalize(ref.value);
  return data.filter(row=>{
   if(c&&row.cluster!==c)return false;
   if(rf&&!normalize(row.referent??row.referent_interne??row.responsable).includes(rf))return false;
   return true;
  });
 }
 $('v61ExportGo').addEventListener('click',()=>{
  const ids=[...scopeBoxes.querySelectorAll('input:checked')].map(e=>e.dataset.v61Export);
  if(!ids.length){toast('Choisir au moins un référentiel.');return}
  const sheets=[];
  for(const id of ids){const c=cfg[id],rows=matched(c.source(),id);if(id==='odj'&&!rows.length)continue;
   sheets.push({name:c.title,rows:[c.columns.map(([,label])=>label),...rows.map(x=>c.columns.map(([k])=>x[k]??''))]});
  }
  if(!sheets.length){toast('Aucune donnée répondant aux filtres. Aucun fichier vide généré.');return}
  const blob=window.CRM_XLSX.write(sheets);window.CRM_BRIDGE.download(blob,`eurasante_extraction_ciblee_${day()}.xlsx`);
  toast(`${sheets.length} feuille(s) exportée(s) au format fixe`);
 });
 // Modèle Excel à colonnes fixes ; mêmes colonnes que l'export ciblé.
 $('v61ResetTemplate').addEventListener('click',()=>{
  const sheets=['prospects','projets'].map(id=>({name:cfg[id].title,rows:[cfg[id].columns.map(([,name])=>name)]}));
  window.CRM_BRIDGE.download(window.CRM_XLSX.write(sheets),'MODELE_REINITIALISATION_CRM_V6_1.xlsx');
 });
 let file=null,book=[],staged=null;
 const fileInput=$('v61ResetFile'),scopeSelect=$('v61ResetScope'),dest=$('v61ResetPreview');
 function valueDate(v){const s=txt(v);if(!s)return null;
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  if(/^\d{2}\/\d{2}\/\d{4}$/.test(s)){const [d,m,y]=s.split('/');return `${y}-${m}-${d}`}
  // Excel sérialise souvent les dates numériques (système 1900).
  if(/^\d+(?:\.0*)?$/.test(s)){const d=new Date(Date.UTC(1899,11,30)+Number(s)*86400000);if(Number.isFinite(d.getTime()))return d.toISOString().slice(0,10)}
  throw Error(`Date incorrecte : ${s}`);
 }
 function transformValue(id,key,value){const s=txt(value);
  if(['montant','montant_cible'].includes(key)){
   if(!s)return null;const f=Number(s.replace(/\s/g,'').replace(/€/g,'').replace(',','.'));if(!Number.isFinite(f))throw Error(`Montant incorrect : ${s}`);return f;
  }
  if(['date_maj','date_projet'].includes(key))return valueDate(s) || (key==='date_maj'?day():null);
  if(key==='actif')return !['non','false','0','inactif'].includes(normalize(s));
  return s||null;
 }
 function preview(){
  staged=null;dest.replaceChildren();if(!book.length)return;
  const id=scopeSelect.value,c=cfg[id];const sheet=book.find(s=>normalize(s.name)===normalize(c.title));
  if(!sheet){dest.innerHTML=`<div class="v61-reset-info v61-reset-errors">Feuille « ${esc(c.title)} » absente. Utiliser le modèle officiel.</div>`;return}
  const header=sheet.header||[],indices=c.columns.map(([,label])=>header.findIndex(h=>normalize(h)===normalize(label)));
  const missing=c.columns.filter((_,i)=>indices[i]<0).map(([,label])=>label);
  if(missing.length){dest.innerHTML=`<div class="v61-reset-info v61-reset-errors">Colonnes manquantes : ${missing.map(esc).join(', ')}. Pour réinitialiser, le format est strict.</div>`;return}
  const errors=[],seen=new Set(),rows=[];
  const nameKey=id==='prospects'?'nom_sponsor':'nom_projet';
  sheet.rows.forEach((row,i)=>{
   if(!row.some(v=>txt(v)))return;
   const obj={};try{c.columns.forEach(([k],idx)=>{obj[k]=transformValue(id,k,row[indices[idx]])});
    const name=txt(obj[nameKey]),norm=normalize(name);
    if(!name)throw Error('Nom obligatoire');if(seen.has(norm))throw Error('Doublon dans le classeur');seen.add(norm);
    if(id==='prospects'&&!obj.statut)obj.statut='1. Prise de contact';
    rows.push(obj);
   }catch(e){errors.push(`Ligne ${i+2} : ${e.message}`)}
  });
  const current=c.source().length,previewRows=rows.slice(0,6);
  staged={id,rows,current,errors,fileName:file?.name};
  dest.innerHTML=`<div class="v61-reset-info"><strong>${esc(c.title)} · ${rows.length} lignes valides dans le classeur</strong>
   <span class="meta">${current} fiches actuellement chargées. Le mode réinitialisation remplace les fiches du périmètre sélectionné, en conservant les identifiants des noms retrouvés.</span>
   <span class="meta">Aperçu : ${previewRows.map(x=>esc(x[nameKey])).join(' · ')||'aucun nom'}</span>
   ${errors.length?`<div class="v61-reset-errors">${errors.slice(0,8).map(esc).join('<br>')}</div>`:''}
   <button type="button" class="btn danger" id="v61ResetProceed" ${(!rows.length||errors.length)?'disabled':''}>Préparer la réinitialisation</button>
   </div>`;
  $('v61ResetProceed')?.addEventListener('click',proceed);
 }
 fileInput.addEventListener('change',async()=>{
  dest.textContent='Lecture locale du classeur…';staged=null;file=fileInput.files?.[0];if(!file){dest.textContent='';return}
  try{if(!/\.xlsx$/i.test(file.name)||file.size>20_000_000)throw Error('Fichier .xlsx requis (20 Mo maximum).');book=await window.CRM_XLSX.read(await file.arrayBuffer());preview()}
  catch(e){book=[];dest.innerHTML=`<p class="v61-reset-errors">${esc(e.message)}</p>`}
 });
 scopeSelect.addEventListener('change',preview);
 async function listAll(table){const acc=[];for(let offset=0;offset<50000;offset+=1000){const block=await window.CRM_BRIDGE.v6Read(table,`select=*&limit=1000&offset=${offset}`);if(!Array.isArray(block))throw Error('Réponse Supabase inattendue');acc.push(...block);if(block.length<1000)return acc}throw Error('Trop de données : sauvegarde refusée au-delà de 50 000 lignes')}
 async function proceed(){
  if(!staged||staged.errors.length||!staged.rows.length)return;
  const b=$('v61ResetProceed');b.disabled=true;
  try{
   // Lecture récente indispensable : le cache d'écran n'est pas une sauvegarde suffisante.
   const full=await listAll(cfg[staged.id].table);
   const backup=new Blob([JSON.stringify({format:'eurasante-crm-backup-v6.1',table:staged.id,at:new Date().toISOString(),rows:full},null,2)],{type:'application/json'});
   window.CRM_BRIDGE.download(backup,`SAUVEGARDE_AVANT_REINITIALISATION_${staged.id}_${day()}.json`);
   const label=cfg[staged.id].title.toUpperCase();
   const confirmText=prompt(`Sauvegarde téléchargée. Cette action remplacera les données « ${cfg[staged.id].title} » dans Supabase. Saisir exactement ${label} pour confirmer :`);
   if(confirmText!==label){toast('Réinitialisation annulée : aucune écriture.');return}
   dest.insertAdjacentHTML('beforeend','<p class="meta" id="v61ResetStatus">Remplacement atomique en cours…</p>');
   // Une seule RPC = transaction serveur. Si la migration n'est pas installée, aucune suppression n'a lieu.
   const result=await window.CRM_BRIDGE.v61Reset(staged.id,staged.rows,full.length);
   $('v61ResetStatus').textContent=`Réinitialisation validée : ${result?.imported??staged.rows.length} fiches conservées / importées. Sauvegarde locale et snapshot en base.`;
   await loadData(true);fileInput.value='';file=null;book=[];staged=null;toast('Périmètre Excel réinitialisé dans Supabase');
  }catch(e){dest.insertAdjacentHTML('beforeend',`<p class="v61-reset-errors">Aucune réinitialisation confirmée : ${esc(e.message)}. Vérifier l'autorisation administrateur, les clés étrangères et la migration SQL.</p>`);toast('Réinitialisation interrompue')}
  finally{if(b?.isConnected)b.disabled=false}
 }
 window.CRM_V61_EXCEL={config:cfg,preview,model:()=>cfg};
})();
