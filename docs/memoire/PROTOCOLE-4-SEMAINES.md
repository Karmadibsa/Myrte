# Protocole méthodologique Myrte — 4 semaines continues (`J1 à J28`) et suivi bi-hebdomadaire (`J42+`)

**Statut :** Protocole consolidé et intégré dans le Livrable 2 (20 novembre 2026)  
**Documents de référence :** [`livrable-2/06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf`](livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.pdf) (Sections 3 & 4, Annexes B à F) et [`CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`](CAHIER-DES-CHARGES-FONCTIONNEL-V2.md).

---

## 1. Objectif et hypothèses évaluées

Observer en conditions réelles comment **Myrte** (application web / PWA sur iOS, Android et ordinateur) aide des adultes majeurs volontaires à organiser leur activité physique, à comprendre les écarts entre séances prévues et réalisées, et à ajuster leur semaine :

1. **Hypothèse principale (`H1` — Compréhension et ajustement autonome, §3.2) :** comparer ce qui était prévu, ce qui a réellement été fait (`Fait comme prévu`, `Fait +`, `Adapté`, `Repos choisi` ou `Annulé`, après un éventuel déplacement `Décalé` ou l’ajout d’une séance spontanée) et les conditions du jour (*météo défavorable, retour tardif du travail, fatigue, légère gêne*) au sein d’un suivi non prescriptif (plan de secours pré-configuré, fiches repères et capsules *« Le saviez-vous ? »*) aide l’utilisateur à moins culpabiliser et à ajuster concrètement son organisation.
   - **Règle de décision exclusive à `J28` (Annexe E.2) :** classement reproductible de chaque participant en **(1) Cas favorable** ($\ge 1$ imprévu rencontré + $\ge 1$ ajustement tracé en base + retour positif `C2a >= 4` ou `D2/D3` positif + charge `C1 <= 3`), **(2) Cas défavorable** (imprévus sans ajustement tracé et `C2a <= 2` ou `D1 < 5`, ou abandon lié à une charge `C1 >= 4`), **(3) Cas mixte** (critère favorable + critère défavorable, divergence traces/déclaratif, ou `T1` manquant malgré `J14` rempli et traces d’adaptation), ou **(4) Cas non évaluable** (arrêt avant `J14` sans questionnaire de suivi, ou 4 semaines sans aucun imprévu rencontré). `H1` est soutenue si $\ge 5$ cas sont évaluables (catégories 1 à 3) et qu’une majorité est favorable.
2. **Hypothèse secondaire exploratoire (`H2` — Soutien social choisi, sorties locales et défis équilibrés, §3.3) :** évaluée par mécanisme social (*Cercle et encouragements*, *bouton SOS « Coup de mou »*, *sorties collectives locales par sélection manuelle de ville et rayon en km sans GPS*, *défis en binôme ou Équipe vs Équipe plafonnés à 115 %*, *Défi Communautaire Coopératif global plafonné à 110 %*) en distinguant **(a) participants exposés**, **(b) utilisateurs effectifs**, et **(c) effet observé** (motivation `C3/D4a`, maintien perçu `D4b`, pression `C4/D4`, et liaison horodatée à 24h avec l’état final de la séance — ou *aucune séance prévue dans les 24h* — pour le SOS et les sorties inscrites au planning).

---

## 2. Échantillon et critères de sélection (§4.2)

- **Public cible :** adultes majeurs volontaires (18 ans et plus, tous âges), hors suivi médical ou rééducation, répartis sur trois profils complémentaires (reprise après une pause, rythme irrégulier de 1 à 3 séances/semaine, ou pratique déjà régulière de 3 à 4+ séances/semaine).
- **Taille de l’échantillon :** socle minimum de **7 à 10 volontaires recrutés au départ** (en privilégiant les duos et petits groupes d’amis) afin de garantir **au moins 5 suivis complets sur 4 semaines**, tout en laissant les inscriptions ouvertes aux invitations d’amis jusqu’à la clôture `J0`.
- **Exclusion du créateur :** le créateur utilise la même application (`apps/web`) avec ses proches, mais son compte est intégralement exclu des moyennes et statistiques de l’étude.

