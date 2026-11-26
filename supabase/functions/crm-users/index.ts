import { createClient } from 'npm:@supabase/supabase-js@2';
Deno.serve(async req => {
 const origin=req.headers.get('origin')||'';
 const allowed=(Deno.env.get('CRM_ALLOWED_ORIGIN')||'').split(',').map(x=>x.trim()).filter(Boolean);
 const cors=allowed.includes(origin)?origin:'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(cors?{'Access-Control-Allow-Origin':cors}:{})};
 const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:cors?204:403,headers:{...headers,'Access-Control-Allow-Methods':'POST,OPTIONS','Access-Control-Allow-Headers':'authorization,apikey,content-type'}});
 if(!cors||req.method!=='POST')return reply({error:'Origine ou methode non autorisee'},403);
 try {
  const url=Deno.env.get('SUPABASE_URL')||'',pub=Deno.env.get('SUPABASE_ANON_KEY')||'',secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
  if(!url||!pub||!secret)return reply({error:'Configuration serveur incomplete'},503);
  const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
  if(!token)return reply({error:'Authentification requise'},401);
  const userClient=createClient(url,pub,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:identity,error:authError}=await userClient.auth.getUser(token);
  if(authError||!identity.user)return reply({error:'Session invalide'},401);
  const svc=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:adminRow,error:adminError}=await svc.from('crm_user_administrators').select('user_id').eq('user_id',identity.user.id).maybeSingle();
  if(adminError)throw adminError;
  const admin=!!adminRow;
  const body=await req.json(),action=String(body?.action||'');
  const emailOk=(v:string)=>v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  if(action==='whoami')return reply({admin,email:identity.user.email});
  if(action==='request'){
   const email=String(body.email||'').trim().toLowerCase(),name=String(body.name||'').trim().slice(0,120),reason=String(body.justification||'').trim();
   if(!emailOk(email)||reason.length<10||reason.length>2000)return reply({error:'Adresse email ou justification invalide (10 caracteres minimum)'},400);
   const {error}=await svc.from('crm_account_requests').insert({requested_by:identity.user.id,requested_email:email,requested_name:name,justification:reason});
   if(error)return reply({error:error.code==='23505'?'Une demande est deja en attente pour cette adresse':error.message},400);
   return reply({ok:true,message:'Demande transmise. Aucun compte cree avant validation.'});
  }
  if(action==='my_requests'){
   const {data,error}=await svc.from('crm_account_requests').select('id,requested_email,requested_name,justification,status,created_at,decided_at,decision_note').eq('requested_by',identity.user.id).order('created_at',{ascending:false}).limit(100);
   if(error)throw error;return reply({requests:data||[]});
  }
  if(!admin)return reply({error:'Acces administrateur requis'},403);
  if(action==='requests'){
   const {data,error}=await svc.from('crm_account_requests').select('*').order('created_at',{ascending:false}).limit(500);
   if(error)throw error;return reply({requests:data||[]});
  }
  if(action==='list'){
   const users=[];for(let page=1;page<=50;page++){
    const {data,error}=await svc.auth.admin.listUsers({page,perPage:200});if(error)throw error;
    users.push(...data.users.map(u=>({id:u.id,email:u.email||'',created_at:u.created_at,email_confirmed_at:u.email_confirmed_at||null,banned_until:u.banned_until||null})));
    if(data.users.length<200)break;
   }
   return reply({users,me:identity.user.id});
  }
  if(action==='approve'||action==='reject'){
   const id=String(body.id||'');if(!/^[0-9a-f-]{36}$/i.test(id))return reply({error:'Identifiant invalide'},400);
   const {data:reqRow,error:readError}=await svc.from('crm_account_requests').select('*').eq('id',id).maybeSingle();
   if(readError)throw readError;if(!reqRow||reqRow.status!=='pending')return reply({error:'Demande absente ou deja traitee'},409);
   if(action==='approve'){
    const {error:inviteError}=await svc.auth.admin.inviteUserByEmail(reqRow.requested_email,{data:{full_name:reqRow.requested_name||''}});
    if(inviteError)return reply({error:'Invitation non envoyee : '+inviteError.message},400);
   }
   const {data:changed,error:writeError}=await svc.from('crm_account_requests').update({status:action==='approve'?'approved':'rejected',decided_by:identity.user.id,decided_at:new Date().toISOString(),decision_note:String(body.note||'').slice(0,500)}).eq('id',id).eq('status','pending').select('id');
   if(writeError)throw writeError;
   if(!changed?.length)return reply({error:'Demande deja traitee; verifier si une invitation a ete envoyee'},409);
   return reply({ok:true});
  }
  if(action==='suspend'||action==='activate'||action==='delete'){
   const id=String(body.id||'');if(!/^[0-9a-f-]{36}$/i.test(id))return reply({error:'Identifiant invalide'},400);
   if(id===identity.user.id)return reply({error:'Modification de son propre compte interdite'},403);
   const {data:protectedRow,error:protectedError}=await svc.from('crm_user_administrators').select('user_id').eq('user_id',id).maybeSingle();
   if(protectedError)throw protectedError;if(protectedRow)return reply({error:'Administrateur protege'},403);
   const {data:target,error:targetError}=await svc.auth.admin.getUserById(id);if(targetError||!target.user)return reply({error:'Compte introuvable'},404);
   if(action==='delete'){
    if(String(body.confirm_email||'')!==target.user.email)return reply({error:'Confirmation email incorrecte'},400);
    const {error}=await svc.auth.admin.deleteUser(id,true);if(error)throw error;
   }else{
    const {error}=await svc.auth.admin.updateUserById(id,{ban_duration:action==='suspend'?'876000h':'none'});if(error)throw error;
   }
   return reply({ok:true});
  }
  return reply({error:'Action inconnue'},400);
 }catch(e){return reply({error:e instanceof Error?e.message:String(e)},500)}
});
