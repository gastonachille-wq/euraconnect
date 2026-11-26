-- EURASANTÉ CRM V6.1 : remplacement Excel transactionnel des seuls prospects ou projets.
-- NE PAS EXECUTER SANS AUDIT DES CLES ETRANGERES ET SAUVEGARDE SUPABASE.
-- Aucun administrateur n'est créé par défaut.
-- Exécuter manuellement, puis affecter explicitement le UUID auth d'un administrateur.
-- Ne touche ni aux partenariats, ni aux engagements, ni aux RDV.

create table if not exists public.crm_excel_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.crm_excel_admins enable row level security;
revoke all on public.crm_excel_admins from public, anon, authenticated;
grant select on public.crm_excel_admins to authenticated;
drop policy if exists crm_excel_admins_self on public.crm_excel_admins;
create policy crm_excel_admins_self on public.crm_excel_admins for select to authenticated
  using (user_id=(select auth.uid()));

create table if not exists public.crm_excel_reset_snapshots (
 id bigint generated always as identity primary key,
 at timestamptz not null default now(),
 user_id uuid not null references auth.users(id),
 scope text not null check(scope in ('prospects','projets')),
 before_rows jsonb not null,
 new_rows jsonb not null
);
alter table public.crm_excel_reset_snapshots enable row level security;
revoke all on public.crm_excel_reset_snapshots from public, anon, authenticated;
grant select on public.crm_excel_reset_snapshots to authenticated;
drop policy if exists crm_excel_snapshots_admin on public.crm_excel_reset_snapshots;
create policy crm_excel_snapshots_admin on public.crm_excel_reset_snapshots for select to authenticated
  using (exists(select 1 from public.crm_excel_admins a where a.user_id=(select auth.uid())));

create or replace function public.crm_excel_reset(p_scope text,p_rows jsonb,p_expected integer)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  item jsonb;
  name_key text;
  current_count integer;
  inserted_count integer:=0;
  updated_count integer:=0;
  removed_count integer:=0;
  snapshot_id bigint;
  n integer;
