# Audit CRM / LMS / ERP — FormaPilot

Date de l’audit : 12 novembre 2026

## Architecture existante

- Frontend : React 19, Vite 8 et React Router.
- Authentification et données : Supabase Auth + PostgreSQL/RLS.
- Déploiement prévu : application statique avec réécriture de `/admin`.
- Interface actuelle : cockpit de conformité réglementaire et gestion multi-centres.
- Persistance du cockpit conformité avant intervention : `localStorage` (remplacée par la couche Supabase dans cette tranche).
- Schéma déjà présent : organisations, membres, contacts, entreprises, opportunités, programmes, sessions, factures, alertes, audit et conformité.

## Comparaison fonctionnelle

| Domaine | Existant avant intervention | Écart identifié | Base / backend requis | Interface requise | Priorité |
| --- | --- | --- | --- | --- | --- |
| Authentification | Connexion Supabase, récupération de mot de passe, refus des non-admins | Pas de portail formateur/apprenant, rôle `super_admin` absent | Étendre les rôles et les politiques RLS | Routage et menus selon le rôle | P0 |
| Tableau de bord | Statistiques de conformité calculées sur des données locales | Pas de statistiques CRM/LMS/finance réelles | Agrégats sur les tables métier | Indicateurs, échéances, activité | P0 |
| Apprenants / prospects | Table `contacts` existante mais non utilisée par l’interface actuelle | Profils incomplets, archivage, historique et inscriptions absents | Colonnes CRM + inscriptions + documents | Recherche, filtres, création, édition, archivage | P0 |
| Pipeline admissions | Table `opportunities` existante | Interface retirée et étapes non configurables | CRUD Supabase et historique | Kanban / liste et formulaires | P1 |
| Formateurs | Aucun modèle dédié | Profils, disponibilités et affectations absents | `trainers` + lien utilisateur | Annuaire et affectations | P0 |
| Entreprises | Table simple existante | Tuteurs, conventions et suivi absents | Enrichissement + relations | Fiches entreprises | P0 |
| Programmes LMS | Table `programs` simple | Modules, leçons, ressources, objectifs et critères absents | `course_modules`, `lessons` | Éditeur de programme | P0 |
| Sessions | Table simple existante | Affectations normalisées, horaires et modalités absents | Relations programme/formateur + inscriptions | Calendrier et gestion des sessions | P0 |
| Émargement | Aucun enregistrement individuel | Matin/après-midi, retard, justification et signature absents | `attendance_records` | Feuille d’émargement par session | P1 |
| Évaluations | Absent | Quiz, devoirs, notes et corrections absents | `assessments`, `assessment_submissions` | Création et correction | P1 |
| Progression | Compteur manuel dans `contacts` | Progression par leçon non traçable | `progress_records` + agrégats | Suivi individuel et par cohorte | P1 |
| Documents | Noms de fichiers conservés localement | Fichiers non stockés, pas de sécurité ni modèles | Bucket privé + table `documents` | Téléversement, prévisualisation, génération | P1 |
| Facturation | Table `invoices` simple | Paiements et soldes absents | `payments` + calculs de solde | Factures, règlements, relances | P1 |
| Notifications | Alertes simples | Préférences et notifications utilisateur absentes | `notifications` + tâches planifiées | Centre de notifications | P2 |
| RGPD / audit | Journal simple et RLS partiel | Export, suppression, rétention et traçabilité fichier absents | Fonctions RGPD + politiques de stockage | Actions d’export/suppression | P1 |
| Conformité | Parcours en 7 étapes complet visuellement | Données en `localStorage`, faux documents | Tables déjà créées mais non branchées | Conserver l’UX et connecter Supabase | P0 |

## État des phases

- Phase 1 — audit : terminé.
- Phase 2 — schéma, sécurité et couche de données : implémentés dans le dépôt, application Supabase et tests multi-rôles encore requis.
- Phase 3 — apprenants, formateurs, entreprises, programmes et sessions : CRUD implémenté et compilé, validation sur la base distante encore requise.
- Phase 4 — éditeur LMS modules/leçons : implémenté ; quiz, soumissions et portails formateur/apprenant restent à finaliser.
- Phase 5 — émargement et stockage documentaire : implémentés ; génération PDF avancée et signatures restent à finaliser.
- Phases 6 à 8 : automatisations planifiées, tests métier complets et déploiement restent à réaliser.

## Contraintes de validation

Les migrations peuvent être vérifiées statiquement dans le dépôt, mais leur application au projet Supabase nécessite l’accès administrateur au projet. Les fonctionnalités dépendantes ne doivent pas être déclarées opérationnelles en production tant que la migration n’a pas été appliquée et testée avec des comptes de chaque rôle.
