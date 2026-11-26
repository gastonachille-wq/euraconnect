# Recette V6.1 — Cloudflare Workers / Supabase

## Avant publication
1. Déployer sur l'aperçu Worker, vérifier les fichiers `public/v6-1.js`, `public/v6-1-excel.js`, `public/v6-1.css`.
2. Vérifier l'affichage officiel du logo sur `www.eurasante.com` ; en l'absence de réseau, le repli texte doit être visible.
3. En desktop 1366/1920 et mobile 390/768 : pas de conteneur centré artificiellement limité à 1550px, pas de débordement.
4. Dans ODJ avec 1 sujet affecté et 2 intervenants vides : seule la colonne affectée apparaît ; changer l'intervenant via le sélecteur et constater le PATCH dans Supabase.
5. Sans sujets ODJ : aucune carte/colonne ou feuille ODJ vide ; la vignette ODJ n'est pas affichée dans le cockpit.
6. Cliquer partout sur les cartes, liens et menus d'origine : aucune action rendue inerte.
7. Tester les sélections export : 1 onglet, plusieurs, filtre cluster et référent, puis ouvrir dans Excel ; vérifier intitulés et ordre des colonnes.
8. Tester un XLSX avec colonne manquante, date incorrecte, nom dupliqué, feuille inconnue : refus avant toute écriture.

## Réinitialisation de données : À VALIDER HORS PRODUCTION
1. Effectuer un backup géré Supabase et relire les politiques RLS/contraintes FK via `supabase/00_DIAGNOSTIC_LECTURE_SEULE.sql`.
2. Sur un projet de test uniquement, exécuter `supabase/migrations/03_V6_1_EXCEL_RESET_ADMIN.sql`, **après** validation des colonnes.
3. Identifier l'UUID `auth.users.id` de l'administrateur dans le tableau des utilisateurs Supabase ; l'inscrire **manuellement** dans `crm_excel_admins`. Sans cette opération aucun compte n'est autorisé.
4. Télécharger `templates/MODELE_REINITIALISATION_CRM_V6_1.xlsx` ; renseigner la feuille Prospects (ou Projets).
5. Dans Import / Export → Centre de données Excel : fichier, périmètre, prévisualisation, « Préparer la réinitialisation ».
6. Vérifier le téléchargement **avant écriture** `SAUVEGARDE_AVANT_REINITIALISATION_...json`, et contrôler qu'il contient toutes les fiches et toutes les colonnes.
7. Confirmer le périmètre par saisie exacte `PROSPECTS` ou `PROJETS` ; sur le serveur, contrôler `crm_excel_reset_snapshots`.
8. Provoquer un rejet de contrainte FK et s'assurer qu'aucune ligne n'est modifiée (transaction annulée).
9. Contrôler les liens `prospect_projets` et les volumes après import ; tester le retour arrière à partir du snapshot avant toute production.

**La migration n'est jamais exécutée automatiquement au déploiement Cloudflare.**
