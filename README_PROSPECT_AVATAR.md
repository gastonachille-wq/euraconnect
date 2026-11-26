# Pastille auteur - liste Prospects
Modification frontend uniquement : public/app.js et public/styles.css.
Vue tableau : pastille dans la cellule Date MAJ. Vue cartes : pastille en haut a droite.
Survol : infobulle native. Clic : nom et date, sans ouverture de fiche.
La vue compacte reste inchangee. Les anciennes fiches affichent ? si auteur inconnu.
Prerequis : migration 06_LAST_EDITOR.sql deja appliquee. Aucune nouvelle migration.
Verification : node --check public/app.js. Test navigateur et Supabase reel a effectuer.
