# Copie documentaire — Myrte — Catalogue des issues futures et gates — v0.1

Source modifiable : https://docs.google.com/document/d/1hRtS-olpCgeJqQrp9QKvwGdVtlHxSLiLWU3GgYNefRc/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — CATALOGUE DES ISSUES FUTURES ET GATES — v0.1
Statut : préparation des futures issues GitHub avant création du dépôt.
Principe : ce document pré-écrit les tâches importantes. Aucune issue GitHub n’est créée tant que le dépôt Myrte n’existe pas. Au moment de créer le repo, rechercher d’abord les issues existantes et ne créer que les tâches encore pertinentes ou non terminées.


1. Règles de matérialisation GitHub
Chaque issue future doit contenir :
- un titre stable ;
- une priorité P0 à P4 ;
- une phase ;
- les dépendances ;
- un objectif clair ;
- une checklist de travail ;
- les critères de fin ;
- les éléments explicitement hors périmètre ;
- les documents sources concernés.
Ne pas créer plusieurs issues pour le même problème.
Une tâche déjà terminée avant la création du repo n’a pas besoin d’être recréée artificiellement comme issue historique.
Les décisions prises dans une issue ne modifient pas silencieusement les documents maîtres : toute décision structurante doit être répercutée dans la source de vérité correspondante.


Labels proposés :
type:design
type:feature
type:tech
type:security
type:privacy
type:research
type:qa
type:ops
area:web
area:admin
area:database
area:pwa
area:social
priority:P0 à priority:P4


Milestones proposés :
M0 — Audit / Figma
M1 — Fondations techniques
M2 — Noyau H1
M3 — Cercle / Étude / Admin
M4 — Hardening / Go-No-Go
M5 — Pilote / Expérimentation


2. Issues pré-design


ISSUE DES-01 — Audit UX/UI/accessibilité complet de Myrte
Priorité : P0
Phase : M0
Objectif : auditer les parcours réels avant production graphique finale.
À faire :
- auditer architecture de l’information, navigation mobile et desktop ;
- auditer Accueil, Ma semaine, séance, post-séance, Historique, Bilans, Tendances, Cercle, paramètres, Étude et admin ;
- vérifier états vide, erreur, loading, offline ;
- vérifier responsive, clavier, focus, contrastes, reflow et dark mode ;
- classer les problèmes BLOQUANT / IMPORTANT / SOUHAITABLE ;
- pour chaque problème, fournir problème, cause, proposition, impact produit et impact développement.
DoD :
- aucun écran majeur ignoré ;
- aucune décision fonctionnelle modifiée silencieusement ;
- les propositions incompatibles avec H1/H2, privacy ou sécurité sont clairement signalées.
Hors périmètre :
- dessiner directement les écrans finaux ;
- modifier les hypothèses scientifiques.


ISSUE DES-02 — Challenger la direction artistique et les règles existantes
Priorité : P0
Phase : M0
Objectif : éviter de transformer la charte actuelle ou les règles déjà écrites en contraintes absurdes simplement parce qu’elles existent.
Règle obligatoire :
si une règle de DA, UX ou présentation paraît mauvaise, incohérente, artificielle, datée, difficile à coder, nuisible à l’accessibilité ou contraire au positionnement de Myrte, l’IA design ne doit PAS l’appliquer aveuglément.
Elle doit :
- citer la règle actuelle ;
- expliquer précisément ce qui pose problème ;
- montrer les conséquences concrètes ;
- proposer l’alternative recommandée ;
- expliquer pourquoi cette alternative est meilleure ;
- préciser les compromis et les impacts ;
- si utile, proposer une option intermédiaire ;
- tester la proposition sur de vrais écrans.
Une règle contestée ne doit être modifiée silencieusement.
Les règles produit, recherche, privacy et sécurité verrouillées ne deviennent pas librement modifiables : si la solution visuelle semble nécessiter de les changer, le point doit remonter comme proposition d’arbitrage.
DoD :
- les règles faibles sont challengées au lieu d’être reproduites ;
- aucune préférence esthétique n’est présentée comme vérité scientifique ;
- la solution finale est justifiée par l’usage réel.


