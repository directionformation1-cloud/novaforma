# Novaforma sur Cloudflare Pages

Le site est publié sur https://novaforma-app.pages.dev.
Projet Cloudflare Pages : `novaforma-app`.

## Publier une mise à jour

1. Dans ce dossier, lancer `npm run build` avec les deux variables Supabase dans `.env.local`.
2. Lancer `npx wrangler pages deploy dist --project-name novaforma-app --branch main`.
3. Vérifier la page d’accueil et les routes `/admin` et `/accept-invitation`.

Ce projet utilise le téléversement direct : les commits GitHub ne déclenchent pas de déploiement automatique.
Ne jamais téléverser `.env.local`, le dossier source entier ou une clé Supabase service-role.

## Supabase Auth

Site URL : `https://novaforma-app.pages.dev`

Redirections à autoriser :
- `https://novaforma-app.pages.dev/admin`
- `https://novaforma-app.pages.dev/reset-password`
- `https://novaforma-app.pages.dev/accept-invitation`

Les inscriptions Auth publiques peuvent être désactivées : les demandes sont enregistrées sans compte Auth, puis les nouveaux clients sont invités après validation.
Un service SMTP personnalisé reste nécessaire pour l'envoi fiable des confirmations et des liens de récupération.

## Validation

La compilation, les tests métier et les migrations RLS passent. La publication, la page d’accueil et les routes SPA critiques ont été vérifiées.
Le cycle complet inscription, réception d'e-mail, validation, connexion, documents et isolation des organisations doit être testé avec des comptes dédiés avant une ouverture commerciale.
