# MYRTE — Cercle : isolation des données privées et chargement atomique

**16 octobre 2026 — `dev`, tests à exécuter par Codex.**

La liste du Cercle contenait simultanément relations, demandes, activités partagées, invitations privées et blocages. Auparavant, les neuf projections Supabase étaient publiées séparément : une seule erreur pouvait faire afficher « aucun ami » ou « aucune activité », tout en conservant d'autres éléments périmés.

Le Cercle possède maintenant une sous-vue React **identifiée par l'UID courant**. Un changement de compte provoque son démontage/remontage, ce qui retire immédiatement les liens d'invitation, les codes privés et tous les états de l'ancien compte. Chaque rafraîchissement porte un numéro de version et une garde de montage ; des réponses anciennes ne peuvent pas republier des données. Les neuf appels sont validés ensemble avant d'afficher l'ensemble du Cercle. Une erreur ne devient pas une liste vide, mais un écran de récupération sans actions métier. Un verrou bloque les actions pendant leur traitement et la réconciliation serveur est effectuée après l'écriture, y compris si la réponse est incertaine.

**Codex :** vérifier TS, lint, tests et E2E. En particulier le code d'invitation au changement de compte, une requête `getSocialRecentActivity` interrompue tandis que les autres réussissent, les réponses dans le désordre, les conflits après demande d'ami, le signal Auth sign-out, et les doubles clics d'encouragement. Pas de backend ou de DA modifié.