---

## 3. Déroulement temporel et jalons intégrés (§4.3, Annexes C & D)

| Moment du protocole | Contenu de l’étape | Support intégré dans Myrte | Durée |
| :--- | :--- | :--- | :--- |
| **À l’inscription (`T0 / J0`)** | Notice RGPD (Annexe B), dissociation compte (`art. 6.1.b`) / consentement étude (`art. 6.1.a` & `9.2.a`, 2 cases non pré-cochées : si refus, `study_opt_in = false` et saut automatique des questionnaires), questionnaire initial `T0` (`Q1–Q4`, `Volet A` sur 5, `Volet B` sur 10 + poids/mensurations facultatifs) et configuration de la Semaine-Type (prorata des séances prévues si inscription en cours de semaine). | Formulaire `J0` intégré (Annexes B et C) | 4 à 5 min (ou 2 min hors étude) |
| **De `J1` à `J28` (et au-delà)** | Planification souple avec plan de secours en 1 clic, fiches repères et capsules *« Le saviez-vous ? »*, validation des séances et des conditions du jour (*météo, retard, fatigue, légère gêne*), accès permanent à l’onglet `Bilan`, et usage libre du Cercle, des sorties locales et des défis. | Application web / PWA Myrte (`apps/web`) | Quelques min / semaine |
| **Fenêtre `J14` (`J14 à J18`)** | Reprise du socle commun (`Volet A` sur 5 et `Volet B` dynamique sur les 2 dernières semaines avec journalisation de la cible active) + évaluation de l’application (`Volet C : C1, C2a, C2b, C3, C4, C5`). | Formulaire dynamique intégré (Annexe D.1) | 4 à 5 min |
| **Fenêtre `J28` (`J28 à J32`), puis tous les 14 jours (`J42, J56…`) ou pause** | Bilan des 4 semaines (traces principales arrêtées à `J28` ; reprise Volets A, B, C + `Volet D : D1, D2 à 4 options, D3, D4a/D4b, D5`), poursuivi tous les 14 jours jusqu’en avril 2027. Après 14 jours consécutifs sans connexion, priorité au micro-formulaire de pause (`Volet E / E1` à 6 options sans terme médical). | Formulaire dynamique intégré (Annexe D.2) | 5 à 8 min (ou 30 s si pause) |

---

## 4. Conformité RGPD, hébergement UE et AIPD préalable (§4.7, Annexes B & F)

- **Dissociation compte / étude :** tout utilisateur qui ne coche pas les deux cases de recherche ou clique ensuite sur *« Se retirer de l’étude »* conserve son accès applicatif (`study_opt_in = false`), saute les questionnaires de recherche, est exclu des exports JSON et voit ses données purgées des jeux d’analyse déjà extraits avant publication.
- **Hébergement et sécurité :** base PostgreSQL Supabase hébergée dans l’**Union européenne (région UE)** avec politiques **Row Level Security (RLS)** testées sous `pgTAP`, hébergement web statique Netlify sous Clauses Contractuelles Types UE, et interface `apps/admin` isolée sous double authentification **MFA AAL2**.
- **AIPD complète avant `J0` :** réalisation et consignation formelle d’une **Analyse d’Impact relative à la Protection des Données (AIPD)** avant l’ouverture des inscriptions (critères WP248 1, 3 et 4 retenus par précaution en Annexe F.2).
- **Durées de conservation dissociées :** compte applicatif conservé tant qu’il est actif (suppression en 1 clic ou après 12 mois d’inactivité totale) ; données pseudonymisées de l’étude (`P01, P02…`) supprimées au plus tard **6 mois après la soutenance ou 12 mois après la fin de la collecte**.
