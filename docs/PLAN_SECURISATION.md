# Avant modification des politiques Supabase

1. Sauvegarder le schéma, exporter la base et exécuter `sql/00_DIAGNOSTIC_LECTURE_SEULE.sql`.
2. Vérifier dans Supabase Auth que l'inscription autonome est désactivée pour le CRM interne.
3. Auditer les comptes existants, les politiques RLS et les dépendances aux rôles.
4. Créer un projet Supabase de préproduction isolé et tester lecteur/contributeur/admin.
5. Déployer séparément profils, journal et nouvelles politiques. Ne supprimer les anciennes politiques qu'après recette complète.
6. Éviter de recopier tel quel l'exemple de trigger `coalesce(new.id,old.id)` : dans un trigger DELETE, `NEW` est null. Utiliser une branche selon `TG_OP`.
7. Ne pas mettre la clé `service_role`/`sb_secret_` dans Cloudflare Pages public.

**Aucun changement SQL automatique dans cette release.**
