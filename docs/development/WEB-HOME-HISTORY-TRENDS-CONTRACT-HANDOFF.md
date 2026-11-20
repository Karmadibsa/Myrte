# Myrte — Accueil, Historique, Tendances : corrections statiques et recette Codex

**Date : 17 octobre 2026 · dépôt `Karmadibsa/Myrte` · branche `dev` · PR #11 Draft.**

**Statut : code et tests écrits, commits poussés. Aucun test, lint, TypeScript, build, E2E, migration, déploiement ou merge exécuté.** Aucune modification de direction artistique. `main` reste à préserver.

## Priorité absolue : compilation de l'Accueil

### Défaut réel identifié puis corrigé

`apps/web/src/pages/HomePage.tsx` contenait un fragment d'un ancien `useEffect` **après** le nouveau hook `usePrivateRead`, directement dans le corps du composant :

```tsx
return () => { active = false; };
}, [attempt, userId]);
```

Ce fragment est syntaxiquement invalide : une migration partielle vers `usePrivateRead` a laissé son nettoyage et ses dépendances derrière elle. Il a été supprimé sans modifier les liens utiles « noter une activité » et « prévoir librement ». La compilation réelle **reste à démontrer par Codex**, car aucun outil de build ou de test n'a été utilisé dans cette passe.

### Accueil : éviter les faux états vides

`apps/web/src/home/summary-contract.ts` correspond à `get_home_summary()` dans `0014_home_study_actions.sql` :

- vérifie que `today` et les dates de séances sont des jours calendaires réels, pas simplement des chaînes ressemblant à `YYYY-MM-DD` ;
- impose que chaque séance `pending_results` ait une `planned_date` réelle, comme le SQL `s.planned_date IS NOT NULL` ;
- impose à `planned_next` un jour de planification ou une semaine planifiée ;
- refuse deux fois le même `id` de séance dans la combinaison `pending_results` + `planned_next`, ainsi que des doublons d'actions Étude ;
- vérifie `status:'available'` sur les actions Étude réellement sélectionnées et les horaires/date de l'enveloppe ;
- refuse les nombres de tendance non finis et les champs métier manquants ;
- **l'échec de lecture ne vaut jamais confirmation d'absence** : `HomePage` conserve ses liens directs vers une première action libre.

`home/summary-contract.test.ts` a été étendu aux jours impossibles, actions répétées, séances sans date, statut étude incompatible et mesures infinies.

## Historique : contrat conforme aux contraintes SQL

`apps/web/src/history/read-contract.ts` valide la projection de `0052_session_history_projection.sql` :

