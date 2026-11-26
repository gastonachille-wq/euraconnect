-- EURASANTE CRM - EXTENSION RELATIONS / RDV
-- Migration ADDITIVE : ne supprime et ne modifie aucune table/donnee existante.
create extension if not exists pgcrypto;

create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  domaine text,
  prospect_id uuid references public.prospects(id) on delete set null,
  statut_relation text not null default 'a_qualifier',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists organisations_domaine_unique on public.organisations(lower(domaine)) where domaine is not null and domaine <> '';

create table if not exists public.contacts_relation (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations(id) on delete cascade,
  email text not null,
  nom text,
  fonction text,
  created_at timestamptz not null default now()
);
create unique index if not exists contacts_relation_email_unique on public.contacts_relation(lower(email));

create table if not exists public.rendez_vous (
  id uuid primary key default gen_random_uuid(),
  uid_calendrier text not null,
  date_rdv date not null,
  objet text,
  lieu text,
  organisateur text,
  description text,
  organisation_id uuid references public.organisations(id) on delete set null,
  organisation_source text,
  statut text not null default 'a_qualifier' check (statut in ('realise','planifie','annule','a_qualifier')),
  source text not null default 'calendrier_historique',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists rendez_vous_uid_unique on public.rendez_vous(uid_calendrier);
create index if not exists rendez_vous_date_idx on public.rendez_vous(date_rdv desc);
create index if not exists rendez_vous_organisation_idx on public.rendez_vous(organisation_id);

create table if not exists public.rdv_contacts (
  rdv_id uuid references public.rendez_vous(id) on delete cascade,
  contact_id uuid references public.contacts_relation(id) on delete cascade,
  primary key (rdv_id, contact_id)
);

-- RLS : meme logique que le CRM, acces reserve aux utilisateurs Supabase authentifies.
alter table public.organisations enable row level security;
alter table public.contacts_relation enable row level security;
alter table public.rendez_vous enable row level security;
alter table public.rdv_contacts enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='organisations' and policyname='authenticated_all_organisations') then create policy authenticated_all_organisations on public.organisations for all to authenticated using (true) with check (true); end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='contacts_relation' and policyname='authenticated_all_contacts_relation') then create policy authenticated_all_contacts_relation on public.contacts_relation for all to authenticated using (true) with check (true); end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rendez_vous' and policyname='authenticated_all_rendez_vous') then create policy authenticated_all_rendez_vous on public.rendez_vous for all to authenticated using (true) with check (true); end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rdv_contacts' and policyname='authenticated_all_rdv_contacts') then create policy authenticated_all_rdv_contacts on public.rdv_contacts for all to authenticated using (true) with check (true); end if;
end $$;
