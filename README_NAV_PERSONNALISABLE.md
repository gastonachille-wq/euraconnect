# Navigation personnalisable V6.5

Base : V6.1 + ODJ Comité + Mon compte. Administration V6.3 non intégrée.

- Icônes SVG homogènes pour les neuf rubriques.
- Bouton paramètres de navigation dans le bandeau et dans Accès global.
- Afficher/masquer chaque rubrique du bandeau, réordonner par flèches haut/bas, réinitialiser.
- Les rubriques non épinglées restent accessibles dans Accès global.
- Préférences conservées dans localStorage, séparées par adresse e-mail du compte authentifié sur ce navigateur.
- Ne modifie ni les autorisations Supabase ni les données CRM.
- Les préférences ne sont pas synchronisées entre appareils. Une synchronisation nécessite une table dédiée et des RLS, non livrées ici.

Déploiement : remplacer les fichiers du Worker avec le contenu de l'archive, sans migration SQL. Vérifier connexion, bascule de compte, navigation, persistance après rechargement et mobile.