ISSUE DES-03 — Finaliser la direction artistique Myrte
Priorité : P0
Phase : M0
Dépend de : DES-01, DES-02
Objectif : définir une identité visuelle durable, identifiable et réaliste à implémenter.
À faire :
- concept directeur ;
- palette light et dark ;
- typographies et type scale ;
- spacing ;
- radii ;
- borders ;
- elevation ;
- iconographie ;
- motion ;
- règles responsive ;
- règles accessibilité ;
- traitement visuel des états de séance ;
- traitement admin desktop.
DoD :
- fonctionnement clair/sombre ;
- contraste compatible avec WCAG 2.2 AA visé ;
- pas de dépendance à un gradient, glow ou effet de mode ;
- application reconnaissable sans ressembler à un dashboard SaaS générique.


ISSUE DES-04 — Concevoir et valider le logo et le système d’identité
Priorité : P1
Phase : M0
Dépend de : DES-03 suffisamment avancée
À faire :
- explorer plusieurs concepts réellement distincts ;
- tester symbole seul et logotype ;
- tester monochrome, light, dark, 16–24 px ;
- favicon ;
- PWA 192/512 ;
- maskable ;
- clearspace et taille minimale ;
- documenter les usages interdits.
DoD :
- SVG de référence ;
- aucun cliché fitness/médical/IA générique ;
- lisibilité petite taille vérifiée.


ISSUE DES-05 — Construire le design system Figma
Priorité : P0
Phase : M0
Dépend de : DES-03
À faire :
- foundations ;
- variables/tokens ;
- composants ;
- variants ;
- états interactifs ;
- états erreur/loading/disabled/offline ;
- dark mode ;
- règles responsive ;
- focus et accessibilité ;
- composants communs session, formulaires, navigation, overlays et feedback.
DoD :
- composants utilisables par les écrans réels ;
- aucune bibliothèque de cartes décoratives inutile ;
- noms de composants cohérents avec le vocabulaire produit.


ISSUE DES-06 — Prototyper les parcours prioritaires
Priorité : P0
Phase : M0
Dépend de : DES-05
Parcours :
- P1 première prise en main ;
- P2 organiser une semaine ;
- P3 renseigner la réalité ;
- P4 bilan et ajustement ;
- P5 tendance ;
- P6 soutien social ;
- P8 confidentialité ;
- P9 Étude.
À faire :
- frames principales 390 et 1440 ;
- vérifier 360, 768, 1024 ;
- light/dark ;
- états principaux ;
- données synthétiques PTEST.
DoD :
- parcours cliquables ;
- aucun écran indispensable sans état vide/erreur/loading ;
- mobile et desktop ne sont pas de simples copies redimensionnées.


ISSUE DES-07 — Revue Figma ↔ produit ↔ données ↔ permissions
Priorité : P0
Phase : M0
Dépend de : DES-06
Objectif : empêcher que Figma invente des objets impossibles ou oublie les règles serveur.
À faire :
- chaque donnée affichée existe dans le modèle ;
- chaque action a une règle métier ;
- chaque vue sociale respecte les permissions ;
- aucun écran ne demande une donnée volontairement exclue ;
- vérifier admin pseudonymisé ;
- vérifier offline ;
- vérifier tendances et preuves ;
- vérifier Study.
DoD :
- liste des écarts corrigée ;
- feu vert pour migrations et développement.


3. Issues fondations techniques


ISSUE TECH-00 — Bootstrap du monorepo Myrte
État préparatoire : DÉMARRÉ HORS GITHUB le 5 octobre 2026. Un snapshot local/Drive existe ; l’issue GitHub réelle sera créée au moment du premier push et reprendra uniquement les éléments encore à faire.
Priorité : P0
Phase : M1
À faire :
- pnpm workspaces ;
- apps/web ;
- apps/admin ;
- packages/ui, domain, database, config, test-utils ;
- React + TypeScript + Vite ;
- React Router ;
- TanStack Query ;
- React Hook Form + Zod ;
- ESLint ;
- Vitest ;
- Playwright ;
- Supabase CLI ;
- GitHub Actions ;
- README ;
- .env.example ;
- scripts dev/check/build/test ;
- préserver un shell visuel neutre jusqu’à validation DA/Figma ;
- revue critique obligatoire au premier passage Claude Code : signaler architecture, dépendance ou abstraction améliorable avant de la remplacer.
DoD :
- clone → install → dev fonctionne ;
- web et admin buildent ;
- CI verte ;
- Supabase local démarre ;
- aucune donnée réelle.


