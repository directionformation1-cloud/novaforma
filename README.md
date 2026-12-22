# FormaPilot CRM + LMS

Plateforme privée pour administrer un organisme de formation : CRM, LMS, sessions, émargement, facturation, documents et conformité.

Le produit suit sept démarches :

1. création de l’entreprise et statuts ;
2. déclaration d’activité et NDA ;
3. certification Qualiopi et audits ;
4. demande UAI pour un CFA ;
5. certification RNCP/RS ou habilitation ;
6. référencement EDOF et catalogue CPF ;
7. gestion et conformité continue.

## Développement

```powershell
npm.cmd install
npm.cmd run dev
```

## Configuration Supabase

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

Appliquer les migrations présentes dans `supabase/migrations` dans leur ordre chronologique :

1. `20261111230000_initial_schema.sql`
2. `20261112090000_admin_only_compliance.sql`
3. `20261112120000_crm_lms_core.sql`
4. `20261116090000_novaforma_operations.sql`
5. `20261116120000_account_approval_workflow.sql`
6. `20261118120000_platform_onboarding_isolation.sql`
7. `20261118150000_account_email_verification_backfill.sql`
8. `20261222150000_izilearn_parity_suite.sql`

La troisième migration ajoute les formateurs, modules, leçons, inscriptions, émargements, évaluations, progression, paiements, notifications et le bucket privé `training-documents`.

## Accès

- Inscription publique sous forme de demande, avec validation par un administrateur de plateforme.
- L’administrateur de plateforme traite les accès dans un espace séparé et n’est pas automatiquement membre d’une organisation cliente.
- Après approbation, le demandeur configure son organisation dans une transaction avant d’accéder aux modules métier.
- Les modules visibles sont filtrés selon le rôle ; les portails apprenant, entreprise et financeur restent à implémenter.
- Garder les inscriptions activées dans Supabase Auth pour le parcours de demande de compte.
- Aucun abonnement éditeur n’est requis pour utiliser les fonctionnalités de la plateforme.
- Les règlements métier sont enregistrés manuellement ; aucun paiement en ligne n’est activé sans fournisseur et webhook vérifié.

Les documents sont téléversés dans le bucket Supabase Storage privé `training-documents`. Les téléchargements passent par des liens signés temporaires.

## État de l’implémentation

- Audit détaillé : `IMPLEMENTATION_AUDIT.md`
- Phase 2 : schéma CRM/LMS, stockage privé et politiques RLS préparés.
- Phase 3 : interfaces persistantes pour apprenants, pipeline, entreprises, formateurs, programmes, sessions et facturation.
- Phase 4 : éditeur LMS modules/leçons disponible ; quiz, soumissions et portails dédiés restent à finaliser.
- Phase 5 : émargement et stockage documentaire disponibles ; génération PDF avancée reste à finaliser.

Ne pas considérer les nouvelles fonctions comme validées en production avant d’avoir appliqué la migration et exécuté les tests avec les rôles administrateur, formateur et apprenant.

## Hébergement Netlify

Voir [NETLIFY_SETUP.md](NETLIFY_SETUP.md) pour les réglages Netlify, les URL Supabase et les vérifications de mise en service.
