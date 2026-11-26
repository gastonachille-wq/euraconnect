# CRM V6.1 — Menu personnalisable par utilisateur

Base : V6.1 ODJ + correctif navigation, **sans V6.3 Administration**.

## Fonctionnement
- Menu **Autres > Personnaliser mon menu**, ou **Compte > Personnaliser mon menu**.
- Jusqu’à six favoris visibles, ordre configurable, toutes les autres rubriques restent accessibles.
- Enregistrement dans `auth.users.raw_user_meta_data.crm_navigation_v1` via Supabase Auth (`PUT /auth/v1/user`) sous le compte connecté.
- Rechargement après connexion et sur d'autres navigateurs utilisant le même compte.
- Si la lecture échoue, retour au menu par défaut. Si l'enregistrement échoue, message d'erreur sans confirmation mensongère.
- Pas de migration SQL ; aucun changement sur les tables prospects/projets.
- Préférences d'affichage uniquement : **ne constituent pas des autorisations d'accès**.

## Déploiement
Déployer le répertoire `public/` comme les versions précédentes. Confirmer que `nav-preferences.css` est accessible et que `v6.js` et `cloudflare-bridge.js` sont bien remplacés. Recharger avec Ctrl+Maj+R.

## Recette
1. Se connecter et ouvrir Autres > Personnaliser mon menu.
2. Activer Projets en favori, désactiver Pipeline, modifier l'ordre, Enregistrer.
3. Recharger, puis se reconnecter depuis un autre navigateur : la configuration doit être identique.
4. Vérifier que Pipeline reste accessible dans Autres.
5. Vérifier qu'aucune donnée métier n'a été modifiée.

**Limite :** aucun test sur le projet Supabase de production n'a été effectué.
