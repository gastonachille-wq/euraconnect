/* EURASANTE CRM V7.2 — interface métier. Conserve les vues, les formulaires,
   les traitements métier et la passerelle Supabase existants. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const top=document.querySelector('body > header.top'), nav=$('nav'), brand=$('brand');
  if(!top||!nav||!brand)return;
  const icons={
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    search:'<circle cx="10.8" cy="10.8" r="6.1"/><path d="m15.2 15.2 4.2 4.2"/>',
    filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    chevron:'<path d="m6 9 6 6 6-6"/>',
    x:'<path d="M5 5l14 14M19 5 5 19"/>'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="19" height="19" aria-hidden="true">${icons[name]}</svg>`;
  const sidebar=document.createElement('aside');sidebar.className='v72-sidebar';sidebar.id='v72Sidebar';sidebar.setAttribute('aria-label','Navigation du CRM');
  const brandBox=document.createElement('div');brandBox.className='v72-brand-box';
  // Le code historique ajoute le logo au brand en conservant son ancien texte :
  // on isole uniquement les deux éléments du logo pour supprimer le chevauchement.
  const logo=brand.querySelector('.v61-logo'),fallback=brand.querySelector('.v61-logo-fallback');
  if(logo||fallback){brand.replaceChildren(...[logo,fallback].filter(Boolean));}
  else{brand.replaceChildren(document.createTextNode('eurasanté'));}
  const brandCaption=document.createElement('div');brandCaption.className='v72-brand-caption';brandCaption.innerHTML='<span>CRM</span><small>Partenariats & développement</small>';
  brandBox.append(brand,brandCaption);
  const groupTitle=document.createElement('p');groupTitle.className='v72-nav-title';groupTitle.textContent='ESPACE DE TRAVAIL';
  const sideMain=document.createElement('div');sideMain.className='v72-side-main';sideMain.append(groupTitle,nav);
  const sideFoot=document.createElement('div');sideFoot.className='v72-side-foot';
  const editBtn=document.createElement('button');editBtn.type='button';editBtn.className='v72-config-btn';editBtn.innerHTML=icon('settings')+'<span>Personnaliser mon menu</span>';editBtn.addEventListener('click',()=>nav.querySelector('.nav-v65-edit')?.click());
  const env=document.createElement('div');env.className='v72-environment';env.innerHTML='<span class="v72-live-dot" aria-hidden="true"></span><span>Environnement connecté</span>';
  const accessBtn=document.createElement('button');accessBtn.type='button';accessBtn.className='v72-access-btn';accessBtn.innerHTML=icon('settings')+'<span>Gestion des accès</span>';accessBtn.addEventListener('click',()=>document.getElementById('crmPortalOpen')?.click());
  sideFoot.append(accessBtn,editBtn,env);sidebar.append(brandBox,sideMain,sideFoot);document.body.insertBefore(sidebar,top);
  // Bandeau unifié, sans ajout d’une seconde navigation.
  const scrim=document.createElement('button');scrim.type='button';scrim.className='v72-scrim';scrim.setAttribute('aria-label','Fermer la navigation');document.body.insertBefore(scrim,top);
  const mobileBtn=document.createElement('button');mobileBtn.type='button';mobileBtn.className='v72-mobile-button';mobileBtn.setAttribute('aria-label','Ouvrir le menu');mobileBtn.setAttribute('aria-expanded','false');mobileBtn.innerHTML=icon('menu');top.prepend(mobileBtn);
  const heading=document.createElement('div');heading.className='v72-context';heading.innerHTML='<span>EURASANTÉ CRM</span><strong id="v72ContextTitle">Cockpit</strong>';mobileBtn.after(heading);
  const quickSearch=document.createElement('button');quickSearch.type='button';quickSearch.className='v72-quick-search';quickSearch.setAttribute('aria-label','Recherche globale');quickSearch.title='Recherche globale';quickSearch.innerHTML=icon('search')+'<span>Rechercher</span><kbd>⌘ K</kbd>';quickSearch.addEventListener('click',()=>document.querySelector('.v6-search-trigger')?.click());
  top.querySelector('.userbox')?.before(quickSearch);
  const sync=$('syncInfo');
  if(sync){const paintSync=()=>{const value=sync.textContent.toLowerCase();sync.classList.toggle('v72-sync-error',/erreur|échec|echec|offline/.test(value));sync.classList.toggle('v72-sync-pending',/actualisation|synchronis|chargement/.test(value)&&!/synchronisé|synchronise a/.test(value));sync.title=sync.textContent.trim()||'État de synchronisation';};new MutationObserver(paintSync).observe(sync,{childList:true,characterData:true,subtree:true});paintSync();}
  const closeNav=()=>{sidebar.classList.remove('v72-open');scrim.classList.remove('v72-open');mobileBtn.setAttribute('aria-expanded','false')};
  mobileBtn.addEventListener('click',()=>{const open=!sidebar.classList.contains('v72-open');sidebar.classList.toggle('v72-open',open);scrim.classList.toggle('v72-open',open);mobileBtn.setAttribute('aria-expanded',String(open))});
  scrim.addEventListener('click',closeNav);
  const sections={dashboard:'Cockpit',pipeline:'Pipeline commercial',prospects:'Prospects',odj:'ODJ Comité',partnerships:'Partenariats',projects:'Projets',sourcing:'Sourcing',relations:'Écosystème',admin:'Import / Export'};
  const updateActive=()=>{
    const key=document.querySelector('#mainContent > .section.active')?.id?.replace('sec-','')||'dashboard';
    $('v72ContextTitle').textContent=sections[key]||'Espace de travail';
    const global=nav.querySelector('#globalNavToggle');if(global){
      const label=global.querySelector('span:nth-child(2)');if(label&&label.textContent!=='Autres modules')label.textContent='Autres modules';
    }
  };
  nav.addEventListener('click',ev=>{if(ev.target.closest('[data-sec]')){closeNav();requestAnimationFrame(updateActive)}});
  const main=$('mainContent');if(main)new MutationObserver(()=>requestAnimationFrame(updateActive)).observe(main,{attributes:true,attributeFilter:['class'],subtree:true});
  new MutationObserver(updateActive).observe(nav,{childList:true,subtree:true});
  window.addEventListener('hashchange',updateActive);requestAnimationFrame(updateActive);

  // Les projets ne doivent plus occuper 240 px en permanence à côté du listing.
  // On déplace LE panneau historique et ses contrôles (sans les recréer) dans un popover.
  const projectPanel=$('chipSidebar'),tools=document.querySelector('#sec-prospects .prospect-toolbar');
  let projectButton=null;
  const closeProject=()=>{projectPanel?.classList.remove('v72-open');projectButton?.setAttribute('aria-expanded','false')};
  if(projectPanel&&tools){
    projectButton=document.createElement('button');projectButton.type='button';projectButton.id='v72ProjectFilter';projectButton.className='btn v72-project-filter';projectButton.setAttribute('aria-expanded','false');projectButton.setAttribute('aria-controls','chipSidebar');projectButton.innerHTML=icon('filter')+'<span id="v72ProjectLabel">Tous les projets</span>'+icon('chevron');
    tools.prepend(projectButton);tools.appendChild(projectPanel);
    const moreBtn=document.createElement('button');moreBtn.type='button';moreBtn.id='v72MoreFilters';moreBtn.className='btn v72-more-filters';moreBtn.setAttribute('aria-expanded','false');moreBtn.setAttribute('aria-controls','prospectRef prospectStatus prospectSort favoriteProspectFilter resetProspectFilters');moreBtn.innerHTML=icon('filter')+'<span>Filtres avancés</span>'+icon('chevron');
    tools.insertBefore(moreBtn,$('prospectRef'));
    moreBtn.addEventListener('click',()=>{const open=tools.classList.toggle('v72-filters-open');moreBtn.setAttribute('aria-expanded',String(open));moreBtn.querySelector('span').textContent=open?'Masquer les filtres':'Filtres avancés'});
    projectButton.addEventListener('click',()=>{const open=projectPanel.classList.toggle('v72-open');projectButton.setAttribute('aria-expanded',String(open));if(open)projectPanel.querySelector('#chipSearch')?.focus()});
    const label=$('v72ProjectLabel');
    const updateLabel=()=>{const active=projectPanel.querySelector('.chip-row.active');label.textContent=active?.querySelector('.name')?.textContent?.trim()||'Tous les projets';};
    projectPanel.querySelector('#projectChips')?.addEventListener('click',ev=>{if(ev.target.closest('.chip-row[data-project]')){setTimeout(updateLabel,0);closeProject()}});
    $('resetProspectFilters')?.addEventListener('click',()=>{setTimeout(updateLabel,0);closeProject()});
    new MutationObserver(updateLabel).observe($('projectChips'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    updateLabel();
  }
  document.addEventListener('click',ev=>{if(projectPanel?.classList.contains('v72-open')&&!projectPanel.contains(ev.target)&&!projectButton?.contains(ev.target))closeProject()});
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){closeNav();closeProject()}if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();quickSearch.click()}});
  document.body.classList.add('v72-ready');
})();
