-- EURASANTE CRM v2.11.3 - QUALIFICATION RELATIONS / RDV
-- Migration NON DESTRUCTIVE. Ne touche ni prospects, ni projets, ni sourcing.
-- Elle autorise simplement le statut RDV "ignore" tout en conservant les lignes.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.rendez_vous'::regclass
      AND conname = 'rendez_vous_statut_check'
  ) THEN
    ALTER TABLE public.rendez_vous DROP CONSTRAINT rendez_vous_statut_check;
  END IF;
END $$;

ALTER TABLE public.rendez_vous
  ADD CONSTRAINT rendez_vous_statut_check
  CHECK (statut IN ('realise','planifie','annule','a_qualifier','ignore'));

CREATE INDEX IF NOT EXISTS rendez_vous_statut_idx ON public.rendez_vous(statut);
CREATE INDEX IF NOT EXISTS organisations_statut_relation_idx ON public.organisations(statut_relation);
