-- Migration non destructive : conserve toutes les donnees existantes.
-- Ajoute seulement des colonnes pour memoriser la ligne Excel source complete.

alter table public.prospects
  add column if not exists donnees_source jsonb not null default '{}'::jsonb,
  add column if not exists source_onglet text,
  add column if not exists source_ligne integer;

alter table public.projets
  add column if not exists donnees_source jsonb not null default '{}'::jsonb,
  add column if not exists source_onglet text,
  add column if not exists source_ligne integer;

create index if not exists idx_prospects_source_onglet on public.prospects(source_onglet);
create index if not exists idx_projets_source_onglet on public.projets(source_onglet);
