-- EURASANTE CRM V4.1 - ACTIONS DE PILOTAGE DES PARTENARIATS
-- Migration additive et non destructive.
-- Elle ne supprime ni ne remplace aucune donnée existante.

create extension if not exists pgcrypto;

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
  if not exists (
    select 1 from pg_policies
    where schemaname='public'
      and tablename='actions_pilotage_partenariat'
      and policyname='authenticated_all_actions_pilotage_partenariat'
  ) then
    create policy authenticated_all_actions_pilotage_partenariat
      on public.actions_pilotage_partenariat
      for all to authenticated
      using (true) with check (true);
  end if;
end $$;

grant select, insert, update, delete on table public.actions_pilotage_partenariat to authenticated;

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
  if not exists (
    select 1 from pg_trigger
    where tgname='trg_actions_pilotage_updated_at'
      and tgrelid='public.actions_pilotage_partenariat'::regclass
      and not tgisinternal
  ) then
    create trigger trg_actions_pilotage_updated_at
    before update on public.actions_pilotage_partenariat
    for each row execute function public.eurasante_partnership_v4_set_updated_at();
  end if;
end $$;