ISSUE DB-01 — Créer les migrations initiales et le schéma private
Priorité : P0
Phase : M1
Dépend de : TECH-00, DES-07
Décision pré-code :
placer dans le schéma private dès le départ les tables qui n’ont pas besoin d’un accès navigateur direct :
- admin_roles ;
- admin_audit_log ;
- technical_events ;
- notification_jobs ;
- invite_tokens ;
- study_participants ;
- study_actions ;
- study_event_log ;
- helpers internes.
Les accès nécessaires passent par RPC/vues contrôlées.
À faire :
- enums ;
- tables ;
- contraintes ;
- indexes ;
- private schema ;
- migrations reproductibles ;
- seed catalogue ;
- types TypeScript générés.
DoD :
- db reset reconstruit tout ;
- types générés à jour ;
- aucun accès browser inutile vers private.


ISSUE SEC-02 — Implémenter RLS, GRANT et primitives de sécurité
Priorité : P0
Phase : M1
Dépend de : DB-01
À faire :
- deny by default ;
- grants anon/authenticated explicites ;
- policies owner ;
- social via vues/RPC minimales ;
- security_invoker=true sur vues exposées ;
- SECURITY DEFINER exceptionnel ;
- search_path fixé ;
- revoke execute from public ;
- tests négatifs.
DoD :
- utilisateur A ne lit/modifie jamais B sans droit ;
- block et overrides testés ;
- service_role absente du frontend.


ISSUE TEST-03 — Mettre en place les tests SQL/RLS avec Supabase CLI + pgTAP
Priorité : P0
Phase : M1
Dépend de : DB-01, SEC-02
Décision pré-code :
utiliser la voie native Supabase CLI avec pgTAP et la commande supabase test db pour les tests SQL, contraintes, fonctions et RLS.
À faire :
- structure supabase/tests ;
- helpers d’authentification de comptes test ;
- tests policies positives et négatives ;
- tests RPC ;
- tests contraintes ;
- exécution CI.
DoD :
- test:db exécutable localement et en CI ;
- toute policy critique possède au moins un test refus + un test autorisé.


ISSUE AUTH-04 — Auth utilisateur et MFA admin AAL2
Priorité : P0
Phase : M1
Dépend de : TECH-00, SEC-02
À faire :
- e-mail + mot de passe ;
- vérification e-mail ;
- reset password ;
- sessions ;
- Resend SMTP ;
- rôle admin contrôlé côté serveur ;
- MFA admin AAL2 obligatoire avant données réelles.
DoD :
- aucun admin aal1 ne peut accéder aux données admin ;
- aucune autorisation critique basée sur raw_user_meta_data.


ISSUE DATA-05 — Seed synthétique et fixtures communes
Priorité : P0
Phase : M1
Dépend de : DB-01
À faire :
- PTEST01 à PTEST08 ;
- comptes admin fictifs ;
- scénarios H1/H2 ;
- permissions ;
- tendances ;
- données offline/tests ;
- aucune donnée réelle.
DoD :
- db reset produit un environnement démontrable et testable.


ISSUE OPS-06 — Sauvegarde et restauration reproductibles
Priorité : P0 avant expérimentation
Phase : M1 puis M4
À faire :
- script/export backup ;
- chiffrement ;
- stockage hors Git ;
- backup avant migration importante ;
- backup hebdomadaire pendant étude ;
- procédure de restauration ;
- test réel de restauration.
DoD :
- restauration documentée et réellement testée avant Go.


ISSUE TECH-07 — Gestion d’erreurs et observabilité minimale
Priorité : P1
Phase : M1
Décision pré-code :
ne pas ajouter Sentry ou une plateforme externe par défaut. Commencer avec technical_events nettoyés + logs Supabase/Netlify/Edge Functions.
À faire :
- ErrorBoundary web/admin ;
- code d’erreur stable ;
- app_version ;
- route logique ;
- aucun texte libre/PII dans logs ;
- écran récupération/retry.
DoD :
- erreur critique traçable sans collecter de contenu participant.


