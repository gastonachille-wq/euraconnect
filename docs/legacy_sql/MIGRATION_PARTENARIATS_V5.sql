-- EURASANTE CRM V5 - PLANIFICATION DES TACHES PARTENARIATS
-- Migration strictement ADDITIVE et idempotente.
-- Aucun DROP, DELETE, TRUNCATE ni remplacement de donnees existantes.
-- Elle complete uniquement la table V4.1 actions_pilotage_partenariat.

alter table if exists public.actions_pilotage_partenariat
  add column if not exists date_planification date,
  add column if not exists heure_planification time without time zone,
  add column if not exists duree_minutes integer,
  add column if not exists lieu text,
  add column if not exists notes_calendrier text;

-- Valeur par defaut uniquement pour les futures lignes lorsque la duree est omise.
alter table if exists public.actions_pilotage_partenariat
  alter column duree_minutes set default 60;

create index if not exists actions_pilotage_planification_idx
  on public.actions_pilotage_partenariat(date_planification);

-- Les politiques RLS et droits de la table existent deja depuis V4.1.
-- Ce rappel est idempotent et ne modifie aucune ligne.
grant select, insert, update, delete on table public.actions_pilotage_partenariat to authenticated;