- réponse array de 0 à 100 lignes ; aucune projection `null` transformée en « aucune séance » ;
- identifiant de séance unique, activité non vide, date réelle ;
- `actual_duration_minutes` et `actual_distance_meters` : entiers positifs ou NULL, comme `0002_core_schema.sql` ;
- `feeling_score` : entier entre **−5 et +5**, ou NULL (attention : ce n'est pas une échelle de 1 à 5) ;
- listes de raisons valides et booléen `was_moved`.

`history/read-contract.test.ts` vérifie doublons, date impossible, distances/durées négatives, score hors plage et trois valeurs −5, 0, +5. Le test antérieur de deux séances différentes a reçu deux ID distincts pour ne pas inventer un faux conflit.

## Tendances : identité et lecture privée réellement vérifiées

### Défauts antérieurs

`TrendsPage.tsx` :

- reconnaissait `result.data ?? []` comme **absence confirmée de tendances/preuves**, même si le résultat RPC était absent ou malformé ;
- gardait son state uniquement par UID, sans remonter le composant sur renouvellement du JWT du même compte ;
- n'inspectait ni JWT ni propriétaire des tendances après `getTrends`, `evaluateTrends`, `setTrendStatus` ou `getTrendEvidenceDetails` ;
- laissait parfois des preuves précédentes arriver après un rechargement complet des tendances.

### Correctifs

- Nouveau `apps/web/src/trends/read-contract.ts` : `requireOwnTrends(data,ownerId)` exige une liste jusqu'à 25 lignes, `user_id` du compte, ID unique, statut connu, titre et constat non vides, numérateur/dénominateur entiers non négatifs ou NULL. `requireTrendEvidenceDetails` vérifie l'enveloppe tableau, les ID de preuves uniques, les champs texte et les dates calendaires. Le RPC SQL `0047_trend_evidence_projection.sql` masque volontairement le propriétaire, qu'il vérifie côté serveur : **aucun faux champ user_id n'a été exigé côté client**.
- `TrendsPage` devient un parent `TrendsPage` + composant interne remonté avec `authSessionInstanceKey`. Aucun JWT dans les clés React.
- `sameTrendsSession(owner,token)` confronte l'UID, le JWT de l'instance React et `supabase.auth.getSession()` **avant/après les RPC**. Les réponses d'une ancienne session ne doivent plus afficher un bilan privé ou finaliser une mutation dans la nouvelle.
- `refresh` refuse `null` et les lignes étrangères/malformées, plutôt que produire « aucune tendance suffisamment étayée ».
- `performWrite` n'agit que sur une liste vérifiée ; les réponses réseau ambiguës provoquent une relecture avant d'inciter à recommencer. Aucune confirmation optimiste.
- `loadEvidence` exige un `trendId` effectivement présent dans la liste vérifiée, la même session, et une génération de liste inchangée ; les preuves anciennes ne recouvrent plus la nouvelle liste.
- Boutons de modification désactivés lorsque la liste n'est pas vérifiée ou quand une erreur bloquante est affichée. Aucune modification du calcul, des règles H1/H2 ou du rendu de Claude.
- Nouveau `trends/read-contract.test.ts` : tableau vide confirmé contre `null`, propriétaire incorrect, type numérique, statuts connus, preuves dupliquées, dates impossibles et preuve ne portant que sur un événement d'organisation.

## Recette Codex à exécuter réellement

1. **Avant toute autre tâche** : suivre `docs/development/LOCAL-GATE.md` et vérifier la **compilation TSX de `HomePage`**, le build Web, les imports `usePrivateRead` et les types du monorepo. Ne déclarer aucun succès sans sortie de commande.
2. Lancer tests unitaires/E2E du dépôt, types DB issus de Supabase local, migration/pgTAP, lint et build, puis réparer les échecs sur le SHA testé. Ne pas ajuster le métier pour faire passer un test qui contredit le SQL.
3. Accueil : simuler des `get_home_summary` JSON `null`, objet incomplet, date impossible, UUID de séance dupliqué ou action `completed` dans `study_actions`. L'écran doit **signaler une indisponibilité**, montrer les deux raccourcis d'action libre et **ne pas afficher** « rien à faire ». Tester aussi une réponse SQL complète, avec une séance en attente ayant sa date.
4. Historique : des durées/distance négatives ou un ressenti hors de `[-5,5]` doivent être refusés sans inventer un historique vide. Une vraie liste vide doit garder le message « Aucune séance enregistrée ». Tester le score −5 sans erreur ni requalification punitive.
5. Tendances : injecter dans la réponse `getTrends` un propriétaire étranger puis une réponse `null`. Aucun contenu de cet utilisateur ne doit être affiché ; l'écran doit passer dans son état d'erreur récupérable.
6. Tendances : faire pivoter JWT A vers B **du même utilisateur** entre une lecture et sa réponse, et pendant une évaluation ou un changement de statut. Les anciens messages, tendances et preuves ne doivent pas être affichés ou confirmés sous B.
7. Suspendre `get_trend_evidence_details`, relancer `refresh`, puis répondre à la vieille requête : aucune preuve précédente ne doit être insérée dans le nouvel état. Répéter avec `null`, lignes dupliquées, dates invalides, liste de preuves réellement vide.
8. Vérifier que les RPC de tendances restent couverts par la RLS et les preuves contrôlées côté serveur ; les attentes front ne remplacent ni l'authentification serveur ni l'ownership vérifié dans la migration SQL.
9. Documenter les vrais résultats (success/fail) dans la PR #11 et conserver `main` inchangée tant que les gates ne sont pas démontrées.

**Décisions utilisateur :** aucune indispensable pour poursuivre cette consolidation. La DA reste réservée à Claude, qui pourra proposer des alternatives justifiées à des règles jugées incohérentes.
