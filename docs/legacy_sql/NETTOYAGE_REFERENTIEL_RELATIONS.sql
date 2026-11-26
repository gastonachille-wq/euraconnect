-- EURASANTE CRM v2.11.1 - NETTOYAGE DU REFERENTIEL RELATIONS / RDV
-- Cible UNIQUEMENT les nouvelles tables Relations/RDV.
-- Ne touche PAS aux prospects, projets, sourcing ni a leurs donnees historiques.

begin;

-- 1) Supprimer les liens vers les contacts internes / ecosysteme cible.
delete from public.rdv_contacts rc
using public.contacts_relation c
where rc.contact_id = c.id
  and lower(split_part(c.email,'@',2)) in (
    'eurasante.com','eurasante.onmicrosoft.com','clubster-nsl.com',
    'eurasenior.com','euralimentaire.com','vivalley-campus.com'
  );

-- 2) Supprimer ces contacts du referentiel relationnel.
delete from public.contacts_relation
where lower(split_part(email,'@',2)) in (
  'eurasante.com','eurasante.onmicrosoft.com','clubster-nsl.com',
  'eurasenior.com','euralimentaire.com','vivalley-campus.com'
);

-- 3) Supprimer les RDV directement rattaches a une organisation exclue.
-- Les tables Relations/RDV sont la seule cible de cette suppression.
delete from public.rendez_vous r
using public.organisations o
where r.organisation_id = o.id
  and lower(coalesce(o.domaine,'')) in (
    'eurasante.com','eurasante.onmicrosoft.com','clubster-nsl.com',
    'eurasenior.com','euralimentaire.com','vivalley-campus.com'
  );

-- 4) Nettoyer aussi les RDV historiques non rattaches dont la source est
-- exactement l'une des structures exclues.
delete from public.rendez_vous
where organisation_id is null
  and lower(trim(coalesce(organisation_source,''))) in (
    'eurasante.com','eurasante.onmicrosoft.com','clubster-nsl.com',
    'eurasenior.com','euralimentaire.com','vivalley-campus.com'
  );

-- 5) Supprimer les organisations elles-memes du referentiel Relations.
delete from public.organisations
where lower(coalesce(domaine,'')) in (
  'eurasante.com','eurasante.onmicrosoft.com','clubster-nsl.com',
  'eurasenior.com','euralimentaire.com','vivalley-campus.com'
)
or lower(trim(nom)) in (
  'eurasante','eurasanté','clubster nsl','eurasenior','euralimentaire','vivalley'
);

commit;
