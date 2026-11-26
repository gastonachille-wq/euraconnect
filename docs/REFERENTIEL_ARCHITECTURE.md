# EURASANTÉ CRM — Référentiel technique V7

## Décision d'architecture

- **Cloudflare Pages** : hébergement de l'application web statique (`public/`), TLS et déploiement Git.
- **Supabase existant** : PostgreSQL, Auth, RLS, source unique de vérité. Les données réelles ne quittent pas Supabase hors des exports demandés par l'utilisateur et du cache mémoire du navigateur.
- **Client `@supabase/supabase-js`** : accès direct depuis le navigateur avec clé **publishable**, soumise aux politiques RLS. Ne JAMAIS placer une clé `service_role` ou `secret` dans les fichiers publics.
- **Aucun serveur Python** et **aucun changement SQL requis** pour la mise en ligne de cette première version.
- **Applications locales archivées** : migration fonctionnelle incomplète ; ne pas considérer V7 comme remplaçante intégrale de V6 avant recette.

## Inventaire vérifié à partir des fichiers de l'ancienne application

| Domaine | Tables SQL existantes mentionnées dans le code | Relations métier |
|---|---|---|
| Prospection | `prospects`, `sourcing`, `historique` | Prospects, flux de sourcing, journal |
| Projets | `projets`, `prospect_projets` | Relation N:N entre prospects et projets |
| Écosystème | `organisations`, `contacts_relation`, `rendez_vous`, `rdv_contacts` | Organisation → contacts et RDV ; RDV ↔ contacts |
| Conventions | `partenariats`, `referentiel_services_partenariats` | Partenaire et référentiel de services |
| Obligations | `engagements_partenariat`, `realisations_engagement_partenariat` | Partenariat → engagements → réalisations |
| Pilotage | `actions_pilotage_partenariat` | Partenariat → tâches ; lien optionnel vers engagement |

**Important :** cette liste est un référentiel *déduit du code livré*, non un inventaire du Supabase réel. La requête `sql/00_DIAGNOSTIC_LECTURE_SEULE.sql` permet de relever les tables, colonnes, contraintes et politiques RLS effectivement présentes dans la base.

## Invariants de données

1. **Aucune perte de données** : pas de `DROP`, `TRUNCATE`, `DELETE`, opération de reseed ou recréation de tables.
2. **Compatibilité historique** : conserver `prospects.projet_cible` lors de la normalisation et `prospect_projets` pour les liens N:N.
3. **Conventions** : `partenariats.source_key`, `engagements_partenariat.source_key`, `actions_pilotage_partenariat.source_key` sont des identifiants fonctionnels uniques ; les ID UUID ne doivent pas être régénérés pour les lignes existantes.
4. **Conserver les clauses sources** dans `clauses_source`, `source_reference`, `source_fichiers`, sans en déduire de nouveaux engagements non vérifiés.
5. **Obligations ≠ tâches internes** : les engagements contractuels restent distincts des actions de pilotage.
6. **Permissions** : la RLS existante est appliquée à toute requête. Les anciennes politiques « authenticated_all » sont trop larges pour une gouvernance fine et doivent faire l'objet d'un chantier distinct (sans les modifier ici).

## Carte relationnelle simplifiée

```mermaid
erDiagram
  PROSPECTS ||--o{ PROSPECT_PROJETS : rattache
  PROJETS ||--o{ PROSPECT_PROJETS : contient
  ORGANISATIONS ||--o{ CONTACTS_RELATION : emploie
  ORGANISATIONS ||--o{ RENDEZ_VOUS : concerne
  RENDEZ_VOUS ||--o{ RDV_CONTACTS : comprend
  CONTACTS_RELATION ||--o{ RDV_CONTACTS : participe
  PARTENARIATS ||--o{ ENGAGEMENTS_PARTENARIAT : comporte
  PARTENARIATS ||--o{ ACTIONS_PILOTAGE_PARTENARIAT : pilote
  ENGAGEMENTS_PARTENARIAT ||--o{ REALISATIONS_ENGAGEMENT_PARTENARIAT : justifie
  ENGAGEMENTS_PARTENARIAT |o--o{ ACTIONS_PILOTAGE_PARTENARIAT : declenche
  REFERENTIEL_SERVICES_PARTENARIATS |o--o{ ENGAGEMENTS_PARTENARIAT : classe
  REFERENTIEL_SERVICES_PARTENARIATS |o--o{ ACTIONS_PILOTAGE_PARTENARIAT : classe
```

## Navigation V7

1. Vue d'ensemble (KPI, retards, échéances)
2. Pipeline (suivi lecture seule dans cette itération)
3. Prospects (lecture / ajout / modification)
4. Projets (lecture / ajout / modification)
5. Partenariats (lecture / ajout / modification)
6. Actions Kanban (lecture / ajout / modification via fiche)
7. Relations & RDV (lecture)
8. Référentiel & exports (diagnostic d'accès, JSON, ICS)

## Bilan de compatibilité

| Fonction héritée | Statut V7 |
|---|---|
| Login / logout Supabase et session persistante | Intégrée, sous RLS |
| Dashboard, prospects, projets | Intégrés, avec limites listées |
| Pipeline Kanban | Consultation ; glisser-déposer non disponible |
| Actions Kanban | Consultation et édition via formulaire ; pas de drag & drop |
| Conventions / engagements / réalisations | Conventions modifiables ; engagements et réalisations en lecture indirecte/export JSON |
| Référentiel relations et RDV | Consultation |
| Export JSON de tables accessibles | Intégré |
| Export ICS | Intégré en événements journée entière (créneaux horaires à porter) |
| Import JSON convention avec prévisualisation et source_key | **Non porté** |
| Imports / rapprochements Excel et calendriers historiques | **Non portés** |
| Exports XLSX et HTML contractuel | **Non portés** |
| Journal d'historique applicatif | **Non porté** sur les nouvelles écritures |
| Gestion N:N `prospect_projets` | Lecture/export, édition des liens non portée |
| Règles de qualification avancées du serveur Python | **Non portées** |

Les écarts ne doivent pas être masqués par un changement d'hébergement. Priorité suivante : porter les imports contractuels et la journalisation, puis les opérations multiprojets et exports, avec tests de non-régression.
