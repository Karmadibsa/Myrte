# Myrte Web — lectures privées et retrait Étude

**16 octobre 2026 — code rédigé et poussé sur `dev`. Aucune commande de tests, build, lint ou migration exécutée dans ce lot.** PR #11 reste Draft ; `main` et la direction artistique ne sont pas modifiées.

## Défauts observés dans le code précédent

1. `HomePage` et `HistoryPage` associaient leur état privé à `user.id` mais pas à **la session exacte** ni au numéro de tentative. Une session renouvelée pour le même compte pouvait momentanément réafficher un ancien résultat. Un clic « Réessayer » pouvait également réafficher une donnée ou erreur antérieure durant le premier rendu React.
2. `HistoryPage` traitait `result.data ?? []` comme un historique vide **même si la projection serveur était absente ou malformée**. Des lignes sans `reason_labels`, `display_date` ou statut reconnu pouvaient faire échouer le rendu.
3. `HomePage` faisait confiance à la structure de `get_home_summary()`. Une réponse HTTP réussie mais JSONB incomplète pouvait provoquer une erreur de rendu, ou afficher un état « rien à renseigner » non établi.
4. `StudyPage` associait son état uniquement au compte et lançait `withdraw_from_study` après une fenêtre de confirmation native **sans revérifier la session capturée avant cette fenêtre**. Une bascule entre comptes/jetons, ou le retour tardif d'une lecture Étude, pouvait déclencher une opération ou une présentation hors de la session initiale. Une réponse `null` à `get_my_study_context` pouvait aussi être interprétée comme « pas de participation ».
5. `StudyPage` traitait le premier élément d'un reçu de retrait comme suffisant même si plusieurs lignes ambiguës étaient retournées.

## Travail réel

- **`apps/web/src/lib/private-read-state.ts`** : état `PrivateReadState<T>` lié à `ownerId`, référence mémoire de session et compteur `attempt`. `visiblePrivateRead` invalide **au rendu** toute ancienne donnée ou erreur après bascule ou relance. `isCurrentPrivateSession` valide en mémoire compte et JWT sans les enregistrer dans localStorage.
- **`apps/web/src/lib/usePrivateRead.ts`** : lecteur réutilisable **en lecture seule** avec `auth.getSession()` avant et après la requête ; déconnexion/rotation du JWT => réponse ignorée, phase `error`, relance explicite. Le hook exige des fonctions `load` et `publicError` stables (déclarées hors composant).
- **`apps/web/src/home/summary-contract.ts` et `HomePage.tsx`** : validation du JSONB d'accueil (`today`, `planned_next`, `pending_results`, `weekly_review_completed`, `study_actions`, `latest_new_trend`) avant tout affichage ; lecture associée à la session et à la tentative. Aucun état « rien à faire » sans projection cohérente.
- **`apps/web/src/history/read-contract.ts` et `HistoryPage.tsx`** : validation des tableaux/colonnes `get_my_session_history`, de l'identité des séances, du statut, de la date, du ressenti et de la liste de raisons. Une réponse malformed ou `null` devient erreur récupérable ; `[]` est la seule preuve de liste vide.
- **`apps/web/src/lib/session-scoped-view.ts` et `StudyPage.tsx`** : état Étude privé associé à la **référence de session exacte**, masqué dès la première frame d'une bascule ; lectures du contexte et des actions vérifiées avant/après côté Auth. Le retrait capture compte/JWT **avant** la confirmation et vérifie le jeton après confirmation et avant l'écriture, puis avant tout retour et toute relecture ; une réponse tardive ne peut modifier la vue d'une autre session. Une écriture incertaine **n'est jamais réémise automatiquement**.
- **`apps/web/src/study/read-contract.ts`** : `requireStudyRead` refuse `null`, plusieurs contextes participant, actions orphelines et colonnes manquantes ; `confirmedStudyWithdrawal` exige exactement un reçu de retrait ayant `withdrawn_at` exploitable avant d'annoncer l'enregistrement.

## Contrats SQL consultés statiquement

- `supabase/migrations/0014_home_study_actions.sql` : `get_home_summary` renvoie **JSONB** avec listes et indicateurs attendus.
- `supabase/migrations/0052_session_history_projection.sql` : `get_my_session_history` renvoie `RETURNS TABLE` (séances terminées/annulées, avec `reason_labels` non null).
- `supabase/migrations/0087_study_self_withdrawal.sql` : `withdraw_from_study` renvoie `RETURNS TABLE(withdrawn_at,already_withdrawn)` et marque les actions d'étude futures comme `skipped`.

## Tests rédigés (aucun exécuté)

- `apps/web/src/lib/private-read-state.test.ts` — transitions compte/session/relance et enveloppe historique vide réellement confirmée.
- `apps/web/src/home/summary-contract.test.ts` — accueil valide, champs manquants, listes `null`, résumé d'étude et tendance.
- `apps/web/src/history/read-contract.test.ts` — lignes valides, statuts, champs malformés, erreur vs vrai historique vide.
- `apps/web/src/lib/session-scoped-view.test.ts` — code étude non visible après autre compte/session et vérification JWT avant retrait.
- `apps/web/src/study/read-contract.test.ts` — non-participant confirmé, payload invalides, contexte ambigu, reçu unique de retrait.

## Scénarios Codex obligatoires

1. Exécuter typecheck, format, lint, unit et build selon les scripts réels, puis l'E2E Web ; noter les SHA/logs et corriger tout défaut trouvé. **Pas de verdict vert sans exécution.**
2. Avec deux comptes synthétiques, ralentir `get_home_summary` et `get_my_session_history`, changer de compte et renouveler le JWT pour le même compte ; ne jamais afficher les données précédentes. Vérifier que « Réessayer » cache immédiatement le résultat précédent.
3. Répondre `null`, objet incomplet et `[]` confirmé aux différentes lectures ; distinguer les vrais états vides d'une panne/erreur RPC. Tester les retours incomplets de `planned_next`, `study_actions`, `reason_labels`.
4. Depuis l'espace Étude, laisser la confirmation de retrait ouverte puis changer de session/compte dans un autre onglet. Vérifier qu'aucun `withdraw_from_study` n'est envoyé après la confirmation tardive. Bloquer un RPC de retrait et changer de session avant sa réponse ; aucune ancienne donnée ou confirmation UI ne doit apparaître.
5. Injecter des réponses de retrait `null` et multi-lignes : la page ne doit pas annoncer « retrait enregistré », ni automatiquement répéter l'opération. Tester aussi un reçu valide, puis échec de la lecture de confirmation.
6. Vérifier que les contrôles SQL/RLS serveur continuent à limiter chaque projection au compte connecté. Ces garde-fous React ne constituent **pas** une autorisation serveur.

## Pour Claude

Aucune décision de direction artistique prise ici. Claude pourra discuter et justifier des alternatives UX, mais devra préserver les distinctions « erreur/absence confirmée », l'isolation compte/session et la confirmation explicite du retrait d'étude.
