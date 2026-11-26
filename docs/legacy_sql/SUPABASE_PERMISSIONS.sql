-- A exécuter uniquement si l'application affiche une erreur de permission
-- après une connexion utilisateur réussie.
-- Les politiques RLS restent la barrière de sécurité principale.

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.prospects to authenticated;
grant select, insert, update, delete on table public.projets to authenticated;
grant select, insert, update, delete on table public.sourcing to authenticated;
grant select, insert, update, delete on table public.historique to authenticated;
grant usage, select on all sequences in schema public to authenticated;
