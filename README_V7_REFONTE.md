# EURASANTÉ CRM — V7, refonte visuelle intégrée

Base : archive `crm-light-main.zip` transmise par l'utilisateur (commit inclus dans le ZIP : 85a7749...).

## Périmètre
- Refonte du shell : navigation latérale, barre supérieure épurée, surfaces métier plus lisibles, responsive mobile.
- Réutilisation des éléments DOM `#nav`, `#brand`, `.top` et `#mainContent` : aucun remplacement des handlers métier ou des appels Supabase.
- Préférences de menu, ODJ, partenariats, prospection et page d'administration existants laissés dans leurs fichiers d'origine.
- Deux fichiers ajoutés : `public/v7-shell.css` et `public/v7-shell.js`. `public/index.html` ajoute leurs références.

## Déploiement
1. Sauvegarder la version Cloudflare actuellement en production.
2. Déployer ce projet sur un environnement de préproduction Cloudflare Workers.
3. Vérifier les routes, menus, compte, ODJ, import/export, administration et les permissions Supabase.
4. Ne promouvoir en production qu'après recette avec un compte administrateur et un compte standard.

## Limites et sécurité
- Cette release ne corrige pas les problèmes d'Edge Function `crm-users` ou de politiques RLS ; la connexion et les invitations dépendent toujours de Supabase.
- Aucune migration SQL ni modification de base.
- L'archive source contient `public/data/partnership_seed.json`. Vérifier son caractère publiable avant déploiement. Le contrôle d'audit public du dépôt le signale comme fichier sensible.
- Le design est une surcouche ; certains écrans très denses nécessitent une recette approfondie sur appareils réels.
