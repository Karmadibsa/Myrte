# 11 · Backlog d'amélioration (WWCDB-001 à 028)

Format : fiche complète pour les P0 et P1 ; format condensé pour P2 à P4 (constat, preuve, recommandation, critère d'acceptation, effort), conformément au principe « pas de volume artificiel ». Les efforts sont des **ordres de grandeur** pour une personne, avec incertitude élevée ; les dates restent à Axel et au coordinateur.

Priorisation : valeur utilisateur et recherche, risque (légal, sécurité, calendrier), effort, réversibilité. Méthode simple (P0 à P4) ; pas de score RICE : avec un seul mainteneur et 15 utilisateurs, les chiffres seraient arbitraires.

---

## P0

### WWCDB-001 · Boucler la conformité avant toute collecte

Domaine : Confidentialité · Priorité P0 · Statut : à faire · Confiance : haute sur le constat, moyenne sur le calendrier

- **Constat** : l'AIPD (04/12) est un brouillon non validé ; le registre des traitements couvre `TR-01` à `TR-06` mais pas la liste d'attente ; l'AIPD affirme « aucune donnée médicale » alors que poids et mensurations sont gardés.
- **Preuves** : `docs/legal/aipd.md` (§1 et §4, cases non cochées), `docs/legal/registre-traitements.md`, migration 0117 et PR #73 (liste d'attente), décision d'Axel du 18/12.
- **Problème** : on s'apprête à collecter des e-mails (début janvier) et à stocker des données de santé sans l'analyse qui doit les précéder (RGPD art. 30 et 35, art. 9).
- **Impact** : risque réglementaire faible en probabilité (pilote de 15 personnes entre proches), fort en gravité pour le mémoire (une AIPD absente se voit à la soutenance).
- **État cible** : registre à jour (liste d'attente, poids et mensurations, retours), AIPD relue et signée, région UE confirmée, DPA Supabase, Netlify et Resend archivés, mention d'information affichée sous le formulaire de la liste d'attente.
- **Recommandation** : (1) ajouter `TR-09` liste d'attente (finalité : prévenir à l'ouverture ; base : consentement ; durée : jusqu'à l'ouverture puis suppression sous 30 jours ; sous-traitants) ; (2) ajouter `TR-08` poids et mensurations (art. 9.2.a) ; (3) corriger la phrase « aucune donnée médicale » ; (4) cocher le plan d'action §4 ; (5) conditionner l'ouverture de la liste d'attente à (1) et à la mention d'information.
- **Alternatives** : ouvrir la liste d'attente en limitant la collecte à l'e-mail avec le seul consentement (minimum) et compléter l'AIPD avant J0 ; reporter le poids et les mensurations après l'étude. Compromis : la première accélère, la seconde retire un risque mais contredit la décision d'Axel.
- **Implémentation** : rédaction (docs/legal), 1 à 2 textes dans l'app (notice, case non pré-cochée), relecture externe.
- **Périmètre** : `docs/legal/*`, formulaire de la vitrine, pages légales.
- **Dépendances** : choix de l'adresse de contact (WWCDB-021), région Supabase.
- **Estimation** : 1 à 2 jours de rédaction, plus délai de relecture (inconnu).
- **Risques** : sur-promettre dans le texte ce que le code ne fait pas (durée de conservation, suppression automatique) : écrire seulement ce qui est implémenté ou planifié avec une date.
- **Critères d'acceptation** : registre et AIPD citent les 2 nouveaux traitements ; case d'AIPD §4 toutes cochées ou datées ; liste d'attente ne s'ouvre qu'après relecture.
- **Vérification** : relecture croisée registre ↔ code ↔ pages publiques ; test manuel du formulaire (case non pré-cochée, lien vers la notice).
- **Sources** : RGPD art. 9, 30, 35 ; guides CNIL sur l'AIPD et le registre (à relire sur cnil.fr avant citation).

### WWCDB-002 · Passer réellement la gate P0 (issues #3 et #10)

Domaine : Qualité · Priorité P0 · Statut : à faire · Confiance : haute

- **Constat** : la gate dit « non passée » : E2E non exécutés, en-têtes réels non mesurés, accessibilité manuelle, revue OWASP, légal et responsive non faits.
- **Preuves** : `docs/audit/2026-12-18-gate-p0-etat.md`.
- **Problème / Impact** : aucune garantie de bon fonctionnement sur téléphone réel ni de sécurité des RPC avant d'inviter des testeurs.
- **État cible** : chaque ligne de la gate est « Vérifié » avec la preuve, ou « Non applicable » motivé.
- **Recommandation** : exécuter la gate après fusion de #57 à #75 (les migrations 0103 à 0117 changent la base), E2E web et admin sur base locale provisionnée, mesure d'en-têtes sur le déploiement de préproduction (`securityheaders` ou `curl -I`), recette sur 2 vrais téléphones, revue ASVS ciblée sur les RPC.
- **Alternatives** : réduire la gate aux seuls parcours critiques ; compromis : plus rapide, risque de fuite des cas limites.
- **Implémentation** : fils « tests navigateur » et « sécurité » ; ce dossier ne les remplace pas.
- **Dépendances** : fusion des PR, environnement de préproduction, feu vert Netlify d'Axel.
- **Estimation** : 3 à 5 jours étalés ; incertitude sur les échecs E2E à corriger.
- **Risques** : découvrir des P0 tardivement.
- **Critères** : 0 ligne « Non vérifié » dans la gate, ou ligne acceptée par Axel par écrit.
- **Vérification** : mise à jour de `2026-12-18-gate-p0-etat.md` avec date et SHA.
- **Sources** : OWASP ASVS 5.0 (à confirmer la version), WCAG 2.2, docs internes.

---

## P1

### WWCDB-003 · Corriger les dépendances à avis connus

Domaine : Sécurité · P1 · À faire (PR #61 couvre react-router) · Confiance : moyenne sur l'exploitabilité

- **Constat** : `pnpm audit` le 18/12 : 11 avis (1 critique, 5 hauts, 5 modérés). `react-router` 8.4.0 (2 hauts, SSR, probablement non exploitable dans une SPA) ; le reste est sous `vite-plugin-pwa` de l'admin et `eslint-plugin-react-hooks` (outils de build).
- **Preuves** : sortie `pnpm audit` (exécuté) ; `apps/web/package.json:21`.
- **Problème** : une alerte critique ouverte brouille les audits et masque une vraie alerte future.
- **Impact** : faible en exploitation réelle, fort en bruit.
- **État cible** : 0 avis de niveau high ou critique pour la production ; avis restants dans les outils de build acceptés par écrit.
- **Recommandation** : fusionner PR #61 ; mettre à jour `vite-plugin-pwa` ou poser `pnpm.overrides` sur `cross-spawn`, `glob`, `minimatch`, `terser` ; mettre à jour `zod` transitif.
- **Alternatives** : ignorer les avis d'outils de build avec une exception documentée.
- **Périmètre** : `package.json`, lockfile. **Dépendances** : PR #61. **Estimation** : 0,5 jour. **Risques** : régression PWA admin ; tester l'enregistrement du service worker.
- **Critères** : `pnpm audit --prod` propre ; `pnpm audit` sans critique.
- **Vérification** : relancer `pnpm audit`, `pnpm build`, test admin.
- **Sources** : GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj (react-router).

### WWCDB-004 · Chaîne d'approvisionnement automatisée

Domaine : DevOps/Sécurité · P1 · À faire · Confiance : haute

- **Constat** : Dependabot désactivé ; pas de `pnpm audit`, pas de scan de secrets, pas de revue de dépendances en CI.
- **Preuves** : API GitHub (alertes désactivées), `ci.yml`.
- **Recommandation** : activer Dependabot (alertes et mises à jour de sécurité), le « secret scanning » et la protection push de GitHub (gratuits sur dépôt public), ajouter `pnpm audit --prod --audit-level=high` en CI non bloquant d'abord, protéger `dev` et `main` (PR obligatoire, CI verte).
- **Alternatives** : Renovate. **Estimation** : 0,5 jour. **Risques** : bruit de PR automatiques ; regrouper par semaine.
- **Critères** : alertes visibles dans l'onglet Sécurité, 1 test volontaire de secret détecté sur branche jetable.
- **Vérification** : lecture des paramètres du dépôt (action d'Axel : réglages GitHub).

### WWCDB-005 · E2E et budgets de performance dans la CI

Domaine : Qualité · P1 · À faire · Confiance : moyenne

- **Constat** : E2E cassés sur dev (PR #75), jamais exécutés par la CI ; Lighthouse et EcoIndex mesurés à la main.
- **Recommandation** : job nocturne (`workflow_dispatch` et planifié) lançant Supabase local, provisionnement des comptes de test, Playwright web et admin ; puis, si stable, l'exécuter à chaque PR vers `dev`. Ajouter Lighthouse CI sur 2 pages avec budget (performance ≥ 90, bundle initial < 150 Ko gz).
- **Alternatives** : lancer en local avant chaque fusion via `LOCAL-GATE.md` (c'est déjà le cas), coût : discipline humaine.
- **Estimation** : 2 à 3 jours (provisionnement en CI = incertitude). **Risques** : tests instables qui découragent ; mettre les parcours critiques seulement.
- **Critères** : job vert sur `dev` 5 jours de suite ; échec visible sur régression volontaire. **Vérification** : PR d'essai qui casse un parcours.

### WWCDB-006 · Échelle de repli du périmètre CDC

**Statut : écartée par Axel le 18/12/2026 (tout sera livré). Conservée pour mémoire ; le suivi hebdomadaire du risque R3 reste conseillé.**

Domaine : Produit/Pilotage · P1 · Décision humaine · Confiance : haute

- **Constat** : « tout le CDC, cible 1er février, limite 10 » ; social V2 estimé 4 à 5 semaines séquentielles ; une seule personne valide, plusieurs fils codent.
- **Problème** : sans ordre de repli écrit, un glissement se paie en qualité à la dernière semaine.
- **Recommandation** : écrire à l'avance les paliers : (1) mesure et étude (statuts, contrat, questionnaires, admin), (2) 5 onglets et Bilan, (3) posts et commentaires, (4) défis, (5) photos, (6) sorties locales. Fixer une date de gel par palier (par exemple 15 janvier pour (3)) et la règle : un palier non terminé et non testé est **masqué par feature flag**, pas livré à moitié. Cela respecte « pas de bêta réduite » (tout est dans le code et le mémoire) sans exposer du non testé.
- **Alternatives** : repousser la date ; ne rien changer. Compromis : la première est impossible (10 février), la seconde expose au pire cas.
- **Estimation** : 0,5 jour. **Critères** : tableau de paliers validé par Axel, dates de gel dans l'issue parente. **Vérification** : revue hebdomadaire.

### WWCDB-007 · Social V2 : RLS d'abord, sous-PR indépendantes

Domaine : Architecture/Sécurité · P1 · Prévu (plan de combler, phase 3) · Confiance : haute

- **Constat** : aucune table pour posts, commentaires, photos, défis, sorties dans les migrations ; décision d'Axel : pas de plafonds anti-abus, modération dans `/moderation`.
- **Problème** : plus gros risque de fuite (visibilité en 3 niveaux, modes salon, cloisonné, privé auteur) et de contenu abusif.
- **Recommandation** : tests pgTAP **avant** les écrans (SELECT, INSERT, UPDATE, DELETE, blocage coupant tout) ; bucket photo privé avec URL signées, types MIME et taille limités ; moteur de score dans `packages/domain` avec les tests du prototype ; revue de sécurité par sous-PR ; signalement de contenu qui alimente `/moderation`.
- **Alternatives** : n'exposer que posts et défis dans le premier palier (voir WWCDB-006).
- **Estimation** : 4 à 5 semaines séquentielles (estimation du plan) ; incertitude forte. **Risques** : fuite par RLS, photos de tiers. **Critères** : chaque table a ses tests de refus par défaut et de blocage ; 0 lecture croisée possible dans le test d'attaque `anon`/autre utilisateur.
- **Vérification** : `pnpm test:db`, revue ASVS ciblée.

### WWCDB-008 · Preuve de restauration complète (issue #18)

Domaine : Fiabilité · P1 · Partiel · Confiance : haute

- **Constat** : preuve du 18/12 sur données synthétiques, mais pgTAP sur base restaurée et retour arrière restent à faire.
- **Recommandation** : terminer la procédure, la rejouer avant J0 sur la base de production réelle (dès qu'elle existe), noter durée et résultat. **Estimation** : 1 jour. **Critères** : restauration complète en moins de 1 heure, pgTAP vert sur la base restaurée. **Sources** : `docs/operations/BACKUP-RESTORE.md`.

### WWCDB-009 · Push web et conflits hors ligne (issues #5 et #7)

Domaine : Fiabilité · P1 · Ouvertes · Confiance : moyenne

- **Constat** : le worker Web Push n'est pas validé de bout en bout ; la stratégie de conflit hors ligne n'est pas arrêtée.
- **Recommandation** : décider (une phrase) la règle de conflit (dernière écriture, sauf statut final qui gagne ?), l'écrire dans un ADR, tester sur 2 appareils. Valider push iOS en PWA installée. **Estimation** : 2 jours. **Critères** : scénario de 2 appareils hors ligne puis resynchronisés sans perte ni doublon.

### WWCDB-012 · Figer et versionner les définitions de l'étude

Domaine : Métier/Recherche · P1 · À faire · Confiance : moyenne (à valider avec le directeur de mémoire)

- **Constat** : H1 « large » validé le 18/12 ; formules A_actif, A_initial, M_adapt, D_adapt ; H2 partiel (`trace_available=false` pour sorties locales, défis, coopératif).
- **Problème** : une définition modifiée après l'observation est un biais d'analyse ; sans journal, elle n'est pas défendable.
- **Recommandation** : un document `docs/memoire/DEFINITIONS-ETUDE-v1.md` daté et signé, rappelé dans le registre ; chaque changement ultérieur = version + raison + effet ; un jeu de données fictif de référence dont le résultat est recalculé à la main. Mentionner dans les limites : échantillon proche d'Axel, petite taille, désirabilité sociale.
- **Alternatives** : pré-enregistrement formel (OSF) : plus lourd, pertinent si le directeur l'exige.
- **Estimation** : 1 à 2 jours. **Critères** : version v1 datée avant J0 ; un test qui échoue si le calcul du chiffre de référence change. **Vérification** : relecture par le directeur.

### WWCDB-014 · Recette d'accessibilité manuelle

Domaine : Accessibilité · P1 · À faire · Confiance : haute

- **Constat** : 100 en Lighthouse mais aucune revue clavier, lecteur d'écran, zoom, reduced-motion ; thème sombre à passer à l'axe.
- **Recommandation** : checklist de 5 parcours (inscription, valider une séance, plan de secours, Bilan, retrait de l'étude) en clavier seul, VoiceOver, TalkBack, zoom 200 %, reduced-motion, thème sombre ; axe dans Playwright sur chaque écran du parcours ; test anti-émoji.
- **Estimation** : 1,5 jour. **Critères** : 0 blocage WCAG 2.2 AA niveau A et AA sur les parcours ; liste des écarts restants publiée. **Sources** : WCAG 2.2 (W3C), RGAA 4.1 à titre de grille.

---

## P2 à P4 (format condensé)

| ID       | Titre                                           | Constat et preuve                                                                                                | Recommandation                                                                                                                                       | Critère d'acceptation                                          | Effort          |
| -------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | --------------- |
| 010 (P2) | Observabilité minimale sans PII                 | Aucun rapport d'erreur ni alerte ; pas de `request_id` (`couverture-tests-et-logs.md`)                           | Sonde de disponibilité gratuite, relecture hebdomadaire des journaux Supabase sans e-mails, pas de télémétrie                                        | Alerte reçue en moins de 15 min lors d'une panne simulée       | 0,5 j           |
| 011 (P2) | Première tâche utile et critères testeurs (#17) | Pas de mesure de première valeur                                                                                 | 3 tâches observées avec 5 testeurs, mesurer temps et réussite, UMUX-Lite                                                                             | Tâche 1 en moins de 2 min pour 4 testeurs sur 5                | 1 j + séances   |
| 013 (P2) | Marquage maquette vs réel                       | Principe S31, `DemoNotice` existe ; la maquette montre ce que l'appli réelle n'a pas                             | Bandeau et page « Ce qui est simulé » dans la maquette ; même mot partout                                                                            | Une personne naïve sait dire ce qui est simulé                 | 0,5 j           |
| 015 (P2) | Index docs et archivage                         | 73 passations dans `docs/development`                                                                            | `docs/INDEX.md`, 5 notes de synthèse, `docs/archive/`                                                                                                | Un nouvel arrivant trouve l'installation en moins de 5 minutes | 1 j             |
| 016 (P2) | Garde-fou des tokens de mouvement               | Motion Design System en cours (fil UI)                                                                           | Test ou règle de lint interdisant durées et courbes codées en dur                                                                                    | 0 occurrence hors `@myrte/ui`                                  | 0,5 j           |
| 017 (P2) | Un seul moteur métier                           | `challenge-scoring.ts` et `sankey-model.ts` dans le prototype et dans le web                                     | Porter vers `packages/domain` avec tests, importer des deux côtés                                                                                    | 1 implémentation, tests partagés                               | 2 j             |
| 019 (P2) | Test de migration sur données et retour arrière | Migrations 0104 (717 lignes) et 0105 (661) sur tables existantes                                                 | Rejouer les migrations sur un dump réaliste de `main`, documenter le retour arrière                                                                  | Migration appliquée sans perte sur le dump                     | 1 j             |
| 021 (P2) | Adresse de contact dédiée                       | **Fait le 19/12/2026** : `mail@axel-momper.fr` remplace l'adresse personnelle dans le dépôt et les pages légales | Historique Git non réécrit (décision d'Axel)                                                                                                         | 0 occurrence dans l'arbre courant                              | fait            |
| 022 (P2) | Licence et visibilité du dépôt                  | « Tous droits réservés » sur un dépôt public                                                                     | **Décision d'Axel : le dépôt reste public, rien ne change.** Option restante : préciser dans le README que le code est lisible mais non réutilisable | README précise le statut                                       | 0,2 j           |
| 026 (P2) | Benchmark réel                                  | Aucun benchmark externe                                                                                          | Remplir la grille de [08-Benchmark-And-Innovation.md](08-Benchmark-And-Innovation.md) avec 6 produits et sources datées                              | Tableau sourcé                                                 | 1 à 2 j         |
| 027 (P2) | Relecture des contenus « Comprendre »           | Affirmations de santé en maquette                                                                                | Relecture par un éducateur sportif ou un kinésithérapeute                                                                                            | Validation écrite                                              | 0,5 j + attente |
| 018 (P3) | Découper les très gros fichiers au fil de l'eau | `SessionPage` 1 375 lignes, `WeekPage` 1 308                                                                     | Extraire seulement lors d'une modification fonctionnelle                                                                                             | Aucun nouveau fichier de plus de 1 000 lignes                  | continu         |
| 020 (P3) | Durcir CSP et HSTS                              | `style-src 'unsafe-inline'`, HSTS sans `includeSubDomains`                                                       | Évaluer des styles à nonce ; `includeSubDomains` une fois le domaine stable                                                                          | Mesure d'en-têtes sans régression                              | 1 j             |
| 023 (P3) | Export CSV facultatif                           | Export JSON seulement                                                                                            | Ajouter un CSV des séances                                                                                                                           | Fichier lisible sous un tableur                                | 0,5 j           |
| 024 (P3) | Essai de reprise par un tiers                   | Jamais testé                                                                                                     | Une personne installe, modifie un écran, restaure                                                                                                    | Chemin documenté sans aide                                     | 0,5 j           |
| 025 (P3) | SEO de la vitrine                               | Pas de vérification publique                                                                                     | Titre, description, Open Graph, sitemap, texte sans JS                                                                                               | Aperçu correct dans WhatsApp                                   | 0,5 j           |
| 028 (P4) | ADR « pas d'IA pendant l'étude »                | Aucune décision écrite                                                                                           | Une page d'ADR avec raisons et conditions de réexamen                                                                                                | ADR relu                                                       | 0,2 j           |
