# Dernier auteur des fiches

1. Sauvegarder Supabase et tester sur une copie. Exécuter `supabase/migrations/06_LAST_EDITOR.sql` dans SQL Editor avant de déployer les fichiers publics.
2. Déployer le frontend selon la procédure Cloudflare existante.
3. Tester avec deux comptes nommés : créer une fiche, modifier avec le second compte, recharger avec le premier et ouvrir l'avatar. Vérifier aussi le changement de statut du pipeline, les projets et les partenariats, le clavier et le mobile.

Le nom est capturé depuis le profil Supabase au moment de l'écriture (email si nom absent). Les anciennes fiches restent sans auteur jusqu'à une nouvelle écriture. Les écritures sans identité authentifiée affichent un auteur inconnu. Chaque fiche suivie a sa propre attribution : modifier une tâche ne modifie pas automatiquement celle du partenariat parent. Les écritures SQL sans utilisateur, imports et sauvegardes sans changement métier peuvent aussi actualiser la trace. Les règles RLS existantes restent inchangées ; les lecteurs autorisés d'une fiche peuvent voir son dernier auteur. Le journal historique n'est pas ouvert aux autres utilisateurs.

Contrôle local : syntaxe JavaScript vérifiée. L'audit public existant signale `public/data/partnership_seed.json` ; fichier préexistant conservé, à examiner avant déploiement. Pas de validation sur une instance Supabase réelle.
