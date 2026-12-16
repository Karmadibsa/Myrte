# Fiche de révision — Restitution Livrable 2 (Myrte)

**Candidat** : Axel Momper (MBA2 — IA & Transformation des organisations, EPITECH Nancy)  
**Objet** : Restitution du **Livrable 2** (_Revue de littérature, cadre théorique et protocole méthodologique_)  
**Dépôt officiel EPITECH** : `EpitechMscProPromo2027/D-CPM-900-NCY-9-1-cpm-1` (43 pages PDF : 21 pages de corps + 18 pages d’annexes)

---

## 1. Pitch en 60 secondes (structure orale)

1. **Le problème terrain** : se remettre au sport est facile sur un coup de motivation ; tenir dans la durée face aux horaires tardifs, à la fatigue ou aux vacances est beaucoup plus dur.
2. **Les constats du L1 (N = 19 adultes)** : besoin de réalisme (12/19), besoin de souplesse face aux imprévus (11/19), rejet des saisies longues (11/19) et notifications culpabilisantes (9/19), et soutien social jugé utile mais **non prioritaire** (15/19 vs 1/19 en priorité).
3. **La problématique** : _« Dans quelle mesure une application numérique peut-elle aider des adultes qui démarrent ou reprennent une activité physique à construire une pratique plus régulière et compatible avec leur quotidien ? »_
4. **L’Approche Projet (MVP)** : je conçois une PWA sobre et non prescriptive (**Myrte**) — objectifs choisis, semaine-type avec **Plan B en 1 clic**, observation en < 1 min, bilan lisible prévu vs réalisé, et couche sociale facultative sur accord mutuel — pour observer l’usage réel sur **4 semaines (J1–J28)** puis un suivi tous les **14 jours jusqu’au 30 avril 2027**.

---

## 2. Les études & chiffres clés à avoir en tête

| Thème                           | Auteurs clés                                                                                                                    | Ce qu’il faut retenir en 1 phrase                                                                                                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Maintien = adaptation**       | **Rhodes & Sui (2021)**                                                                                                         | Sortir du « tout ou rien » : maintenir, c’est traverser les imprévus et reprendre sans tout arrêter.                                                                                                                                                                                                                                                 |
| **Temps d’habitude**            | **Singh et al. (2024)** / **Lally et al. (2010)**                                                                               | Médiane de **59 à 66 jours** (≈ 2 mois), mais énorme dispersion (4 à 335 j ; 18 à 254 j chez Lally). Un écart isolé ne casse pas l’habitude.                                                                                                                                                                                                         |
| **Motivation & plaisir**        | **Teixeira et al. (2012)** (66 études) ; **Rhodes & Kates (2015)** (24 études)                                                  | La motivation **choisie** (plaisir + sens personnel) dure ; le ressenti agréable **pendant un effort modéré** favorise la reprise. D’où la **Feeling Scale (-5 à +5)**.                                                                                                                                                                              |
| **Plan d’action vs Plan B**     | **Scholz et al. (2008)** ; **Peng et al. (2022)** (41 essais) ; **Braun et al. (2023)** (359 étudiants, 5 252 stratégies)       | Planifier aide modestement (**SMD = 0,35**), mais la valeur ajoutée du **Plan B reste à prouver** (0,30 vs 0,41). Chez Braun, les ajustements directs de séance sont minoritaires (moment 4,4 %, activité 3,3 %, lieu 2,4 %, durée 0,1 %). **Myrte ajoute « baisser l’intensité »** (cohérent avec Rhodes & Kates, 2015).                            |
| **Usage des applis & abandon**  | **Lee & Park (2025)** (18 ECR) ; **Kidman et al. (2024)** (18 études, 525 824 util.)                                            | Applis autonomes : effet faible à modéré (**SMD ≈ 0,32**, niveau de preuve faible). **Dans la moitié des études Kidman, ≥ 7 utilisateurs sur 10 abandonnent avant 3 mois (taux médian 70 % < 100 j)** à cause de la saisie lourde et des notifs agaçantes.                                                                                           |
| **Auto-suivi & stress chiffré** | **Krukowski et al. (2024)** ; **Werner & Bischof (2024)**                                                                       | L’auto-suivi aide modestement (**d de Cohen = 0,29**), mais **le meilleur format de bilan reste indéterminé**. Trop de métriques génère du stress → zéro score punitif ni série cassée dans Myrte.                                                                                                                                                   |
| **Soutien social & défis**      | **Kritz et al. (2026)** (71 études) ; **Shameli et al. (2017)** (2 432 défis de pas) ; **Stevens et al. (2019)** (289 coureurs) | Écart faible et **non significatif** entre formats collectif et individuel (**g = 0,086 ; p = 0,249**). Les défis motivent (+23 %) sauf quand les niveaux sont trop inégaux → **défis en % du contrat** dans Myrte (inspiré de Motion). **parkrun** montre le lien groupe ↔ assiduité (transposé localement sur le modèle de **Blablarun à Nancy**). |