ISSUE UI-08 — Socle UI accessible et styling
Priorité : P0
Phase : M1
Dépend de : TECH-00, DES-05 suffisamment stable
Décisions :
- HTML natif en priorité ;
- Radix Primitives comme seule bibliothèque générale de primitives complexes ;
- CSS custom properties + CSS Modules ;
- aucun Tailwind/Sass/CSS-in-JS ;
- aucun kit visuel pré-stylé type Material UI, Chakra, Ant Design ou shadcn/ui ;
- Drawer/bottom sheet construit à partir de Dialog ;
- Toast via primitive commune, pas de deuxième bibliothèque ;
- input date/time natif au MVP ;
- animations CSS seulement.
À faire :
- foundations tokens ;
- Button/Input/Textarea ;
- Select si nécessaire ;
- Checkbox/Radio/Switch ;
- Dialog/AlertDialog ;
- Drawer/Sheet ;
- Tabs ;
- Popover/Menu ;
- Tooltip ;
- Toast ;
- feedback inline ;
- focus ring commun ;
- helpers de reduced motion.
DoD :
- composants conformes au Figma ;
- clavier/focus/lecteur d’écran vérifiés ;
- light/dark ;
- aucune dépendance de style inutile ;
- aucune DA importée d’un kit tiers.


ISSUE REPO-09 — Gouvernance GitHub, CI et qualité de code
Priorité : P0
Phase : M1
Dépend de : TECH-00
Décisions :
- dev et main protégées ;
- branche courte par issue depuis dev ;
- PR vers dev ;
- squash merge ;
- promotion dev → main par PR dédiée ;
- titres finaux feat:/fix:/chore:/docs:/test:/refactor:/perf:/security: ;
- ESLint flat config ;
- Prettier verrouillé ;
- pas de hook Git obligatoire au bootstrap.
À faire :
- protections de branches ;
- PR template ;
- labels/milestones ;
- scripts format, format:check, lint, typecheck, check ;
- CI PR dev ;
- CI promotion main.
DoD :
- impossible de merger avec checks obligatoires rouges ;
- historique squash lisible ;
- chaque PR référence l’issue concernée et documente impact DB/privacy/security lorsque pertinent.


ISSUE TEST-10 — Matrice de tests frontend, E2E et accessibilité
Priorité : P0
Phase : M1 puis enrichissement continu
Dépend de : TECH-00, DATA-05
À faire :
- Vitest + Testing Library ;
- Playwright web/admin ;
- @axe-core/playwright sur écrans critiques ;
- E2E avec Supabase local + seed synthétique ;
- Chromium sur PR dev ;
- Chromium/Firefox/WebKit avant main ;
- checklist manuelle iOS/PWA/Push avant expérimentation.
Règles :
- pas de seuil global arbitraire de couverture ;
- pas de MSW obligatoire au bootstrap ;
- pas de service payant de visual regression ;
- screenshots Playwright seulement si un risque visuel précis le justifie.
DoD :
- flux critiques couverts ;
- permissions/RLS testées indépendamment ;
- a11y automatisée + checklist manuelle.


ISSUE TECH-11 — Simplifier synchronisation, profils et données sociales
Priorité : P1
Phase : M1/M3
Objectif : éviter stockage, temps réel et écritures implicites sans valeur démontrée.
Décisions :
- aucun avatar uploadé ; initiales uniquement ;
- aucun texte libre dans encouragement/demande de soutien/réponse ;
- aucun Supabase Realtime au MVP ;
- polling admin 60 s ;
- pas d’autosave serveur ;
- pas d’optimistic write pour les écritures importantes ;
- conflits critiques via updated_at attendu ;
- pas de scroll infini.
À faire :
- retirer avatar_url/message_text/context_text/response_message du schéma initial ;
- implémenter reactions prédéfinies ;
- helper de conflit expected_updated_at ;
- gestion UI conflict/reload ;
- lots Historique de 25 ;
- invalidation TanStack Query après succès.
DoD :
- aucun bucket utilisateur nécessaire ;
- aucun texte social libre stocké ;
- aucun abonnement Realtime ;
- aucune écriture importante écrasée silencieusement lorsqu’un conflit est détectable.


4. Noyau H1


ISSUE H1-01 — Onboarding produit
Priorité : P1
Phase : M2
À faire :
- situation ;
- pourquoi ;
- objectif ;
- activités ;
- minimum réaliste ;
- rythme normal ;
- bilan ;
- première action ;
- reprise après interruption si utile.
DoD :
- min <= normal ;
- modifiable ensuite ;
- aucune donnée médicale ;
- aucune permission Push forcée.


