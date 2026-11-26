-- EURASANTE CRM - Activation / désactivation des projets
-- Migration non destructive : toutes les données existantes sont conservées.

alter table public.projets
  add column if not exists actif boolean not null default true;

update public.projets
set actif = true
where actif is null;

create index if not exists idx_projets_actif on public.projets (actif);
