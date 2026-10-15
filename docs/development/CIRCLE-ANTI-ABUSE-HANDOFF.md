# Myrte — protection du Cercle avant gel fonctionnel

**Date :** 15 octobre 2026. **Issue :** #12. **Statut :** code et tests écrits sur `dev`, **non exécutés**.

## Fondations déjà présentes

- Les encouragements et demandes de soutien utilisent des UUID de requête et une idempotence serveur ; les replays avec le même UUID ne recréent pas de message ni de notification.
- Les amitiés et transitions de blocage sont sérialisées sur la paire de personnes ; les permissions restent vérifiées dans les RPC.
- Les invitations privées sont à usage unique et expirent au maximum après sept jours. Seul leur **hash** est conservé sur le serveur. Le token brut n'est présenté qu'à sa création.
- Aucun score d'engagement ou d'abus invisible, aucune donnée sociale libre, aucun annuaire public.

## Lot de développement #12 — validation stricte et duplication involontaire

- Migration `0098_friend_invite_input_hardening.sql` : rejette `p_expires_hours IS NULL` avec le code de validation existant ; rejette dès l'entrée d'`accept_friend_invite` tout token n'ayant pas la syntaxe exacte des tokens émis (**64 caractères hexadécimaux minuscules**), **avant** l'appel de hachage. La logique de blocage, de permission, de sérialisation et d'expiration du RPC précédent est conservée. Aucun quota ou délai nouveau.
- Test pgTAP `0099_friend_invite_input_hardening.test.sql` : NULL, dépassement des sept jours, tokens trop longs, caractères interdits, majuscules, code syntaxiquement correct mais absent, absence de création d'amitié ; vérification de conservation du verrou de relation.
- `apps/web/src/pages/CirclePage.tsx` : verrou synchrone `useRef` sur les actions sociales, distinct de `busy` (qui ne protège qu'après le rendu React). Le formulaire d'identifiant est réinitialisé de manière fiable après succès.
- Lorsqu'une requête de création d'invitation est incertaine (réseau/erreur), Myrte **n'affirme pas que le code a été créé**, n'effectue **aucune nouvelle création automatiquement**, et invite à consulter les invitations actives avant de réessayer. Si un code récupérable n'est pas fourni, il n'est pas inventé.
- Bouton indépendant **Actualiser les invitations** : recharge uniquement les métadonnées des invitations existantes sans demander un nouveau token. Le code d'une ancienne invitation ne peut pas être récupéré ; la personne peut la révoquer avant d'en créer une autre.
- `apps/web/src/lib/friend-invite.ts` : validation pure et conservatrice côté client ; la validation serveur reste obligatoire et fait autorité.
- `friend-invite.test.ts` et `tests/e2e/circle-invite-safety.spec.ts` : tests unitaires et Playwright avec **RPC simulés** afin de ne jamais créer d'invitation réelle. Inclut double-clic dans le même tick, réponse réseau incertaine et retour 200 sans code exploitable.

## Arbitrages qui restent ouverts

Le produit doit décider des règles de **rythme** pour les actions déjà valides (invitation, demande d'ami, encouragement, soutien) : faut-il un plafond, une période glissante, une pause par destinataire ou aucun de ces mécanismes ?

Critères de décision : minimiser la gêne pour l'entraide légitime, ne pas entraver un blocage/refus/réception, conserver les replays idempotents, ne pas profiler les usages. **Ne pas coder de valeur de quota par défaut.** Lorsqu'une règle est décidée, la faire respecter sur Supabase dans les RPC, puis écrire des tests pgTAP (front et écran Admin ne suffisent pas).

## Revue Codex exigée

1. Exécuter les migrations locales dans l'ordre et pgTAP 0099 + régressions précédentes 0014, 0056, 0070, 0098.
2. Tester un token réellement créé puis utilisé une fois : création d'amitié, second usage indisponible, token révoqué/expiré et cas bloquant dans chaque sens.
3. Vérifier les statuts `P0002` et `23514` et l'absence de fuite sur qui a bloqué qui.
4. Exécuter Vitest/TypeScript/Playwright dans `circle-invite-safety.spec.ts`. Vérifier une réponse réseau tardive, retour RPC incomplet, remount/navigation pendant l'envoi.
5. Inspecter les appels de création d'invitation pour garantir qu'aucun retry automatique ne crée silencieusement un second token.
6. Ne pas conclure à un anti-spam complet : la limitation de cadence reste à arbitrer dans #12.

## Passation Claude

Liberté totale sur la présentation du Cercle, les explications et l'ergonomie de partage des codes, **sans affaiblir** l'usage unique, la neutralité du blocage, l'idempotence ou la possibilité de refuser une relation. Proposer et justifier toute alternative de wording ou d'interaction.

**Important :** pas de GitHub Actions nouvelles, de tests prétendus réussis, de déploiement ni de merge vers `main` pendant ce lot.
