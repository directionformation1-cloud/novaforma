# Audit fonctionnel Novaforma

Date : 18 novembre 2026
Périmètre audité : dépôt React/Vite, migrations Supabase, politiques RLS, stockage, tests et mécanismes de repli.

## Synthèse

Novaforma possède déjà un socle métier persistant conséquent, mais ce n’est pas encore une reproduction fonctionnelle complète de la plateforme de référence. Le lot prioritaire « comptes, approbation, onboarding et isolation » a été repris dans cette intervention et validé dans une base PostgreSQL jetable. Les migrations ne sont pas encore appliquées au projet Supabase distant et le site Cloudflare Pages n’a pas été redéployé.

Les statuts ci-dessous signifient :

- **Existante** : parcours présent dans le dépôt et persistant ;
- **Partielle** : une partie réelle existe, mais le parcours demandé n’est pas complet ;
- **Absente** : aucun parcours opérationnel correspondant ;
- **À appliquer** : code terminé localement, migration/déploiement distant restant.

## Tableau demandé

| Fonction | Existante | Partielle | Absente | Modification nécessaire | Test de validation |
| --- | --- | --- | --- | --- | --- |
| Demande de compte et vérification e-mail | Oui |  |  | Appliquer la migration du 18/11 et configurer les URL Auth Supabase de production | Inscription réelle, clic du lien, reconnexion |
| Administration de plateforme séparée | Oui, localement |  |  | Appliquer la migration ; désigner explicitement les administrateurs de plateforme existants | Admin plateforme sans adhésion client ; aucune ligne métier visible |
| Acceptation / refus / motif / historique | Oui, localement |  |  | Appliquer la migration | Approbation d’un e-mail vérifié, refus, lecture du journal |
| Suspension et réactivation | Oui, localement |  |  | Appliquer la migration | Test PostgreSQL : accès RLS révoqué puis restauré |
| Onboarding de l’organisation | Oui, localement |  |  | Ajouter ultérieurement le téléversement du logo ; appliquer la migration | Approbation → formulaire → organisation + paramètres + owner en une transaction |
| Prévention des doublons organisation/adhésion | Oui |  |  | Aucun pour le socle | Second onboarding refusé ; unicité de l’adhésion |
| Équipe et invitations |  | Oui (rôles et protection RLS) | Interface d’invitation | Ajouter invitations à durée limitée, acceptation et gestion d’équipe | Invitation d’une adresse, acceptation, expiration, autre organisation refusée |
| Matrice de navigation par rôle | Oui, localement |  |  | Aligner chaque politique RLS métier sur la matrice détaillée | Navigation directe vers une page interdite |
| Portails apprenant / entreprise / financeur |  |  | Oui | Concevoir les portails et les politiques « uniquement mes données » | Tests par rôle et par utilisateur |
| Isolation des données par organisation | Oui |  |  | Appliquer toutes les migrations au distant | Deux organisations ; lecture/écriture croisée refusée |
| Auto-promotion de rôle | Oui (bloquée) |  |  | Appliquer la migration | Test PostgreSQL : tentative learner → owner sans effet |
| Stockage privé et liens temporaires | Oui |  |  | Ajouter analyse antivirus/contenu ; vérifier les politiques sur le projet distant | Upload autorisé, type/taille invalide, URL signée 60 s, autre org refusée |
| Données de démonstration en production | Aucune seed métier trouvée |  |  | Ne supprimer aucune ligne distante sans inventaire | Recherche des INSERT/seeds ; organisation neuve vide |
| Persistance via `localStorage` |  | Navigation et sélection de centre uniquement |  | Les paramètres métier ont été retirés de `localStorage` et reliés à Supabase | Rechargement après déconnexion ; vérifier les paramètres |
| Tableau de bord réel | Oui pour plusieurs agrégats | Oui |  | Ajouter périodes, filtres, impayés par ancienneté, marge, réussite/abandon et formules documentées | Jeux de données connus et comparaison des résultats |
| CRM contacts / entreprises | Oui | Oui |  | Historique d’échanges, dédoublonnage et permissions commercial | CRUD, transition, isolation, rechargement |
| Opportunités / pipeline | Oui | Oui |  | Ajouter historique de transitions, validations et relances | Contact → Qualification → étapes suivantes, audit |
| Catalogue de formations | Oui | Oui |  | Versionnement du programme et export documentaire robuste | Création, validation, publication incomplète refusée |
| LMS modules / séquences | Oui | Oui |  | Aperçu apprenant, progression complète, fichiers de ressources | Module → séquence → publication → lecture apprenant |
| Évaluations / QCM | Oui pour l’éditeur et les brouillons | Oui |  | Séparer réponses correctes, tentatives multiples, types avancés et correction manuelle | QCM < 2 choix refusé ; soumission ; correction ; résultat |
| SCORM / xAPI |  |  | Oui | Implémentation et tests dédiés | Paquet de test et traces xAPI réelles |
| Sessions / planning | Oui | Oui |  | Capacité, statuts complets, exclusions configurables | Génération idempotente et conflits salle/formateur |
| Inscriptions / présences | Oui | Oui |  | Calcul détaillé des heures et justificatifs ; portail formateur | Session → inscription → présence → verrouillage de preuve |
| Certificat de réalisation | Oui (impression navigateur) | Oui |  | Génération serveur, numérotation et modèle versionné | Présences complètes → certificat ; dossier incomplet refusé |
| Devis / factures / paiements | Oui | Oui |  | Numérotation transactionnelle définitive, PDF réel, avoirs, export comptable | Devis → PDF manquant → facture brouillon ; émission et paiements |
| Financements | Oui pour le dossier | Oui |  | Pièces attendues/versionnées, ZIP et circuits par dispositif | Dossier, pièces, statuts et isolation |
| Import CSV |  |  | Oui | Prévisualisation, mapping, validations, doublons et bilan | Invalide, doublon, valide, formule neutralisée |
| Exports CSV | Oui | Oui |  | Étendre à toutes les catégories ; les cellules de formule sont maintenant neutralisées | Valeurs `=`, `+`, `-`, `@` exportées sans exécution |
| Qualiopi / qualité | Oui pour le suivi | Oui |  | Compléter indicateurs, preuves, réclamations et audit | Cycle indicateur/action/preuve |
| Alertes | Oui, à la demande | Oui |  | Planification serveur réelle si souhaitée | Deux analyses ne créent pas de doublon |
| Messagerie / e-mail / SMS | Brouillons uniquement | Oui | Envoi réel | Fournisseurs, secrets, webhooks et consentement | Envoi sandbox fournisseur et statut webhook |
| Signature électronique, Meet, EDOF/OPCO, IA |  |  | Oui | Comptes fournisseurs et intégrations réelles | Tests d’intégration dédiés ; aucun faux succès |
| Cloudflare Pages et routes directes | Configuration présente | Oui |  | Appliquer les migrations, reconstruire puis téléverser `dist` | `/`, `/admin`, `/reset-password`, actualisation directe |

