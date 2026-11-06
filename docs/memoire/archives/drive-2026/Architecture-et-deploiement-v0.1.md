# Copie documentaire — Myrte — Architecture projet, environnements et déploiement — v0.1

Source modifiable : https://docs.google.com/document/d/13T0hVklGr7UKGw9sA2zArGXEGONVzaXeVBO3z30z1u4/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — ARCHITECTURE PROJET, ENVIRONNEMENTS ET DÉPLOIEMENT — v0.1


Statut : référence d’organisation du développement avant création du dépôt
Date : 5 octobre 2026


Sources :
- « Myrte — Cahier des charges fonctionnel — v0.2 — pré-Figma »
- « Myrte — Modèle de données et règles métier — v0.1 »
- « Myrte — Schéma Supabase, RLS et architecture backend — v0.1 »
- « Myrte — Critères d’acceptation, QA et instrumentation — v0.1 »


1. Objectif


Ce document définit comment le futur projet Myrte sera organisé, développé, testé, versionné, déployé et sauvegardé.


Objectifs :
- conserver une architecture simple pour une personne et des IA de développement ;
- séparer clairement application utilisateur et administration ;
- éviter les changements manuels non tracés ;
- permettre local / staging / production ;
- sécuriser les secrets ;
- garantir que chaque version testée dans le mémoire est identifiable ;
- faciliter un passage ultérieur de Supabase Free à Pro sans refonte ;
- garder le coût initial proche de 0 €.


2. Organisation générale


Un seul dépôt Git contient :
- application utilisateur ;
- interface admin ;
- code partagé ;
- Supabase / migrations / fonctions ;
- tests ;
- documentation technique ;
- scripts de développement.


Choix : monorepo léger avec pnpm workspaces.


Pas de Turborepo au départ.
Il pourra être ajouté uniquement si le temps de build ou l’orchestration deviennent réellement gênants.


Raison :
deux frontends existent, mais le projet reste de taille modérée. pnpm workspaces suffit sans introduire un outil d’orchestration supplémentaire.


3. Structure recommandée du dépôt


myrte/
├─ apps/
│  ├─ web/
│  │  ├─ src/
│  │  ├─ public/
│  │  └─ vite.config.ts
│  └─ admin/
│     ├─ src/
│     ├─ public/
│     └─ vite.config.ts
├─ packages/
│  ├─ ui/
│  ├─ domain/
│  ├─ database/
│  ├─ config/
│  └─ test-utils/
├─ supabase/
│  ├─ migrations/
│  ├─ functions/
│  ├─ tests/
│  ├─ seed.sql
│  └─ config.toml
├─ tests/
│  └─ e2e/
├─ scripts/
├─ docs/
├─ .github/
│  └─ workflows/
├─ package.json
├─ pnpm-workspace.yaml
├─ tsconfig.base.json
├─ eslint.config.*
├─ .env.example
├─ .gitignore
└─ README.md


4. apps/web


Application principale Myrte.


Contient :
- Auth ;
- onboarding ;
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle ;
- Profil / Paramètres ;
- Étude participant ;
- PWA ;
- notifications.


Ne contient pas :
- logique admin ;
- service_role ;
- écrans de recherche administrateur.


5. apps/admin


Application desktop-first séparée.


Contient :
- Vue d’ensemble ;
- Participants ;
- H1 ;
- H2 ;
- Étude ;
- Exports ;
- Technique ;
- gestion des rôles admin si nécessaire.


Le fait de séparer le bundle admin du bundle utilisateur :
- réduit les risques d’exposer accidentellement du code / routes admin dans l’application normale ;
- permet un déploiement indépendant ;
- évite de charger le code admin chez tous les utilisateurs ;
- permet un domaine / sous-domaine distinct.


Important :
cette séparation améliore l’organisation mais ne constitue pas une sécurité en elle-même. Les droits sont toujours contrôlés par Supabase / RLS / RPC.


6. packages/ui


Bibliothèque de composants communs.


Après validation Figma :
- Button ;
- Input ;
- Textarea ;
- Select ;
- Checkbox ;
- Radio ;
- Switch ;
- Dialog ;
- Drawer ;
- Toast ;
- Tabs ;
- Badge ;
- Spinner / Skeleton ;
- éléments typographiques ;
- tokens CSS ;
- composants de feedback.


Les composants métier spécifiques à l’app utilisateur ne doivent pas être forcés dans cette librairie simplement pour « partager du code ».


7. packages/domain


Code métier TypeScript indépendant de React autant que possible.


Contient :
- types fonctionnels ;
- schémas Zod ;
- constantes ;
- règles de transitions de séance côté client pour UX ;
- règles d’affichage ;
- helpers de période/semaine ;
- labels d’enums ;
- règles de microcopie structurée ;
- fonctions pures testables.


La base reste l’autorité finale : les règles critiques sont également validées côté PostgreSQL/RPC.


8. packages/database


Contient :
- types TypeScript générés depuis Supabase ;
- wrappers client ;
- fonctions de requête ;
- clés TanStack Query ;
- mapping DB → domaine ;
- helpers RPC typés.


Règle :
ne jamais écrire manuellement une seconde représentation divergente du schéma si elle peut être générée.


9. packages/config


Configuration partagée non secrète :
- version applicative ;
- URLs publiques par environnement ;
- feature flags statiques si nécessaires ;
- constantes PWA ;
- limites UI.


Aucun secret.


10. packages/test-utils


Données de test et helpers :
- factories Session ;
- faux utilisateurs ;
- faux participants ;
- mocks ;
- scénarios H1/H2 ;
- fixtures Playwright.


Aucune donnée réelle de participant.


11. Branches Git


Branches permanentes :
- main = production ;
- dev = intégration / staging.


