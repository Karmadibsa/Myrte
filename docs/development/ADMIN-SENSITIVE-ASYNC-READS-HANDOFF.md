# Myrte Admin — requêtes asynchrones, exports et données pseudonymisées

**16 octobre 2026 — code poussé sur `dev`; aucun test, build, migration ou déploiement exécuté.** 
`main` inchangée ; PR #11 en brouillon. Aucun changement de DA.

## Défauts concrets observés dans l'état précédent

1. **Export après changement de session** : `ExportsPage` pouvait appeler `downloadJson` dès que `admin_export_research` retournait un résultat sans recontrôler la session, le niveau AAL2 ou le rôle `researcher_admin`. Une déconnexion, un remplacement de compte ou une révocation de rôle survenue pendant la requête pouvait donc encore déclencher le téléchargement local d'un export de recherche.
2. **Fiche participant sous un autre identifiant** : `ParticipantPage` réutilisait `summary`, `error` et `loading` d'une requête précédente après navigation `/participants/A` → `/participants/B`. Le premier rendu de B pouvait afficher la synthèse de A, et une réponse de A plus tardive écraser celle de B. Un échec serveur pouvait également afficher « Participant introuvable » sans preuve d'absence.
3. **Semaine H1 modifiée pendant une lecture** : `H1Page` ne rattachait pas ses lignes au `weekStart` et ne rejetait pas les RPC de semaines précédemment demandées. La sélection d'une autre semaine pouvait donc présenter des métriques du mauvais intervalle ou laisser une ancienne réponse remplacer la nouvelle.
4. **Écriture technique tardive / état partiel** : `TechnicalPage` pouvait appeler `admin_resolve_technical_event` sur la base d'un bouton rendu précédemment sans revérification de la session, de AAL2 ou du rôle `technical_admin`. Le rafraîchissement après résolution n'était pas lié à la session, pouvait accepter des réponses antérieures, et un échec partiel pouvait donner une représentation trompeuse de la santé du système, notamment « Aucun événement ».

## Travaux réellement livrés

- `apps/admin/src/auth/admin-request-scope.ts` fournit une comparaison **en mémoire** de l'ID du compte et du jeton de session observé, plus une validation conjointe du snapshot React et de `supabase.auth.getSession()` relu. Aucun token n'est sérialisé, transmis au composant de clé ou logué. Cette défense UI complète, sans les remplacer, GRANT/RLS et l'autorisation RPC serveur.
- `apps/admin/src/pages/ExportsPage.tsx` : verrou synchrone antirépétition ; contrôle de session AVANT le RPC même si la confirmation native a été ouverte pendant un changement de compte ; recontrôle APRÈS le RPC ; nouvelle vérification AAL2 et `researcher_admin` ; recontrôle de session après chaque `await` ; téléchargement et statut de succès seulement après ces contrôles, tant que la vue reste montée. Données exportées jamais placées dans un état React ni un stockage persistant supplémentaire.
- `apps/admin/src/pages/admin-participant-lookup.ts` et `ParticipantPage.tsx` : résultat de lecture à phase `loading/ready/error` et **clé participant exacte** ; première frame après changement de route neutre, nettoyage des anciennes données, annulation logique des anciennes promesses. Erreur serveur ≠ absence de participant.
- `apps/admin/src/pages/admin-week-result.ts` et `H1Page.tsx` : données H1 associées à la semaine sélectionnée, état de chargement immédiatement visible en cas de changement de date, réponse de semaine ancienne ignorée, erreurs distinctes d'un résultat vide.
- `apps/admin/src/pages/TechnicalPage.tsx` : vérification du compte/JWT/AAL2/rôle technique avant l'action « Marquer résolu », recontrôle après chaque frontière asynchrone, verrou d'action synchrone, réponse tardive ignorée ; lecture technique à génération et compte/session attachés, vidage des anciennes métriques pendant la mise à jour, **aucun état partiel** pris pour un rapport complet, message « Aucun événement » uniquement en cas de vide confirmé.

## Tests écrits, non exécutés

- `apps/admin/src/auth/admin-request-scope.test.ts` — identifiant différent, jeton remplacé, absence de jeton, composant démonté.
- `apps/admin/src/pages/admin-participant-lookup.test.ts` — route vers B pendant l'affichage A, chargement/erreur, absence réellement confirmée.
- `apps/admin/src/pages/admin-week-result.test.ts` — changement semaine H1, réponse en attente/erreur, date manquante.

## Checklist Codex — à exécuter avec environnements synthétiques

1. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm unit`, `pnpm build`, `pnpm test:e2e:admin` avec les variables documentées ; conserver les sorties/logs et corriger les problèmes réels trouvés.
2. Scénario d'export : sous compte de recherche AAL2 synthétique, bloquer `admin_export_research`, se déconnecter ou basculer de session, puis libérer le RPC. Le navigateur ne doit produire **aucun téléchargement** ni succès. Répéter avec jeton renouvelé pour le même compte, rôle révoqué et AAL réduit pendant la réponse ; revalider le cas positif après une session inchangée.
3. Fiche participant : faire varier rapidement `/participants/A`, `/participants/B` et retarder les RPC dans l'ordre inverse ; aucune information de A ne doit être montrée avec l'en-tête B. Une 403/500 ne doit pas être confondue avec l'absence réelle de participant.
4. H1 : sélectionner successivement deux semaines et forcer le retour tardif de la première ; seules les données de la semaine demandée s'affichent. Vérifier le changement de semaine durant `loading`.
5. Technique : bloquer `admin_resolve_technical_event`, changer de compte avant son retour et confirmer aucune confirmation UI sur l'ancien composant. Vérifier que la révocation du rôle ou le passage AAL1 empêche une nouvelle écriture. Forcer l'échec d'un des 3 RPC de rafraîchissement et vérifier que l'état complet n'est pas inventé.
6. Vérifier sur la base la véracité des droits RLS/GRANT de `admin_export_research`, `admin_participant_summary`, `admin_h1_weekly_metrics`, `admin_resolve_technical_event`. La protection du client ne constitue pas une autorisation serveur.

## Limites et transmission Claude

Les corrections sont écrites et poussées, **pas testées en exécution** ; la PR ne doit pas quitter Draft ni être fusionnée avant les preuves. Claude conserve la responsabilité de la DA ; il peut critiquer les décisions d'affichage, proposer une alternative justifiée et alléger la présentation, mais doit préserver l'association des données à leur session/route/période et le refus d'un téléchargement tardif.
