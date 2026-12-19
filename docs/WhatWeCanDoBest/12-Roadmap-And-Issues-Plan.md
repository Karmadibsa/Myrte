# 12 · Feuille de route, plan d'issues et décisions

Aucune date fixe n'est inventée : les seules échéances connues sont celles d'Axel (ouverture de la liste d'attente début janvier, cible 1er février 2027, limite 10 février). Le reste est un **ordre**, pas un calendrier.

## Horizons

| Horizon                                              | Contenu                                                                                                                                                             | Chemin critique                               |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| **Immédiat** (avant d'ouvrir la liste d'attente)     | WWCDB-001 (registre, AIPD, notice), WWCDB-003 (dépendances), WWCDB-004 (Dependabot, secrets), WWCDB-021 (contact)                                                   | 001 bloque l'ouverture                        |
| **Court terme** (jusqu'à la fusion des PR #57 à #76) | WWCDB-002 (gate), WWCDB-005 (E2E en CI), WWCDB-006 (échelle de repli), WWCDB-012 (définitions de l'étude), WWCDB-013 (marquage maquette), WWCDB-014 (accessibilité) | 002 dépend de la fusion des PR ; 012 avant J0 |
| **Moyen terme** (janvier)                            | WWCDB-007 (social V2 par paliers), 008, 009, 011, 015, 016, 017, 019                                                                                                | 007 est le chemin critique du calendrier      |
| **Long terme** (après 10/02, pendant l'étude)        | 010, 018, 020, 023, 024, 025, plan de fin (#72), checklist de mise en ligne (#70)                                                                                   | Aucun                                         |
| **Exploration**                                      | 026 (benchmark réel), 027, 028, pistes de [08-Benchmark-And-Innovation.md](08-Benchmark-And-Innovation.md)                                                          | Aucun, rien n'engage                          |

Jalons proposés : « liste d'attente ouvrable » (001 terminé) ; « gate passée » (002) ; « gel du palier 3 » (006, date à fixer par Axel) ; « J0 prêt » (001, 002, 012, 014 terminés).

## Plan d'issues (NON PUBLIÉ)

Principe : fusionner dans les issues existantes avant d'en créer. Issues ouvertes relues le 18/12 : #3, #5, #6, #7, #8, #10, #12, #17, #18, #19, #21, #70, #72 (et PR #57 à #76).

| Action                             | Issue existante                                                | Recommandations rattachées | Remarque                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Commenter et relier                | #3 et #10 (gate)                                               | 002                        | Ajouter le lien vers ce dossier ; ne pas dupliquer                                                                                        |
| Commenter                          | #5, #7                                                         | 009                        | Fusionnables en une seule ligne de suivi                                                                                                  |
| Commenter                          | #17                                                            | 011                        | Ajouter critères mesurables                                                                                                               |
| Commenter                          | #18                                                            | 008                        | Reste : pgTAP sur base restaurée                                                                                                          |
| Commenter                          | #70                                                            | 001, 021, 022              | Ajouter conformité et licence à la checklist                                                                                              |
| Commenter                          | #72                                                            | 007, 022                   | Plan de fin : lister les verrouillages fournisseurs                                                                                       |
| Fermer ou rouvrir à vérifier       | #6 (E2E et a11y), #12, #21                                     | 005, 014                   | #12 : décision actée « pas de plafonds » ; #8 traité par PR #66 ; #21 matrice routes-rôles : `ROUTES-ROLES-MATRIX.md` existe, à confirmer |
| **Créer (6 issues, propositions)** |                                                                |                            |                                                                                                                                           |
| Nouvelle, parente                  | « Conformité avant collecte »                                  | 001                        | Étiquettes : legal, P0                                                                                                                    |
| Nouvelle                           | « Supply chain et CI : audit, Dependabot, scan, E2E, budgets » | 003, 004, 005              | P1                                                                                                                                        |
| Nouvelle, parente                  | « Échelle de repli du périmètre CDC »                          | 006                        | Décision d'Axel                                                                                                                           |
| Nouvelle                           | « Figer les définitions de l'étude v1 »                        | 012                        | Mémoire                                                                                                                                   |
| Nouvelle                           | « Recette d'accessibilité manuelle »                           | 014                        | P1                                                                                                                                        |
| Nouvelle                           | « Index docs et archivage des passations »                     | 015                        | P2                                                                                                                                        |

Les 20 autres recommandations restent dans le backlog de ce dossier tant qu'elles ne sont pas décidées : on évite des dizaines de micro-issues. Les corrections de sécurité détaillées ne seront jamais publiées en issue publique : elles passent par `.github/SECURITY.md` (signalement privé).

## Décisions humaines

**Réponses d'Axel (18/12/2026, à 23:33)** : D1 oui, rédiger déclaration et notice avant l'ouverture (fait : `TR-09` et `docs/legal/notice-liste-attente.md`, à relire) ; D2 corriger l'AIPD, avec une question ouverte : ne garder que le poids et retirer les mensurations ? (AIPD corrigée pour le poids, mensurations « en arbitrage ») ; D3 **pas d'échelle de repli, tout sera livré** (WWCDB-006 retirée, le risque R3 reste suivi) ; D4 le dépôt reste public, sans changement de licence ; D5 contact remplacé par `mail@axel-momper.fr` (fait, historique non réécrit). Le texte d'origine de chaque décision est conservé ci-dessous.

Pour chaque décision : le contexte, un exemple concret, et ce que chaque option change. Ma recommandation est en premier.

### D1. Comment ouvrir la liste d'attente début janvier ?

- **Contexte** : le hero de la vitrine collecte des e-mails (PR #73). Dès qu'un e-mail est collecté, il faut une finalité, une base légale, une durée et une information claires, et cela doit figurer au registre.
- **Exemple** : une personne laisse son e-mail le 3 janvier ; en mars on la prévient de l'ouverture ; on supprime l'e-mail 30 jours après.
- **Option A (recommandée)** : écrire `TR-09` et la notice avant l'ouverture, ouvrir ensuite. Coût : 1 à 2 jours. Aucun risque de reprise de collecte.
- **Option B** : ouvrir tout de suite avec une notice minimale, compléter l'AIPD avant J0. Plus rapide, mais la collecte précède le registre.

### D2. Mettre à jour l'AIPD pour poids et mensurations ?

- **Contexte** : tu as décidé de garder ces données. Elles sont des données de santé (RGPD art. 9) : consentement explicite séparé, ajout au registre, suppression en un clic. L'AIPD actuelle dit encore « aucune donnée médicale ».
- **Option A (recommandée)** : corriger l'AIPD maintenant, consentement spécifique à l'activation de la fonction. **Option B** : attendre « en temps voulu » comme prévu, à condition que la fonction ne soit pas exposée aux testeurs d'ici là.

### D3. Quelle échelle de repli pour le 10 février ?

- **Contexte** : tout le CDC reste livré. Ce que je propose, c'est un ordre écrit et une date de gel par palier (WWCDB-006).
- **Exemple** : si les photos ne sont pas testées le jour du gel, elles restent dans le code, masquées par un interrupteur, et le mémoire les décrit comme « implémentées, non activées ».
- **Option A (recommandée)** : valider les paliers proposés. **Option B** : pas d'échelle, tu gères au jour le jour ; risque de livrer du non testé.

### D4. Licence du dépôt public

- **Contexte** : « tous droits réservés » mais dépôt public. Personne ne peut légalement réutiliser le code, mais tout le monde peut le lire, dont les données légales.
- **Options** : (A) passer le dépôt en privé pendant le mémoire ; (B) garder public et choisir une licence (AGPL protège contre une reprise fermée, MIT est la plus libre) ; (C) ne rien changer. Recommandation : **A** jusqu'à la soutenance si tu n'as pas de raison d'ouvrir, **B** sinon.

### D5. Adresse de contact RGPD

- **Contexte** : ton e-mail personnel est dans le dépôt public et les pages légales. Un alias sur `axel-momper.fr` évite l'exposition et simplifie un éventuel changement.
- **Recommandation** : créer l'alias maintenant ; l'historique Git ne sera pas réécrit (pas nécessaire).
