BEGIN;

-- Resolve the two existing Auth accounts to immutable user IDs. Fail closed if absent.
CREATE TABLE IF NOT EXISTS public.crm_shared_favorite_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.crm_shared_favorite_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_shared_favorite_members FROM PUBLIC, anon, authenticated;
DO $$
DECLARE matched integer;
BEGIN
  SELECT count(*) INTO matched FROM auth.users
    WHERE lower(email) IN ('luchart@gmail.com','luchart@outlook.fr');
  IF matched <> 2 OR (SELECT count(DISTINCT lower(email)) FROM auth.users
    WHERE lower(email) IN ('luchart@gmail.com','luchart@outlook.fr')) <> 2 THEN
    RAISE EXCEPTION 'Les deux comptes Auth doivent exister avant cette migration.';
  END IF;
  DELETE FROM public.crm_shared_favorite_members;
  INSERT INTO public.crm_shared_favorite_members(user_id)
    SELECT id FROM auth.users WHERE lower(email) IN ('luchart@gmail.com','luchart@outlook.fr');
END $$;

CREATE OR REPLACE FUNCTION public.crm_shared_favorite_member()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$ SELECT EXISTS (SELECT 1 FROM public.crm_shared_favorite_members m WHERE m.user_id = auth.uid()) $$;
REVOKE ALL ON FUNCTION public.crm_shared_favorite_member() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_shared_favorite_member() TO authenticated;

-- Use the actual primary-key type in this installation (UUID, integer, etc.).
DO $$
DECLARE id_type text;
BEGIN
  SELECT pg_catalog.format_type(a.atttypid,a.atttypmod) INTO id_type
  FROM pg_catalog.pg_attribute a WHERE a.attrelid = 'public.prospects'::regclass
    AND a.attname = 'id' AND NOT a.attisdropped;
  IF id_type IS NULL THEN RAISE EXCEPTION 'public.prospects.id introuvable'; END IF;
  EXECUTE format('CREATE TABLE IF NOT EXISTS public.crm_shared_prospect_favorites (
    prospect_id %s PRIMARY KEY REFERENCES public.prospects(id) ON DELETE CASCADE,
    marked_by uuid DEFAULT auth.uid(), marked_at timestamptz NOT NULL DEFAULT now()
  )',id_type);
END $$;
ALTER TABLE public.crm_shared_prospect_favorites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_shared_prospect_favorites FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.crm_shared_prospect_favorites TO authenticated;
GRANT INSERT (prospect_id) ON public.crm_shared_prospect_favorites TO authenticated;

DROP POLICY IF EXISTS crm_shared_fav_read ON public.crm_shared_prospect_favorites;
CREATE POLICY crm_shared_fav_read ON public.crm_shared_prospect_favorites FOR SELECT TO authenticated
USING ((SELECT public.crm_shared_favorite_member()) AND EXISTS
 (SELECT 1 FROM public.prospects p WHERE p.id = crm_shared_prospect_favorites.prospect_id));
DROP POLICY IF EXISTS crm_shared_fav_add ON public.crm_shared_prospect_favorites;
CREATE POLICY crm_shared_fav_add ON public.crm_shared_prospect_favorites FOR INSERT TO authenticated
WITH CHECK ((SELECT public.crm_shared_favorite_member()) AND marked_by = (SELECT auth.uid()) AND EXISTS
 (SELECT 1 FROM public.prospects p WHERE p.id = crm_shared_prospect_favorites.prospect_id));
DROP POLICY IF EXISTS crm_shared_fav_remove ON public.crm_shared_prospect_favorites;
CREATE POLICY crm_shared_fav_remove ON public.crm_shared_prospect_favorites FOR DELETE TO authenticated
USING ((SELECT public.crm_shared_favorite_member()) AND EXISTS
 (SELECT 1 FROM public.prospects p WHERE p.id = crm_shared_prospect_favorites.prospect_id));

-- Invoker RPCs retain the prospect and favorites RLS rules.
CREATE OR REPLACE FUNCTION public.crm_shared_favorites_list()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog
AS $$ SELECT jsonb_build_object('shared', public.crm_shared_favorite_member(), 'ids',
 COALESCE((SELECT jsonb_agg(f.prospect_id::text ORDER BY f.prospect_id) FROM public.crm_shared_prospect_favorites f), '[]'::jsonb)) $$;
REVOKE ALL ON FUNCTION public.crm_shared_favorites_list() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_shared_favorites_list() TO authenticated;

CREATE OR REPLACE FUNCTION public.crm_shared_favorite_set(p_prospect_id text, p_on boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog
AS $$
DECLARE target_id public.prospects.id%TYPE;
BEGIN
  IF NOT public.crm_shared_favorite_member() THEN RAISE EXCEPTION 'Acces refuse' USING ERRCODE='42501'; END IF;
  IF p_on IS NULL OR p_prospect_id IS NULL THEN RAISE EXCEPTION 'Parametres invalides'; END IF;
  SELECT p.id INTO target_id FROM public.prospects p WHERE p.id::text = p_prospect_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Prospect inaccessible ou introuvable' USING ERRCODE='42501'; END IF;
  IF p_on THEN
    INSERT INTO public.crm_shared_prospect_favorites(prospect_id) VALUES(target_id)
      ON CONFLICT (prospect_id) DO NOTHING;
  ELSE
    DELETE FROM public.crm_shared_prospect_favorites WHERE prospect_id = target_id;
  END IF;
  RETURN jsonb_build_object('ok',true,'id',target_id::text,'on',p_on);
END $$;
REVOKE ALL ON FUNCTION public.crm_shared_favorite_set(text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_shared_favorite_set(text,boolean) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