Branches courtes :
- feat/...
- fix/...
- chore/...
- docs/...


Règles :
- aucun push direct sur main ;
- idéalement aucun push direct sur dev une fois le projet stabilisé ;
- développement sur branche courte ;
- PR vers dev ;
- validation CI + preview ;
- fusion dev ;
- validation staging ;
- PR dev → main pour mise en production.


Pour un hotfix production :
- branche hotfix/* depuis main ;
- PR vers main ;
- reporter immédiatement le correctif vers dev.


12. Versioning


Pendant le développement :
- versions 0.x.y.


Exemples :
- 0.1.0 : premier squelette ;
- 0.2.0 : planification ;
- 0.3.0 : suivi ;
- 0.4.0 : social ;
- 0.5.0 : étude/admin ;
- 0.9.0 : candidat expérimentation ;
- 1.0.0 uniquement si le produit atteint un niveau que l’on souhaite réellement appeler V1.


Production :
tags Git v0.x.y.


Chaque build expose :
- APP_VERSION ;
- GIT_SHA ;
- BUILD_DATE ;
- ENVIRONMENT.


Chaque production enregistrée dans app_releases.


13. Version et mémoire


Pendant l’expérimentation, chaque ProductEvent / StudyEvent inclut app_version.


Si un bug important impose une mise à jour :
- nouvelle version ;
- note de changement ;
- date ;
- participants concernés ;
- ne jamais modifier silencieusement une version déjà analysée.


L’interface admin permet de filtrer par version.


14. Environnements


14.1 Local


Objectif :
développement sans toucher aux données réelles.


Composants :
- Vite local ;
- Supabase CLI local ;
- PostgreSQL local Supabase ;
- Auth local ;
- Mailpit / équivalent local pour e-mails ;
- seed synthétique ;
- faux Push ou Web Push de test local lorsque possible.


Commandes conceptuelles :
- supabase start
- supabase db reset
- pnpm dev
- pnpm test


14.2 Staging


Objectif :
tester une version complète dans des conditions proches de la production.


Contient uniquement :
- comptes de test ;
- données fictives ;
- aucun participant réel avant décision explicite.


Frontend :
- site Netlify staging pour web ;
- site Netlify staging pour admin, ou branch deploy distinct.


Backend :
- projet Supabase staging séparé si l’organisation / quota disponible le permet ;
- sinon environnement de test isolé selon la solution retenue au moment du développement.


14.3 Production / expérimentation


Contient :
- comptes participants ;
- données réelles de l’expérimentation ;
- Auth réel ;
- Resend réel ;
- Web Push réel ;
- admin réel.


Aucun test destructif ou seed synthétique.


15. Netlify


Deux sites recommandés :
- myrte-web ;
- myrte-admin.


Production :
- main.


Staging :
- dev.


Deploy previews :
- branches / PR.


Les variables d’environnement sont séparées par contexte lorsque Netlify le permet.


Le frontend est statique : aucun serveur Node permanent n’est nécessaire chez Netlify.


16. Domaines


Architecture recommandée une fois le domaine décidé :
- app.<domaine> ou myrte.<domaine> pour l’utilisateur ;
- admin.<domaine> ou admin-myrte.<domaine> pour l’admin.


Le SMTP Resend peut utiliser le domaine déjà possédé avec les enregistrements DNS adaptés.


Le choix exact du nom de domaine public Myrte n’est pas nécessaire avant le développement local.


17. Variables d’environnement — frontend


Variables publiques autorisées :
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY
- VITE_APP_VERSION
- VITE_ENVIRONMENT
- VITE_VAPID_PUBLIC_KEY
- URLs publiques nécessaires.


Important :
la clé anon / publishable Supabase est prévue pour le client et n’est pas un secret. La sécurité repose sur Auth + RLS.


Interdit dans le frontend :
- SUPABASE_SERVICE_ROLE_KEY ;
- VAPID_PRIVATE_KEY ;
- RESEND_API_KEY ;
- secrets SMTP ;
- tokens admin ;
- chaînes de connexion PostgreSQL privilégiées.


18. Secrets serveur


Stockage :
- Supabase Secrets pour Edge Functions ;
- secrets CI GitHub lorsque nécessaire ;
- variables Netlify uniquement si une fonction Netlify future en a réellement besoin.


Secrets probables :
- VAPID_PRIVATE_KEY ;
- RESEND_API_KEY si Edge Function envoie des e-mails hors Auth ;
- SUPABASE_SERVICE_ROLE_KEY pour fonctions serveur strictement nécessaires ;
- éventuels tokens de sauvegarde.


Rotation :
- documenter date / propriétaire / usage ;
- aucune valeur secrète dans documentation ou captures d’écran.


19. .env


Fichiers :
- .env.example versionné ;
- .env.local non versionné ;
- .env.test non versionné si secrets ;
- variables de CI injectées.


.env.example contient uniquement les noms des variables et exemples factices.


20. Gitignore


Doit exclure au minimum :
- node_modules ;
- dist ;
- .env* sauf .env.example ;
- fichiers de dump ;
- exports recherche ;
- données participants ;
- clés privées ;
- logs locaux contenant données.


21. CI — principes


GitHub Actions.


PR vers dev :
1. install ;
2. lint ;
3. typecheck ;
4. unit tests ;
5. build web ;
6. build admin ;
7. démarrage Supabase local ;
8. application migrations ;
9. tests DB/RLS rapides ;
10. éventuellement Playwright smoke.


PR dev → main :
1. tous les contrôles précédents ;
2. tests DB/RLS complets ;
3. E2E principaux ;
4. vérification migrations ;
5. check absence secrets ;
6. build production ;
7. validation manuelle avant merge si période d’étude.


22. Workflows GitHub


ci.yml
- lint ;
- typecheck ;
- unit ;
- builds.


db.yml
- Supabase local ;
- migrations ;
- pgTAP / tests SQL ou tests intégration ;
- RLS.


e2e.yml
- Playwright ;
- parcours P1–P6, P8, P9 progressivement.


security.yml
- secret scanning natif GitHub ;
- audit dépendances ;
- vérification fichiers sensibles.


release.yml
- tag / version ;
- éventuellement enregistrement app_releases ;
- déploiement contrôlé selon stratégie finale.


23. Netlify + CI


Ne pas dépendre uniquement du build Netlify pour savoir qu’un commit est valide.


La CI GitHub constitue le contrôle de qualité.


Netlify sert à :
- preview ;
- staging ;
- production.


main ne doit être déployé qu’après CI verte.


24. Supabase local


Toutes les migrations sont testées via un reset complet :


supabase db reset


Ce reset doit être capable de reconstruire :
- extensions ;
- enums ;
- tables ;
- contraintes ;
- fonctions ;
- vues ;
- RLS ;
- catalogues seed.


Si un développeur a besoin d’effectuer manuellement 15 clics dans le dashboard après reset, l’infrastructure n’est pas suffisamment versionnée.


25. Migrations


Dossier :
supabase/migrations/


Nom :
YYYYMMDDHHMM_description.sql


Exemples :
202610051200_extensions.sql
202610051210_enums.sql
202610051220_profiles.sql


Aucune modification directe de production non reproduite en migration.


Si une urgence impose une action dashboard :
- noter l’action ;
- créer immédiatement une migration équivalente ;
- vérifier dev/staging.


26. Migrations destructives


Utiliser expand / migrate / contract.


Exemple changement de colonne :
Release A :
- ajouter nouvelle colonne nullable ;
- code lit ancien + nouveau / écrit nouveau.


Migration de données.


Release B :
- code utilise uniquement nouveau.


Release C :
- supprimer ancienne colonne.


Ne jamais supprimer une colonne dont le frontend production actif dépend encore.


27. Déploiement base


Staging :
- migration appliquée automatiquement ou semi-automatiquement après CI.


Production :
- migrations appliquées de manière contrôlée avant le frontend qui en dépend.


Règle :
migration backward-compatible avant déploiement frontend.


Les migrations destructives nécessitent :
- backup ;
- revue ;
- plan de retour ou forward-fix ;
- fenêtre contrôlée si l’étude est active.


28. Rollback


Frontend :
Netlify permet de revenir à un déploiement précédent.


Base :
ne pas compter sur un « down migration » automatique en production.


Préférer :
- migration forward-fix ;
- restauration backup uniquement en incident majeur ;
- migrations compatibles entre versions successives.


29. Sauvegardes — développement


Aucune donnée importante.


La base locale est jetable.


Staging :
données synthétiques seulement, donc restauration non critique.


30. Sauvegardes — expérimentation


Sur Supabase Free :
prévoir une sauvegarde externe régulière même si le fournisseur offre certains mécanismes de restauration.


Minimum recommandé pendant l’étude :
- dump avant chaque migration production importante ;
- dump au moins hebdomadaire ;
- export recherche pseudonymisé régulier ;
- vérification ponctuelle qu’un dump est restaurable.


Si Supabase Pro est activé :
- conserver malgré tout une sauvegarde externe périodique pendant l’étude.


31. Stockage des dumps


Jamais dans le dépôt Git.


Approche recommandée :
- archive compressée ;
- chiffrement avant stockage externe ;
- copie locale sécurisée ;
- copie dans un espace cloud privé dédié si retenu ;
- nom contenant date + environnement + version DB.


Exemple :
myrte_prod_2026-11-15_schema18.dump.enc


Rétention à définir avant l’étude selon protocole / confidentialité.


32. Export recherche vs backup


Ce sont deux objets différents.


Backup DB :
- restauration technique ;
- peut contenir des données produit complètes ;
- accès très restreint.


Export recherche :
- analyse ;
- pseudonymisé ;
- exclut les données inutiles ;
- participant_code ;
- version de schéma d’export.


Ne pas utiliser un dump complet PostgreSQL comme fichier d’analyse.


33. Données interdites dans Git


Même repo privé :
- dump production ;
- export participant ;
- consentements ;
- fichiers Forms ;
- e-mails ;
- notes d’entretien ;
- tokens ;
- captures contenant données privées.


Git contient :
- code ;
- migrations ;
- seeds synthétiques ;
- docs techniques sans secrets ;
- tests.


34. Seed


supabase/seed.sql contient uniquement :
- catalogues système ;
- faux utilisateurs si mécanisme local compatible ;
- séances fictives ;
- faux participants PTEST01, PTEST02 ;
- relations sociales factices.


Aucune copie de donnée réelle.


35. Données de démonstration


Préparer une petite cohorte synthétique stable permettant de tester :
- séance déplacée ;
- adaptation ;
- annulation ;
- spontanée ;
- bilan ;
- tendance ;
- Ami ;
- Ami proche ;
- override de partage ;
- support request ;
- participant étude ;
- admin.


Cela servira :
- développement ;
- QA ;
- screenshots ;
- Figma handoff ;
- démonstration orale.


36. Feature flags


Ne pas construire une plateforme complexe de feature flags.


Prévoir au maximum un app_config simple si besoin :
- study_mode_enabled ;
- maintenance_message ;
- min_supported_version ;
- feature_together_session éventuellement.


Les fonctionnalités centrales ne doivent pas dépendre de dizaines de flags.


37. Application admin — déploiement


Site Netlify distinct.


Route publique accessible techniquement mais inutilisable sans Auth + rôle admin.


À l’ouverture :
1. vérification session ;
2. vérification rôle admin via RPC / vue ;
3. refus générique si non autorisé ;
4. aucune donnée chargée avant validation.


38. MFA admin


MFA AAL2 obligatoire pour tout accès admin avant utilisation avec des données réelles.


Le bootstrap admin peut être développé avant activation effective du deuxième facteur, mais la gate serveur doit refuser aal1 dès que des données réelles sont accessibles.










Aucun mode dégradé « mot de passe seul » n’est acceptable pour l’expérimentation réelle.


39. Observabilité


MVP :
- technical_events pour événements applicatifs nettoyés ;
- logs Supabase ;
- logs Netlify ;
- logs Edge Functions.


Pas de plateforme externe de télémétrie utilisateur au premier jour.


Si un outil externe type Sentry est ajouté plus tard :
- configuration de masquage PII ;
- vérification RGPD ;
- aucune capture de champs personnels ;
- décision documentée.


40. Error boundaries frontend


web et admin doivent avoir :
- ErrorBoundary globale ;
- ErrorBoundary autour des zones critiques si utile ;
- écran de récupération ;
- identifiant d’erreur technique ;
- possibilité de réessayer.


L’erreur envoyée au backend contient :
- error_code ;
- app_version ;
- route logique ;
- type de navigateur général si utile ;
- pas de contenu utilisateur libre.


41. Santé du backend


L’application peut disposer d’un check léger :
- API atteignable ;
- version DB attendue ;
- fonctions critiques disponibles.


Ne pas exécuter une batterie de diagnostic à chaque chargement utilisateur.


Admin peut afficher :
- statut récent ;
- dernier job ;
- dernière erreur ;
- version.


42. Web Push — environnements


Chaque environnement possède ses propres clés VAPID.


Ne jamais réutiliser production pour local/staging si cela crée une confusion d’abonnement.


Push local/staging :
- destinataires test uniquement.


Production :
- subscriptions réelles.


43. Resend — environnements


Local :
- pas d’envoi réel nécessaire.


Staging :
- adresse(s) de test autorisées ;
- domaine / sous-domaine de test si utile.


Production :
- SMTP Supabase Auth via Resend ;
- domaine vérifié ;
- expéditeur Myrte cohérent.


Ne pas exposer la Resend API key au navigateur.


44. DNS / domaine


À préparer avant production :
- DNS Netlify ;
- SPF / DKIM Resend ;
- éventuellement DMARC ;
- HTTPS ;
- sous-domaines web/admin.


Les détails exacts seront réalisés lorsque le domaine public de Myrte sera choisi.


45. Browser cache / PWA update


Le service worker utilise des assets versionnés.


Règle :
- nouvelle version détectée ;
- prompt « Une nouvelle version de Myrte est disponible » ;
- pas de reload forcé pendant formulaire ;
- après acceptation, update puis reload contrôlé.


Pendant l’étude :
app_version doit être mise à jour après activation.


46. Maintenance


Si maintenance prévue :
- app_config peut afficher message ;
- opérations d’écriture critiques peuvent être désactivées proprement ;
- brouillons locaux conservés ;
- ne pas afficher un faux succès.


47. Stratégie de releases pendant l’étude


Avant démarrage :
- geler une version candidate ;
- QA complète ;
- tag.


Pendant étude :
- ne pas déployer des nouveautés esthétiques ou fonctionnelles chaque jour ;
- corrections critiques autorisées ;
- chaque changement versionné ;
- documenter impact possible sur protocole ;
- éviter de changer le moteur de tendances sans version d’algorithme.


48. Releases du moteur de tendances


algorithm_version indépendante ou liée à la version app.


Exemple :
trend-v1.


Si seuil ou logique change :
trend-v2.


Une tendance conserve toujours algorithm_version d’origine.


Ne jamais recalculer silencieusement l’historique avec une nouvelle règle sans le documenter.


49. Releases DB


Créer une notion de schema version via migrations.


Pas besoin d’une table custom si l’historique Supabase migrations suffit, mais l’admin peut afficher la dernière migration appliquée si accessible.


50. TypeScript généré


Après migrations :
générer les types Supabase.


Le fichier généré est versionné.


CI peut vérifier qu’il est à jour :
- migration change ;
- génération types ;
- git diff doit être propre.


Cela évite les décalages entre frontend et DB.


51. Zod vs DB


Zod :
- UX ;
- validation immédiate ;
- messages lisibles.


PostgreSQL :
- intégrité finale.


Une contrainte critique ne doit jamais exister seulement en Zod.


Exemples DB obligatoires :
- feeling -5..5 ;
- min <= normal ;
- contraintes session spontaneous/planned ;
- FK ;
- unicités.


52. API client


Ne pas appeler Supabase directement au hasard dans tous les composants React.


Architecture :
UI
→ hooks/features
→ repository / query functions
→ Supabase client/RPC.


Bénéfices :
- tests ;
- typage ;
- centralisation ;
- migrations futures plus simples ;
- moins de logique data dans JSX.


53. Organisation frontend par feature


apps/web/src/
- app/
- features/
  - auth/
  - onboarding/
  - home/
  - week/
  - sessions/
  - tracking/
  - circle/
  - profile/
  - study/
  - notifications/
- routes/
- components/
- lib/


apps/admin/src/
- app/
- features/
  - dashboard/
  - participants/
  - h1/
  - h2/
  - study/
  - exports/
  - technical/
- routes/
- components/
- lib/


Éviter un dossier « components » géant contenant toute l’application.


54. État client


TanStack Query :
- état serveur.


React Hook Form :
- état des formulaires.


State local React :
- UI locale.


Context :
- thème ;
- auth wrapper si nécessaire ;
- éléments transversaux limités.


Pas de Redux au MVP sauf besoin démontré.


55. Brouillons Dexie


Package dédié ou module :
packages/domain / app web.


Stores :
- sessionDrafts ;
- resultDrafts ;
- weeklyReviewDrafts ;
- supportDrafts si conservé.


Clé :
user_id + draft_type + entity_id éventuel.


Nettoyage :
- logout ;
- sauvegarde succès ;
- expiration 7 jours.


56. Tests front


Vitest + Testing Library :
- composants ;
- hooks ;
- règles d’affichage.


Playwright :
- E2E web ;
- E2E admin.


Axe / outil équivalent possible dans tests automatisés d’accessibilité, mais ne remplace pas les tests manuels clavier / lecteur d’écran.


57. Quality gates


Avant merge dev :
- lint ;
- typecheck ;
- unit ;
- build.


Avant main :
- précédents ;
- DB/RLS ;
- E2E critiques ;
- no secrets ;
- migrations propres.


Avant expérimentation :
- checklist Go/No-Go du document QA ;
- audit sécurité ;
- backup ;
- export recherche test ;
- PWA / notifications ;
- Figma / accessibilité ;
- version figée ;
- audit qualité web pré-production terminé avec aucun P0 ouvert et tout P1 traité ou explicitement accepté.


58. README du futur repo


Doit contenir :
- objectif Myrte ;
- prérequis ;
- installation ;
- démarrage local ;
- Supabase local ;
- variables env ;
- commandes ;
- tests ;
- architecture ;
- migrations ;
- déploiement ;
- sécurité ;
- liens vers docs.


Ne pas mettre de données de mémoire sensibles dans README.


59. Scripts développeur


Prévoir des scripts simples :
- dev ;
- dev:web ;
- dev:admin ;
- db:start ;
- db:reset ;
- db:types ;
- test ;
- test:db ;
- test:e2e ;
- check ;
- build.


Sous Windows, des wrappers .bat facultatifs pourront être ajoutés pour démarrer l’environnement sans mémoriser toutes les commandes, mais la source de vérité reste les scripts package.json.


60. Dépendances


Principe :
- peu de dépendances ;
- bibliothèques maintenues ;
- pas de package pour une fonction triviale ;
- lockfile pnpm versionné ;
- Renovate/Dependabot pourra être activé plus tard.


Pendant étude :
ne pas faire de mises à jour majeures automatiques.


61. Documentation


docs/ peut contenir des versions Markdown opérationnelles :
- architecture ;
- database ;
- security ;
- research-events ;
- deployment ;
- testing.


Le Drive reste la documentation de conception / mémoire.
Le repo contient la documentation nécessaire pour développer et exploiter le code.


Ne pas dupliquer inutilement des centaines de pages : le handoff final transformera les décisions stabilisées en documents techniques concis.


62. Décision finale d’architecture de dépôt


Retenue :
- monorepo pnpm ;
- apps/web ;
- apps/admin ;
- packages partagés ;
- Supabase versionné dans le même repo ;
- dev → staging ;
- main → production ;
- Netlify pour les deux frontends ;
- Supabase comme backend ;
- GitHub Actions pour CI ;
- migrations comme unique source de vérité DB ;
- backups externes pendant expérimentation.


63. Prochaine étape


Les fondations techniques avant code sont désormais largement définies.


Travail encore utile avant audit DA/Figma :
1. formaliser les parcours de données sensibles et la politique de conservation/suppression ;
2. préparer le plan de backup/restauration détaillé ;
3. définir les données exactes de démonstration / scénarios tests ;
4. préparer le futur pack de handoff audit/design sans l’envoyer encore.


Après Figma :
- revue schéma ↔ écrans ;
- migrations SQL ;
- création repo ;
- développement.




64. Cycle de vie des données / backups


Un document dédié a été créé :
« Myrte — Cycle de vie des données, sauvegardes et restauration — v0.1 ».


Il devient la référence opérationnelle pour :
- brouillons locaux ;
- suppression / retrait ;
- exports utilisateur / recherche ;
- sauvegardes production ;
- restauration ;
- chiffrement ;
- purge des données techniques ;
- distinction produit / recherche / backup.


Décisions déjà retenues :
- brouillons locaux : 7 jours ;
- invite tokens : 7 jours par défaut ;
- technical_events : cible opérationnelle 30 jours ;
- notification_jobs terminés : purge technique cible autour de 30 jours ;
- backup externe au moins hebdomadaire pendant l’étude et avant migration importante ;
- aucun dump production dans Git ;
- exercice de restauration obligatoire avant expérimentation.


Les durées juridiques / recherche finales restent à aligner avec la notice participant avant le Go.




65. Jeu de données synthétique


Un document dédié a été créé : « Myrte — Jeu de données synthétique et scénarios de démonstration — v0.1 ».


Il devient la référence pour :
- seed local ;
- données Figma ;
- tests Playwright ;
- tests RLS ;
- captures ;
- démonstration de soutenance.


Les profils PTEST01 à PTEST08 couvrent parcours nominal, reports, adaptations, spontanées, H2, confidentialité, raison récurrente, faible activité et pratique stable. Les comptes admin fictifs couvrent les rôles recherche / technique.


Aucune donnée réelle de participant ne doit être utilisée en staging ou démonstration.


66. Référence privacy-by-design


Le document « Myrte — Confidentialité, RGPD et minimisation des données — v0.1 » complète l’architecture projet.


Conséquences développement :
- aucune donnée médicale explicite dans les seeds ;
- aucun texte libre participant dans logs, analytics ou fixtures ;
- staging uniquement synthétique ;
- tout nouveau SDK analytics / observabilité déclenche une revue privacy ;
- aucune nouvelle catégorie de données sensibles n’est ajoutée sans décision documentée.


67. Référence backlog / ordre de développement


Le document « Myrte — Plan de développement et backlog — v0.1 » fixe désormais l’ordre recommandé des epics/sprints après Figma.


L’architecture doit permettre ce découpage sans imposer de développement prématuré des fonctions niveau C. Les gates CI/RLS/QA prévues dans ce document restent applicables à chaque sprint.


68. Référence threat model / sécurité


Le document « Myrte — Threat model et sécurité applicative — v0.1 » complète l’architecture.


Conséquences obligatoires :
- grants PostgreSQL versionnés avec les policies RLS ;
- vues exposées security_invoker=true ;
- fonctions SECURITY DEFINER exceptionnelles et auditées ;
- schéma private pour les tables internes lorsque pertinent ;
- MFA aal2 obligatoire pour admin ;
- headers CSP / anti-clickjacking versionnés ;
- service worker limité aux assets statiques ;
- tests secrets / RLS / vues / admin dans la CI.


69. Netlify headers


Prévoir dans le repo une configuration versionnée des headers de sécurité pour apps/web et apps/admin.


L’admin peut utiliser une CSP plus stricte que web si les dépendances le permettent.


70. CI sécurité renforcée


Ajouter aux quality gates :
- vérifier qu’aucune vue exposée n’est security definer involontairement ;
- vérifier grants attendus ;
- tester admin aal1 refusé / aal2 autorisé ;
- inspecter bundle pour noms/secrets interdits ;
- vérifier absence de cache Data API dans service worker.




71. Issue GitHub pré-production


Le futur repo doit contenir une issue maître récurrente :
« Audit qualité web — YYYY-MM-DD ».


La procédure exacte est conservée dans :
« Myrte — Issue future — Audit qualité web avant production ».


L’audit doit inspecter le dépôt réel et ne doit pas se contenter de la documentation de conception.
72. Décisions pré-code de simplification
Les choix suivants sont verrouillés avant développement afin d’éviter de rediscuter l’architecture dans chaque issue.
72.1 Schéma private
Placer dès les premières migrations dans private les tables sans besoin de lecture directe navigateur :
- admin_roles ;
- admin_audit_log ;
- technical_events ;
- notification_jobs ;
- invite_tokens ;
- study_participants ;
- study_actions ;
- study_event_log ;
- helpers internes.
Le navigateur passe par vues/RPC contrôlées lorsqu’un accès est nécessaire.
72.2 Frontend vers backend
Règle simple :
- CRUD propriétaire simple et sûr → PostgREST via repository/query functions ;
- opération atomique, transition métier ou permission complexe → RPC PostgreSQL ;
- secret, appel externe, Web Push ou tâche nécessitant un contexte serveur → Edge Function.
Ne pas construire un backend parallèle Node/Express.
72.3 Tests SQL/RLS
Outil retenu : Supabase CLI + pgTAP via supabase test db.
Les tests couvrent structure, contraintes, fonctions/RPC et RLS, avec au minimum un cas autorisé et un cas refusé pour chaque permission critique.
72.4 Observabilité
Pas de Sentry ou autre plateforme externe par défaut au MVP.
Commencer avec technical_events nettoyés + logs Supabase/Netlify/Edge Functions.
Un outil externe ne sera ajouté que si un besoin réel apparaît et après revue privacy.
72.5 Suppression
Hard delete par défaut lorsqu’aucune raison fonctionnelle ou légale de conservation n’existe.
Soft delete uniquement lorsqu’un besoin précis, documenté et testé le justifie.
72.6 Rappels de séance
Pour simplifier le MVP :
- seulement les séances avec date + heure précise ;
- un seul rappel ;
- 30 minutes avant ;
- toggle global Rappels de séance ;
- pas de personnalisation du délai au MVP ;
- les séances À placer ou seulement datées restent dans À faire sans push supplémentaire.
Le bilan hebdomadaire conserve l’heure choisie par l’utilisateur.
72.7 Types et accès data
Les types relationnels Supabase sont générés et versionnés.
Ne pas dupliquer manuellement les types DB.
Les composants React n’appellent pas Supabase directement : accès via repository/query functions.
72.8 ORM
Aucun ORM au MVP. Le schéma PostgreSQL est défini par migrations SQL Supabase, les types sont générés depuis la base, et les accès passent par PostgREST/RPC. Ne pas ajouter Prisma/Drizzle ou équivalent sans besoin démontré.
72.9 Internationalisation
Le MVP est en français. Conserver locale/timezone dans le profil pour l’avenir, mais ne pas installer de framework i18n au bootstrap. Les textes réutilisés ou sensibles peuvent être centralisés proprement sans construire un système multilingue prématuré.
72.10 Documentation des composants
Pas de Storybook obligatoire au bootstrap. Figma reste la source design et les composants sont vérifiés dans l’application, les tests et éventuellement une route/dev playground légère. Storybook ne sera ajouté que si la bibliothèque de composants devient assez importante pour justifier son coût.
72.11 Dates et fuseaux
PostgreSQL stocke les timestamps en UTC et profile.timezone conserve le fuseau IANA. L’affichage utilise la locale/timezone utilisateur. Éviter plusieurs bibliothèques de dates : APIs natives/Intl d’abord, une seule bibliothèque spécialisée seulement si un besoin réel apparaît.
72.12 Contrat de routes web et deep links
Les routes doivent rester stables et directement utilisables par les notifications/deep links.
Web :
- /connexion ;
- /inscription ;
- /onboarding ;
- /accueil ;
- /semaine ;
- /seances/:sessionId ;
- /suivi/historique ;
- /suivi/bilans ;
- /suivi/tendances ;
- /cercle ;
- /cercle/:relationId ;
- /profil ;
- /parametres/confidentialite ;
- /parametres/notifications ;
- /parametres/donnees ;
- /etude lorsque study_mode_enabled ;
- /aide et pages légales.
Admin, sur site séparé :
- / ;
- /participants ;
- /participants/:participantCode ;
- /h1 ;
- /h2 ;
- /etude ;
- /technique ;
- /exports ;
- /parametres.
Les URLs n’exposent jamais e-mail ou texte libre. Les routes profondes doivent survivre à un refresh Netlify.
72.13 Langue du code et de l’interface
Interface utilisateur : français pour le MVP.
Identifiants code, API, SQL, événements et noms de fichiers techniques : anglais cohérent afin d’éviter un mélange de conventions.
Le vocabulaire produit français reste centralisé et conforme à la microcopie validée.
72.14 Styling frontend
Retenue : CSS custom properties + CSS Modules natifs Vite.
- tokens globaux sémantiques dans packages/ui ;
- styles de composants en *.module.css ;
- pas de Tailwind au MVP ;
- pas de Sass/Less ;
- pas de CSS-in-JS ;
- éviter les valeurs couleur/spacing arbitraires hors tokens lorsqu’un token existe.
Objectif : refléter directement le design system Figma avec le moins de couches techniques possible.
72.15 Primitives accessibles
HTML natif en priorité.
Utiliser Radix Primitives uniquement lorsque le comportement natif est insuffisant :
- Dialog / AlertDialog ;
- Popover / DropdownMenu ;
- Select lorsque le select natif ne suffit pas ;
- Tabs ;
- Switch ;
- Checkbox / RadioGroup si nécessaire ;
- Tooltip ;
- Toast.
Drawer / bottom sheet = composition du primitive Dialog, pas une bibliothèque supplémentaire.
Ne pas introduire une seconde bibliothèque générale de primitives en parallèle.
72.16 Dates et formulaires complexes
Pour le MVP, préférer input date/time natif avec wrapper Myrte accessible. Pas de datepicker/calendrier JS supplémentaire par défaut.
Un calendrier desktop personnalisé ne sera ajouté que si l’audit/Figma démontre un gain UX suffisamment important pour justifier la complexité.
Pas de command palette/combobox générique tant qu’un cas d’usage réel ne l’exige pas.
72.17 Motion
Animations/transitions CSS légères uniquement au MVP, avec prefers-reduced-motion.
Pas de Motion/Framer Motion ou bibliothèque d’animation générale sans besoin démontré.
72.18 Environnements Supabase sur plan Free
Organisation retenue :
- développement quotidien : Supabase local via CLI ;
- projet cloud 1 : staging, données exclusivement synthétiques, cible de dev ;
- projet cloud 2 : production, créé/configuré au plus tard avant le pilote réel, cible de main.
Ne pas utiliser Supabase Branching/Preview Branches dans l’architecture gratuite du MVP.
Les previews frontend Netlify ne reçoivent jamais de credentials production ; lorsqu’un backend est nécessaire, elles utilisent staging avec données synthétiques ou des tests locaux/CI.
Les migrations versionnées restent l’unique source de vérité entre local, staging et production.
Le choix Free vs Pro reste une gate d’exploitation avant expérimentation, principalement selon disponibilité, pauses et garanties de sauvegarde ; il ne change pas l’architecture.
72.19 Workflow Git/GitHub
Branches protégées : dev et main.
Workflow :
- créer une branche courte depuis dev pour chaque issue ;
- noms recommandés : feat/<issue>-<slug>, fix/<issue>-<slug>, chore/<issue>-<slug> ;
- ouvrir une PR vers dev ;
- merge uniquement quand les checks applicables sont verts ;
- squash merge par défaut ;
- promotion vers production par PR dédiée dev → main ;
- aucun push direct sur main ;
- aucun push direct sur dev une fois les protections activées.
Une PR UI inclut captures/description des états concernés. Une PR DB décrit migrations, RLS/grants et rollback ou stratégie de correction. Une PR touchant privacy/sécurité indique explicitement l’impact.
72.20 Titres et historique
Pas besoin d’imposer Conventional Commits à chaque commit de travail.
En revanche le titre final de PR/squash utilise un préfixe simple : feat:, fix:, chore:, docs:, test:, refactor:, perf:, security:.
Cela garde un historique lisible sans compliquer le travail quotidien.
72.21 Versionnement applicatif
SemVer simple en 0.x pendant le MVP.
- correctif sans changement attendu du protocole : patch ;
- changement fonctionnel compatible : minor ;
- changement expérimental majeur : nouvelle minor documentée, tant que le projet reste en 0.x.
Chaque version déployée pendant l’étude possède tag Git, git_sha, app_version et, si pertinent, algorithm_version distincte.
72.22 Lint et formatage
- ESLint flat config ;
- TypeScript strict ;
- règles React Hooks ;
- règles JSX/accessibilité via plugin adapté ;
- Prettier local avec version exacte verrouillée ;
- format:check et lint exécutés dans pnpm check/CI.
Pas de Husky/lint-staged obligatoire au bootstrap : les hooks locaux peuvent être ajoutés plus tard si utiles, mais la CI reste l’autorité.
72.23 Stratégie de tests frontend/E2E
- Vitest + Testing Library pour fonctions pures, hooks et composants ;
- Playwright pour parcours web/admin ;
- @axe-core/playwright pour détection automatisée de problèmes a11y sur les écrans critiques ;
- Supabase local + seed synthétique pour les E2E/CI nécessitant le backend ;
- pas de données staging/prod requises pour faire passer la CI.
Ne pas imposer un pourcentage global de couverture. La couverture attendue se juge par risques et flux critiques.
72.24 Matrice CI simplifiée
Sur chaque PR vers dev :
- format check ;
- lint ;
- typecheck ;
- unit ;
- build web/admin ;
- tests DB/RLS ;
- E2E critiques Chromium.
Avant promotion dev → main :
- mêmes checks ;
- E2E critiques Chromium + Firefox + WebKit lorsque supportés ;
- audit a11y automatisé ;
- migrations/types propres ;
- no secrets.
Les cas iOS/PWA/Web Push nécessitant un vrai appareil restent dans la checklist manuelle pré-expérimentation.
72.25 Mocks et visual regression
Pas de MSW obligatoire au bootstrap : préférer fonctions métier pures, mocks de repositories ciblés et Supabase local pour les tests intégrés.
Pas de service payant de visual regression/Chromatic/Percy au MVP. Des screenshots Playwright ciblés peuvent être ajoutés après stabilisation Figma si un risque visuel précis le justifie.
72.26 Profil et fichiers utilisateur
Aucun upload d’avatar dans le MVP.
Le profil utilise display_name + initiales générées côté UI.
Conséquences :
- pas de bucket Supabase Storage pour avatars ;
- pas de pipeline image/redimensionnement ;
- pas de modération de fichiers ;
- pas de CDN utilisateur à gérer.
Un avatar pourra être ajouté plus tard sans modifier le cœur du modèle métier.
72.27 Social sans texte libre
Les encouragements utilisent uniquement quick_reaction_key prédéfinis.
Les demandes de soutien ne contiennent aucun contexte libre.
Les réponses utilisent uniquement response_reaction_key/type prédéfini.
Aucune mini-messagerie, aucun message_text/context_text/response_message dans le MVP.
72.28 Realtime
Aucun Supabase Realtime dans le MVP utilisateur, social, étude ou admin.
- utilisateur : refresh/navigation/invalidation TanStack Query ;
- admin : polling 60 s sur les vues actives ;
- après action locale : invalidation immédiate des queries concernées.
Toute activation future de Realtime doit être justifiée, autorisée et testée séparément.
72.29 Autosave et écritures
Pas d’autosave serveur silencieux dans les formulaires métier.
- l’utilisateur valide explicitement ;
- les brouillons critiques restent dans Dexie ;
- après succès serveur, le brouillon local est supprimé ;
- un bouton en cours d’envoi empêche le double submit.
Les écritures importantes ne sont pas optimistes par défaut : confirmation serveur puis invalidation des queries.
72.30 Conflits multi-appareils
Pour Session, préférences de partage/confidentialité et autres objets où l’écrasement serait significatif :
- le client conserve updated_at lu à l’ouverture ;
- l’écriture transmet expected_updated_at ou ajoute une condition équivalente ;
- si aucune ligne ne correspond / la version a changé, retourner un code conflict ;
- l’UI explique que la donnée a été modifiée ailleurs et propose recharger.
Pour préférences triviales sans risque significatif, last-write-wins peut rester acceptable.
72.31 Pagination
Pas de scroll infini.
- Historique : lots de 25 + action « Voir plus » ;
- activité récente du Cercle : derniers éléments utiles, chargement borné ;
- admin : listes bornées, 50 éléments maximum par page lorsque nécessaire.
La pagination offset/limit suffit au MVP compte tenu du volume attendu. Un curseur ne sera introduit que si les mesures montrent un problème.
72.32 Backups production
Outil de chiffrement retenu : age.
Flux : pg_dump → compression → chiffrement age → checksum → copie dans My Drive > « Myrte — Backups chiffrés — PRIVÉ » → suppression des temporaires en clair.
La clé privée age reste séparée du repo et du Drive.
Fréquence minimale pendant l’étude : hebdomadaire + avant migration importante.
Un exercice de restauration dans un environnement isolé reste obligatoire avant le Go.
72.33 Versions du bootstrap technique — snapshot du 5 octobre 2026
Le premier bootstrap code utilise les versions stables vérifiées à cette date :
- Node.js 24.21.0 LTS ;
- React / React DOM 19.3.0 ;
- TypeScript 7.0.2 ;
- Vite 8.3.2 ;
- @vitejs/plugin-react 6.1.1 ;
- React Router 8.4.0 ;
- TanStack Query 5.104.0 ;
- React Hook Form 7.89.0 ;
- Zod 4.6.5 ;
- @supabase/supabase-js 2.117.2 ;
- Vitest 5.0.3 ;
- Playwright 1.63.0 ;
- @axe-core/playwright 4.13.0 ;
- vite-plugin-pwa 1.3.0 ;
- Dexie 4.4.6 ;
- ESLint 10.10.0 ;
- Prettier 3.9.9.
Ces versions sont verrouillées au bootstrap/lockfile. Une mise à jour ultérieure est une maintenance explicite, pas une réinitialisation automatique par une IA.
72.34 Développement parallèle à la DA
Le Sprint technique 0 et les fondations backend peuvent avancer avant validation Figma lorsqu’ils ne figent aucun choix visuel : repo, tooling, routes, Supabase local, migrations, RLS, tests, auth, repositories, seed synthétique, PWA technique et CI.
En revanche, composants UI finaux, composition d’écrans, tokens visuels définitifs, logo, typographie, iconographie et micro-interactions visuelles attendent les arbitrages audit/Figma.
Le code provisoire de shell doit rester neutre et remplaçable.
73. Catalogue des futures issues
Le document « Myrte — Catalogue des issues futures et gates — v0.1 » pré-écrit les tickets GitHub à matérialiser lorsque le dépôt existera. Il complète le backlog sans le remplacer.
Règle : rechercher une issue existante avant création et ne pas créer rétroactivement une issue pour une tâche déjà terminée.