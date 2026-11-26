-- EURASANTE CRM V4 - MODULE DE SUIVI DES PARTENARIATS
-- Migration strictement ADDITIVE : aucune table ni donnée existante n'est supprimée ou remplacée.
create extension if not exists pgcrypto;

create table if not exists public.referentiel_services_partenariats (
  code text primary key,
  nom text not null,
  description text,
  ordre integer not null default 100,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partenariats (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  partenaire text not null,
  raison_sociale text,
  type_partenariat text,
  statut_convention text not null default 'active',
  signature_statut text,
  date_signature date,
  date_debut date,
  date_fin date,
  duree_texte text,
  renouvellement_texte text,
  preavis_texte text,
  objet text,
  expertise text,
  exclusif boolean,
  perimetre_exclusivite text,
  dispositifs jsonb not null default '[]'::jsonb,
  programmes jsonb not null default '[]'::jsonb,
  representant text,
  referent_interne text,
  secteur text,
  source_referent text,
  montants jsonb not null default '[]'::jsonb,
  facturation_texte text,
  paiement_texte text,
  resume_operationnel text,
  droits_partenaire jsonb not null default '[]'::jsonb,
  obligations_partenaire jsonb not null default '[]'::jsonb,
  points_vigilance jsonb not null default '[]'::jsonb,
  source_fichiers jsonb not null default '[]'::jsonb,
  source_reference text,
  clauses_source jsonb not null default '{}'::jsonb,
  niveau_confiance text,
  notes_internes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partenariats_date_fin_idx on public.partenariats(date_fin);
create index if not exists partenariats_statut_idx on public.partenariats(statut_convention);
create index if not exists partenariats_partenaire_idx on public.partenariats(lower(partenaire));

create table if not exists public.engagements_partenariat (
  id uuid primary key default gen_random_uuid(),
  partenariat_id uuid not null references public.partenariats(id) on delete cascade,
  source_key text not null unique,
  partie text not null default 'eurasante' check (partie in ('eurasante','partenaire','mutuel')),
  service_code text references public.referentiel_services_partenariats(code) on delete set null,
  categorie text,
  titre text not null,
  description text,
  quantite_cible numeric,
  unite text,
  frequence text,
  echeance date,
  obligatoire boolean not null default true,
  priorite text not null default 'normale',
  statut text not null default 'a_faire' check (statut in ('a_faire','en_cours','realise','non_applicable','alerte')),
  progression integer not null default 0 check (progression >= 0 and progression <= 100),
  responsable text,
  preuve text,
  commentaire_suivi text,
  source_reference text,
  classification text not null default 'clause' check (classification in ('clause','pilotage_interne','mapping_interne')),
  dispositifs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists engagements_partenariat_part_idx on public.engagements_partenariat(partenariat_id);
create index if not exists engagements_partenariat_service_idx on public.engagements_partenariat(service_code);
create index if not exists engagements_partenariat_statut_idx on public.engagements_partenariat(statut);
create index if not exists engagements_partenariat_echeance_idx on public.engagements_partenariat(echeance);

create table if not exists public.realisations_engagement_partenariat (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references public.engagements_partenariat(id) on delete cascade,
  date_prevue date,
  date_realisation date,
  quantite numeric,
  statut text not null default 'planifie' check (statut in ('planifie','realise','annule','reporte')),
  commentaire text,
  preuve text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists realisations_engagement_idx on public.realisations_engagement_partenariat(engagement_id);

insert into public.referentiel_services_partenariats(code,nom,description,ordre) values
 ('PARTENARIATS','Partenariats','Pilotage de la relation, exclusivités, revues, renouvellements et coordination interne.',10),
 ('INCUBATION','Incubation / Startup Managers','Mises en relation, rendez-vous one-to-one, permanences, comités d’engagement et accompagnement des projets.',20),
 ('EVENEMENTIEL','Événementiel / animation','Invitations, POP, ateliers, workshops, séminaires, networking et interventions.',30),
 ('COMMUNICATION','Communication','Logo, site web, réseaux sociaux, books partenaires, supports et visibilité.',40),
 ('FINANCE','Finance / facturation','Facturation, échéanciers, suivi des règlements, commissions et valorisation des apports en nature.',50),
 ('JURIDIQUE','Juridique / conformité','Échéances contractuelles, préavis, avenants, clauses particulières et régularisation documentaire.',60),
 ('EURALIMENTAIRE','Euralimentaire','Engagements opérationnels propres à Euralimentaire et aux programmes Food.',70),
 ('ILAB','i-Lab Academy','Engagements spécifiques au dispositif i-Lab Academy.',80),
 ('PARC','Parc Eurasanté / résidents','Référencement et offres destinées aux résidents du Parc Eurasanté.',90)
on conflict (code) do nothing;

alter table public.referentiel_services_partenariats enable row level security;
alter table public.partenariats enable row level security;
alter table public.engagements_partenariat enable row level security;
alter table public.realisations_engagement_partenariat enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='referentiel_services_partenariats' and policyname='authenticated_all_ref_services_partenariats') then
    create policy authenticated_all_ref_services_partenariats on public.referentiel_services_partenariats for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='partenariats' and policyname='authenticated_all_partenariats') then
    create policy authenticated_all_partenariats on public.partenariats for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='engagements_partenariat' and policyname='authenticated_all_engagements_partenariat') then
    create policy authenticated_all_engagements_partenariat on public.engagements_partenariat for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='realisations_engagement_partenariat' and policyname='authenticated_all_realisations_engagement_partenariat') then
    create policy authenticated_all_realisations_engagement_partenariat on public.realisations_engagement_partenariat for all to authenticated using (true) with check (true);
  end if;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.referentiel_services_partenariats to authenticated;
