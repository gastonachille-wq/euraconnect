# Correctif navigation apres retour utilisateur

Base: V6.1 + ODJ + Compte + personnalisation. Aucune migration SQL.

- Retrait des badges Cloud et version du header.
- Retrait visuel du filtre cluster et du bouton Mes dossiers du header (logique historique conservee pour ne pas casser les dependances JavaScript).
- Recherche compacte, statut de synchronisation pictographique.
- Bouton Compte avec icone utilisateur; menu avec acces a Mon profil et mot de passe, deconnexion et import/export.
- Navigation utilisateur et son ordre conserves.

Attention: non teste sur l'instance Cloudflare reelle. Tester login, menus, personnalisation, compte, ODJ, refresh, mobile.
