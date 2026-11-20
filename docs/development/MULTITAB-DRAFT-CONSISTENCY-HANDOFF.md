# Myrte — brouillons multi-onglets, changement de compte et conflits locaux

**Date :** 15 octobre 2026. **Branche :** `dev`. **Statut :** développement et scénarios de tests préparés, **non exécutés**. Aucune fusion sur `main`, aucune CI/GitHub Actions, aucune refonte UX/DA.

## Risque corrigé

Plusieurs onglets du même compte peuvent ouvrir un formulaire et modifier le même brouillon Dexie. Avant ce lot, `saveDraft()` effectuait une écriture simple avec un effet « le dernier gagne », sans alerte. Un onglet A plus ancien pouvait écraser le texte récemment sauvegardé par l'onglet B. Le retrait de brouillon ne vérifiait pas non plus si B avait écrit entre-temps.

## Concurrence optimiste sans migration

- `offline/draft-concurrency.ts` : `mayReplaceDraft()` compare le propriétaire et un **jeton de révision opaque**. Les anciennes lignes sans jeton sont tolérées jusqu'à leur première écriture contrôlée.
- `offline/drafts.ts` ajoute `revisionToken?: string` au modèle local existant, **sans nouvelle colonne IndexedDB** ni changement du schéma. `saveDraftGuarded()` relit et remplace la ligne dans **une seule transaction Dexie** seulement si le jeton attendu correspond ; chaque sauvegarde crée un nouveau UUID opaque. `removeDraftGuarded()` vérifie le **même jeton** et l'identité de compte dans sa transaction. `isDraftRevisionCurrent()` est une vérification _lecture seule_ utilisée avant l'envoi d'une requête à Supabase ou à la file hors ligne.
- Aucune note, identifiant personnel, donnée de santé, clé d'Auth ou corps de brouillon n'est publié via BroadcastChannel. Le comportement se base sur IndexedDB déjà partagé entre onglets du même domaine.
- `getDraft()` vérifie désormais le numéro de génération de confidentialité **après** la lecture pour ne pas restituer une saisie invalidée pendant une purge de déconnexion.

## Formulaires raccordés

1. `SessionEditPage.tsx` : brouillon de modification/report, contrôle avant `update_planned_session` et surtout avant **`delete_planned_session`**, retrait local soumis à la même version, et rechargement volontaire si un autre onglet a sauvegardé.
2. `SessionPage.tsx` : résultat, ressentis, adaptations et raisons ; refuse une mutation serveur ou un secours réseau provenant d'un onglet obsolète. Une saisie locale concurrente n'est jamais effacée à la fin du RPC d'un autre onglet.
3. `WeekPage.tsx` : intention planifiée, date et mode flexible ; contrôle avant création et mise en file. En cas de conflit, ni enregistrement ni effacement local depuis l'ancien onglet.
4. `SpontaneousSessionPage.tsx` : activité spontanée, sauvegarde locale et secours volontaire ; contrôle avant création, et retrait du brouillon conditionné à sa révision.
5. `WeeklyReviewsPage.tsx` : **jetons distincts par semaine**, afin qu'une modification de la semaine A n'empêche pas celle de la semaine B. Un conflit sur une semaine reste visible jusqu'à un rechargement volontaire ; aucun envoi de ce bilan pendant ce conflit.

Chaque formulaire affiche un message de conflit local et, là où nécessaire, une action de **rechargement volontaire**. La copie récente n'est pas écrasée ; l'utilisateur est informé qu'un champ visible non sauvegardé dans l'onglet ancien peut être perdu lors du rechargement. Les brouillons historiques sont toujours soumis aux règles de rétention de sept jours et de purge au changement de compte.

## Tests écrits pour Codex

- `apps/web/src/offline/draft-concurrency.test.ts` : première sauvegarde, version exacte, jeton obsolète, séparation par compte, lignes historiques sans jeton et suppression impossible par un ancien onglet.
- `tests/e2e/draft-multitab-safety.spec.ts` : deux pages sur le même compte et la même séance ; B tente de remplacer le brouillon enregistré par A ; sauvegarde et suppression bloquées ; rechargement volontaire de la version A. Deuxième scénario : propagation de la déconnexion entre onglets.
- `tests/e2e/session-edit-draft-resume.spec.ts` : données serveur, activité et catalogue de raisons synthétiques cohérents, modification reportée, envoi et suppression sur versions à contrôler.
- `tests/e2e/weekly-draft-multitab.spec.ts` : deux onglets, conflit sur la semaine courante, mais sauvegarde autorisée sur une autre semaine sans écrire au serveur.
- Non-régressions requises : `planned-draft-resume.spec.ts`, `spontaneous-draft-resume.spec.ts`, `weekly-review-draft-resume.spec.ts`, `session-result-draft-resume.spec.ts`, `offline-account-switch.spec.ts`, `offline-data-safety.spec.ts`.
- Codex doit particulièrement vérifier le comportement de **deux sauvegardes réellement concurrentes**, l'absence d'écrasement lors d'une suppression tardive, la transition entre générations de confidentialité, les conflits de semaines différentes et une panne Dexie.

## Garanties et limites réelles

- **La sauvegarde locale** a désormais une comparaison-et-écriture atomique sous IndexedDB ; cette garantie ne constitue pas une transaction englobant Supabase. Un autre onglet peut écrire après la vérification locale précédant le RPC. La protection serveur par version `expectedUpdatedAt` ou idempotence reste donc indispensable.
- La signalisation du conflit est déclenchée lorsqu'une **action de sauvegarde, suppression ou soumission** détecte un jeton périmé ; il n'y a pas de présence en temps réel (« onglet B est en train d'écrire »). Ne pas le présenter comme une collaboration simultanée en temps réel.
- Le système historique `saveDraft()` reste disponible pour les caches et autres usages non migrés ; ne pas annoncer que **toutes les écritures IndexedDB de l'application** sont désormais conditionnelles.
- Les deux onglets d'un **même compte** peuvent lire le même brouillon : le cloisonnement entre comptes demeure celui des accès Auth et de la purge existante ; les brouillons ne sont pas une zone chiffrée par utilisateur.
- En cas d'effacement, de quota ou de désactivation d'IndexedDB, Myrte doit avertir sans prétendre que la copie est disponible. Aucun nouveau choix de durée de rétention n'est introduit.

**Handoff :** Codex vérifie types, races Dexie, résultats E2E, RLS et transport ; il corrige d'abord les écarts réels. Claude revoit ensuite la clarté des messages/états et peut proposer des alternatives motivées, sans supprimer le contrôle de révision, la validation serveur ni les confirmations de suppression.
