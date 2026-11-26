# EURASANTE CRM V8 — refonte IHM Cloudflare

## Inclus
- Nouvelle charte d'interface rouge/gris/blanc, typographie et hiérarchie de lecture renforcées.
- Navigation latérale organisée par domaines (pilotage, développement, gestion & suivi, administration).
- Cockpit enrichi : synthèse portefeuille, retards, échéances à 14 et 90 jours, raccourcis.
- Recherche transverse (Ctrl/Cmd+K) sur prospects, projets, partenariats et actions.
- Menu de création rapide accessible de toutes les vues.
- Listes enrichies (comptage, identifiants visuels, actions d'ouverture explicites).
- Kanban, formulaires, couleurs, espacements, version mobile améliorés.

## Maintenu à l'identique
- Connexion Supabase, client existant, tables et règles RLS.
- Fichiers de configuration Cloudflare Pages et procédure de déploiement.
- Écritures, exports JSON et ICS, modèles de formulaire existants.
- Aucune migration SQL et aucune action destructive sur la base.

## Limites et validation
- Il s'agit d'une refonte substantielle de l'interface V7, et non d'une reprise exhaustive des modules fonctionnels de la V6.
- Les imports avancés et les traitements historiques non portés en V7 ne sont pas restaurés par cette release.
- Validation syntaxique effectuée sur le JavaScript ; essais navigateurs avec Supabase réel requis avant bascule production.
- Le cockpit affiche les données accessibles selon les permissions RLS du compte connecté.

## Déploiement
Copier les fichiers du répertoire `public/` à la racine du répertoire de publication Cloudflare Pages. Garder le `config.json` correspondant à votre projet Supabase existant. En cas de projet connecté à GitHub, publier tout le dépôt V8 et conserver `public` comme dossier de sortie.
