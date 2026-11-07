# Synthèse de la révision académique du Livrable 2 — Myrte

**Date de révision :** 6 novembre 2026  
**Branche :** `docs/livrable-2-revision`  
**Base de départ conservée intacte :** `docs/memoire/archives/L2-v0.70-original-septembre-2026.docx`

---

## 1. Fichiers produits dans `docs/memoire/livrable-2/`

1. **`06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx`** : version Word complète, éditable, intégrant le corps du Livrable 2, la bibliographie APA 7 et le dossier des annexes méthodologiques (avec table et pagination autonomes conformément au §10 du sujet officiel EPITECH).
2. **`06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf`** : version PDF générée directement depuis Microsoft Word 16.0 pour relecture et contrôle visuel de la mise en page.
3. **`Annexes — Protocole méthodologique 4 semaines.docx`** : tiré à part opérationnel des annexes méthodologiques (A à F) pour faciliter l'exploitation terrain (notice de consentement, questionnaires T0 / J14 / T1, grille d'analyse, registre RGPD).
4. **`SYNTHESE-REVISION-L2.md`** : le présent document de synthèse et d'audit de conformité.

---

## 2. Bilan de l'audit de la version v0.70 et corrections appliquées

### 2.1. Ce qui était déjà solide dans la v0.70 (conservé et valorisé)

- **Problématique et positionnement non prescriptif** : fidélité au Livrable 1 (« _observer, comprendre, ajuster_ ») et rappel honnête des résultats exploratoires ($N = 19$, non représentatifs).
- **Socle bibliographique scientifique** : les **21 références scientifiques** citées dans la v0.70 (ainsi que la 22e issue du Livrable 1, `Kritz et al., 2026`) ont toutes été vérifiées une par une via l'API Crossref : auteurs, années, titres, revues, numéros d'articles et DOI sont 100 % exacts et réels.
- **Modèle conceptuel** : articulation claire entre motivation autonome (`Teixeira et al., 2012`), planification de l'action et d'adaptation (`Scholz et al., 2008` ; `Peng et al., 2022` ; `Braun et al., 2023`), ressenti affectif post-effort (`Hardy & Rejeski, 1989` ; `Rhodes & Kates, 2015`) et prévention du technostress (`Krukowski et al., 2024` ; `Werner & Bischof, 2024`).
- **Gouvernance RGPD et éthique** : séparation stricte entre données de contact et code participant (`P01`, `P02`...), double case de consentement non pré-cochée, accord distinct pour l'audio, exclusion de l'auteur du panel et absence totale de données médicales ou GPS.

### 2.2. Problèmes identifiés dans la v0.70 et corrigés dans la nouvelle version