ISSUE H1-02 — Ma semaine et modèle Session
Priorité : P1
Phase : M2
À faire :
- création/édition/suppression ;
- date+heure ;
- jour ;
- à placer ;
- déplacement ;
- planning_events ;
- fiche unique ;
- responsive.
DoD :
- déplacement conserve session_id ;
- aucun faux doublon ;
- tous les niveaux de planning fonctionnent.


ISSUE H1-03 — Saisie post-séance et séances spontanées
Priorité : P1
Phase : M2
À faire :
- résultat ;
- adaptation ;
- raisons ;
- Feeling Scale ;
- spontané ;
- correction ;
- RPC transactionnelle.
DoD :
- cancelled sans Feeling ;
- adaptée avec adaptation explicite ;
- max 1 raison principale + 2 secondaires ;
- aucun texte libre analytics.


ISSUE H1-04 — Accueil et Historique
Priorité : P1
Phase : M2
À faire :
- résumé utile semaine ;
- prochaine séance ;
- À faire ;
- historique chronologique ;
- filtres utiles ;
- états vides.
DoD :
- aucun taux de réussite/score ;
- report distinct du résultat ;
- spontané correctement représenté.


ISSUE H1-05 — Bilan hebdomadaire
Priorité : P1
Phase : M2
À faire :
- snapshot immuable ;
- deux questions protocole ;
- ajustement facultatif ;
- historique ;
- brouillon Dexie.
DoD :
- ancienne séance modifiée ne réécrit pas le snapshot ;
- réponse sans changement possible ;
- brouillon offline.


ISSUE H1-06 — Tendances explicables
Priorité : P1
Phase : M2
À faire :
- 21 jours minimum ;
- fenêtre 42 jours ;
- recurring_reason ;
- planning_context ;
- evidence ;
- réponse utilisateur ;
- suppression/reproposition ;
- algorithm_version.
DoD :
- source visible ;
- numérateur/dénominateur ;
- pas de causalité ;
- pas d’IA opaque.


5. Cercle / H2


ISSUE H2-01 — Relations, Amis proches et blocage
Priorité : P2
Phase : M3
À faire :
- invitation lien/code ;
- identifiant exact ;
- acceptation ;
- retrait ;
- blocage ;
- Ami proche directionnel.
DoD :
- aucun annuaire public ;
- retrait/blocage révoque immédiatement les accès.


ISSUE H2-02 — Partage et vérification « ce que voit cette personne »
Priorité : P2
Phase : M3
À faire :
- presets Ami/Ami proche ;
- override personne ;
- override séance ;
- RPC/vues sociales minimales ;
- preview permissions effectives.
DoD :
- aucun SELECT social large puis masquage React ;
- permission absente = privé ;
- Feeling/raisons/objectifs seulement si explicitement autorisés.


ISSUE H2-03 — Encouragements et demandes de soutien
Priorité : P2
Phase : M3
À faire :
- encouragement ;
- demande à un ou plusieurs Amis proches ;
- réponse courte ;
- notifications adressées.
DoD :
- pas de compteur public ;
- pas de push automatique sur annulation/mauvais ressenti ;
- destinataires explicitement choisis.


6. PWA / notifications


ISSUE PWA-01 — PWA, cache et brouillons Dexie
Priorité : P2
Phase : M3
À faire :
- manifest ;
- installabilité ;
- injectManifest ;
- app shell ;
- update prompt ;
- Dexie session/result/review drafts ;
- expiration 7 jours ;
- nettoyage logout/succès.
DoD :
- aucune réponse Data API/Auth/RPC en cache ;
- aucune fausse confirmation offline ;
- saisie récupérable.


ISSUE PUSH-02 — Web Push et rappels
Priorité : P2
Phase : M3
Décision pré-code de simplification :
- rappel de séance uniquement si date+heure précise ;
- un seul rappel par séance ;
- délai fixe MVP : 30 minutes avant ;
- simple toggle global « Rappels de séance » ;
- pas de personnalisation du délai au MVP ;
- bilan hebdomadaire conserve son heure choisie ;
- interactions sociales adressées génèrent un push si autorisé ;
- « À placer » et séance non renseignée restent dans « À faire », sans relance push supplémentaire au MVP.
À faire :
- VAPID par environnement ;
- subscription par installation ;
- notification_jobs ;
- Cron ;
- replanification atomique si séance déplacée ;
- cleanup abonnement invalide ;
- deep links.
DoD :
- aucune permission demandée sans action utilisateur ;
- refus Push n’empêche rien ;
- pas de contenu sensible lockscreen.


