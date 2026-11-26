/* Prise en charge du déplacement tactile et stylet sur une poignée dédiée.
   Le clic ordinaire sur les cartes V5 reste inchangé. */
(() => {
 'use strict';
 const label={eurasante:'Eurasanté',euralimentaire:'Euralimentaire',vivalley:'Vivalley',eurasenior:'Eurasenior'};
 function datasetFor(card){const id=card.dataset.id||card.dataset.partActionId||'';
  if(card.matches('.part-task-card,[data-part-action-id]'))return (DATA.partnerships?.actions||[]).find(x=>String(x.id)===String(id));
  if(card.matches('.part-card'))return (DATA.partnerships?.partenariats||[]).find(x=>String(x.id)===String(id));
  if(card.matches('.project-card'))return DATA.projects.find(x=>String(x.id)===String(id));
  return DATA.prospects.find(x=>String(x.id)===String(id));
 }
 function decorate(root=document){root.querySelectorAll('.prospect-card[data-id],.pcard[data-id],.project-card[data-id],.part-card[data-id]').forEach(card=>{
  if(card.querySelector('.v6-cluster-badge'))return;
  const row=datasetFor(card),text=row?.cluster&&label[row.cluster];if(!text)return;
  const tag=document.createElement('span');tag.className='v6-cluster-badge v6-cluster-'+row.cluster;tag.textContent=text;
  const header=card.querySelector('.prospect-card-head,.part-card-top,h3,h4')||card;header.appendChild(tag)
 });
 root.querySelectorAll('.pcard[data-id],.part-task-card[data-part-action-id]').forEach(card=>{
  if(card.querySelector('.v6-touch-handle'))return;
  const handle=document.createElement('button');handle.type='button';handle.className='v6-touch-handle';handle.textContent='↔';handle.setAttribute('aria-label','Glisser pour déplacer la carte vers une autre colonne');handle.title='Maintenir et déplacer sur téléphone ou stylet';card.appendChild(handle);
  let dragging=false,initial=null,ghost=null,activeLane=null;
  const laneSel=card.matches('.pcard')?'.lane[data-status]':'.part-task-lane[data-part-task-status]';
  handle.addEventListener('pointerdown',e=>{
   if(e.button!==0||e.isPrimary===false)return;e.preventDefault();e.stopPropagation();initial={x:e.clientX,y:e.clientY};dragging=true;
   handle.setPointerCapture(e.pointerId);card.classList.add('v6-moving');
   ghost=document.createElement('div');ghost.className='v6-touch-ghost';ghost.textContent=card.querySelector('h4,h3,b')?.textContent||'Déplacer';document.body.appendChild(ghost);
   ghost.style.left=`${e.clientX+10}px`;ghost.style.top=`${e.clientY+10}px`;
  });
  handle.addEventListener('pointermove',e=>{
   if(!dragging)return;e.preventDefault();e.stopPropagation();if(ghost){ghost.style.left=`${e.clientX+10}px`;ghost.style.top=`${e.clientY+10}px`}
   activeLane?.classList.remove('v6-drop-active');activeLane=document.elementFromPoint(e.clientX,e.clientY)?.closest(laneSel)||null;
   activeLane?.classList.add('v6-drop-active');
   const scroller=card.closest('.kanban,.part-task-kanban');if(scroller){const box=scroller.getBoundingClientRect();if(e.clientX>box.right-40)scroller.scrollLeft+=20;else if(e.clientX<box.left+40)scroller.scrollLeft-=20}
  });
  async function release(e){if(!dragging)return;dragging=false;card.classList.remove('v6-moving');ghost?.remove();ghost=null;activeLane?.classList.remove('v6-drop-active');const lane=activeLane;activeLane=null;if(!lane)return;
   const id=card.dataset.id||card.dataset.partActionId;
   const next=lane.dataset.status||lane.dataset.partTaskStatus;
   try{
    if(card.matches('.pcard'))await movePipelineStatus(id,next);
    else await updatePartAction(id,{statut:next,progression:['realise','non_applicable'].includes(next)?100:undefined});
   }catch(err){toast('Déplacement non enregistré : '+err.message)}
  }
  handle.addEventListener('pointerup',release);handle.addEventListener('pointercancel',()=>{dragging=false;ghost?.remove();card.classList.remove('v6-moving');activeLane?.classList.remove('v6-drop-active');activeLane=null});
 });
 }
 let pending=false;const obs=new MutationObserver(muts=>{
  if(pending||!muts.some(m=>[...m.addedNodes].some(n=>n.nodeType===1)))return;
  pending=true;requestAnimationFrame(()=>{pending=false;decorate()})
 });
 obs.observe(document.body,{childList:true,subtree:true});decorate();
})();
