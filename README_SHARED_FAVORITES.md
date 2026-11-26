# Favoris partages — CRM Light

## Deploiement (obligatoire, SQL avant code)
1. Sauvegarder Supabase. Dans Authentication > Users verifier que les deux comptes `luchart@gmail.com` et `luchart@outlook.fr` existent. Le script ne cree aucun compte.
2. Dans SQL Editor executer integralement `supabase/migrations/07_SHARED_FAVORITES.sql`. Transaction atomique : si un des comptes est absent, aucun changement n'est valide. La migration 06 (dernier auteur) reste inchangee.
3. Mettre a jour les fichiers dans GitHub, puis redeployer Cloudflare. Les trois fichiers publics modifies sont `app.js`, `cloudflare-bridge.js`, `styles.css`. Le fichier preexistant `public/data/partnership_seed.json` n'est pas distribue (audit de securite) : supprimer aussi ce fichier du depot GitHub existant s'il y figure, apres sauvegarde hors du repertoire public. Un import GitHub ne supprime pas automatiquement les anciens fichiers.
4. Recharger les deux sessions. La vue Prospects affiche le filtre « Favoris partages ». Marquer une cible avec le bot, puis actualiser la session humaine. Retirer l'etoile depuis la session humaine et verifier le bot. Tester avec un troisieme compte : ses etoiles restent locales. Tester les vues tableau, cartes et pipeline, et verifier que la date et l'auteur de la fiche ne changent pas lors d'un clic sur l'etoile.

## Comportement
- Une liste commune persistante pour les deux comptes, identifiees en base par leurs UUID Auth. Les autres comptes conservent le stockage navigateur historique (ce stockage n'etait pas lie au compte).
- Ajout/retrait en base a chaque clic, confirmation avant mise a jour visuelle. La synchronisation entre sessions intervient au prochain rafraichissement (60 s, onglet visible, hors tiroir/modal) ou via le bouton Actualiser.
- Les favoris ne sont pas effaces chaque jour. Les deux comptes peuvent les retirer. La suppression d'un prospect supprime son favori par cascade.
- Les anciens favoris locaux restent intacts dans le navigateur, mais ne sont pas importes automatiquement dans la liste commune (ils peuvent provenir d'autres comptes utilisant ce navigateur). Recocher les cibles a conserver dans l'espace commun.
- Si la migration manque ou que la lecture echoue, les boutons favoris sont desactives et affichent une information d'indisponibilite. Le reste du CRM continue de fonctionner. Recharger apres resolution. Aucune bascule silencieuse vers le stockage local.
- L'etoile est independante de la fiche : aucune modification de `prospects`, de `date_maj` ou de `crm_last_editor_*`.
- Pour le bot utilisant l'interface, cliquer l'etoile si elle n'est pas deja dans l'etat voulu. Si le bot utilise directement l'API Supabase, voir ci-dessous. Les politiques RLS limitent la lecture et l'ecriture aux deux UUID autorises et aux prospects accessibles par l'utilisateur.
- Si un compte est supprime/recree, reexecuter la migration 07 pour reconfigurer les deux UUID (la liste de favoris n'est pas effacee). Ne pas attribuer de cle service_role au bot.

## API facultative pour le bot
Avec le jeton d'acces Auth du compte bot et la cle publiable du projet, POST `/rest/v1/rpc/crm_shared_favorites_list` avec `{}` renvoie `{"shared":true,"ids":["..."]}`. POST `/rest/v1/rpc/crm_shared_favorite_set` avec `{"p_prospect_id":"IDENTIFIANT_REEL","p_on":true}` ajoute un favori ; `false` le retire. Ces actions sont idempotentes. Ne pas transmettre de secret dans le code du navigateur.

## Verification
`npm run check` verifie la syntaxe JS et l'audit public. `node tests/test_shared_favorites.mjs` simule le fonctionnement client avec deux comptes, un tiers, une lecture perimee et une panne. La migration SQL et les politiques RLS doivent etre testees sur l'instance Supabase avant production ; aucun acces a cette instance n'a ete utilise.
