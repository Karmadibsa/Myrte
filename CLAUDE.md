# CLAUDE.md — Myrte

## Avant de coder

Myrte est un produit déjà largement spécifié. Ne repars pas de zéro et ne remplace pas une décision simplement parce que tu aurais choisi autrement.

En même temps, **aucune décision existante n'est protégée de la critique**.

Si tu identifies une architecture, une dépendance, une abstraction, une règle métier, une convention, un script, une migration ou une issue qui peut réellement être amélioré(e), fais d'abord un retour explicite.

Pour chaque critique importante :

1. indique précisément ce que tu critiques ;
2. explique pourquoi ;
3. distingue : bug / risque / complexité inutile / préférence personnelle / hypothèse ;
4. propose ton alternative recommandée ;
5. explique pourquoi elle est meilleure ;
6. estime l'impact sur le code existant et la migration ;
7. recommande : corriger maintenant / reporter / conserver l'existant.

Ne valide pas un choix uniquement parce qu'il a déjà demandé du travail. Ne refais pas non plus un choix uniquement pour imposer ta préférence : il faut un bénéfice démontrable.

## Ce que tu peux changer sans attendre la DA

Tu peux avancer sur :

- monorepo / tooling ;
- TypeScript / lint / format ;
- routes ;
- Supabase local ;
- migrations SQL ;
- RLS / grants ;
- Auth ;
- repositories / query functions ;
- règles métier pures ;
- tests SQL / unit / E2E ;
- seed synthétique ;
- PWA technique ;
- offline drafts ;
- CI ;
- scripts développeur ;
- sécurité ;
- exports / privacy techniques.

## Ce que tu ne dois pas figer avant l'audit DA/Figma

- palette finale ;
- typographie finale ;
- logo ;
- iconographie ;
- radii / shadows définitifs ;
- composition visuelle finale ;
- composants décoratifs ;
- micro-interactions visuelles finales.

Les shells actuels sont volontairement neutres. Ne les transforme pas en DA provisoire.

## Principes produit à préserver

- observer → comprendre → ajuster ;
- non prescriptif ;
- pas de performance maximisée ;
- pas de streaks / classement / compétition ;
- pas de médicalisation ;
- pratique souple compatible avec la vraie vie ;
- séance déplacée = événement d'organisation, pas résultat final ;
- séance spontanée légitime ;
- Feeling Scale seulement après activité réelle ;
- tendances explicables ;
- cercle facultatif, choisi et non compétitif ; blocages et statut Ami proche forcés par RPC ;
- confidentialité par défaut ; historique de profil minimisé : aucun ancien texte complet d’objectif conservé.

Si tu penses qu'un principe verrouillé doit changer, **ne le changes pas silencieusement** : remonte un arbitrage argumenté.

Le placement UX final de l’action spontanée n’est **pas** figé : Claude peut proposer une meilleure entrée/navigation et expliquer pourquoi. En revanche, supprimer silencieusement la possibilité d’enregistrer une activité spontanée, son caractère d’activité réelle, son ressenti post-séance ou son idempotence serait une régression métier à justifier explicitement.

## Décisions techniques actuelles

- React + TypeScript + Vite ;
- pnpm monorepo ;
- React Router ;
- React Hook Form + Zod ;
- Supabase PostgREST + RPC + RLS ;
- Edge Functions uniquement secrets / externes / Push / jobs spécifiques ;
- CSS variables + CSS Modules ;
- HTML natif d'abord, Radix uniquement si nécessaire ;
- pas d'ORM ;
- pas de Tailwind ;
- pas de Redux ;
- pas de Realtime au MVP ;
- pas d'avatar uploadé ;
- pas de texte social libre ;
- pas de scroll infini ;
- pas d'autosave serveur silencieux ;
- conflits critiques via version/updated_at ;
- Supabase local + staging synthétique + production ;
- aucun secret/service_role côté frontend.

## Sécurité et données

Ne jamais ajouter volontairement : diagnostic, traitement, blessure détaillée, poids, fréquence cardiaque, sommeil, GPS ou autres données de santé détaillées au MVP.

Aucune donnée réelle de participant dans les seeds, fixtures, screenshots, tests ou logs.

RLS + GRANT doivent être testés, y compris cas refusés.

Admin avec MFA AAL2 obligatoire avant données réelles.

Le Service Worker ne cache jamais Auth, Data API, RPC, admin, étude ou données privées.

## Definition of Done

Une tâche n'est pas terminée parce que l'écran s'affiche.

Selon la tâche, vérifier :

- nominal ;
- erreur ;
- vide ;
- loading ;
- permissions serveur ;
- tests ;
- accessibilité ;
- responsive ;
- offline si pertinent ;
- privacy ;
- instrumentation recherche si pertinente ;
- documentation minimale.

## GitHub

Le dépôt peut être versionné en **WIP** avant validation locale complète afin de sécuriser le travail et permettre la revue. Tant que la gate locale n'est pas verte, aucune branche ne doit être présentée comme prête à déployer. À chaque push :

