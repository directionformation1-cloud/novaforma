# Déploiement Novaforma sur Netlify

Le projet utilise React/Vite et Supabase. Il ne contient actuellement aucune
fonction serveur dans `api/`. Netlify héberge l'interface ; Supabase conserve
les comptes, les tables et les documents privés existants.

## Configuration du dépôt

- Branche de production : `main`.
- Dossier de base : le dossier contenant `package.json` et `netlify.toml`.
- Commande de construction : `npm run build`.
- Dossier publié : `dist`.
- Node.js : version 24, déclarée dans `netlify.toml` et `.nvmrc`.
- Les routes internes, dont `/admin` et `/reset-password`, sont réécrites
  vers `index.html` par `netlify.toml`.

## Variables dans Netlify

Créer ces deux variables dans les paramètres du projet Netlify, disponibles
pendant la construction (Builds), au minimum pour Production :

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

Reprendre les valeurs du projet Supabase déjà configuré dans `.env.local`.
Ne pas ajouter ce fichier à Git et ne pas utiliser `service_role` ni une clé
secrète dans une variable préfixée `VITE_`. Une nouvelle construction est
nécessaire après modification des variables.

## Configuration Supabase après création de l'adresse Netlify

Dans Authentication > URL Configuration, utiliser l'adresse finale réelle :

- Site URL : `https://ADRESSE-REELLE.netlify.app`
- Redirect URLs : `https://ADRESSE-REELLE.netlify.app/admin`
- Redirect URLs : `https://ADRESSE-REELLE.netlify.app/reset-password`

Les valeurs ci-dessus sont des exemples à remplacer. Ne pas autoriser tous
les sous-domaines `*.netlify.app`. Conserver l'ancienne adresse Vercel pendant
la validation de la migration.

Dans Authentication > Sign In / Providers : garder les inscriptions activées
pour les demandes de comptes, avec confirmation d'adresse selon la configuration
retenue. Le SMTP personnalisé doit être configuré avec le fournisseur choisi
par le propriétaire. Cette configuration ne peut pas être déduite d'une simple
adresse Gmail.

## Migrations et administrateur

Appliquer seulement les migrations manquantes, dans l'ordre chronologique.
La dernière est `20261116120000_account_approval_workflow.sql`. Ne pas relancer
les migrations déjà appliquées. Le compte qui traite les demandes doit avoir
`profiles.is_platform_admin = true` ; les comptes approuvés deviennent propriétaires
de leur propre organisme, pas administrateurs de la plateforme.

## Vérifications avant mise en service

1. `npm test`, `npm run lint`, `npm run build`.
2. Ouvrir directement `/admin` et `/reset-password` et les actualiser sans 404.
3. S'inscrire avec une adresse de test contrôlée par le propriétaire.
4. Vérifier l'attente et l'absence d'accès métier avant approbation.
5. Approuver depuis le compte administrateur, puis reconnecter le compte test.
6. Vérifier les créations, la persistance, et les documents privés.
7. Demander un lien « Mot de passe oublié » et terminer le changement soi-même.
8. Vérifier la séparation des organismes avec deux comptes distincts.

Les tests locaux ne valident pas les réglages distants. La configuration de ce
fichier ne signifie pas que le projet est déjà déployé ou que les migrations
ont été exécutées en production.
