-- Eurasanté CRM V2.10 — rattachements multiprojets
-- Migration NON DESTRUCTIVE. Conserve projet_cible pour compatibilité historique / export.

create table if not exists public.prospect_projets (
    id uuid primary key default gen_random_uuid(),
    prospect_id uuid not null references public.prospects(id) on delete cascade,
    projet_id uuid not null references public.projets(id) on delete cascade,
    created_at timestamptz not null default now(),
    unique (prospect_id, projet_id)
);

create index if not exists idx_prospect_projets_prospect on public.prospect_projets(prospect_id);
create index if not exists idx_prospect_projets_projet on public.prospect_projets(projet_id);

alter table public.prospect_projets enable row level security;

drop policy if exists "prospect_projets_authenticated_all" on public.prospect_projets;
create policy "prospect_projets_authenticated_all"
on public.prospect_projets
for all
to authenticated
using (true)
with check (true);

-- Reprise des rattachements historiques contenus dans prospects.projet_cible.
insert into public.prospect_projets (prospect_id, projet_id)
select p.id, j.id
from public.prospects p
join public.projets j
  on lower(trim(j.nom_projet)) = lower(trim(p.projet_cible))
where coalesce(trim(p.projet_cible),'') <> ''
on conflict (prospect_id, projet_id) do nothing;