begin
 if auth.uid() is null or not exists(select 1 from public.crm_excel_admins where user_id=auth.uid()) then
   raise exception 'Réinitialisation refusée : compte non autorisé par crm_excel_admins';
 end if;
 if p_scope not in ('prospects','projets') then raise exception 'Périmètre interdit'; end if;
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Lignes XLSX invalides'; end if;
 n:=jsonb_array_length(p_rows);
 if n<1 or n>5000 then raise exception 'Entre 1 et 5000 lignes sont requises'; end if;
 if p_expected is null or p_expected<0 then raise exception 'Comptage préalable absent'; end if;
 -- Sérialiser deux réinitialisations concurrentes dans le même projet.
 perform pg_advisory_xact_lock(hashtext('eurasante-crm-excel-reset'));
 if p_scope='prospects' then
   lock table public.prospects in share row exclusive mode;
   select count(*) into current_count from public.prospects;
 else
   lock table public.projets in share row exclusive mode;
   select count(*) into current_count from public.projets;
 end if;
 if current_count<>p_expected then raise exception 'Données modifiées depuis la prévisualisation : % fiches actuellement, % prévues',current_count,p_expected; end if;

 -- Ne pas accepter de noms vides, de doublons ou de mauvais types avant toute écriture.
 if exists(select 1 from jsonb_array_elements(p_rows) r where jsonb_typeof(r.value)<>'object') then
   raise exception 'Une ligne JSON n''est pas un objet';
 end if;
 if p_scope='prospects' then
   if exists(select 1 from jsonb_array_elements(p_rows) r where nullif(btrim(r.value->>'nom_sponsor'),'') is null) then raise exception 'Nom prospect obligatoire'; end if;
   if exists(select 1 from public.prospects group by lower(btrim(nom_sponsor)) having count(*)>1) then raise exception 'Doublons existants de prospects : vérification manuelle requise'; end if;
   if exists(select 1 from jsonb_array_elements(p_rows) r group by lower(btrim(r.value->>'nom_sponsor')) having count(*)>1) then raise exception 'Doublons de prospects dans le classeur'; end if;
   -- Une fiche liée à un projet ne peut disparaître silencieusement.
   if to_regclass('public.prospect_projets') is not null then
     if exists(select 1 from public.prospect_projets l join public.prospects p on p.id=l.prospect_id
       where not exists(select 1 from jsonb_array_elements(p_rows) r where lower(btrim(r.value->>'nom_sponsor'))=lower(btrim(p.nom_sponsor)))) then
       raise exception 'Certains prospects absents du classeur sont liés à des projets. Réinitialisation annulée pour préserver ces liens';
     end if;
   end if;
   insert into public.crm_excel_reset_snapshots(user_id,scope,before_rows,new_rows)
   select auth.uid(),p_scope,coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb),p_rows from public.prospects p returning id into snapshot_id;
   for item in select value from jsonb_array_elements(p_rows) loop
     name_key:=btrim(item->>'nom_sponsor');
     update public.prospects set
        statut=coalesce(nullif(item->>'statut',''),'1. Prise de contact'),
        referent=nullif(item->>'referent',''),
        montant=nullif(item->>'montant','')::numeric,
        commentaire=nullif(item->>'commentaire',''),
        date_maj=coalesce(nullif(item->>'date_maj','')::date,current_date),
        odj=nullif(item->>'odj',''),
        projet_cible=nullif(item->>'projet_cible','')
     where lower(btrim(nom_sponsor))=lower(name_key);
     if found then updated_count:=updated_count+1;
     else
       insert into public.prospects(nom_sponsor,statut,referent,montant,commentaire,date_maj,odj,projet_cible)
       values(name_key,coalesce(nullif(item->>'statut',''),'1. Prise de contact'),nullif(item->>'referent',''),nullif(item->>'montant','')::numeric,
             nullif(item->>'commentaire',''),coalesce(nullif(item->>'date_maj','')::date,current_date),nullif(item->>'odj',''),nullif(item->>'projet_cible',''));
       inserted_count:=inserted_count+1;
     end if;
   end loop;
   delete from public.prospects p where not exists(select 1 from jsonb_array_elements(p_rows) r
     where lower(btrim(r.value->>'nom_sponsor'))=lower(btrim(p.nom_sponsor)));
   get diagnostics removed_count=row_count;
 else
   if exists(select 1 from jsonb_array_elements(p_rows) r where nullif(btrim(r.value->>'nom_projet'),'') is null) then raise exception 'Nom projet obligatoire'; end if;
   if exists(select 1 from public.projets group by lower(btrim(nom_projet)) having count(*)>1) then raise exception 'Doublons existants de projets : vérification manuelle requise'; end if;
   if exists(select 1 from jsonb_array_elements(p_rows) r group by lower(btrim(r.value->>'nom_projet')) having count(*)>1) then raise exception 'Doublons de projets dans le classeur'; end if;
   if to_regclass('public.prospect_projets') is not null then
     if exists(select 1 from public.prospect_projets l join public.projets p on p.id=l.projet_id
       where not exists(select 1 from jsonb_array_elements(p_rows) r where lower(btrim(r.value->>'nom_projet'))=lower(btrim(p.nom_projet)))) then
       raise exception 'Certains projets absents du classeur ont des prospects rattachés. Réinitialisation annulée pour préserver ces liens';
     end if;
   end if;
   insert into public.crm_excel_reset_snapshots(user_id,scope,before_rows,new_rows)
   select auth.uid(),p_scope,coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb),p_rows from public.projets p returning id into snapshot_id;
   for item in select value from jsonb_array_elements(p_rows) loop
     name_key:=btrim(item->>'nom_projet');
     update public.projets set
       actif=coalesce(nullif(item->>'actif','')::boolean,true),
       priorite=nullif(item->>'priorite',''),referent=nullif(item->>'referent',''),
       montant_cible=nullif(item->>'montant_cible','')::numeric,
       date_projet=nullif(item->>'date_projet','')::date,
       odj=nullif(item->>'odj',''),commentaires=nullif(item->>'commentaires','')
     where lower(btrim(nom_projet))=lower(name_key);
     if found then updated_count:=updated_count+1;
     else
       insert into public.projets(nom_projet,actif,priorite,referent,montant_cible,date_projet,odj,commentaires)
       values(name_key,coalesce(nullif(item->>'actif','')::boolean,true),nullif(item->>'priorite',''),nullif(item->>'referent',''),
       nullif(item->>'montant_cible','')::numeric,nullif(item->>'date_projet','')::date,nullif(item->>'odj',''),nullif(item->>'commentaires',''));
       inserted_count:=inserted_count+1;
     end if;
   end loop;
   delete from public.projets p where not exists(select 1 from jsonb_array_elements(p_rows) r
      where lower(btrim(r.value->>'nom_projet'))=lower(btrim(p.nom_projet)));
   get diagnostics removed_count=row_count;
 end if;
 return jsonb_build_object('scope',p_scope,'imported',n,'updated',updated_count,'inserted',inserted_count,'removed',removed_count,'snapshot_id',snapshot_id);
end $$;
revoke all on function public.crm_excel_reset(text,jsonb,integer) from public,anon;
grant execute on function public.crm_excel_reset(text,jsonb,integer) to authenticated;

-- MANUELLEMENT : après vérification des droits et UUID exacts (NE PAS importer en masse les comptes).
-- insert into public.crm_excel_admins(user_id)
-- select id from auth.users where email = 'adresse-admin@votre-domaine.fr';