grant select, insert, update, delete on table public.partenariats to authenticated;
grant select, insert, update, delete on table public.engagements_partenariat to authenticated;
grant select, insert, update, delete on table public.realisations_engagement_partenariat to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Maintien automatique des dates de modification sur les nouvelles tables V4.
create or replace function public.eurasante_partnership_v4_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='trg_ref_services_partenariats_updated_at' and tgrelid='public.referentiel_services_partenariats'::regclass and not tgisinternal) then
    create trigger trg_ref_services_partenariats_updated_at before update on public.referentiel_services_partenariats for each row execute function public.eurasante_partnership_v4_set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='trg_partenariats_updated_at' and tgrelid='public.partenariats'::regclass and not tgisinternal) then
    create trigger trg_partenariats_updated_at before update on public.partenariats for each row execute function public.eurasante_partnership_v4_set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='trg_engagements_partenariat_updated_at' and tgrelid='public.engagements_partenariat'::regclass and not tgisinternal) then
    create trigger trg_engagements_partenariat_updated_at before update on public.engagements_partenariat for each row execute function public.eurasante_partnership_v4_set_updated_at();
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='trg_realisations_engagement_updated_at' and tgrelid='public.realisations_engagement_partenariat'::regclass and not tgisinternal) then
    create trigger trg_realisations_engagement_updated_at before update on public.realisations_engagement_partenariat for each row execute function public.eurasante_partnership_v4_set_updated_at();
  end if;
end $$;

-- V4.1 : couche opérationnelle « actions à réaliser ».
-- Ce bloc est idempotent pour les nouvelles installations. Pour une base V4 déjà installée,
-- il est également possible d'exécuter uniquement MIGRATION_PARTENARIATS_V41_ACTIONS.sql.
create table if not exists public.actions_pilotage_partenariat (
  id uuid primary key default gen_random_uuid(),
  partenariat_id uuid not null references public.partenariats(id) on delete cascade,
  engagement_id uuid references public.engagements_partenariat(id) on delete set null,
  source_key text not null unique,
  service_code text references public.referentiel_services_partenariats(code) on delete set null,
  type_action text not null default 'suivi',
  titre text not null,
  description text,
  echeance date,
  frequence text,
  priorite text not null default 'normale',
  statut text not null default 'a_faire' check (statut in ('a_faire','en_cours','realise','bloque','non_applicable')),
  progression integer not null default 0 check (progression >= 0 and progression <= 100),
  responsable text,
  preuve_attendue text,
  preuve text,
  commentaire_suivi text,
  origine text not null default 'pilotage_derive',
  ordre integer not null default 10,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists actions_pilotage_part_idx on public.actions_pilotage_partenariat(partenariat_id);
create index if not exists actions_pilotage_eng_idx on public.actions_pilotage_partenariat(engagement_id);
create index if not exists actions_pilotage_service_idx on public.actions_pilotage_partenariat(service_code);
create index if not exists actions_pilotage_statut_idx on public.actions_pilotage_partenariat(statut);
create index if not exists actions_pilotage_echeance_idx on public.actions_pilotage_partenariat(echeance);
alter table public.actions_pilotage_partenariat enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='actions_pilotage_partenariat' and policyname='authenticated_all_actions_pilotage_partenariat') then
    create policy authenticated_all_actions_pilotage_partenariat on public.actions_pilotage_partenariat for all to authenticated using (true) with check (true);
  end if;
end $$;
grant select, insert, update, delete on table public.actions_pilotage_partenariat to authenticated;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname='trg_actions_pilotage_updated_at' and tgrelid='public.actions_pilotage_partenariat'::regclass and not tgisinternal) then
    create trigger trg_actions_pilotage_updated_at before update on public.actions_pilotage_partenariat for each row execute function public.eurasante_partnership_v4_set_updated_at();
  end if;
end $$;