---

## 3. Mémo statistiques (si le tuteur te questionne dessus)

- **SMD / d de Cohen / g de Hedges** : c’est la même idée — ramener des mesures différentes (pas, minutes, scores) sur une échelle commune sans unité : **`0,2` = petit effet**, **`0,5` = effet moyen**, **`0,8` = grand effet**. (`g` corrige juste pour les petits échantillons).
- **Taille d’effet (`0,32`) vs niveau de preuve (`faible`)** : `0,32` dit « l’effet est modeste » ; `niveau de preuve faible` dit « les études disponibles ont des limites méthodologiques, donc prudence sur le chiffre exact ».
- **Taux d’abandon médian de 70 %** : sur 18 études classées de la plus basse à la plus haute, l’étude du milieu atteint 70 % d’abandon avant 100 jours.

---

## 4. Positionnement, Modèle et Hypothèses (Figures 1 à 4)

- **6 applis analysées + Carte 2D (Tableau 1 & Figure 2)** : _Goals_ (capteur + pénalité financière), _Gentler Streak_ (guidage doux par algorithme), _Iterofit_, _DOZ_ (plans adaptables + amis), _WeSweat_, _Motion_ (défis en % + Bingo). **Positionnement unique de Myrte** : _non prescriptif + Plan B pré-configuré en 1 clic + bilan prévu/réalisé/contexte sans pénalité + cercle mutuel & défis en %_.
- **Modèle en 5 étapes (H1, Figure 3)** : **(1)** Initialisation sens & objectifs (3 familles libres) → **(2)** Planification, Plan B & fiches repères → **(3)** Observation du réel (< 1 min, 5 états finaux + _Décalé_ + _Spontanée_, imprévus, Feeling Scale) → **(4)** Espace Bilan lisible → **(5)** Ajustement autonome S+1. **Couche sociale (H2)** en appui transversal facultatif.
- **Hypothèse H1 (ajustement individuel, Figure 4 & Annexe E.2)** — classement strict **0 → 4** :
  - **(0) Exclu et purgé** : retrait du consentement.
  - **(1) Non évaluable** : arrêt avant J14 hors lourdeur de saisie, ou 0 imprévu sur 4 semaines.
  - **(2) Cas favorable** : imprévu suivi d’un ajustement tracé (_Adapté, Décalé, Repos choisi, Plan B ou semaine-type_) + retour positif + saisie acceptable (`≤ 3/5`), sans contradiction.
  - **(3) Cas défavorable** : imprévu non géré avec retour négatif, ou abandon parce que la saisie est trop lourde (critère `E1` strict sur la saisie), sans retour positif.
  - **(4) Cas mixte (résiduel)** : signaux partagés, écart traces/bilan, avis neutre, ou **bilan T1 manquant après J14** (_Option A verrouillée_).
  - **Verdict pilote (`≥ 5` évaluables)** : H1 soutenue si `favorables > 50 %`, non soutenue si `défavorables ≥ favorables` (**avec au moins 1 cas défavorable**), sinon non tranchée.
- **Hypothèse H2 (volet social exploratoire, 5 mécanismes évalués à part)** : encourageant si **`≥ 3` utilisateurs effectifs**, **`> 50 %` d’effet Favorable** (motivation ou maintien sans Défavorable sur l’autre) et **0 pression sociale négative**.

---

## 5. Protocole, Échantillon, RGPD & Déclaration IA

