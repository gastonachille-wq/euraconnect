-- V6 / migration additive, sans destruction de donnees.
-- Executer apres sauvegarde et diagnostic, de preference sur copie Supabase.
BEGIN;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['prospects','projets','partenariats','organisations'] LOOP
    IF to_regclass('public.'||t) IS NULL THEN
      RAISE EXCEPTION 'Table obligatoire absente : %',t;
    END IF;
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS cluster text',t);
    IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid=to_regclass('public.'||t) AND conname=t||'_v6_cluster_allowed') THEN
      EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (cluster IS NULL OR cluster IN (''eurasante'',''euralimentaire'',''vivalley'',''eurasenior'')) NOT VALID',t,t||'_v6_cluster_allowed');
    END IF;
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I(cluster)',t||'_v6_cluster_idx',t);
  END LOOP;
END $$;
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS prochaine_action text;
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS prochaine_action_date date;
CREATE INDEX IF NOT EXISTS prospects_v6_prochaine_action_idx ON public.prospects(prochaine_action_date);
COMMIT;
-- IMPORTANT : les lignes existantes conservent cluster = NULL. Pas de reclassement invente.
-- Pour rendre les nouvelles colonnes disponibles a PostgREST en cas de retard :
-- NOTIFY pgrst,'reload schema';
