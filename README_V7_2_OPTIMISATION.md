# EURASANTÉ CRM — V7.2 UX/UI, correction de la régression V7

## Objet
Refonte intégrée au projet `crm-light-main.zip`, après examen de la capture du 2 novembre 2026. L'objectif est de retrouver une interface métier réellement exploitable et cohérente sans réécrire les traitements métier de la base Supabase.

## Modifications principales

- **Navigation** : nouveau conteneur latéral fixe (222 px), logo isolé et sans chevauchement, section active clairement identifiée, sous-menu « Autres modules », personnalisation conservée (ordre et visibilité par compte dans le navigateur).
- **Actions globales** : bandeau de 68 px, recherche globale, état de synchronisation (vert/ambre/rouge selon la réponse de l'application), actualisation, compte. « Gestion des accès » est accessible par un bouton dédié dans la navigation, ouvrant la page complète existante.
- **Prospects** : suppression de l'occupation permanente du panneau projets ; filtre « Tous les projets » sous forme d'un popover ouvrable et recherchable. Le panneau **réutilise les éléments et gestionnaires existants**, y compris les compteurs et le filtrage.
- **Tableau** : surface complète du contenu, en-tête/colonnes hiérarchisés, densité améliorée, défilement horizontal **dans le tableau uniquement** sur les écrans plus étroits.
- **Mobile** : navigation latérale escamotable, filtres avancés repliés par défaut, boutons accessibles au toucher.
- **Cockpit et autres rubriques** : cartes, typographies, espacements, couleurs et en-têtes harmonisés.
- **Terminologie** : le configurateur indique désormais « Menu principal / Autres modules » et non « Bandeau / Accès global ».

## Ce qui reste inchangé

- Logique d'authentification et passerelle `cloudflare-bridge.js` ; opérations CRUD Supabase ; objets prospect/projet/partenariat et leurs relations ; conventions ; ODJ Comité ; réinitialisation et export XLSX ; traitement de l'administration des comptes.
- Données Supabase : **aucune migration SQL** et **aucune opération de suppression ou réinitialisation**.
- Gestion des droits : non modifiée. Les menus personnalisables ne représentent pas une autorisation RLS.

## Fichiers visuels modifiés

- `public/v7-shell.css` — feuille de style entièrement reconstruite et chargée en dernière pour éviter les conflits de cascade.
- `public/v7-shell.js` — conteneur de navigation, filtre projets contextualisé et interactions mobiles.
- `public/index.html` — ordre de chargement de la feuille de style.
- `public/app.js` — uniquement trois libellés du dialogue « Personnaliser mon menu ».

## Sécurité / nettoyage

Le fichier `public/data/partnership_seed.json` présent dans la source est **retiré du paquet de déploiement** : l'audit le qualifiait de seed contractuel potentiellement sensible. Aucune référence à ce fichier n'a été identifiée dans les scripts publics de l'application. Le paquet ne contient pas de clé `service_role` ajoutée.

## Déployer sans régression

1. Conserver la version Cloudflare actuellement en production et enregistrer une sauvegarde des fichiers et de la configuration.
2. Créer de préférence un Worker de **préproduction** avec les fichiers du répertoire `public/` de cette archive. Ne pas modifier les secrets Supabase.
3. Vérifier connexion, navigation, sélection de projet, recherche, affichage Tableau / Cartes / Compact, ODJ, administration, compte, import/export et écran mobile.
4. **Ne pas remplacer la production** avant d'avoir confirmé la recette métier avec les vraies données et la fonction Edge `crm-users` déployée, si l'administration des comptes est utilisée.
5. Pour le déploiement habituel du projet : `wrangler deploy` depuis la racine (le fichier `wrangler.jsonc` référence `./public`).

## Contrôles réalisés le 2 novembre 2026

- Code JavaScript : contrôle de syntaxe Node (`node --check`) sur les scripts publics.
- `node scripts/audit-public.mjs` : OK après retrait du seed.
- Tests hérités V6/V6.1 : passent sur l'environnement de test.
- Navigateur Chromium (code exécuté sous contenu HTML et CSS intégré, avec **données fictives et API Supabase simulée**) : vues 1510×900, 1280×820, 390×844 ; aucune exception JS, aucun débordement horizontal global ; ouverture et sélection de filtres, remise à zéro, configurateur de menus, navigation ODJ/partenariats/projets/sourcing/écosystème et accès à la page Administration.
- **Non validé** : opérations réelles de lecture/écriture dans Supabase, invitations Edge, autorisations RLS et données de production.

L'archive contient le projet Cloudflare/Supabase complet. Les captures de tests transmises séparément reposent sur des **données fictives**, et non sur les 394 prospects réels.
