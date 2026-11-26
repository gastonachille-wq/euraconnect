# V9.1 — Correctifs de l’audit du 21 octobre 2026

## Réalisé dans le code
- Corrige les sous-titres `${...}` des indicateurs.
- Remplace la fausse affordance glisser-déposer par des cartes non déplaçables.
- Affiche les prospects au statut inattendu dans « Statut à corriger ».
- Corrige le calcul des dates « aujourd’hui » et des délais selon Europe/Paris.
- Remplace les styles HTML inline (bloqués par CSP) par des classes CSS et `<progress>` natif.
- Recherche de liste et globale insensible aux accents.
- Purge du cache métier à la déconnexion et affiche l'heure de synchronisation.
- Ajuste le pipeline financier ouvert (hors Gagné/Perdu et libellé fermé).
- Corrige les numéros de version (application, export et manifeste package).

## Non réalisé — suites prioritaires
- Gouvernance RLS, profils, journal d'audit : nécessite audit du schéma réel et des politiques.
- Authentification PASSWORD_RECOVERY et gestion des conflits.
- Édition en ligne des engagements, imports, relations et RDV complets.
- Refonte modulaire, chargement sélectif et bibliothèque Supabase figée.
- Glisser-déposer Kanban réellement transactionnel et accessible.

## Limites de vérification
- Syntaxe JavaScript et paquet contrôlés. Aucun test E2E avec Supabase réel.
- Aucun SQL exécuté ; aucune garantie de conformité des politiques Supabase avant audit.
