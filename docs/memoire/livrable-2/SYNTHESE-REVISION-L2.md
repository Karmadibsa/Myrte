# Synthèse de la révision académique du Livrable 2 — Myrte

**Date de consolidation finale :** 20 novembre 2026  
**Branches synchronisées :** `main` & `dev` (fusionnées via [PR #25](https://github.com/Karmadibsa/Myrte/pull/25) et [PR #11](https://github.com/Karmadibsa/Myrte/pull/11))  
**Archive historique conservée intacte :** `docs/memoire/archives/L2-v0.70-original-septembre-2026.docx`

---

## 1. Fichiers officiels produits dans `docs/memoire/livrable-2/`

1. **[`06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx`](06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.docx)** : version Word complète, propre (sans commentaires ni marques de révision), intégrant le corps du Livrable 2 (17 pages), la bibliographie APA 7 (3 pages, soit **20 pages** au total pour la séquence numérotée principale) et le dossier des annexes méthodologiques A à F (15 pages numérotées séparément conformément au §10 du sujet officiel EPITECH).
2. **[`06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf`](06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.pdf)** : version PDF officielle générée directement depuis Microsoft Word (39 pages physiques, 43 renvois de sommaires vérifiés).
3. **[`Annexes — Protocole méthodologique 4 semaines.docx`](Annexes%20—%20Protocole%20méthodologique%204%20semaines.docx)** : tiré à part opérationnel des annexes méthodologiques (Annexes A à F : matrice de la littérature, notice d’information et consentement RGPD dissocié, questionnaires intégrés `T0/J0`, `J14–J18`, `J28–J32`, `J42+` et `Volet E`, grille d’évaluation et règles de classement `H1/H2`, registre RGPD et décision d’AIPD avant `J0`).
4. **[`../CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`](../CAHIER-DES-CHARGES-FONCTIONNEL-V2.md) (et [`.docx`](../CAHIER-DES-CHARGES-FONCTIONNEL-V2.docx))** : spécification fonctionnelle, scientifique et technique V2 alignée à 100 % sur le Livrable 2.

---

## 2. Synthèse des consolidations réalisées pour le Livrable 2

| Volet du Livrable 2 | Consolidation apportée dans la version finale (20/11/2026) |
| :--- | :--- |
| **1. Volume & Mise en page EPITECH (§6.2 & §10)** | **17 pages de corps** (`Page 1` à `Page 17`, Arial 12 pt, interligne 1,5, justifié) + **3 pages de bibliographie APA 7** (`Page 18` à `Page 20`, 35 références vérifiées) = **20 pages**, respectant strictement la cible de **15 à 20 pages** (que la bibliographie soit comptée avec le corps ou à part) + **15 pages d’annexes** numérotées séparément (`Annexes · Page 1` à `Page 15`). Les 43 champs `PAGEREF` du `SOMMAIRE` et de la `TABLE DES ANNEXES` sont synchronisés dans le XML du `.docx` et dans le `.pdf`. |
| **2. Rappel fidèle du Livrable 1 & Portée scientifique (§§1, 2.1–2.6)** | Rappel exact des résultats exploratoires du L1 ($N = 19$ : `12/19` rythme réaliste, `11/19` planification adaptable, `11/19` et `9/19` freins déclarés sur la saisie et les notifications, `15/19` déclarant que les encouragements d’un proche peuvent influencer positivement leur pratique contre `1/19` classant une fonction d’encouragement comme prioritaire). Distinction des plages de `Lally et al. (2010 : 18–254 j)` et `Singh et al. (2024 : 4–335 j)`, présentation du repère inspiré de `Stratford et al. (1995)` comme auto-évaluation propre à Myrte interprétée au niveau individuel, distinction entre ressenti pendant l’effort (`Rhodes & Kates, 2015`) et *Feeling Scale* post-séance (`Hardy & Rejeski, 1989`), et précision exacte des échantillons de `Peng et al. (2022 : 41 essais, 35 en méta-analyse)`, `Braun et al. (2023 : 359 étudiants, 5 252 propositions dont 361 non codables/sans stratégie)`, `Kidman et al. (2024 : médiane 70 % à 100 j)` et `Krukowski et al. (2024 : 19 essais, 6 agrégés pour l’AP)`. |
| **3. Modèle conceptuel V2 & Règles de décision exclusives `H1` / `H2` (§§3.1–3.3, Annexe E.2)** | Intégration des 3 familles d’objectifs (régularité liée à la semaine-type, cap sportif sur 7 sports, bien-être sur 10 et/ou poids et mensurations facultatifs), du plan de secours pré-configuré en 1 clic, des fiches repères et capsules *« Le saviez-vous ? »*, des conditions du jour (*météo, retard, fatigue, légère gêne*), des sorties locales par ville et rayon sans GPS, et des défis équilibrés (110 % en coopératif, 115 % en duel relatif). Fixation de **4 catégories mutuellement exclusives pour `H1`** (*favorable, défavorable, mixte, non évaluable*, avec seuil $\ge 5$ cas évaluables et majorité favorable) et d’un **décompte structuré par mécanisme social pour `H2`** (*exposés → utilisateurs effectifs → motivation `D4a`, maintien `D4b`, pression `C4/D4` et liaison à 24h aux séances*). |
| **4. Protocole 4 semaines, suivi continu tous les 14 jours & Preuves *By Design* (§§4.1–4.6)** | Socle minimum de 7 à 10 inscrits au départ (pour $\ge 5$ suivis complets sur 4 semaines `J1–J28`, traces principales arrêtées à `J28`, prorata en cas d’inscription en milieu de semaine), prolongé par un point court automatique tous les 14 jours (`J42, J56…`) jusqu’en avril 2027 et un micro-formulaire prioritaire d’inactivité (`Volet E`, 30 s après 14 jours sans connexion). Ajout d’une **preuve observable à la recette** pour chacun des 5 principes *By Design* (§4.1) et lien direct vers l’espace de pilotage [Notion Myrte](https://app.notion.com/p/3e2c433807ab814ea6b6f087961b4450) (§2.6 & §5). |
| **5. Conformité RGPD, dissociation compte/étude & AIPD avant `J0` (§4.7, Annexes B & F)** | Dissociation stricte entre la création du compte applicatif (`art. 6.1.b`, avec consentement spécifique révocable pour le poids/mensurations hors étude) et la participation volontaire à l’étude (`art. 6.1.a` et `9.2.a` via 2 cases non pré-cochées : saut automatique de `T0, J14, J28, J42+, Volet E` si `study_opt_in = false`, exclusion des exports et purge des jeux déjà extraits en cas de retrait). Mention des destinataires (Axel Momper + Supabase en région UE et Netlify sous Clauses Contractuelles Types UE), des durées de conservation dissociées et **décision formelle de réaliser et consigner une AIPD complète avant `J0`** (critères WP248 1, 3 et 4 retenus par précaution en Annexe F.2). |

---

## 3. Liste de contrôle de conformité EPITECH avant dépôt (02/12/2026)

| Critère officiel EPITECH (`sujet-memoire-mba2.pdf` & `guide-methodologique-apprenant-mba2.pdf`) | Statut | Emplacement dans le Livrable 2 |
| :--- | :--- | :--- |
| Rappel de la problématique et continuité avec le Livrable 1 | **Conforme** | Section 1 (`Page 1`–`Page 2`) |
| Revue de littérature scientifique, applicative (6 comparables + PWA) et réglementaire (§2.6) | **Conforme** | Sections 2.1 à 2.6 (`Page 3`–`Page 8`) & Annexe A |
| Modèle conceptuel et hypothèses avec règles de décision (`H1` principale, `H2` exploratoire) | **Conforme** | Sections 3.1 à 3.3 (`Page 8`–`Page 10`) & Annexe E.2 |
| Approche Projet, périmètre du MVP V2 et preuves de recette des 5 dimensions *By Design* (§2.7) | **Conforme** | Section 4.1 (`Page 10`–`Page 12`) |
| Échantillonnage ($\ge 5$ suivis complets, 7 à 10 recrutés au départ) et critères d’inclusion | **Conforme** | Section 4.2 (`Page 12`) |
| Protocole 4 semaines (`J1–J28`), suivi tous les 14 jours (`J42+`) et évolution depuis le L1 | **Conforme** | Section 4.3 (`Page 12`–`Page 13`) |
| Indicateurs, questionnaires intégrés (`T0`, `J14`, `J28`, `J42+`, `Volet E`) et méthode d’analyse | **Conforme** | Sections 4.4 à 4.6 (`Page 13`–`Page 15`) & Annexes C, D, E |
| Éthique, dissociation compte/étude, RGPD, hébergement UE et décision d’AIPD avant `J0` | **Conforme** | Section 4.7 (`Page 15`–`Page 16`) & Annexes B, F |
| Limites méthodologiques anticipées et jalons L3 (10/02/2027) / L4 (04/07/2027) + lien Notion | **Conforme** | Sections 4.8 & 5 (`Page 16`–`Page 17`) |
| Normes typographiques (Arial 12 pt, interligne 1,5, justifié, APA 7) et volume ($\le 20$ p.) | **Conforme** | Vérifié sur `.docx` et `.pdf` (`Page 1` à `Page 20` + 15 p. d’annexes) |
