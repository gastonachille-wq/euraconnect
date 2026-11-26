# EURASANTÉ CRM V6.1 — Cloudflare Workers + Supabase

Livraison incrémentale fondée sur la V6 (héritée de la V5 d'origine). Ne pas écraser la base Supabase.

### Publication
- Nom du Worker : `crm-light`.
- Commande de déploiement : `npx wrangler deploy`.
- Dossier statique : `public`.
- Conserver la configuration Supabase actuelle dans `public/config.json` et les comptes existants.
- `public/_redirects` ne doit pas réintroduire `/* /index.html 200`.
- Budget : moins de 100 fichiers suivis dans GitHub.

### Où trouver les fonctions
- **Cockpit + ODJ** : onglets existants, nouvelle présentation pleine largeur, intervenants ODJ dynamiques.
- **Import/Export** (menu Compte) : tout en bas, « Centre de données Excel ».
- **Exports ciblés** : cocher les domaines, choisir les filtres et télécharger le classeur à colonnes prédéfinies.
- **Réinitialiser** : utiliser le modèle de la console ou `templates/MODELE_REINITIALISATION_CRM_V6_1.xlsx` ; l'aperçu ne modifie aucune donnée.
- **Migration** : `supabase/migrations/03_V6_1_EXCEL_RESET_ADMIN.sql`, manuelle et réservée à la base de test tant que la recette n'est pas validée.

### Logo officiel
SVG chargé depuis `https://www.eurasante.com/wp-content/uploads/2020/09/ES-couleur-horizontal.svg`, ressource déjà identifiée dans les échanges. En l'absence de connexion, repli texte EURASANTÉ. Pas de reproduction approximative de la marque.

### Attention aux données
- Seuls les prospects et projets sont éligibles à la réinitialisation transactionnelle de ce lot ; les partenariats, engagements, contacts et rendez-vous restent intacts.
- Avant tout remplacement : sauvegarde locale JSON complète de la table et snapshot Supabase automatique (si RPC installée).
- Aucun utilisateur ne peut lancer de remplacement sans inscription préalable et explicite dans la table protégée `crm_excel_admins`.
- Les lignes manquantes du classeur peuvent être supprimées ; si des rattachements existants doivent disparaître, la RPC bloque l'opération.
- L'interface et les exports ont été testés en Chromium sur des données simulées ; pas de garantie de compatibilité SQL avec les contraintes inconnues de la base de production.
