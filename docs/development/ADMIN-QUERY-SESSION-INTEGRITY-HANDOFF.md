# Myrte Admin — intégrité compte/session/requête et garde AAL2

Date : 16 octobre 2026. Branche : `dev`, PR #11 Draft.
**Ce lot contient du code réel et des tests rédigés, mais aucune exécution des tests, du build ou de migration. `main` et la DA ne sont pas modifiées.**

## Anomalies corrigées

1. Le lecteur partagé `useAdminRead` vérifiait seulement le compte et la session. Une même page réutilisée avec un autre identifiant ou une autre semaine pouvait afficher les résultats de la requête précédente avant le prochain effet React. Cliquer « Réessayer » laissait aussi visible le résultat ou l'erreur antérieure pendant la première frame.
2. `H1Page` et `ParticipantPage` conservaient des mécanismes de chargement spécifiques, à la place du nouveau lecteur qui recontrôle le JWT avant et après chaque RPC.
3. `TechnicalPage` gardait une lecture technique indépendante déclenchée par `useEffect([])`, plus difficile à protéger contre une session remplacée. Un clic « Marquer résolu » rafraîchissait via ce circuit séparé.
4. `AdminAal2Gate` pouvait accepter des rôles arrivés tardivement après une rotation JWT ou une rétrogradation MFA : il n'effectuait pas de vérification finale du JWT et d'AAL2 après la lecture des rôles.
5. `H1Page` acceptait une date arbitraire bien que les statistiques soient indexées sur le **lundi** de la semaine ISO.

## Code poussé

- `apps/admin/src/auth/admin-read-state.ts` : `AdminReadState` comprend maintenant `requestKey` et `requestRevision`. `visibleAdminRead` refuse au **rendu** toute réponse de compte, session, requête ou génération différents et renvoie un état neutre `loading`, avec `data:null` et `error:null`.
- `apps/admin/src/auth/useAdminRead.ts` : la signature devient `useAdminRead(load, requestKey?)`. Les requêtes reçoivent une clé non secrète et un compteur de relance ; elles vérifient toujours le JWT via `auth.getSession()` avant et après l'appel, et annulent les effets des demandes obsolètes. Le bouton « Réessayer » incrémente une génération qui cache immédiatement l'ancien résultat.
- `apps/admin/src/pages/H1Page.tsx` : utilise ce lecteur avec la clé `h1:<weekStart>` ; les métriques d'une autre semaine ne peuvent pas apparaître pendant un changement de date. Un résultat vide n'est déclaré qu'après lecture valide et `requireAdminRows` ; reprise explicite après erreur.
- `apps/admin/src/pages/h1-week-start.ts` : `mondayForH1Date` normalise un input `YYYY-MM-DD` vers le lundi ISO via calcul UTC à midi, sans décalage DST ; rejette les dates impossibles. La sélection de date H1 emploie ce calcul.
- `apps/admin/src/pages/ParticipantPage.tsx` : utilise `useAdminRead(load, 'participant:'+participantCode)` ; conserve `requireMatchingParticipantSummary` pour valider zéro/une ligne et l'identité exacte du code. Une erreur peut être relancée sans inventer « participant introuvable ».
- `apps/admin/src/pages/TechnicalPage.tsx` : chargement des trois read models désormais atomique via `useAdminRead` ; `requireAdminSummary` / `requireAdminRows` refusent toute projection absente ou malformée. Après `resolveAdminTechnicalEvent`, seule une **relecture serveur** déclenchée par `retry()` actualise l'affichage : pas de mutation locale optimiste, pas de réémission automatique du RPC d'écriture. Le contrôle compte/JWT/AAL2/rôle technique avant écriture subsiste.
- `apps/admin/src/auth/AdminAal2Gate.tsx` : compare le JWT actif avant et après le RPC rôles et revérifie le niveau AAL2 avant `allowed`. Toute incertitude provoque `error` fail-closed ; si l'assurance est AAL1, redirection MFA. Le garde continue de séparer les rôles chercheurs et techniques.

## Tests préparés, non exécutés

- `apps/admin/src/auth/admin-read-state.test.ts` : mauvais utilisateur, mauvaise session, changement de requête avant effet, compteur de relance avant effet, erreurs, vrai vide.
- `apps/admin/src/pages/h1-week-start.test.ts` : lundi inchangé, dimanche, nouvelle année, heure d'été/hiver Europe, dates invalides.
- Conservés : `admin-read-payload.test.ts`, `admin-request-scope.test.ts`, `admin-participant-lookup.test.ts`, `admin-gate-state.test.ts`, E2E admin MFA/permissions.

## À Codex : preuves requises avant merge

1. Installer la branche à SHA identifié ; effectuer les contrôles format/lint/TypeScript, les tests unitaires, le build et Playwright admin selon `package.json`. Noter les résultats **exécutés** et les éventuels correctifs.
2. Page H1 : bloquer RPC semaine A, choisir B puis retourner A, forcer réponses dans le désordre, vérifier aucun résultat mal associé. Vérifier changement de jour vers lundi, DST, dates impossibles et « Réessayer » après une erreur synthétique.
3. Fiche participant : retarder `admin_participant_summary('A')`, aller sur B, simuler réponse erronée portant le code A ; aucune information du mauvais participant ne doit être affichée. Tester relance sur 403/500 et `data:[]` réellement vide.
4. Vue technique : retarder trois RPC, changer de session, forcer un des trois en échec ou `data:null`, et vérifier qu'aucun bilan partiel ni faux « Aucun événement » n'apparaît. Résoudre un événement, confirmer par lecture serveur ; ne jamais rejouer automatiquement le RPC de résolution après panne.
5. Garde AAL2 : depuis un compte A AAL2 avec rôles, bloquer la réponse `get_my_admin_roles`, changer de JWT ou revenir à AAL1, puis libérer la réponse ; le garde ne doit pas autoriser l'ancienne session. Contrôler les autorisations RPC/RLS serveur, sans faire confiance à l'UI.

## Consignes Claude

L'interface, les libellés et la DA restent ouverts aux propositions de Claude, y compris des critiques argumentées du fonctionnement. Ne pas supprimer les invariants compte/session/requête, le blocage en cas de doute, la vérification AAL2, ni la distinction entre erreur et vide confirmé.