7. Étude / Admin / Privacy


ISSUE STUDY-01 — Mode Étude
Priorité : P2
Phase : M3
À faire :
- T0 externe ;
- trois entretiens ;
- actions attendues ;
- statut manuel/fiable ;
- app_version ;
- retrait étude distinct suppression compte.
DoD :
- aucun Form hebdo ;
- aucun questionnaire final externe ;
- pas de faux statut terminé.


ISSUE ADMIN-02 — Application admin desktop
Priorité : P2
Phase : M3
À faire :
- cohorte ;
- participants ;
- H1 ;
- H2 ;
- Étude ;
- technique ;
- exports ;
- rôles ;
- audit log.
DoD :
- participant_code prioritaire ;
- AAL2 ;
- pas de surveillance générale ;
- pas d’impersonation complète.


ISSUE PRIV-03 — Export, suppression et privacy opérationnelle
Priorité : P0 avant expérimentation
Phase : M3/M4
Décision pré-code :
hard delete par défaut lorsqu’aucune raison fonctionnelle/légale de conservation n’existe. Soft delete uniquement pour un besoin explicite et documenté.
À faire :
- export utilisateur JSON ;
- export recherche pseudonymisé ;
- suppression compte ;
- retrait étude ;
- purge push/social ;
- exclusions textes libres ;
- versioning consentements.
DoD :
- effets expliqués ;
- règles recherche conformes à notice finale ;
- aucune donnée médicale ajoutée.


ISSUE LEGAL-05 — Finaliser le cadre données personnelles avant expérimentation
Priorité : P0 avant Go
Phase : M4
Objectif : remplacer tous les placeholders des documents participants par des informations validées.
À finaliser avec établissement/DPO/référent compétent :
- responsable du traitement ;
- coordonnées ;
- base légale produit ;
- base légale recherche ;
- contact droits / DPO ;
- droits applicables ;
- modalité de retrait.
DoD :
- aucune mention [À VALIDER] bloquante dans la version diffusée ;
- notice et consentement versionnés ;
- cohérence avec fonctionnement réel de Myrte.
Hors périmètre :
- inventer une qualification juridique sans validation compétente.


ISSUE PRIV-06 — Valider durées de conservation et conséquences du retrait
Priorité : P0 avant Go
Phase : M4
À décider/valider :
- durée dataset recherche ;
- durée fichier de correspondance ;
- durée preuves de consentement ;
- durée audio/transcriptions si utilisés ;
- sort des données déjà collectées après retrait ;
- durée admin_audit_log si nécessaire.
DoD :
- mêmes durées dans notice, politique, scripts de purge et documentation admin ;
- retrait étude distinct de suppression compte.


ISSUE VENDOR-07 — Revue des sous-traitants et transferts
Priorité : P0 avant Go
Phase : M4
À vérifier sur les services réellement utilisés :
- Supabase ;
- Netlify ;
- Resend ;
- Google Forms/Workspace ;
- tout autre SDK finalement ajouté.
À faire :
- DPA/conditions applicables ;
- localisation/régions ;
- transferts éventuels ;
- catégories de données ;
- minimisation ;
- cohérence avec notice.
DoD :
- liste fournisseur finale documentée ;
- aucun SDK non documenté en production.


ISSUE OPS-08 — Domaine, DNS et URLs finales
Priorité : P1 avant production
Phase : M4
À faire lorsque le domaine est choisi :
- URL web ;
- URL admin ;
- DNS Netlify ;
- HTTPS ;
- SPF/DKIM Resend ;
- DMARC si retenu ;
- redirect/canonical ;
- CSP/allowed origins ;
- liens Auth/password reset ;
- URLs de la notice/politique.
DoD :
- environnement production accessible par URLs finales ;
- aucun callback localhost/staging dans prod.


