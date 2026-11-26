-- EURASANTE CRM - autorisation administration comptes (sans toucher aux donnees metier)
BEGIN;
CREATE TABLE IF NOT EXISTS public.crm_user_administrators (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.crm_user_administrators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_user_administrators FROM PUBLIC, anon, authenticated;
-- Attribution initiale : les deux identites deja declarees pour le reset Excel.
INSERT INTO public.crm_user_administrators(user_id)
SELECT id FROM auth.users WHERE lower(email) IN ('aluchart@eurasante.com','luchart@gmail.com')
ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.crm_is_user_administrator()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(
  SELECT 1 FROM public.crm_user_administrators WHERE user_id=auth.uid()
 );
$$;
REVOKE ALL ON FUNCTION public.crm_is_user_administrator() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crm_is_user_administrator() TO authenticated;
COMMIT;
-- Contrôle facultatif après installation :
-- SELECT u.email FROM public.crm_user_administrators a JOIN auth.users u ON u.id=a.user_id;
