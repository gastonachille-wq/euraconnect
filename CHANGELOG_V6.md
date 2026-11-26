# EURASANTÉ CRM V6.0 — 22 octobre 2026

## Référence

Cette release **conserve la V5.2 et ses neuf modules**, son menu visuel, les cartes cliquables, les fiches prospects/projets/partenariats, les liens N:N et l'import JSON des conventions. Infrastructure : Cloudflare Workers Static Assets (`crm-light`) et Supabase existant, **sans déploiement de migration automatique**.

## Lot 3 — UX livré

- Cinq entrées principales : Cockpit, Prospection (Pipeline, Prospects, Sourcing, ODJ), Projets, Écosystème (Relations/RDV), Partenariats. Import/Export, actualisation, déconnexion dans le menu Compte.
- Recherche globale Ctrl+K / Cmd+K, accents ignorés, résultats et ouverture de fiches pour prospects, projets et partenariats. Les organisations et contacts mènent à la vue Relations filtrée, pas à une fiche autonome.
- Filtres des partenariats repliés derrière « Filtres (n) », pastilles de filtres actifs et réinitialisation.
- Cockpit avec « Ma journée » de V5.2, fermeture directe d'une action, report de 7 jours, prochaines actions prospects (si migration installée). Entonnoir enrichi des montants et ratio d'effectifs entre étapes.
- « Mes dossiers » avec association explicite du compte connecté à un libellé référent (paramètre local propre au navigateur), pas d'association supposée à partir du courriel.
- Vue par cluster pour les données qui possèdent la colonne, avec badges sur les cartes. Le filtre est désactivé sans colonnes SQL.
- Navigation URL `#/section` et statut convention, lien partageable + historique du navigateur.
- Formulaires : raccourci Ctrl/Cmd+Entrée, avertissement lors d'une fermeture avec changements, brouillon temporaire dans sessionStorage, champs obligatoires signalés, focus du tiroir et touche Échap.
- Kanban : listes déroulantes clavier/tactile héritées de V5.2, poignées de déplacement pointer sur les cartes (test de non-régression des menus), possibilité d'annuler pendant 6 secondes un changement de statut.
- Barre mobile à cinq entrées et bouton flottant d'ajout. Réglages de contraste/focus/accessibilité et retrait des appels aux polices Google : police système utilisée si Inter n'est pas installé localement.

## Lot 4 — Métier livré ou préparé

- SQL additif `01_V6_CLUSTERS_PROCHAINES_ACTIONS.sql` : cluster sur prospects, projets, partenariats, organisations ; prochaine action datée pour les prospects. À exécuter MANUELLEMENT, après recette.
- Import `.xlsx` autonome dans le navigateur pour les **prospects seulement** : choix de feuille, aperçu 20 lignes, mapping, doublons normalisés (accents/casse), confirmation, inserts non destructifs. Les autres onglets peuvent être lus mais pas importés dans leurs modules.
- Export XLSX autonome à cinq onglets (Reporting, Projets, ODJ, Sourcing, Partenariats) ; valeurs, sans mise en forme avancée ni formules.
- SQL additif `02_V6_JOURNAL_AUDIT.sql` pour journal d'activité sur six tables. Vue d'historique des fiches si le SQL et les autorisations sont actifs (par défaut chacun lit ses propres changements).
- Avertissement anti-doublons à la création des prospects. Le module Relations ne dispose pas d'un formulaire natif de création d'organisation : anti-doublons « organisation » pas encore porté.
- Rapport hebdomadaire e-mail : **non inclus**, option future après validation des profils et politiques RLS.

## Limites et risques non résolus

- Les rôles RLS, la suppression douce/corbeille, le verrou optimiste et le chargement incrémental ne font PAS partie de cette version. Les droits et les politiques actuels de Supabase doivent faire l'objet d'un audit séparé.
- L'import XLSX n'est pas un import transactionnel de plusieurs lignes : si une écriture échoue, les précédentes restent créées et un bilan affiche les échecs. Le dédoublonnage est une **aide côté navigateur**, pas une garantie atomique en cas d'import simultané.
- La fiche « Mes dossiers » utilise une correspondance manuelle localement conservée, non synchronisée entre appareils.
- Les migrations additionnelles sont nécessaires avant utilisation effective des nouveaux champs cluster / prochaine action / journal. Aucun `DROP`, aucune réinitialisation.
- Compatibilité Excel limitée aux classeurs `.xlsx` classiques; les macros, cellules fusionnées complexes, dates au format numérique, formules non recalculées et fichiers historiques `.xls` ne sont pas entièrement pris en charge.

## Vérifications exécutées

- `node --check` sur les six scripts applicatifs.
- Tests Chromium avec faux backend Supabase : connexion, six vignettes, fiches, pipeline, actions partenaires, parcours mobile, Ctrl+K et import XLSX avec doublons.
- Lecture d'un classeur `.xlsx` créé avec openpyxl, export XLSX et réouverture du résultat dans openpyxl.
- **Non vérifié sur la base Supabase réelle ni en production Cloudflare** : vérifier manuellement les règles RLS et les écritures avant mise en service.