ISSUE OPS-09 — Décision Supabase Free vs Pro pour la période d’étude
Priorité : P0 avant Go
Phase : M4
Référence :
l’architecture fonctionne sur Free, avec backups externes age. Le passage Pro ne doit nécessiter aucune refonte.
Décider selon :
- risque de pause/inactivité ;
- garanties de disponibilité ;
- sauvegardes fournisseur ;
- criticité réelle de la période de test ;
- budget disponible.
DoD :
- décision documentée ;
- si Free : procédure backup/restauration externe entièrement testée ;
- si Pro : vérifier configuration/backup fournisseur sans supprimer la sauvegarde externe.


ISSUE OPS-10 — Valider le mécanisme de backup chiffré
Priorité : P0 avant Go
Phase : M4
Décisions déjà prises :
- age ;
- pg_dump ;
- dossier My Drive « Myrte — Backups chiffrés — PRIVÉ » ;
- clé privée hors Drive/Git ;
- hebdomadaire + avant migration importante.
À faire :
- scripts backup-prod.ps1 + wrapper .bat ;
- checksum ;
- manifest ;
- suppression temporaires en clair ;
- restauration sur environnement isolé ;
- documenter procédure de récupération de la clé.
DoD :
- un backup réel de test est créé, chiffré, copié et restauré ;
- aucune donnée en clair résiduelle.


8. Hardening et Go


ISSUE SEC-01 — Hardening sécurité pré-expérimentation
Priorité : P0
Phase : M4
À faire :
- threat model re-test ;
- CSP ;
- frame-ancestors ;
- HSTS si domaine stabilisé ;
- nosniff ;
- Referrer-Policy ;
- Permissions-Policy ;
- audit secrets ;
- grants ;
- RLS ;
- admin AAL2 ;
- cache PWA.
DoD :
- aucun risque critique connu ;
- tests négatifs verts.


ISSUE QA-02 — Matrice E2E / responsive / accessibilité
Priorité : P0
Phase : M4
À faire :
- Playwright flux critiques ;
- 360/390/768/1024/1440 ;
- web + admin ;
- clavier ;
- focus ;
- zoom/reflow ;
- axe automatisé en complément ;
- dark mode ;
- offline.
DoD :
- critères QA applicables couverts ;
- aucun blocage critique.


ISSUE QA-03 — Audit qualité web avant production
Priorité : P0
Phase : M4
Source : « Myrte — Issue future — Audit qualité web avant production ».
Règle :
audit uniquement, aucune correction de code pendant l’observation.
DoD :
- issue maître Audit qualité web — YYYY-MM-DD ;
- preuves ;
- P0/P1 ;
- aucun P0 ouvert au Go.


ISSUE GO-04 — Go/No-Go expérimentation
Priorité : P0
Phase : M4
À vérifier :
- RLS ;
- backup/restauration ;
- export ;
- Auth/SMTP ;
- PWA/Push ;
- tendances synthétiques ;
- consentement/T0 final ;
- admin ;
- app_version ;
- privacy/DPO ;
- audit qualité web.
DoD :
- checklist explicitement verte ou No-Go.


9. Pilote / expérimentation


ISSUE PILOT-01 — Pilote interne 3–5 utilisateurs représentatifs
Priorité : P1
Phase : M5
À faire :
- scénarios ;
- incidents ;
- compréhension ;
- accessibilité pratique ;
- données de test ;
- retours ;
- corrections versionnées.
DoD :
- noyau utilisable sans intervention constante du développeur.


ISSUE EXP-02 — Geler la version d’expérimentation
Priorité : P0
Phase : M5
À faire :
- tag ;
- app_release ;
- algorithm_version ;
- migrations ;
- backup ;
- documentation ;
- politique hotfix.
DoD :
- version exacte retrouvable ;
- toute correction ultérieure documentée.


10. Issues différées — NE PAS ouvrir avant besoin confirmé
P4-01 — Séance ensemble avancée.
P4-02 — Vue calendrier Historique.
P4-03 — Récurrences automatiques complexes.
P4-04 — Intégrations Strava/Garmin/Apple Health/montres.
P4-05 — Messagerie complète.
P4-06 — Gamification avancée.
P4-07 — Analytics avancé non nécessaire à H1/H2.
Règle :
ne pas encombrer le repo avec ces issues avant qu’un test utilisateur, une contrainte réelle ou une décision de périmètre ne justifie leur ouverture.


