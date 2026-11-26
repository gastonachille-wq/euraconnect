BEGIN;
CREATE OR REPLACE FUNCTION public.crm_last_editor() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $$
BEGIN
  NEW.crm_last_editor_id := auth.uid();
  NEW.crm_last_editor_name := NULL;
  SELECT COALESCE(NULLIF(btrim(raw_user_meta_data->>'full_name'), ''), email)
    INTO NEW.crm_last_editor_name FROM auth.users WHERE id = auth.uid();
  NEW.crm_last_edited_at := clock_timestamp();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.crm_last_editor() FROM PUBLIC;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['prospects','projets','partenariats','engagements_partenariat','actions_pilotage_partenariat'] LOOP
    IF to_regclass('public.'||t) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS crm_last_editor_id uuid, ADD COLUMN IF NOT EXISTS crm_last_editor_name text, ADD COLUMN IF NOT EXISTS crm_last_edited_at timestamptz',t);
    EXECUTE format('DROP TRIGGER IF EXISTS crm_last_editor_trg ON public.%I',t);
    EXECUTE format('CREATE TRIGGER crm_last_editor_trg BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.crm_last_editor()',t);
  END LOOP;
END $$;
NOTIFY pgrst, 'reload schema';
COMMIT;
