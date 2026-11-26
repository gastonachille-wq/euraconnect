/* Excel V6 : prévisualisation, mapping, dédoublonnage non destructif, export XLSX.
   Import limité aux prospects; les feuilles d'origine ne sont jamais modifiées. */
(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
 const $=id=>document.getElementById(id);
 const fields=[['nom_sponsor','Nom du prospect *'],['statut','Statut'],['referent','Référent'],['montant','Montant (€)'],['commentaire','Commentaire'],['date_maj','Date de mise à jour'],['odj','ODJ']];
 let book=null,proposed=[];
 const dateVal=v=>{const text=String(v||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(text))return text;if(/^\d{2}\/\d{2}\/\d{4}$/.test(text)){const [d,m,y]=text.split('/');return `${y}-${m}-${d}`};return window.CRM_BRIDGE.localDay()};
 const suggest=(f)=>({'nom_sponsor':['nom_sponsor','sponsor','societe','entreprise','raison sociale','prospect','nom entreprise'],'statut':['statut','statut prospect','etape','pipeline'],'referent':['referent','responsable','owner','commercial'],'montant':['montant','budget','montant estime','montant €'],'commentaire':['commentaire','notes','description'],'date_maj':['date maj','date','mise a jour'],'odj':['odj']})[f]||[];
 function options(headers,f){const match=headers.findIndex(x=>suggest(f).includes(norm(x).replace(/_/g,' ')));return `<option value="">— Non importé —</option>${headers.map((h,i)=>`<option value="${i}" ${i===match?'selected':''}>${esc(h||'Colonne '+(i+1))}</option>`).join('')}`}
 function preview(){const target=$('importPreview');if(!book?.length){target.classList.add('hidden');return}target.classList.remove('hidden');const tabs=book.map((sheet,i)=>`<option value="${i}">${esc(sheet.name)} — ${sheet.rows.length} lignes</option>`).join('');target.innerHTML=`<section class="v6-import-box"><h3>Prévisualisation sans écriture</h3><div class="v6-import-toolbar"><label>Feuille à importer<select id="v6ImportSheet">${tabs}</select></label></div><div id="v6ImportMap"></div><div id="v6ImportEstimate"></div><button type="button" class="btn primary" id="v6ImportConfirm" disabled>Importer les nouvelles fiches dans Supabase</button><p class="meta">Les lignes existantes sont préservées. Seules les fiches non trouvées par nom normalisé peuvent être créées.</p></section>`;
 $('v6ImportSheet').onchange=drawMap;drawMap();
 }
 function drawMap(){const sheet=book[Number($('v6ImportSheet').value)];const headers=sheet.header||[];
 $('v6ImportMap').innerHTML=`<h4>Correspondance des colonnes</h4><div class="v6-mapping">${fields.map(([key,label])=>`<label>${label}<select data-map="${key}">${options(headers,key)}</select></label>`).join('')}</div><p class="meta">Aperçu des 20 premières lignes (cellules affichées en lecture seule)</p><div class="v6-excel-scroll"><table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${sheet.rows.slice(0,20).map(row=>`<tr>${headers.map((_,i)=>`<td>${esc(String(row[i]??'').slice(0,260))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 $('v6ImportMap').querySelectorAll('select').forEach(x=>x.onchange=estimate);estimate();
 }
 function mapping(){return Object.fromEntries([...$('v6ImportMap').querySelectorAll('[data-map]')].map(x=>[x.dataset.map,x.value===''?-1:Number(x.value)]))}
 function estimate(){const sheet=book[Number($('v6ImportSheet').value)],m=mapping();if(m.nom_sponsor<0){$('v6ImportEstimate').textContent='Sélectionne la colonne Nom du prospect pour continuer.';$('v6ImportConfirm').disabled=true;return}
 const existing=new Set((DATA.prospects||[]).map(x=>norm(x.nom_sponsor))),seen=new Set(),fresh=[],duplicates=[],empty=[];
 sheet.rows.forEach((row,i)=>{const name=String(row[m.nom_sponsor]??'').trim(),key=norm(name);if(!key){empty.push(i+2);return}if(existing.has(key)||seen.has(key)){duplicates.push(i+2);return}seen.add(key);const output={};for(const [field,col] of Object.entries(m))if(col>=0){let v=String(row[col]??'').trim();if(field==='montant')v=v.replace(/[^\d,.-]/g,'').replace(',','.');if(field==='date_maj')v=dateVal(v);output[field]=v||null}
 output.nom_sponsor=name;output.statut=output.statut||'1. Prise de contact';output.date_maj=output.date_maj||window.CRM_BRIDGE.localDay();
 if(output.montant!==undefined&&output.montant!==null){const amt=Number(output.montant);output.montant=Number.isFinite(amt)?amt:null}fresh.push({line:i+2,output})});
 proposed=fresh;const result=$('v6ImportEstimate');result.innerHTML=`<div class="v6-import-est"><b>${fresh.length}</b> à créer <b>${duplicates.length}</b> doublons ignorés <b>${empty.length}</b> lignes sans nom ignorées</div>${fresh.length>0?'<p class="meta">Aucune fiche existante ne sera écrasée.</p>':''}`;
 $('v6ImportConfirm').disabled=!fresh.length;
 $('v6ImportConfirm').onclick=apply;
 }
 async function apply(){const batch=proposed.slice();if(!batch.length)return;const accepted=await askConfirm('Importer des prospects ?',`${batch.length} fiches seront créées. Les prospects existants seront ignorés.`,'Importer');if(!accepted)return;const btn=$('v6ImportConfirm');btn.disabled=true;let ok=0;const errors=[];
 for(const item of batch){try{await api('/api/prospect/add',{method:'POST',body:JSON.stringify(item.output)});ok++}catch(e){errors.push(`Ligne ${item.line}: ${e.message}`)}}
 $('v6ImportEstimate').innerHTML=`<div class="v6-import-est"><b>${ok}</b> créé(s) · <b>${errors.length}</b> erreur(s)</div>${errors.length?`<p class="meta">${errors.slice(0,8).map(esc).join(' · ')}</p>`:''}`;
 await loadData(true);$('excelFile').value='';toast(`Import terminé : ${ok} prospect(s) créé(s)`);btn.disabled=true;
 }
 const oldInspect=inspectFile;
 inspectFile=async function(file){try{if(!/\.xlsx$/i.test(file.name))throw Error('Format .xlsx uniquement. Les fichiers .xls et .xlsm ne sont pas pris en charge.');if(file.size>20_000_000)throw Error('Fichier trop volumineux (20 Mo maximum).');book=await window.CRM_XLSX.read(await file.arrayBuffer());preview();toast('Classeur analysé : aucune donnée écrite')}catch(e){book=null;$('importPreview').classList.remove('hidden');$('importPreview').textContent=e.message;throw e}};
 // Ne pas laisser le gestionnaire V5 « indisponible » intercepter le téléchargement.
 const exportButton=$('exportXlsxBtn');if(exportButton)exportButton.addEventListener('click',ev=>{ev.preventDefault();ev.stopImmediatePropagation();try{
 const sheets=[
  {name:'Reporting',rows:[['Sponsor','Statut','Référent','Montant','Projet cible','Date MAJ','Commentaire','ODJ'],...(DATA.prospects||[]).map(x=>[x.nom_sponsor,x.statut,x.referent,Number(x.montant)||0,x.projet_cible,x.date_maj,x.commentaire,x.odj])]},
  {name:'Projets',rows:[['Projet','Actif','Priorité','Référent','Montant cible','Date','ODJ','Commentaires'],...(DATA.projects||[]).map(x=>[x.nom_projet,x.actif===false?'Non':'Oui',x.priorite,x.referent,Number(x.montant_cible)||0,x.date_projet,x.odj,x.commentaires])]},
  {name:'ODJ',rows:[['Type','Sujet','Responsable','Priorité ou statut','Projet cible','Commentaire'],...(DATA.prospects||[]).filter(x=>x.odj).map(x=>['Prospect',x.nom_sponsor,x.referent,x.statut,x.projet_cible,x.commentaire]),...(DATA.projects||[]).filter(x=>x.odj).map(x=>['Projet',x.nom_projet,x.referent,x.priorite,x.nom_projet,x.commentaires])]},
  {name:'Sourcing',rows:[['Cible','Source','Statut'],...(DATA.sourcing||[]).map(x=>[x.nom_cible||'',x.source||'',x.statut||''])]},
  {name:'Partenariats',rows:[['Partenaire','Type','Statut','Référent','Début','Fin'],...(DATA.partnerships?.partenariats||[]).map(x=>[x.partenaire,x.type_partenariat,x.statut_convention,x.referent_interne,x.date_debut,x.date_fin])]}
 ];
 const blob=window.CRM_XLSX.write(sheets);window.CRM_BRIDGE.download(blob,'eurasante_crm_reporting_v6_'+window.CRM_BRIDGE.localDay()+'.xlsx');toast('Reporting XLSX téléchargé');
 }catch(err){toast('Export impossible : '+err.message)}},true);
})();
