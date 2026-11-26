import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const block=src.slice(src.indexOf('let favoriteOnly=false;'),src.indexOf('const $=id=>'));
const storage=new Map([['eurasante_crm_prospect_favorites_v1','["old"]']]);
const shared=new Set();let actor='member1',fail=false,delay=null;let writes=0;
const env={CFG:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  api:async(path,opt)=>{if(fail)throw Error('offline');if(path.endsWith('/list')){const response={shared:actor.startsWith('member'),ids:[...shared]};if(delay)await delay;return response;}const {id,on}=JSON.parse(opt.body);writes++;if(!actor.startsWith('member'))throw Error('denied');on?shared.add(id):shared.delete(id);return {ok:true,id,on};},
  renderProspects:()=>{},renderPipeline:()=>{},toast:()=>{},esc:x=>String(x),$:()=>null};
const ctx=vm.createContext(env);vm.runInContext(block,ctx);const run=s=>vm.runInContext(s,ctx);
await run('refreshFavorites()');assert.equal(run('isFavorite("old")'),false,'no silent import');
await run('toggleFavorite("p1")');assert.equal(run('isFavorite("p1")'),true);assert.equal(shared.has('p1'),true);
actor='member2';run('resetFavorites()');await run('refreshFavorites()');assert.equal(run('isFavorite("p1")'),true);
await run('toggleFavorite("p1")');assert.equal(shared.has('p1'),false);
actor='other';run('resetFavorites()');await run('refreshFavorites()');assert.equal(run('isFavorite("old")'),true);await run('toggleFavorite("local")');assert.equal(shared.has('local'),false);assert.equal(writes,2);
actor='member1';run('resetFavorites()');await run('refreshFavorites()');assert.equal(run('isFavorite("local")'),false);
let resolve;delay=new Promise(r=>resolve=r);const pending=run('refreshFavorites()');await run('toggleFavorite("p2")');resolve();await pending;delay=null;assert.equal(run('isFavorite("p2")'),true,'stale read cannot erase write');
fail=true;await run('refreshFavorites()');assert.equal(run('favoriteState.ready'),false);assert.equal(run('isFavorite("p2")'),true);await run('toggleFavorite("p2")');assert.equal(shared.has('p2'),true);fail=false;await run('refreshFavorites()');assert.equal(run('favoriteState.ready'),true);
run('resetFavorites()');assert.equal(run('isFavorite("p2")'),false);
console.log('OK: 2 comptes simulés, retrait, isolation locale, lecture périmée, panne et déconnexion.');