## Audit des fausses données

- Aucun `INSERT` de contacts, entreprises, apprenants, sessions, factures ou paiements de démonstration n’est présent dans les migrations de production.
- Les données de `tests/database.sql` sont des fixtures isolées destinées à une base jetable ; elles ne doivent jamais être appliquées à Supabase.
- Les tableaux initiaux du frontend sont vides et les indicateurs sont calculés sur les enregistrements chargés.
- Les exemples visibles sur la page marketing sont des éléments de présentation, pas des lignes persistées.
- `localStorage` ne conserve plus de paramètres métier. Il reste utilisé pour la page active et le centre sélectionné, qui sont des préférences d’interface.
- Aucune suppression de données distantes n’a été exécutée. Un inventaire SQL par table et une validation humaine restent obligatoires avant toute suppression de lignes historiques.

## Matrice de rôles actuelle

| Rôle | Accès prévu dans l’interface actuelle | État backend |
| --- | --- | --- |
| Propriétaire | Tous les modules de son organisation | RLS administrateur disponible |
| Administrateur d’organisation | Tous les modules de son organisation | RLS administrateur disponible |
| Administratif / commercial | CRM, admissions, financements, facturation, documents | Navigation filtrée ; politiques métier fines à compléter |
| Responsable pédagogique / qualité | Formations, planning, évaluations, présence, qualité | Navigation filtrée ; politiques métier fines à compléter |
| Formateur | Sessions, agenda, présence, évaluations, documents | Navigation filtrée ; restriction aux sessions affectées à compléter |
| Apprenant | Portail dédié uniquement | Portail absent, écrans administratifs bloqués |
| Entreprise / tuteur | Portail dédié uniquement | Portail absent, écrans administratifs bloqués |
| Financeur | Portail dédié en lecture seule | Portail absent, écrans administratifs bloqués |

## Preuves de validation locale

- `npm.cmd test` : 6 tests unitaires réussis.
- `npm.cmd run build` : build Vite réussi ; avertissement non bloquant sur la taille du bundle.
- `npm.cmd run lint` : aucune erreur, avertissements React existants sur Fast Refresh/effets.
- `node tests/run-database.mjs <cluster-jetable>` : 6 migrations appliquées, tests métier et RLS réussis dans un vrai serveur PostgreSQL local non superutilisateur.
- Scénarios SQL couverts : approbation, onboarding de deux organisations, absence d’adhésion du platform admin, isolation croisée, suspension/réactivation, auto-promotion refusée, conflits planning, calcul financier, émission/paiement, preuves de présence, audit immuable et alertes sans doublon.

## Actions manuelles restantes

1. Sauvegarder la base Supabase et vérifier la liste des comptes existants.
2. Appliquer `20261118120000_platform_onboarding_isolation.sql` dans l’environnement Supabase de préproduction.
3. Désigner manuellement les administrateurs de plateforme réels (aucun premier inscrit n’est promu automatiquement) et vérifier qu’ils ne disposent pas d’une adhésion client non souhaitée ; ne supprimer aucune adhésion sans validation.
4. Configurer les URL Auth autorisées pour `https://novaforma.direction-formation1-072.workers.dev/admin`, `/reset-password` et `/accept-invitation`.
5. Exécuter les parcours avec de vrais comptes et deux organisations sur Supabase.
6. Reconstruire et téléverser `dist` sur Cloudflare Pages, puis tester les actualisations directes.
7. Ne commencer une purge de données de démonstration distantes qu’après un export et un inventaire ligne par ligne.
