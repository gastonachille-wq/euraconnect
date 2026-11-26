-- V6.6: demandes de comptes, approbation obligatoire; aucune modification des tables metier.
BEGIN;
CREATE TABLE IF NOT EXISTS public.crm_user_administrators(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.crm_user_administrators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_user_administrators FROM PUBLIC,anon,authenticated;
INSERT INTO public.crm_user_administrators(user_id) SELECT id FROM auth.users WHERE lower(email) IN ('aluchart@eurasante.com','luchart@gmail.com') ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.crm_is_user_administrator() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$ SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.crm_user_administrators WHERE user_id=auth.uid()) $$;
REVOKE ALL ON FUNCTION public.crm_is_user_administrator() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crm_is_user_administrator() TO authenticated;
CREATE TABLE IF NOT EXISTS public.crm_account_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
 requested_email text NOT NULL,
 requested_name text,
 justification text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 decided_at timestamptz,
 decision_note text,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(length(btrim(requested_email)) BETWEEN 5 AND 254),
 CHECK(length(btrim(justification)) BETWEEN 10 AND 2000)
);
CREATE UNIQUE INDEX IF NOT EXISTS crm_account_requests_one_pending ON public.crm_account_requests(lower(requested_email)) WHERE status='pending';
CREATE INDEX IF NOT EXISTS crm_account_requests_requested_by_idx ON public.crm_account_requests(requested_by,created_at DESC);
ALTER TABLE public.crm_account_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_account_requests FROM PUBLIC,anon,authenticated;
-- Les lectures/ecritures passent uniquement par Edge Function avec verification JWT; service role cote serveur.
COMMIT;
SELECT u.email AS admin_actif FROM public.crm_user_administrators a JOIN auth.users u ON u.id=a.user_id;
