# Correctif menu stable

Corrige la generation du menu : reconstruction a partir des identifiants uniques, sans clonage, libelles et pictogrammes associes a chaque rubrique. Les favoris et leur ordre restent modifiables via Autres > Personnaliser mon menu et enregistres dans les metadonnees Supabase Auth.

Deployer les fichiers `public/` en conservant la configuration du Worker. Aucun SQL. Forcer le rechargement et verifier que Cockpit, Pipeline, Prospects, ODJ Comite et Partenariats apparaissent une fois chacun, puis tester la sauvegarde/reconnexion.

Attention : ce correctif a fait l'objet de controles statiques et de syntaxe, mais pas d'une recette authentifiee sur votre instance Cloudflare.
