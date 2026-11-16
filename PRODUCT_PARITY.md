# FormaPilot — passage en production

L’interface fournit maintenant le parcours administrateur demandé : portefeuille de centres, sept démarches réglementaires, checklists, documents, notes, échéances et journal d’activité.

## Déjà réalisé

- landing page indépendante inspirée de la structure d’IZILearn ;
- connexion Supabase ;
- refus automatique des comptes non administrateurs ;
- aucun paiement et aucune inscription publique dans l’interface ;
- gestion de plusieurs centres ;
- parcours en sept étapes avec progression ;
- checklists et statuts ;
- classement des documents ;
- alertes, échéances et journal d’activité ;
- migration SQL avec politiques RLS réservées aux administrateurs.

## Avant une vraie utilisation client

1. Appliquer `20261112090000_admin_only_compliance.sql` dans Supabase.
2. Désactiver les inscriptions publiques dans Supabase Auth.
3. Créer les comptes administrateurs depuis le tableau de bord Supabase.
4. Donner à chaque compte le rôle `owner` ou `administrator` dans `organization_members`.
5. Remplacer la persistance locale des dossiers par les tables `client_centers`, `compliance_steps`, `compliance_documents` et `compliance_audit`.
6. Créer un bucket Supabase Storage privé pour les justificatifs.
7. Ajouter l’antivirus, les limites de taille et les types de fichiers autorisés.
8. Ajouter les rappels automatiques d’échéance.
9. Faire valider les checklists et modèles juridiques par un professionnel compétent.
10. Tester les autorisations avec un compte administrateur et un compte non administrateur.

## Sécurité

L’interface masque les fonctions aux non-administrateurs, mais la sécurité réelle dépend aussi des politiques RLS Supabase. Les migrations doivent donc être appliquées avant la mise en production.

FormaPilot doit conserver sa propre marque, ses propres contenus et sa propre implémentation. Il ne reprend ni le code source, ni les images, ni l’identité d’IZILearn.
