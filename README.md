> **Version actuelle : V6.1.** Lire en priorité [README_V6_1.md](README_V6_1.md) et [CHANGELOG_V6_1.md](CHANGELOG_V6_1.md). La documentation ci-dessous décrit le socle V6 conservé.

# EURASANTÉ CRM V6 — Cloudflare Workers / Supabase

**Version d'origine conservée : V5.2.** La V6 apporte des commandes UX et des fonctions Excel sans reconstruire une interface simplifiée de type V7/V9. Tous les identifiants historiques de composants sont conservés.

## Déploiement

1. Sauvegarder le commit actuel du dépôt GitHub et la base Supabase.
2. Décompresser à la racine du dépôt GitHub **en remplaçant les fichiers** (ne pas conserver d'anciens fichiers supprimés).
3. Vérifier `public/config.json` : URL et clé Supabase **publishable** seulement. Ne jamais publier de clé `service_role`.
4. Conserver le Worker `crm-light`, le répertoire `public` et la commande `npx wrangler deploy`.
5. Depuis la racine : `npm run check`. Publier de préférence sur un environnement de test avant production.
6. Contrôler les clics, le tableau de bord, les accès, les vues partenaires, l'export XLSX et l'import test non destructif.
7. Contrôler qu'aucun fichier sensible `/data/partnership_seed.json` n'est disponible publiquement.

Le déploiement Cloudflare fonctionne **sans nouvelle migration** : les neuf rubriques et les fonctionnalités existantes restent disponibles. Les champs nouveaux apparaissent seulement après installation de `supabase/migrations/01_V6_CLUSTERS_PROCHAINES_ACTIONS.sql` et chargement de données contenant ces colonnes. L'historique suppose `02_V6_JOURNAL_AUDIT.sql` et des politiques adaptées. Lire `supabase/README.md` avant toute exécution.

## Utilisation

- **Prospection** : menu déroulant pour Pipeline, Prospects, Sourcing et ODJ.
- **Recherche** : Ctrl+K (Cmd+K sur Mac) ; choisir un résultat au clavier.
- **Mes dossiers** : première activation : associer le compte au bon nom de référent. Les filtres reprennent ce choix dans ce navigateur seulement. L'action est accessible aussi dans « Compte » sur mobile.
- **Cluster** : choisir parmi les quatre clusters après la migration SQL, les fiches restent sans cluster tant qu'aucune affectation n'a été faite.
- **Import Excel** : menu Compte → Import / Export → choisir un `.xlsx` → choisir la feuille → mapper Nom, Référent, etc. → contrôler la prévisualisation et les doublons → confirmer.
- **Export Excel** : menu Compte → Import / Export → Exporter XLSX.
- **Conventions** : import contractuel JSON V5 conservé, différent de l'import Excel (prospects).
- **Tâches** : « Fait » et report dans Ma journée, déplacement dans Kanban avec le sélecteur de statut (clavier et tactile), poignée glissable sur écrans tactiles.

## Limites explicites

Lire `CHANGELOG_V6.md` : sans migrations les clusters, prochaines actions et le journal ne sont pas enregistrables. L'import Excel se limite aux prospects, les rapports e-mail automatisés et les modifications RLS/suppression douce nécessitent une phase ultérieure. Les tests de production (droits RLS réels et concurrence multi-utilisateur) ne sont pas simulables intégralement ici.

## Architecture (moins de 100 fichiers)

- `public/app.js` : application historique V5.2, parcourt l'ensemble des domaines métier.
- `public/cloudflare-bridge.js` : API HTTPS Supabase Auth/PostgREST, contrôle de champs autorisés.
- `public/v6.js` : surcouche navigation, recherche, dossier, cockpit, champs conditionnels.
- `public/v6-touch.js` : accès tactile au déplacement des cartes et badges clusters.
- `public/xlsx-lite.js` : lecture / écriture XLSX locale, sans CDN.
- `public/v6-excel.js` : mapping/aperçu/import de prospects et export Reporting multi-onglets.
- `supabase/` : diagnostic et migrations manuelles, jamais inclus dans le répertoire public.

## Contrôles locaux

```bash
npm run check
python tests/smoke_dom.py
python tests/test_ui_v6.py
python tests/test_xlsx.py
```

Les tests navigateur utilisent Chromium et une **simulation de l'API Supabase**. Ils ne remplacent pas une recette en environnement préproduction sur une copie de la base.
