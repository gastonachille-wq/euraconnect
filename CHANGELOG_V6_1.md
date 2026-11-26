# EURASANTÉ CRM V6.1 — 22 octobre 2026

## Réalisé sur la V6, sans remplacement des écrans V5

- **Pleine largeur** : conteneur applicatif sans `max-width:1550px`, marges fluides selon le viewport.
- **Cockpit** : composition plus contrastée, rouge Eurasanté / gris / blanc, tuiles blanches colorées, blocs priorité avec repères.
- **Identité multi-cluster** : `eurasante` rouge/gris/blanc, `eurasenior` violet, `vivalley` vert, `euralimentaire` rouge. Le thème change avec le filtre de cluster existant, et les badges respectent les mêmes couleurs.
- **En-tête** : tentative d'affichage du SVG officiel depuis l'URL publiée par Eurasanté, avec repli texte pour les réseaux bloquant l'image. Aucun logo artisanal n'est présenté comme officiel.
- **ODJ** : personnes et groupes calculés depuis les **sujets qui possèdent un ODJ**, suppression des colonnes vides ; vignette ODJ du cockpit masquée si aucun sujet.
- **ODJ** : sélection immédiate d'un autre intervenant ou d'un intervenant libre sur une carte, écriture dans le champ `odj` existant ; possibilité de retirer un sujet de l'ODJ. Les formulaires historiques acceptent désormais la saisie libre.
- **Exports** : console Excel permettant de sélectionner les référentiels, filtrer par cluster et référent. Colonnes stables par onglet et feuille ODJ omise si aucun sujet.
- **Réinitialisation Excel** : un modèle XLSX local et une console de prévisualisation strictement structurée (Prospects / Projets uniquement), validation du nom de feuille, des colonnes obligatoires, des types et des doublons ; téléchargement d'une sauvegarde JSON complète de la table avant confirmation.
- **Sécurité SQL** : RPC **facultative** `crm_excel_reset` protégée par la liste blanche `crm_excel_admins`, transaction unique, snapshot SQL, refus de supprimer des fiches encore reliées et contrôle du nombre de fiches initiales.

## Non modifié

- Les 9 modules et les vues historiques V5/V6.
- Le Worker Cloudflare `crm-light`, les paramètres Supabase et l'authentification.
- Les données Supabase : aucun SQL exécuté pendant la génération.
- Le comportement de l'import Excel non destructif V6 (toujours présent).

## Limites explicites

- Remplacement transactionnel proposé pour **Prospects** et **Projets** uniquement : les autres référentiels (partenariats, RDV, engagements, réalisations) ne sont pas effacés.
- La RPC de réinitialisation doit être installée et testée manuellement sur une base de test. La structure réelle (colonnes, contraintes, références) reste à confirmer via le diagnostic SQL.
- Le chargement du logo SVG nécessite que le site `www.eurasante.com` soit joignable depuis le navigateur. Sinon, le nom « EURASANTÉ » apparaît.
- Les tests réalisés avec des réponses Supabase simulées ne valident pas les transactions sur la base de production.
