# Novaforma sur Cloudflare

Le site principal est publié sur https://novaforma.direction-formation1-072.workers.dev.
Le déploiement Git utilise le Worker `novaforma` avec Static Assets. L'ancien site https://novaforma-app.pages.dev reste disponible comme secours.

## Publication automatique

La branche GitHub `main` est connectée à Cloudflare Builds. Chaque push exécute :

1. `npm run build`
2. `npx wrangler deploy`

Les variables de build `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont configurées dans Cloudflare. Les builds de prévisualisation sont désactivés pour éviter de créer des origines d’authentification non autorisées.

Le fichier `wrangler.jsonc` publie `dist` comme Static Assets et renvoie les routes inconnues vers `index.html` pour React Router.

En cas de besoin, la publication manuelle principale est :

```powershell
npm run build
npx wrangler deploy
```

La publication manuelle vers l'ancien projet Pages reste disponible comme secours :

```powershell
npm run build
npx wrangler pages deploy dist --project-name novaforma-app --branch main
```

Après publication, vérifier la page d’accueil et les routes `/admin` et `/accept-invitation`.

Ne jamais téléverser `.env.local`, le dossier source entier ou une clé Supabase service-role.

## Supabase Auth

Site URL : `https://novaforma.direction-formation1-072.workers.dev`

Redirections à autoriser :
- `https://novaforma.direction-formation1-072.workers.dev/admin`
- `https://novaforma.direction-formation1-072.workers.dev/reset-password`
- `https://novaforma.direction-formation1-072.workers.dev/accept-invitation`

Les trois routes équivalentes sous `https://novaforma-app.pages.dev` restent autorisées pour les anciens liens.

Les inscriptions Auth publiques peuvent être désactivées : les demandes sont enregistrées sans compte Auth, puis les nouveaux clients sont invités après validation.
Un service SMTP personnalisé reste nécessaire pour l'envoi fiable des confirmations et des liens de récupération.

## Validation

La compilation, les tests métier et les migrations RLS passent. La publication, la page d’accueil et les routes SPA critiques ont été vérifiées.
Le cycle complet inscription, réception d'e-mail, validation, connexion, documents et isolation des organisations doit être testé avec des comptes dédiés avant une ouverture commerciale.
