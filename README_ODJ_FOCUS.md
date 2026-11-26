# EURASANTÉ CRM — Focus ODJ Comité (sur base V6.1)

## Portée
Cette archive reprend la V6.1 (sans administration V6.3) et ajoute seulement `public/odj-focus.js`, `public/odj-focus.css` et les références dans `public/index.html`.

- Vue compacte, liste/tableau, recherche, filtres intervenant/étape/cluster, tri, commentaires extensibles.
- Intervenant modifiable via une pastille; sauvegarde dans le champ `odj` existant via CRM_BRIDGE.v6Patch.
- Mode comité avec navigation fléchée et Échap.
- « Copier pour e-mail » copie un tableau HTML riche + texte brut via Clipboard API (nécessite HTTPS et permission navigateur). En cas de refus, télécharge un fichier HTML à ouvrir puis copier.
- Le tableau copié contient uniquement les sujets filtrés visibles; la colonne prochaine action n'est remplie que si les données correspondantes existent.
- Les sujets sans ODJ sont exclus par défaut, affichables via « Afficher les non inscrits ».
- Aucun SQL, aucune migration, aucun changement de droits ou de données.

## Déploiement
Remplacer les fichiers du Worker avec les fichiers de l'archive, puis `npx wrangler deploy`. Ne pas exécuter les migrations SQL historiques de l'archive sur une base déjà migrée. Si tu déploies seulement le correctif sur la V6.1 déjà en production, transférer `public/odj-focus.js`, `public/odj-focus.css`, et ajouter leurs références dans `public/index.html`.

## Limites
Tests de syntaxe et audit statique effectués; les opérations Supabase et le presse-papiers doivent être vérifiés en situation réelle sur HTTPS. Les champs `prochaine_action` et `prochaine_action_date` s'affichent lorsqu'ils existent, mais cette livraison n'ajoute pas de formulaire de saisie de ces champs. Le mode comité ne lance pas automatiquement l'API Fullscreen, il occupe toute la fenêtre.