- **Calendrier & jalons (Figures 5 & 6)** : Finalisation MVP V2 (**déc. 2026 – fin janv. 2027**) → **Livrable 3 (10 fév. 2027)** + lancement campagne → Inclusions jusqu’au **29 mars 2027** → **Point initial T0** (à l’inscription J0) → **J1** (1er lundi, J0 inclus) → **J14** (mi-parcours) → **Bilan final T1** (J28–J32) → Suivi tous les 14 j jusqu’au **30 avril 2027** (+ **Volet E** 30 s après 14 j sans ouverture) → **Livrable 4 (4 juil. 2027)** → Soutenance (**03–10 sept. 2027**).
- **Échantillon (4.2)** : cible **7 à 10 inscrits** pour viser **≥ 5 cas évaluables** (plafond **15**), répartis en **4 profils** : (1) reprise d’activité, (2) pratique irrégulière, (3) pratique à structurer, (4) **pratique déjà stable** (profil complémentaire pour enrichir H2, **analysé distinctement**).
- **RGPD & sécurité (4.7 & Annexe F)** : recherche **hors santé / hors RIPH**, validation du volet recherche avec le **référent pédagogique EPITECH** avant J0, **double case non pré-cochée** (refus = mode hors étude), aucune donnée brute poids/mensurations (kg/cm) ni GPS ni audio exportée, copies des garanties CCT/DPA disponibles sur demande (art. 13.1.f), **3 critères WP248 réunis ⇒ AIPD complète finalisée avant J0** (livrée au L3).
- **IA générative (Annexe H, § 12.3 EPITECH)** : appui transversal assumé (Gemini 4 Neon, Claude Opus 5.5, ChatGPT/Codex GPT-6.2 Sol) pour code MVP, synthèse/reformulation, schémas, mise en forme et audits critiques ; **aucune donnée participante ni verbatim généré par IA** ; **51 références vérifiées** (37 DOI contrôlés via Crossref + audit intégrité sémantique 2 modèles sans plagiat) ; **appropriation intellectuelle totale**.

---

## 6. Les 6 questions pièges à anticiper cet après-midi

1. **« Et si vos 5 dossiers sont tous mixtes, que concluez-vous sur H1 ? »**  
   → Grâce à l’ajout explicite `(avec au moins 1 cas défavorable)`, 0 favorable et 0 défavorable donne **« H1 non tranchée »** (insuffisance de preuve, et non « réfutée »), analysée cas par cas en Annexe E.2.
2. **« Pourquoi inclure un 4e profil déjà stable alors que votre problématique vise ceux qui démarrent ou reprennent ? »**  
   → Pour éviter des cercles sociaux vides sur H2 et tester l’ergonomie sur la durée, tout en **les analysant séparément** en section 4.6 pour ne pas biaiser les résultats sur la cible principale (reprise / pratique irrégulière).
3. **« Vous utilisez vous-même l’application avec vos proches : comment évitez-vous de fausser H2 ? »**  
   → Mon compte et mes séances sont exclus de toutes les statistiques, mes interactions sociales sont marquées dans l’export, et chaque mécanisme H2 est calculé **avec puis sans mes interactions** (4.2, 4.8, Annexe E.2).
4. **« Une habitude met ~66 jours à s’installer (Singh et al., 2024) : 4 semaines, ce n’est pas trop court ? »**  
   → Exact, et c’est assumé : 4 semaines (`J1–J28`) mesurent l’**ajustement hebdomadaire (H1)** dans la contrainte calendaire du L4, tandis que le suivi tous les 14 jours (`J42, J56…`) jusqu’au 30 avril 2027 observe justement le maintien spontané après l’effet nouveauté.
5. **« Où est la preuve de faisabilité technique et de sécurité de votre MVP au L2 ? »**  
   → Architecture PWA React/TypeScript déjà amorcée (livrée en V2 au L3 le 10 février) avec socle déjà vérifié sur `99/99` suites RLS (811 tests d’isolation), `7/7` parcours 2FA admin et `0` alerte critique axe-core sur 13 écrans prototypes ; RGAA manuel, confirmation région UE et AIPD complète sont planifiés avant J0.
6. **« Quelle est votre contribution personnelle face aux IA déclarées en Annexe H ? »**  
   → Problématique, terrain exploratoire (N = 19), modèle H1/H2 en 5 étapes, arbitrage _non prescriptif + zéro pénalité_, conception des règles H1/H2, vérification directe de toutes les sources (37 DOI Crossref + 20 textes intégraux OA + relecture croisée externe) et contrôle permanent de chaque ligne produite.