- créer/reprendre les issues préparées, seulement pour le travail encore à faire ;
- ne pas créer de fausses issues historiques pour du travail déjà terminé ;
- conserver `dev` comme branche d'intégration ;
- travailler ensuite sur branche courte depuis `dev` ;
- PR vers `dev` ;
- squash merge ;
- promotion `dev -> main` uniquement par PR après validation réelle.
- la CI GitHub est volontairement en déclenchement manuel uniquement tant que les runners échouent avant toute step ; ne pas réactiver les triggers automatiques sans run manuel réellement exécutable.

## État technique actuel — 7 octobre 2026

Déjà implémenté statiquement :

- migrations `0001` à `0099` ;
- schéma relationnel principal + private schema ;
- RLS/GRANT et mutations sensibles par RPC ;
- séances idempotentes, édition/report/suppression, résultat/adaptation ; activité réellement pratiquée cohérente avec le statut adapté et le flag d’adaptation ; résultat lui-même idempotent par requête, historique propriétaire enrichi, détail propriétaire et intégrité des événements de planification verrouillée ;
- séance spontanée idempotente avec Feeling Scale et parcours web neutre ; l’ancienne RPC non idempotente est révoquée ;
- queue offline spontanée ajoutée seulement après idempotence serveur, avec récupération dédiée ;
- onboarding one-shot et sérialisé par utilisateur ; gates de routes pending/complete côté web ;
- bilan hebdomadaire + tendances explicables ; date d’évaluation imposée par le serveur, calcul sérialisé par utilisateur, ownership des preuves vérifié et projection détaillée consultable par le propriétaire ;
- offline queue Dexie pour création de séance planifiée, activité spontanée, résultat et bilan ; rétention 7 jours, conflits explicites et nettoyage logout ;
- PWA app-shell sans cache privé et mise à jour jamais forcée ;
- Playwright PWA : worker waiting simulé, saisie conservée, activation uniquement après clic explicite ;
- Cercle : identifiant exact + invitations privées tokenisées, Ami proche, blocage, encouragements et demandes de soutien sans texte libre ; mutations Ami proche/blocage gardées par RPC ;
- demandes d’encouragement envoyées consultables via projection owner-only avec compteur de réponses et fermeture manuelle ;
- partage d’une séance planifiée à la semaine : la semaine elle-même suit désormais `planned_day`, donc `planned_activity` seul ne révèle plus le bucket calendaire ;
- anciennes RPC sociales non idempotentes révoquées pour `authenticated` ; seules les surfaces idempotentes restent prévues côté navigateur ;
- fermeture et réponse à une demande d’encouragement sérialisées sur la demande afin qu’une fermeture concurrente ne puisse pas être contournée ;
- liste owner-only des personnes bloquées via projection dédiée, sans exposer qui a bloqué l’utilisateur ; déblocage possible sans recréer automatiquement l’amitié ;
- les blocages entrants sont masqués jusque dans les erreurs d’ajout exact/invitation, avec réponses génériques et garde static-audit ;
- encouragement et demande de soutien utilisent désormais le verrou relationnel de paire pour se sérialiser avec les blocages concurrents ;
- confidentialité groupe/personne + notifications par personne ; exceptions individuelles/session via RPC et nettoyées à la fin d'une relation ; jobs Push sociaux liés aux entités et au sender, revérifiés avant livraison ;
- projection owner-only de lecture des exceptions de partage par séance prête côté backend ; UX volontairement non figée et suivie dans #14 ;
- profil/rythme/moment bilan + historique léger, mutations profil/pratique gardées par RPC ;
- activités fréquentes et personnalisées ; préférences et masquage atomiques via RPC avec validation propriétaire ;
- abonnements Push bornés côté serveur (HTTPS, longueurs endpoint/clés) ;
- Web Push : permission progressive, abonnement RPC, réglages catégories/quiet hours atomiques, worker serveur/invalid endpoint préparés ; rappels de séance liés à l'instant planifié exact et revérifiés avant livraison ; erreurs transitoires bornées par retry/backoff, stale claims bornés, déconnexion appareil avec détachement Push best-effort ;
- Étude participant ;
- admin researcher/technical AAL2, H1/H2/Étude/technique/exports ; métriques H1 alignées sur le fuseau participant, accès H1/H2 audités, santé notifications agrégée et observabilité technique privacy-safe sans utilisateur ni endpoint ;
- export utilisateur et export recherche pseudonymisé ;
- export utilisateur v4 : blocages créés par l’utilisateur inclus via allowlist sociale, blocages entrants explicitement exclus ;
- seed PTEST01–08 ; provisioning login PTEST01–08, PTEST08 remis en onboarding pending et blocage PTEST06→PTEST07 restauré ;
- pgTAP jusqu'à `0099_friend_invite_input_hardening.test.sql` ;
- Playwright web public/auth/offline + admin Auth/AAL2 préparé ; axe automatisé préparé sur toutes les routes web stables et sur les écrans admin principaux ;
- Playwright métier : cycle séance planifiée création → déplacement → modification → suppression préparé avec nettoyage best-effort ;
- Playwright métier : tendances explicables + preuves + feedback préparées ; bilan hebdomadaire création/mise à jour préparé ;
- Playwright métier : support social PTEST04→PTEST05 préparé (sans texte libre, réponse prédéfinie, suivi et fermeture) ;
- Playwright métier : cycle d’amitié PTEST02↔PTEST01 couvrant ajout exact puis invitation privée, avec acceptation et retrait dans les deux cas ;
- Playwright métier : résultats comme prévu/adapté/annulé préparés ; export personnel privacy téléchargé et inspecté ;
- Playwright métier : onboarding one-shot PTEST08, blocage/non-divulgation PTEST06→PTEST07 et permission de partage réversible préparés ;
- Playwright métier : espace Étude PTEST03 avec confirmation de retrait explicitement non destructive préparé ;
- Playwright web/admin volontairement sérialisé (1 worker) tant que les fixtures DB/comptes ne sont pas isolés par worker ;
- audit statique renforcé : 99 migrations présentes, 99 fichiers pgTAP contrôlés, surfaces RPC faibles, lectures sociales sensibles, verrous de relation, navigations externes et primitives navigateur dangereuses surveillées.

