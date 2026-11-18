# Novaforma sur Cloudflare Pages

Le site a été publié par téléversement direct sur https://novaforma.pages.dev.
Projet Cloudflare Pages : `novaforma`.

## Publier une mise à jour

1. Dans ce dossier, lancer `npm run build` avec les deux variables Supabase dans `.env.local`.
2. Dans Cloudflare, ouvrir Workers & Pages > novaforma > Create deployment.
3. Téléverser le contenu du dossier `dist` ou un ZIP contenant directement `index.html`, `assets` et `_redirects`.
4. Sélectionner Production et vérifier le site après publication.

Ce projet utilise le téléversement direct : les commits GitHub ne déclenchent pas de déploiement automatique.
Ne jamais téléverser `.env.local`, le dossier source entier ou une clé Supabase service-role.

## Supabase Auth

Site URL : `https://novaforma.pages.dev`

Redirections à autoriser :
- `https://novaforma.pages.dev/admin`
- `https://novaforma.pages.dev/reset-password`

Garder les inscriptions activées : les demandes de comptes sont ensuite validées par l'administrateur de plateforme.
Un service SMTP personnalisé reste nécessaire pour l'envoi fiable des confirmations et des liens de récupération.

## Validation

La compilation et les six tests métier passent. La publication et le chargement de la page d'accueil ont été vérifiés.
Le cycle complet inscription, réception d'e-mail, validation, connexion, documents et isolation des organisations doit être testé avec des comptes dédiés avant une ouverture commerciale.