11. Décisions pré-code désormais fermées
D-PC01 — private schema : tables internes/recherche/admin non nécessaires au navigateur placées private dès les premières migrations.
D-PC02 — opérations simples owner-only : PostgREST via repository/query functions.
D-PC03 — opérations atomiques ou sensibles : PostgreSQL RPC.
D-PC04 — Edge Functions : uniquement secrets/appels externes/Web Push/jobs nécessitant contexte serveur ; pas de backend applicatif parallèle.
D-PC05 — tests SQL/RLS : Supabase CLI + pgTAP.
D-PC06 — observabilité : logs fournisseurs + technical_events nettoyés au MVP ; pas de Sentry par défaut.
D-PC07 — suppression : hard delete par défaut ; soft delete uniquement avec besoin précis.
D-PC08 — rappel séance : date+heure précise, un rappel unique 30 min avant, toggle global ; personnalisation du délai reportée.
D-PC09 — types DB : générés depuis Supabase et versionnés ; pas de duplication manuelle des types relationnels.
D-PC10 — accès Supabase frontend : centralisé via repository/query functions ; pas d’appels dispersés dans les composants.
D-PC11 — aucun ORM au MVP : migrations SQL Supabase + types générés + PostgREST/RPC.
D-PC12 — MVP français : pas de framework i18n au bootstrap ; locale/timezone conservées pour l’avenir.
D-PC13 — pas de Storybook obligatoire au bootstrap ; Figma + application/tests d’abord.
D-PC14 — timestamps UTC + timezone IANA utilisateur ; Intl/API natives d’abord et une seule bibliothèque date si un besoin réel apparaît.
D-PC15 — routes web/admin stables définies avant code ; deep links sans e-mail ni texte libre dans l’URL.
D-PC16 — interface MVP en français ; identifiants techniques, code, API et SQL en anglais cohérent.
D-PC17 — styling : CSS variables + CSS Modules Vite ; aucun Tailwind/Sass/CSS-in-JS au MVP.
D-PC18 — primitives : HTML natif d’abord, Radix Primitives uniquement pour comportements complexes ; aucune deuxième bibliothèque générale de primitives.
D-PC19 — aucun kit UI pré-stylé comme base de DA ; packages/ui est spécifique à Myrte.
D-PC20 — dates/heures natives au MVP ; pas de datepicker JS sans justification Figma.
D-PC21 — animations CSS + reduced-motion ; aucune bibliothèque générale d’animation par défaut.
D-PC22 — GitHub : branches dev/main protégées, PR par issue, squash merge, promotion dev → main par PR.
D-PC23 — qualité code : ESLint flat config + Prettier verrouillé ; pas de hooks Git obligatoires au bootstrap.
D-PC24 — E2E/CI : Supabase local + seed synthétique ; Chromium sur PR, navigateurs multiples avant main.
D-PC25 — accessibilité automatique : @axe-core/playwright en complément, jamais en remplacement des tests manuels.
D-PC26 — aucun seuil global de couverture ni service payant de visual regression au MVP.
D-PC27 — profil : aucun upload d’avatar au MVP ; display_name + initiales.
D-PC28 — social : aucun texte libre dans encouragements/demandes/réponses ; réactions prédéfinies uniquement.
D-PC29 — aucun Supabase Realtime au MVP ; admin polling 60 s, queries invalidées après actions.
D-PC30 — pas d’autosave serveur silencieux ; brouillons Dexie + validation explicite.
D-PC31 — écritures critiques non optimistes par défaut ; confirmation serveur puis invalidation.
D-PC32 — conflits Session/confidentialité via updated_at attendu ; conflit visible au lieu d’écrasement silencieux.
D-PC33 — pagination bornée avec « Voir plus », offset/limit suffisant au MVP ; aucun scroll infini.
D-PC34 — Supabase staging/prod en West EU Paris eu-west-3 tant que disponible.
D-PC35 — backups : pg_dump + age + checksum + dossier Drive privé ; clé privée séparée.
D-PC36 — fréquence backup minimale : hebdomadaire pendant l’étude + avant migration importante.


12. Points restant réellement à décider plus tard
- versions exactes des dépendances au bootstrap ;
- CSP finale après connaissance des dépendances réelles ;
- organisation exacte des projets Supabase staging/prod selon quotas disponibles au moment de la création ;
- agrégats/materialized views admin uniquement si les mesures montrent un besoin ;
- paramètres juridiques/DPO et durées finales ;
- choix de domaine public.