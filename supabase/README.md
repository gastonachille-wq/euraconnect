# Migrations V6 — execution manuelle et controlee

**Aucun script n'est lance lors du deploiement Cloudflare.** Ils s'executent dans le SQL Editor Supabase apres sauvegarde et test sur une copie.

1. Executer `00_DIAGNOSTIC_LECTURE_SEULE.sql` pour inventorier tables/politiques.
2. Si les tables et colonnes correspondent, executer `migrations/01_V6_CLUSTERS_PROCHAINES_ACTIONS.sql`. Les donnees existantes restent intactes; les clusters restent non affectes.
3. Independamment, executer `migrations/02_V6_JOURNAL_AUDIT.sql` apres controle des droits et de la confidentialite. La consultation du journal est limitee a l'auteur de l'ecriture.
4. Actualiser le schema PostgREST si necessaire (`NOTIFY pgrst, 'reload schema';`), recharger l'application et verifier les champs en test.
5. **Les roles Supabase et les politiques RLS metier ne sont pas modifiees par ces scripts.** Faire d'abord un audit de securite avant toute refonte des autorisations. La suppression reste celle du systeme V5, sans corbeille.

Des versions des migrations RLS/soft-delete/anti-conflit devront etre construites apres comparaison avec le schema reel. Ne pas executer un bloc generique supprimant toutes les politiques en production.