| Domaine                                          | Anomalie constatée dans la v0.70                                                                                                                                                                            | Correction apportée dans la version consolidée                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Protocole expérimental**                       | Protocole lourd de **8 à 12 semaines**, ~10 participants, bilans hebdomadaires externes de 10 min et 3 entretiens longs (20–45 min).                                                                        | Alignement intégral sur **`PROTOCOLE-4-SEMAINES.md`** : **4 semaines (`J1` à `J28`)**, **$\ge 5$ participants complets** (7 à 8 recrutés), et **3 jalons légers** (`T0` 5–10 min, `J14` 3–5 min, `T1` 10–15 min).                                                                                                                                                                                      |
| **Justification de l'évolution depuis L1**       | Passage sous silence de l'évolution depuis le Livrable 1 (cycles de 2–3 semaines de janvier à mai 2027 et deux hypothèses au même niveau).                                                                  | Explication transparente et argumentée en **sections 3.2, 3.3 et 4.3** (sans aucune référence aux brouillons internes du L2) : passage des mini-cycles de 2–3 semaines du Livrable 1 à **1 cycle continu de 4 semaines (`J1`–`J28`) sur MVP stabilisé**, prévention de la fatigue d'enquête (`Kidman et al., 2024`), et hiérarchisation entre **H1 (principale)** et **H2 (secondaire exploratoire)**. |
| **Portée scientifique sur 4 semaines**           | Risque de confusion entre suivi à court terme et formation d'habitude.                                                                                                                                      | Distinction explicite en **sections 3.2, 4.3 et 4.8** : 4 semaines ne prouvent pas une habitude durable (`Lally et al., 2010` : médiane 66 j, jusqu'à 254 j ; `Singh et al., 2024`), mais permettent d'observer **4 boucles hebdomadaires complètes d'autorégulation** (`planifier → réaliser/adapter → consulter le bilan → ajuster la semaine suivante`).                                            |
| **Style rédactionnel et lisibilité**             | Paragraphes denses, jargon académique parfois rigide et mentions internes (`v0.70`, `30 septembre 2026`).                                                                                                   | Réécriture dans un style clair, direct et naturel (niveau M2 humain, sans tournures « IA » artificielles), paragraphes aérés avec points clés mis en valeur, et couverture alignée sur le titre et la problématique exacts du Livrable 1.                                                                                                                                                              |
| **État de l'art marché & réglementaire (L1)**    | Les 6 applications comparées (`Gentler Streak`, `DOZ`, `Motion`, `Goals`, `Iterofit`, `WeSweat`) et les sources réglementaires (`UE 2017/745`, `CNIL`, `Arcep`) manquaient.                                 | Ajout de la **section 2.6** (tableau comparatif des 6 solutions + cadre réglementaire `UE 2017/745`, `CNIL 2018a, 2018b, 2020, 2024`, `Arcep 2026` + méta-analyse `Kritz et al., 2026`) conformément au guide méthodologique EPITECH (§2.6 Approche Projet).                                                                                                                                           |
| **État technique réel du MVP & _By Design_**     | Passages obsolètes (« _La stack précise sera choisie pendant la conception_ », mention de commentaires libres ou d'une échelle 1–5 de motivation non implémentée).                                          | Mise à jour complète en **section 4.1** avec l'état réel vérifié sur `dev` (tableau des **4 niveaux de maturité** incluant les 99/99 tests pgTAP, les 433 tests unitaires et les 55 tests E2E Web restant à isoler) et tableau des **5 dimensions _By Design_** (§2.7 EPITECH).                                                                                                                        |
| **Mise en page Word, Sommaire et Bibliographie** | Le `SOMMAIRE` (p. 2–3) incluait par erreur tous les titres d'annexes (`Titre1`/`Titre2`) ; `C.` et `D.` étaient décalés en p. 23 ; page 35 quasi vide ; pas d'italique ni retrait négatif en bibliographie. | Correction des styles XML (`AnnexHeading1`/`AnnexHeading2`), `SOMMAIRE` sur 1 page, `TABLE DES ANNEXES` alignée sur 1 page, bibliographie APA 7 avec retrait négatif et italiques, suppression de la page orpheline finale.                                                                                                                                                                            |

---

## 3. Vérification de la pagination et du volume EPITECH

L'exigence de volume du sujet officiel (`sujet-memoire-mba2.pdf`, §6.2 et §10) fixe une fourchette de **15 à 20 pages** pour le Livrable 2, avec une pagination des annexes autonome :

- **Pages de garde et Sommaire (non numérotées) :** 2 pages (Page 1 : couverture ; Page 2 : `SOMMAIRE`).
- **Corps paginé du Livrable 2 (`Page 1` à `Page 20`) :**
  - Sections `1. Introduction` à `5. Conclusion du Livrable 2` (Arial 12 pt, interligne 1,5 exact, justifié) : **`Page 1` à `Page 17` (17 pages)**.
  - `Références bibliographiques` (33 entrées APA 7) : **`Page 18` à `Page 20` (3 pages)**.
  - **Total de la section paginée principale : 17 pages hors bibliographie / 20 pages bibliographie comprise.** Le document respecte donc strictement la fourchette officielle de **15 à 20 pages**, que la bibliographie soit comptée dedans ou à part.
- **Dossier des Annexes méthodologiques (pagination autonome) :**
  - Couverture des annexes + `TABLE DES ANNEXES` : 2 pages.
  - Annexes `A` à `F` : **`Annexes · Page 1` à `Annexes · Page 10` (10 pages pleines, sans ligne orpheline)**.

---

## 4. Liste de contrôle de conformité EPITECH

| Critère officiel EPITECH (`sujet-memoire-mba2.pdf` & `guide-methodologique-apprenant-mba2.pdf`) | Statut   | Emplacement dans le Livrable 2 révisé                      |
| ----------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------- |
| Rappel de la problématique et continuité avec le Livrable 1                                     | Conforme | Section 1 (`Page 1`-`Page 2`)                              |
| Revue de littérature scientifique, sectorielle et réglementaire (Approche Projet §2.6)          | Conforme | Sections 2.1 à 2.6 (`Page 2`-`Page 7`) & Annexe A          |
| Modèle conceptuel et hypothèses falsifiables (H1 principale, H2 exploratoire)                   | Conforme | Sections 3.1 à 3.3 (`Page 7`-`Page 9`)                     |
| Justification de l'architecture du MVP et des 5 dimensions _By Design_ (§2.7)                   | Conforme | Section 4.1 (`Page 9`-`Page 11`)                           |
| Échantillonnage ($\ge 5$ participants complets, 7 à 8 recrutés) et critères d'inclusion         | Conforme | Section 4.2 (`Page 11`-`Page 12`)                          |
| Protocole 4 semaines (`J1`-`J28`) et explication de l'évolution depuis L1                       | Conforme | Section 4.3 (`Page 12`-`Page 13`)                          |
| Outils de collecte complets (`T0`, `J14`, `T1`) et méthode de triangulation                     | Conforme | Sections 4.4 à 4.6 (`Page 13`-`Page 15`) & Annexes C, D, E |
| Conformité RGPD, consentement éclairé, retrait et minimisation                                  | Conforme | Section 4.7 (`Page 15`-`Page 16`) & Annexes B, F           |
| Limites méthodologiques anticipées (dont horizon 4 semaines et maturité E2E)                    | Conforme | Section 4.8 (`Page 16`-`Page 17`)                          |
| Normes typographiques (Arial 12 pt, interligne 1,5, justifié, APA 7) et volume (15-20 p.)       | Conforme | Vérifié sur `.docx` et `.pdf` (`Page 1` à `Page 20`)       |

---

## 5. Points restant à valider avec le tuteur ou avant lancement terrain (`J1`)

1. **Validation formelle du protocole de 4 semaines avec le tuteur pédagogique :** présenter l'arbitrage méthodologique exposé en sections 3.3 et 4.3 (passage à 4 semaines continues sur MVP stable avec 3 jalons légers `T0`/`J14`/`T1` et statut exploratoire de `H2`).
2. **Stabilisation des parcours E2E Web avant `J1` :** bien que le socle SQL/RLS (`99/99` pgTAP) et les tests unitaires (`433/433` Vitest) soient à 100 %, isoler les jeux de données Playwright Web (55 tests en échec sur 123 liés au partage d'état des comptes `PTEST01`–`PTEST08`) et vérifier sur mobile réel le flux `T0 → planification → 5 états de séance → bilan hebdomadaire` avant d'ouvrir l'application aux volontaires.
3. **Support pratique des questionnaires `T0`, `J14` et `T1` :** choisir le support d'administration des formulaires reproduits en Annexes B, C et D (formulaire numérique sobre conforme RGPD ou document individuel remis aux participants) et initialiser localement (hors GitHub) la table de correspondance `P01`–`P08`.
