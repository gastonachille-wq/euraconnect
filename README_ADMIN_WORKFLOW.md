# V6.6 - Page Gestion des acces et circuit de validation

## Changements
- Page pleine surface (pas de pop-in), accessible par « Gestion des accès ».
- Utilisateur connecté : demande de compte (email, nom, justification), suivi des demandes.
- Administrateur : liste des demandes, validation/refus, consultation des comptes, suspension, réactivation, suppression douce.
- Validation = invitation Supabase Auth envoyée à l’adresse demandée. Pas de création de compte avant validation.
- La navigation existante (V6.1 correctif) reste inchangée. Le module ODJ est conservé.

## Installation obligatoire (dans cet ordre)
1. Sauvegarder les données et la version Cloudflare actuellement déployée.
2. Exécuter `supabase/migrations/05_V6_6_ACCOUNT_REQUESTS.sql` dans SQL Editor. Contrôler le SELECT final (admin présent).
3. Déployer la fonction Supabase Edge `supabase/functions/crm-users/index.ts` sous le nom `crm-users`.
4. Dans les secrets Edge : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRM_ALLOWED_ORIGIN` = `https://crm-light.gaston-achille.workers.dev` (adapter si autre domaine). Ne JAMAIS mettre SERVICE_ROLE dans les fichiers publics.
5. Déployer le dossier `public/` sur Cloudflare Workers, en conservant la configuration du Worker existant.
6. Se déconnecter / reconnecter; tester avec un collaborateur authentifié non admin, puis avec l'admin.

## Diagnostic « Failed to fetch »
- Vérifier que l'URL Supabase dans `public/config.json` correspond au projet hébergeant la fonction.
- Vérifier que `crm-users` existe et est déployée (onglet Edge Functions).
- Vérifier le secret `CRM_ALLOWED_ORIGIN` et les requêtes OPTIONS/CORS.
- Vérifier les logs Edge et l'onglet Réseau du navigateur. Une erreur réseau ne signifie pas que le SQL a échoué.

## Limites de sécurité
- Les demandes sont réservées aux utilisateurs **déjà connectés**. Une demande publique sans connexion n'est pas couverte.
- La suppression est une suppression douce Supabase Auth, non une purge de données métier.
- La suspension peut laisser fonctionner une session/JWT déjà émis jusqu'à expiration. Les RLS métier doivent être auditées avant ouverture large.
- La validation d'invitation puis le changement d'état sont deux opérations distantes non atomiques : en cas de panne intermédiaire, vérifier les invitations envoyées avant de relancer.
- Les demandes ne créent pas automatiquement de droits d'accès aux tables métier.
- Non testé sur le projet Supabase réel. Recette requise avant production.
