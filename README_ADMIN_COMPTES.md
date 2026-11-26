# Administration des comptes — CRM Eurasanté

## Déploiement (ordre obligatoire)

1. Sauvegarder la version actuelle du Worker et la base Supabase.
2. Exécuter `supabase/migrations/04_V6_4_ADMIN_USERS.sql` dans Supabase SQL Editor. Vérifier que le SELECT final renvoie l’administrateur voulu. Aucun compte absent de `auth.users` n’est créé par ce SQL.
3. Déployer la fonction Edge `crm-users` depuis `supabase/functions/crm-users/index.ts` dans le projet Supabase correspondant. Activer la vérification JWT par Supabase lorsque compatible avec la clé utilisée ; la fonction vérifie toujours le JWT via `auth.getUser` et l'appartenance administrateur en base.
4. Configurer `CRM_ALLOWED_ORIGIN` avec l’origine EXACTE du CRM (ex. `https://crm-light.gaston-achille.workers.dev`, sans slash final). Les secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` sont nécessaires à la fonction. Ne JAMAIS placer `SERVICE_ROLE_KEY` dans `public/config.json` ni dans les fichiers publics.
5. Déployer le contenu du ZIP sur Cloudflare. Recharger la page et se reconnecter. Le bouton Administration apparaît uniquement après validation de l’autorisation côté Supabase.
6. Tester invitation, suspension, réactivation et suppression sur un COMPTE DE TEST non administrateur.

## Sécurité et limites

- Seuls les UUID présents dans `crm_user_administrators` peuvent utiliser la fonction. Les deux e-mails historiquement prévus sont initialisés uniquement s’ils existent dans Supabase Auth.
- Le compte connecté et les administrateurs protégés ne peuvent pas être suspendus ou supprimés via cette fonction.
- La suspension applique un bannissement Supabase Auth ; une session déjà émise peut rester utilisable jusqu’à expiration du JWT. Une révocation immédiate de toutes les sessions n'est PAS garantie.
- La suppression utilise `deleteUser(id, true)` (soft delete Supabase Auth) ; les dépendances et clés étrangères doivent être auditées avant utilisation sur des comptes réels.
- L'interface n'établit PAS de permissions RLS métier et n'interdit pas l'accès aux données aux comptes non administrateurs : les policies métier restent à auditer avant ouverture large.
- Aucun accès au projet Supabase réel : fonctionnement en production non vérifié.