Important : **écrit ≠ validé**. Rien ne doit être déclaré vert tant que Node 24 + pnpm + Docker/Supabase local n'ont pas réellement exécuté `db:reset`, `db:types`, `test:db`, `check` et `test:e2e`. Le worker Push doit en plus être testé avec de vraies clés VAPID de test et des secrets serveur.

Avant de modifier ce travail, lis les migrations dans l'ordre. Si tu proposes de remplacer une règle déjà codée, explique d'abord le gain attendu et le coût de migration.

## Note de numérotation — 7 octobre 2026

Une collision de numéros est apparue pendant deux travaux parallèles autour de 0070–0072. Elle a été résolue sans perte de contenu : les migrations concurrentes existantes conservent 0070–0072, le détail séance est 0073, puis les gardes user_blocks / close_friend_flags / minimisation historique profil sont 0074–0076. La séquence courante est continue et sans doublon.

## Durcissements ajoutés après 0076

- abonnements Push bornés côté serveur ;
- lecture brute des clefs Push interdite au navigateur : projection owner-only sans p256dh/auth ;
- activité prévue et activité réellement pratiquée distinguées dans le détail propriétaire ;
- activité réelle différente => résultat adapté + flag changed_activity obligatoires ;
- confidentialité sociale testée sur les séances avec changement d’activité ;
- gates admin/MFA fail closed sur erreur réseau ;
- static-audit rejette aussi les numéros pgTAP dupliqués et toute réouverture du SELECT brut sur push_subscriptions.
- lectures brutes des presets/overrides de partage et préférences de notification par personne retirées du navigateur au profit de projections minimales owner-only ;
- cohérence DB bidirectionnelle entre `changed_activity` et l’activité réellement pratiquée via trigger sur `session_adaptations` ;
- replay offline : un payload local devenu invalide est maintenant terminal immédiatement et ne bloque plus les mutations suivantes.
- préférences globales de notification lues via projection owner-only au lieu de `select('*')` ;
- lecture brute de `friendships`, `close_friend_flags`, `user_blocks` et `session_sharing_overrides` retirée au navigateur ; le Cercle et les permissions utilisent les projections/RPC métier.
- création de relation sérialisée par paire pour l'ajout direct et l'acceptation d'invitation afin d'éviter les courses avant création de ligne ;
- mutations relationnelles sensibles (Ami proche, partage, notifications, retrait, blocage) sérialisées avec le même verrou de paire ;
- retrait volontaire de l'étude disponible via RPC idempotent, distinct de la suppression du compte ; la politique de conservation/suppression reste explicitement ouverte.
- politique de retry offline isolée/testable ; une mutation réseau arrivée au plafond d'essais devient terminale sans bloquer les mutations suivantes.
- conflits offline renvoient maintenant vers l’élément à vérifier ; mismatch d’idempotence classé comme conflit ; retry manuel limité aux erreurs de transport.
- headers de déploiement web/admin durcis : CSP, anti-clickjacking, nosniff, referrer policy, permissions policy, HSTS et noindex ;
- déconnexion admin explicite ajoutée ; couverture Playwright admin séparée préparée pour Auth/AAL2/axe ;
- bug Base64URL Push corrigé et codec isolé/testable ; absence de Service Worker ne bloque plus indéfiniment l’état Push ou la déconnexion ;
- worker notifications : auth scheduler alignée via `verify_jwt=false` uniquement pour cette fonction + secret dédié + POST-only ; runbook `docs/operations/NOTIFICATION-WORKER.md` ;
- MFA admin : rendu QR corrigé selon le format Supabase, avec validation stricte data-SVG/raw-SVG et fallback clé manuelle ;
- Playwright web/admin charge désormais réellement `.env` via Vite au lieu de skipper silencieusement les suites authentifiées.
- navigation issue d’une notification Push limitée strictement au même origin ;
- React Query retiré du web/admin car aucun écran ne l’utilisait ;
- gate locale canonique documentée dans `docs/development/LOCAL-GATE.md`.
