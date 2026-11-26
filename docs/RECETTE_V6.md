# Recette V6 avant bascule en production

## Avant migrations

- [ ] Comptes de connexion existants fonctionnels, session conservée, déconnexion correcte.
- [ ] Cockpit : vignettes cliquables; « Ma journée » ouvre une tâche, un RDV, un prospect, une convention.
- [ ] Menu 5 rubriques : Prospection déplie les 4 anciens onglets, Compte ouvre Import / Export.
- [ ] Recherche Ctrl+K / Cmd+K : ouvre la fiche correspondante ; Essayer un nom avec accent.
- [ ] Pipeline : statut change via menu, possibilité d'annuler, étape conservée après rafraîchissement.
- [ ] Kanban partenaire : statut modifiable au doigt sur téléphone, preuve/action toujours accessible.
- [ ] Tâche en retard clôturable depuis Cockpit; +7 jours fonctionne sur dates appropriées.
- [ ] Fiche prospects/projets/partenariats : sauvegarde inchangée, fermeture avec formulaire modifié avertie.
- [ ] Import JSON convention V5, export HTML et ICS préexistants non cassés.
- [ ] Import XLSX 3 lignes avec doublon : aperçu + mapping + 1 nouvelle fiche, anciennes intactes.
- [ ] Export XLSX reconnu par Excel / LibreOffice et 5 feuilles.
- [ ] Mobile 390px : barre basse, bouton + et absence de navigation cassée.
- [ ] URL `/data/partnership_seed.json` ne fournit pas de données contractuelles.

## Après migrations (sur base de TEST en premier)

- [ ] Colonnes `cluster` et `prochaine_action*` visibles et modifiables, aucune donnée existante effacée.
- [ ] Filtre cluster : fiches « non affectées » correctement exclues quand cluster spécifique.
- [ ] Mes dossiers : référent explicite, vue personnelle et retour équipe.
- [ ] Journal : création/modification auditée, journal visible seulement pour l'auteur autorisé.
- [ ] Confirmer les droits RLS, sauvegarde et procédure de retour arrière.

Les tests automatisés ne couvrent pas les emails planifiés, la politique RLS réelle ou les conflits entre deux sessions actives.
