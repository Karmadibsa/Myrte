# Cahier des Charges Fonctionnel & Scientifique V2 : Myrte

**Statut :** Spécification de référence consolidée (Pré-développement V2 & Protocole Bêta MBA2 EPITECH)  
**Hébergement & Architecture :** Frontend PWA + Desktop (Netlify, 0 €) • Backend PostgreSQL, Auth, RPC & Storage (Supabase Free Tier, 0 €)  
**Cadre RGPD :** Bien-être, organisation et motivation personnelle (hors dispositif médical au sens du Règlement UE 2017/745 ; aucune donnée médicale ou pathologique collectée, et encadrement par consentement explicite spécifique par finalité, pseudonymisation `P01` et isolation RLS des données d'activité et de forme).

---

## 1. Philosophie du produit et ancrage scientifique

Myrte n'est ni un coach prescriptif qui impose des programmes d'entraînement, ni un réseau social de performance brute où les écarts de niveau rendent la comparaison décourageante.  
C'est une **application d'organisation souple, d'adaptation et de soutien choisi entre proches**, conçue pour des adultes autonomes (18 ans et plus, débutants en reprise ou pratiquants réguliers de 1 à 4+ séances/semaine) qui veulent tenir leur rythme malgré la fatigue, le travail et les imprévus.

### Huit choix de conception et leurs principaux appuis bibliographiques

| Choix fonctionnel dans Myrte                                                                                                                                                   | Études scientifiques de référence (avec DOI)                                                                                                                                                                              | Ce que la littérature documente                                                                                                                                                                                                                                                                                                                                      |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Combinaison d'objectifs complémentaires** (Choix libre d'au moins 1 objectif parmi Régularité liée à la Semaine-Type, Cap sportif et/ou Bien-être, poids et mensurations) | **Filby, Maynard & Graydon (1999)** (`10.1080/10413209908404202`) ; **Wilson & Brookfield (2009)** (`10.1080/1612197X.2009.9671894`) ; **Stratford et al. (1995)** (`10.3138/ptc.47.4.258`)                               | Les travaux sur la fixation d'objectifs montrent l'intérêt d'articuler un repère de processus hebdomadaire (régularité liée à la semaine-type) avec des buts de maîtrise ou de résultat rendus concrets (auto-évaluation personnalisée propre à Myrte inspirée hors cadre clinique de Stratford et al., 1995, et suivi facultatif du poids/mensurations).            |
| **2. Routine pré-remplie et créneaux relatifs** (_Après le travail_ plutôt que _18h00_)                                                                                        | **Keller et al. (2017)** (`10.1016/j.socscimed.2017.07.025`) ; **Schroé et al. (2020)** (`10.1186/s12966-020-01001-x`)                                                                                                    | Planifier par rapport à un repère de la journée (_Après le travail_, _Matin_) ou au sein d'un plan partagé soutient la mise en œuvre des séances, et pré-remplir la semaine-type évite la double saisie.                                                                                                                                                             |
| **3. Adaptation déculpabilisante** (Maintenir sa séance plutôt qu'annuler)                                                                                                     | **Scholz et al. (2008)** (`10.1348/135910707X216062`) ; **Caudroit et al. (2014)** (`10.1080/08870446.2014.884223`) ; **Braun et al. (2023)** (`10.2196/50573`)                                                           | Les travaux sur la planification d'adaptation (et l'analyse descriptive par Braun et al., 2023 de 5 252 propositions formulées par 359 jeunes adultes étudiants, dont 361 non codables ou sans stratégie) motivent l'intégration d'un plan de secours pré-configuré et de solutions souples (passer d'un fractionné à de l'EF, réduire la durée ou décaler le jour). |
| **4. Pratique Solo vs Duo vs Groupe** (ex. _Blablarun / U&Run_)                                                                                                                | **Stevens, Rees & Polman (2019)** (`10.1080/02640414.2018.1489360`)                                                                                                                                                       | Les séances associées à un rendez-vous collectif ou en duo présentent un meilleur maintien que les séances isolées grâce au sentiment d'appartenance et au rendez-vous partagé.                                                                                                                                                                                      |
| **5. Entraînement positif entre proches**                                                                                                                                      | **Aral & Nicolaides (2017)** (_Nature Communications_, `10.1038/ncomms14753`)                                                                                                                                             | Étude sur 1,1 million de coureurs : le niveau d'activité d'un participant est positivement associé à l'activité de ses contacts dans l'étude citée.                                                                                                                                                                                                                  |
| **6. Bouton SOS « Coup de mou » & Boosts bienveillants**                                                                                                                       | **Höhener et al. (2026)** (`10.2196/67136`) ; **Berli et al. (2018)** (`10.1177/0146167217739264`)                                                                                                                        | Un encouragement envoyé au bon moment par un proche est associé à une hausse de l'activité le jour même, à condition qu'il reste bienveillant et sans pression.                                                                                                                                                                                                      |
| **7. Soutien donné aux proches**                                                                                                                                               | **Inagaki & Orehek (2017)** (`10.1177/0963721417695459`)                                                                                                                                                                  | Encourager et soutenir activement ses proches soutient également l'engagement personnel de celui qui donne ce soutien.                                                                                                                                                                                                                                               |
| **8. Défis normalisés par rapport au contrat personnel**                                                                                                                       | **Shameli et al. (2017)** (`10.1145/3041021.3054172`) ; **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`) ; **Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`) ; **Boss et al. (2023)** (`10.1002/pchj.662`) | Sur 2 500 défis (800 000 journées), les compétitions en volume brut découragent quand les niveaux sont très inégaux (Shameli et al., 2017). Calculer le score en % du contrat personnel de chacun (avec une règle de score plafonnée à 110 % en mode coopératif et 115 % en duel relatif) vise à limiter l'avantage lié aux différences de volume initial.           |
| **9. Divulgation progressive (Progressive Disclosure) en 3 niveaux de lecture**                                                                                                | **Nielsen (2006)** (_NN/g Progressive Disclosure_) ; **Forsey et al. (2025)** (_Ergonomics in Design_, `10.1177/10648046241273291`)                                                                                       | Hiérarchiser l'interface en couches (_Niveau 1 : Comprendre & Agir en 3 secondes_ → _Niveau 2 : Identifier & Ajuster en tiroir_ → _Niveau 3 : Approfondir via les fiches « Comprendre / Le saviez-vous ? » et le Bilan Sankey_) évite la surcharge cognitive sur mobile tout en gardant les explications riches accessibles en un clic.                              |

---

## 2. Système d'objectifs (les trois catégories au choix)

Lors de son inscription, l'utilisateur choisit librement **au moins un objectif** parmi les trois familles ci-dessous (sans plafond de séances et avec la possibilité de dépasser tout objectif). Sa fréquence hebdomadaire de référence (pour le calcul du taux de régularité et des défis équilibrés) découle directement du nombre de séances configurées dans sa **Semaine-Type** :

### Catégorie A : Objectif de régularité (Process Goal — Lié à la Semaine-Type, sans plafond et dépassable)

- **Exemples :**
  - _« Tenir X séances par semaine »_ (ex. 1, 2, 3, 4 ou 5+ séances/semaine selon le niveau et l'envie de l'utilisateur, sans jamais bloquer à 3 séances et avec valorisation des séances en plus, tous sports confondus ou par sport).
  - _« Réaliser X séances sur le mois »_ (ex. 12, 16 ou 20 séances/mois).
  - _« Cumuler X heures d'activité par semaine / mois »_.

### Catégorie B : Objectifs de cap sportif (Performance / Milestone Goals — Au choix)

L'utilisateur peut en activer un ou plusieurs selon ses sports :

- **Course à pied :** _« Courir X km en une seule sortie »_ (ex. 5 km, 10 km, 21 km) ou _« Cumuler X km sur le mois »_.
- **Trail :** _« Boucler une sortie de X km et Y m de D+ »_ ou _« Cumuler X m de D+ sur le mois »_.
- **Vélo :** _« Faire une sortie de X km »_ (ex. 50 km, 100 km) ou _« Cumuler X km / X m D+ sur le mois »_.
- **Piscine / Natation :** _« Nager X mètres en une séance »_ (ex. 1 000 m, 1 500 m, 2 000 m) ou _« X longueurs sans pause »_.
- **Marche :** _« Réaliser une marche/rando de X km »_ ou _« Marcher X fois par semaine »_.
- **Renforcement musculaire (Cap d'exercice) :** _« Réussir X répétitions d'un exercice cible »_ (ex. **« Passer 3 tractions »**, **« Faire 25 pompes »**, **« Tenir 2 min de gainage »**) avec suivi du record actuel (`0 -> 1 -> 2 -> 3`).

### Catégorie C : Objectifs de bien-être, poids et mensurations rendus mesurables (Outcome Goals — Au choix)

Pour éviter un objectif flou du type _« Je veux être plus en forme »_ difficile à suivre, Myrte s'inspire de l'approche fonctionnelle personnalisée de **Stratford et al. (1995)** (_Patient-Specific Functional Scale - PSFS_, adaptée ici hors cadre clinique sur une échelle de 1 à 10 sans constituer un instrument clinique validé) et permet également un suivi corporel personnel (poids et mensurations, strictement facultatif et privé par défaut) :

- **Exemples de repères concrets et d'indicateurs corporels proposés en 1 clic (ou personnalisables) :**
  1. _« Monter plusieurs étages d'escaliers sans être essoufflé »_ (Noté de `1/10` à `10/10` à `J0`, `J14`, `J28` et tous les 14 jours).
  2. _« Jouer au foot / courir avec mon enfant sans fatiguer »_ (Noté de `1/10` à `10/10`).
  3. _« Finir ma journée de travail avec encore de l'énergie »_ (Noté de `1/10` à `10/10`).
  4. _« Faire ma boucle habituelle avec une sensation d'aisance respiratoire »_ (Évolution du ressenti sur le même parcours).
  5. _« Suivi du poids (kg) et des mensurations corporelles (cm : tour de taille, hanches, bras, cuisses, poitrine) »_ : suivi factuel et privé de sa courbe d'affûtage ou de prise de muscle (sans calcul d'IMC médical).
  6. _« Prévention & Équilibre : Maintenir au moins 1 séance de renforcement ou mobilité chaque semaine »_.

### Choix de l'échéance pour chaque objectif (3 modes au choix)

Pour éviter toute pression inutile tout en permettant de préparer une échéance :

1. **`À mon rythme (sans date limite)`** : barre de progression simple, sans compte à rebours stressant.
2. **`Période souple`** : _« Ce mois-ci »_, _« D'ici 3 mois »_, _« D'ici 6 mois »_, _« Cet été »_.
3. **`Date précise (Événement / Défi)`** : ex. _« Course du 14 juin »_ (modifiable à tout moment sans pénalité).

---

## 3. Les 7 sports, les étiquettes de séance et le contexte social

Pour chaque séance (dans la routine ou en séance libre), on dispose des paramètres adaptés au sport choisi :

| Sport                             | Métriques pré-remplies dans la routine (modifiables en 1 clic)                                      | Étiquettes spécifiques (choix simple ou multiple)                                                                                          |
| :-------------------------------- | :-------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Course à pied**              | Durée (`min`), Distance (`km`)                                                                      | `EF (Endurance fondamentale)`, `Fractionné`, `Sortie longue`, `Souple / Récup`, **`Blablarun / Sortie sociale`**                           |
| **2. Trail**                      | Durée (`min`), Distance (`km`), **Dénivelé positif (`m D+`)**, **Dénivelé négatif (`m D-`)**        | `EF`, `Côtes / D+`, `Sortie longue`, `Rando-course`, `Souple`                                                                              |
| **3. Vélo**                       | Durée (`min`), Distance (`km`), **Dénivelé (`m D+`)**                                               | `Endurance / Plat`, `Bosses / Grimpe`, `Sortie longue`, `Souple / Récup`, `Home-trainer`                                                   |
| **4. Piscine / Natation**         | Durée (`min`), Distance (`mètres` ou `longueurs`)                                                   | `Endurance`, `Fractionné`, `Technique / Éducatifs`, `Détente / Récup`                                                                      |
| **5. Marche**                     | Durée (`min`), Distance (`km`), D+ optionnel                                                        | `Marche active`, `Randonnée`, `Balade / Récup`                                                                                             |
| **6. Renforcement musculaire**    | Durée (`min`), Exercice repère optionnel (`X rép.`)                                                 | **Multi-sélection possible :** `Full body`, `Haut du corps`, `Bas du corps`, `Gainage / Core`, `Poids du corps`, `Mobilité`                |
| **7. Autre / Sport personnalisé** | Durée (`min`), **Nom du sport créé par l'utilisateur** (ex. _Padel, Escalade, Boxe, Yoga, Foot..._) | `Cardio`, `Technique`, `Match / Collectif`, `Mobilité / Détente` _(Remontée automatique dans l'Admin pour voir les sports les plus créés)_ |

### Paramètre transversal sur toutes les séances : « Avec qui ? », étiquettes personnalisées et fiches repères pédagogiques

1. **Sélecteur « Avec qui ? » en 1 tap :**
   - **`En solo`**
   - **`À deux (Binôme / Proche)`**
   - **`En groupe / Club / Run collectif`** (ex. _U&Run du mercredi soir_)
2. **Étiquettes personnalisées (`Custom Tags`) :** En plus des étiquettes prédéfinies (`EF`, `Fractionné`, `Sortie longue`, `Blablarun`, etc.), chaque utilisateur peut créer librement ses propres étiquettes de séance. Ces étiquettes personnalisées remontent automatiquement dans le tableau de bord d'administration (`apps/admin`) pour observer les pratiques réelles et enrichir les choix par défaut.
3. **Fiches repères pédagogiques, progressivité et capsules « Le saviez-vous ? » (étiquetées par sport) :** Sans imposer un plan d'entraînement rigide ou médical, Myrte affiche des fiches repères et des capsules **« Le saviez-vous ? »** indiquant clairement à quel(s) sport(s) elles s'adressent (par exemple spécifiques `Course à pied / Trail` pour l'**Endurance Fondamentale (EF)**, le **Fractionné** et la **Sortie longue**, ou transversales `Tous sports` pour l'intérêt du **Renforcement musculaire** et la **règle de progressivité**).
4. ** Contexte et conditions du jour sur chaque séance (météo, retard, fatigue, légère gêne) :** Lors de la validation ou de l'adaptation d'une séance, l'utilisateur peut cocher en 1 clic les conditions rencontrées (_Mauvaise météo / Pluie_, _Rentré plus tard du travail_, _Fatigue_, _Légère gêne physique_). Cela permet d'observer dans le bilan personnel et dans le mémoire si une condition qui provoquait une annulation en première semaine donne ensuite lieu à une séance maintenue ou adaptée (ex. décalée via le plan de secours ou raccourcie).

> **Intérêt pour l'analyse du mémoire :** observer et comparer descriptivement (moyennes, médianes et profils) dans le Livrable 3 et le Livrable 4 le maintien des séances selon qu'elles sont prévues en groupe (ex. _Blablarun / U&Run_), à deux ou en solo, et vérifier si la météo ou un retour tardif du travail empêchent moins de pratiquer au fil des semaines grâce à l'adaptation.

---

## 4. La « Semaine-Type » (routine fixe, souple et évolutive)

### 4.1. Deux modes de planification et option « Plan de secours pré-configuré » (`Coping Plan`)

1. **Séances à jour habituel :** ex. _Mercredi • Après le travail • Course à pied (Blablarun, 8 km, 50 min, En groupe)_.
2. **Séances à jour flottant (« Banque de la semaine ») :** pour ceux qui n'ont pas de jour fixe (ex. _« Je veux faire 2 courses EF de 45 min et 1 renfo de 30 min cette semaine, mais je décide du jour au fur et à mesure »_).
3. **Créneau ou séance de secours pré-configuré (`Plan B` défini à l'avance, inspiré de Scholz et al., 2008) :** Sur chaque créneau habituel (ex. _Lundi soir • Course 45 min_), l'utilisateur peut définir à l'avance sa solution de repli automatique en cas d'imprévu (ex. _« Si indisponible le lundi soir $\rightarrow$ basculer au Mardi matin »_ ou _« Si manque de temps $\rightarrow$ remplacer par 20 min de renforcement à la maison »_). Le jour J, un bouton **`[ Activer mon plan de secours ]`** applique ce repli en un seul clic.

### 4.2. Créneaux horaires : repères relatifs ou heure précise (au choix)

En s'appuyant sur **Keller et al. (2017)**, l'utilisateur peut choisir par défaut un **repère de journée relatif** (pour éviter de se sentir en retard si sa journée décale de 30 min), **ou une heure précise** (pratique pour un rendez-vous collectif à heure fixe comme le _Blablarun / U&Run_ de 19h00 ou un créneau piscine) :

- `Au réveil / Matin`
- `Pause midi`
- `Après le travail / Fin de journée`
- `En soirée`
- `Moment libre dans la journée`
- `Heure fixe optionnelle (ex. 19h00 pour un run en groupe)`

### 4.3. Cycle de vie d'une séance et validation rapide

Chaque séance prévue possède un **état final unique** (`Fait comme prévu`, `Fait +`, `Adapté`, `Repos choisi` ou `Annulé`). Un déplacement (`Décalé`) est enregistré comme un **événement intermédiaire horodaté** (`rescheduled_at`), puis la séance reçoit son état final avant la clôture de la semaine. Une séance spontanée constitue une séance ajoutée hors contrat initial et non un état d'une séance prévue.
Le jour J, la carte de séance est déjà prête avec ses valeurs habituelles (ex. `Course EF • 45 min • 7 km`) :

- **`[ Fait comme prévu ]`** (État final : `completed_as_planned`) : **validation en 1 clic** de la séance telle que planifiée (par ex. `45 min` et `7 km`), sans modale bloquante (un petit bandeau discret optionnel propose le _Feeling Scale_ ou une photo).
- **`[ Fait + (J'ai fait plus !) ]`** (État final : `completed_plus`) : si l'utilisateur a fait `8 km` ou `1 traction de plus`, il ajuste le chiffre. Myrte le félicite et lui propose : _« Veux-tu mettre à jour ta routine habituelle à 8 km pour les prochaines semaines ? »_.
- **`[ Adapté ]`** (État final : `completed_adapted`) : **3 taps maximum** dans un tiroir fluide sans doublon (fusion des conditions du jour et du motif en **une seule rangée de puces** : _Fatigue / Manque de temps ou Retard / Météo / Légère gêne / Imprévu_ + choix de ce qui a été adapté : _Passé en EF au lieu de Fractionné / Durée réduite / Autre sport de remplacement_ + validation).
- **`[ Décalé ]`** (Événement intermédiaire : `rescheduled_at`) : déplace la carte à un autre jour de la semaine, où elle connaîtra ensuite son état final (`Fait comme prévu`, `Fait +`, `Adapté`, `Repos choisi` ou `Annulé`).
- **`[ Repos choisi / Annulé ]`** (État final : `rest_decision` si fatigue importante ou gêne physique passagère nécessitant de lever le pied, ou `cancelled` si imprévu/abandon) : prendre du repos en cas de fatigue ou de gêne passagère est affiché comme une décision raisonnable, sans culpabilisation ni collecte de motif médical.
- **`[ Coup de mou / Besoin d'un boost ]`** : envoie une alerte immédiate à ses `Amis proches (★)`.
- **Mode Rattrapage du dimanche soir :** permet de cocher rapidement les séances de la semaine qu'on aurait oublié de valider sur le moment.

---

## 5. Écosystème social : `Amis`, `Amis proches (★)`, posts, cartes visuelles et défis

### 5.1. Règle de réciprocité `Ami` et `Ami proche (★)`

Le graphe social est **personnel et repose sur l'accord mutuel réciproque** (je ne vois jamais les contacts de mes amis si nous ne sommes pas nous-mêmes amis, et chaque personne choisit individuellement la visibilité de ce qu'elle partage), avec deux niveaux :

1. **`Ami` (accord mutuel des deux personnes) :**
   - On voit les cartes de séances validées, les posts libres, les bilans de semaine/mois, les photos et les objectifs partagés.
   - On peut réagir (`Ça me motive !`, `Solide la régularité !`, `Bien joué d'avoir adapté !`, `Cap franchi !`) et **commenter** pour s'encourager.
2. **`Ami proche ★` (accord mutuel des deux personnes) :**
   - En plus des fonctions d'ami, les `Amis proches ★` forment le **cercle de soutien rapproché** :
     - Ils reçoivent les notifications du bouton **`Coup de mou / Besoin d'un boost`** et peuvent répondre en 1 clic par un boost bienveillant (_« Même 20 min en EF, ça compte ! »_, _« Lance juste les 5 premières minutes ! »_, _« Je suis avec toi. Tu peux aussi adapter la séance si tu en as besoin. »_) ou un message d'encouragement.
     - Leur activité du jour apparaît directement en haut de l'écran d'accueil (_« Prisca a validé sa séance aujourd'hui »_).
   - **Règle de désactivation symétrique :** si l'une des deux personnes retire l'étoile `★ Ami proche`, **les deux repassent automatiquement simples `Amis`**.

### 5.2. Cartes visuelles partageables (Séance, Semaine, Mois) et photos

Grâce à une **compression automatique côté navigateur client** (format `WebP` ~80 à 100 Ko/image avant envoi vers le bucket privé `Supabase Storage`, soit un ordre de grandeur théorique d'environ 10 000 fichiers de 100 Ko dans le quota gratuit de 1 Go, hors autres données et surcoûts de stockage), chaque utilisateur peut :

1. **Ajouter une photo** sur sa sortie ou sur un post libre (paysage, montre, photo de groupe au Blablarun...).
2. **Générer automatiquement une Carte Visuelle (format Story / Post) :**
   - **Carte de Séance :** Photo (ou fond graphique Myrte) + Sport & Étiquette + Durée / Km / D+ / D- + Badge (_Séance validée_, _Séance adaptée malgré la fatigue_, ou _Nouveau cap atteint_).
   - **Carte Bilan de la Semaine (le dimanche) :** _« Semaine bouclée : 3/3 séances • 24 km • 450 m D+ • 1 séance adaptée »_.
   - **Carte Bilan du Mois :** Le récapitulatif mensuel complet avec les progrès réalisés.
   - Ces cartes s'affichent dans le fil des amis (avec réactions motivantes et commentaires) et peuvent être **téléchargées en image en 1 clic** pour les partager sur Instagram/WhatsApp si l'utilisateur le souhaite.

### 5.3. Les 6 formats de défis équilibrés et les sorties collectives locales par ville/rayon

Appuyés par l'étude de **Shameli et al. (2017)** (`10.1145/3041021.3054172`, 2 500 défis analysés), la méta-analyse de **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`, _Effet Köhler_), l'essai randomisé d'**Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`, objectifs personnalisés) et **Boss et al. (2023)** (`10.1002/pchj.662`, compensation d'effort en binôme), Myrte normalise les défis sur le **contrat personnel de chaque participant** avec une **règle de score plafonnée destinée à ne pas encourager la course au volume** :

> **Choix méthodologique retenu pour le mémoire :** _« Myrte ne cherche pas à prétendre que deux sports sont physiologiquement identiques ; il vise à réduire l'effet des différences de volume initial en rapportant chaque score au contrat hebdomadaire personnel de chaque participant. »_

1. **Défi « Effort Relatif Pondéré » (Volume en km, en temps ou en D+ proportionnel à la base de chacun, avec plafond de score à 110 % en coopératif et 115 % en duel relatif) :**
   - **Principe :** Si Axel court habituellement **25 km/semaine** et Prisca **50 km/semaine** ($2\times$ plus), le score individuel est calculé en pourcentage de son contrat personnel ($R_i = X_i / T_i$) : **2 km de Prisca = 1 km d'Axel = 4 % de leur contrat d'effort**.
   - **Garde-fou de design (Plafond de jeu par mode) :**
     - En **Mode Cagnotte / Relais coopératif**, chacun apporte jusqu'à 100 % de sa part, plus un **Bonus Coup de Pouce plafonné à +10 % max (soit 110 %)** si un coéquipier a eu un imprévu.
     - En **Mode Duel d'Effort Relatif (1v1 ou Équipe vs Équipe)**, le score comptabilisé dans le défi est plafonné à **115 % (« Zone Verte »)**. _Note méthodologique : ce plafond est une règle de score ludique pour ne pas récompenser une surenchère de volume, et non une garantie médicale contre le surentraînement._
   - Fonctionne sur **la distance (km)** (même sport) ou sur **la durée prévue (minutes)** (sports différents, ex. Vélo vs Course).
2. **Défi « Contrat de Semaine / Relais de Constance » (Jetons de séances) :**
   - Chacun dispose d'autant de jetons que de séances dans sa routine (ex. 2 jetons pour un débutant, 5 jetons pour un confirmé). Le score du binôme est la moyenne des % de jetons validés (séances faites ou adaptées).
3. **Défi « Bingo d'Équilibre Configurable » (5 cases multi-sports, incluant le Renforcement musculaire) :**
   - Une grille hebdomadaire de **5 cases personnalisables** valable quel que soit le sport ou le niveau, pensée notamment pour **se motiver entre amis à ne pas omettre la séance de renforcement musculaire** sans jamais imposer du fractionné à un débutant :
     - **`[1. Séance principale / Endurance (EF)]`**
     - **`[2. Séance de Renforcement musculaire / Gainage]`**
     - **`[3. Séance Plaisir / Variété (ou Rythme / Côtes au choix)]`**
     - **`[4. Sortie Sociale (ex. Blablarun) ou Extérieur]`**
     - **`[5. Séance Souple / Récupération + Encourager un ami]`**
   - **Règle d'attribution du Bingo (pour permettre un 5/5 même avec 2 séances par semaine) :** Les cinq cases du Bingo correspondent à cinq dimensions et non à cinq séances distinctes. Une même séance peut valider au maximum deux cases si elle satisfait explicitement les deux critères correspondants (par exemple, une sortie d'endurance fondamentale en groupe ou en extérieur peut valider à la fois la case 1 et la case 4 ; une séance combinant renforcement et mobilité souple peut valider les cases 2 et 3). La case 5 (« récupération + encouragement d'un ami ») peut être validée par une séance souple ou indépendamment d'une séance dès lors que l'utilisateur a pris un jour de récupération active/choisie et envoyé un encouragement à un ami. Ainsi, le Bingo n'avantage pas mécaniquement l'utilisateur qui programme davantage de séances.
4. **Défi « Caps Croisés » (Chacun son défi, même échéance) :**
   - Chacun choisit son défi personnel sur la même période (ex. _Axel : passer 3 tractions_ / _Ami : courir 10 km_) avec des jalons intermédiaires, et on suit la barre de progression en % de chacun côte à côte.
5. **Mode « Équipe contre Équipe équilibré » (ex. 2v2, 3v3 ou 4v4 entre amis et amis d'amis) :**
   - Lorsqu'un groupe lance un défi d'équipes, Myrte propose un **dispatching équilibré** des équipes (en tenant compte des affinités d'amitié pour jouer avec ou contre ses proches, tout en équilibrant les profils) et calcule le score de chaque équipe à partir de la moyenne des % du contrat personnel de ses membres (plafonné à 115 %).
6. **Défi Communautaire Coopératif Global (« Pierre à l'édifice » ouvert à tous, avec visibilité des amis et jauge agrégée) :**
   - Un défi collectif global ouvert à l'ensemble des utilisateurs de Myrte où **chacun apporte sa pierre à l'édifice** dans une jauge commune (ex. _« Objectif commun du mois : valider ensemble 200 séances ou 100 % de la jauge collective ! »_, contribution individuelle plafonnée à 110 %). Conformément à la règle de confidentialité mutuelle (§5.1), chaque utilisateur voit **le détail nominatif uniquement pour ses Amis mutuels** et une **jauge globale agrégée anonyme** pour le reste de la communauté, sans classement individuel punitif.
7. **Sorties collectives locales & Clubs par sélection manuelle de ville et rayon en km (ex. _Blablarun Lunéville mercredi 18h30_, sans GPS) :**
   - Conformément aux travaux de **Stevens et al. (2019)** sur l'effet d'entraînement des rendez-vous collectifs hebdomadaires, un utilisateur ou un groupe/club peut proposer une sortie collective (ex. _« Lunéville • Mercredi 18h30 • Blablarun EF 45 min »_).
   - Pour respecter le principe `Privacy by Design` (zéro puce GPS activée sur le téléphone), la recherche se fait en **sélectionnant manuellement une ou plusieurs villes dans une liste ainsi qu'un périmètre en kilomètres autour** (ex. _« Nancy + 10 km autour »_ ou _« Lunéville + 15 km autour »_, calculé par simple distance entre communes en base de données). En cliquant sur **`[ Je participe ]`**, la sortie s'ajoute directement dans la Semaine-Type de l'utilisateur.

---

## 6. Parcours Bêta (`J0 -> J14 -> J28 -> J42+`) et questionnaire de suivi dans le temps intégré dans l'application

Pour comparer de façon structurée l'évolution individuelle de chaque participant entre son arrivée (`J0`, 4 à 5 min), le point à 2 semaines (`J14–J18`, 4 à 5 min), le bilan à 4 semaines (`J28–J32`, 5 à 8 min) et les points suivants tous les 14 jours (`J42, J56...`), **les questionnaires reposent sur la grille de référence unique figurant en Annexes C et D du Livrable 2** :

- **Intégré nativement dans l'application (sans Google Forms ni lien externe) :** Le formulaire s'affiche directement sous forme d'écran natif dans Myrte et rattache automatiquement les réponses `J0`, `J14`, `J28` et `J42+` au même identifiant d'étude (`P01`) en base de données Supabase, sans jamais verrouiller l'accès permanent à l'onglet `Bilan`.
- **Formulaire dynamique personnalisé selon ce que l'utilisateur a déclaré à `J0` :** Le formulaire injecte automatiquement dans les questions les **intitulés exacts des objectifs, du repère concret sur 10 et/ou du suivi poids/mensurations** que la personne a choisis lors de son inscription, et journalise la cible active affichée lors de chaque passation.

### 6.1. Le socle commun de questions posées à `J0`, `J14`, `J28` et tous les 14 jours (référence : Annexes C et D du Livrable 2)

1. **Volet A — Habitudes d'organisation, adaptation & ressenti (7 questions notées de 1 à 5, identiques à `J0`, `J14` et `J28+`) :**
   - _A1 (Planification)._ J'ai l'habitude de planifier précisément mes jours et créneaux de sport à l'avance (`1 Pas du tout d'accord` à `5 Tout à fait d'accord`).
   - _A2 (Anticipation / Plan B)._ J'anticipe à l'avance une solution de secours quand j'ai un imprévu (travail, fatigue, météo) (`1 à 5`).
   - _A3 (Flexibilité)._ Quand ma séance prévue saute, j'arrive facilement à la décaler ou à faire une séance plus courte plutôt que d'abandonner ma semaine (`1 à 5`).
   - _A4 (Culpabilité — score inversé)._ Quand je rate une séance ou que je lève le pied, je culpabilise et j'ai l'impression d'avoir gâché ma semaine (`1 à 5`).
   - _A5 (Plaisir et sens)._ Je fais du sport parce que ça me fait du bien et que j'en ai envie, pas par contrainte (`1 à 5`).
   - _A6 (Confiance)._ Je me sens capable de tenir mon rythme sportif sur la durée, même les semaines chargées (`1 à 5`).
   - _A7 (Lien social)._ Je me sens entouré(e) et soutenu(e) par mes proches ou amis dans ma pratique sportive (`1 à 5`).
2. **Volet B — Suivi factuel et dynamique de la Semaine-Type et des objectifs choisis (présent à `J0`, `J14` et `J28+`, fenêtre de rappel constante de 2 semaines) :**
   - _B1 (Rythme hebdomadaire lié à la Semaine-Type — fenêtre de 2 semaines)._ Nombre de séances par semaine prévu dans la Semaine-Type (sans plafond et dépassable) et note de tenue de ce rythme sur les 2 dernières semaines (`1 à 10`, l'application journalisant la cible active affichée lors de la passation).
   - _B2 (Cap sportif dynamique — au choix)._ L'application affiche le cap sportif choisi par l'utilisateur (ex. _Courir 10 km_, _Passer 3 tractions_, _400 m D+_) : saisie de la valeur actuelle + note d'avancement de **`1 à 10`**.
   - _B3 (Bien-être sur 10 et/ou suivi poids/mensurations — au choix)._ (a) Auto-évaluation personnalisée propre à Myrte (inspirée hors cadre clinique de Stratford et al., 1995) ré-affichant la phrase exacte choisie à `J0` (ex. _Monter 3 étages d'escaliers sans être essoufflé / Jouer au foot avec mon enfant sans fatiguer / Énergie en fin de journée_) notée de **`1 à 10`** sur les 2 dernières semaines ; et/ou (b) Mise à jour facultative et privée du poids (`kg`) et des mensurations (`cm : tour de taille, hanches, bras, cuisses`).
3. **Volet C — Évaluation de l'application Myrte, du plan de secours, des repères et du volet social (activé à `J14` et `J28+`) :**
   - _C1 (Charge de saisie)._ Temps et effort nécessaires pour valider ses séances (`1 Très léger` à `5 Trop lourd`).
   - _C2a (Utilité des statuts d'adaptation et du plan de secours)._ Utilité des statuts (`Adapté / Décalé / Repos choisi`) et du créneau de secours pré-configuré (`1 Pas du tout` à `5 Tout à fait`, ou _Non utilisé_).
   - _C2b (Utilité des fiches repères et capsules « Le saviez-vous ? »)._ Clarté et utilité des fiches repères par sport et des capsules pédagogiques (`1 Pas du tout` à `5 Tout à fait`, ou _Non consulté_).
   - _C3 (Effet du volet social utilisé)._ Pour chaque mécanisme social utilisé (Cercle d'amis, bouton _Coup de mou_, sorties locales par ville/rayon, défis d'équipes équilibrées, Défi Communautaire Coopératif), cela a-t-il donné envie de bouger (`1 à 5`, ou _Non utilisé_ par mécanisme) ?
   - _C4 (Absence de pression)._ Pression sociale négative ou sentiment d'injustice ressenti sur l'application (`1 Pas du tout` à `5 Beaucoup`).
   - _C5 (Question ouverte courte)._ Après deux semaines, qu'est-ce qui aide le plus ou qu'est-ce qui bloque dans l'application ?
4. **Volet D — Bilan spécifique à `J28` (Annexe D.2 du Livrable 2, 5 à 8 minutes au total avec les Volets A, B, C) :**
   - _D1 (Note globale)._ Note de `0 à 10` sur l'aide apportée par Myrte pour être plus régulier, mieux organisé ou plus serein.
   - _D2 (Situation face à un imprévu — H1)._ Choix explicite parmi 4 situations : `Aucun imprévu rencontré` / `Oui, séance maintenue telle que prévue malgré l'imprévu` / `Oui, séance adaptée, décalée ou plan de secours activé` / `Oui, séance annulée sans modification` + court récit de l'imprévu (météo, retard, fatigue, légère gêne…) et de sa gestion.
   - _D3 (Ajustement de la routine — H1)._ L'espace personnel de bilan, les repères et capsules « Le saviez-vous ? » ont-ils amené à modifier un créneau, un plan de secours ou un type de séance dans la semaine-type (`Non / Oui, préciser lequel`) ?
   - _D4 (Retour différencié par mécanisme social — H2)._ Pour chacun des 5 mécanismes ((1) Cercle et encouragements, (2) Bouton _Coup de mou_, (3) Sorties collectives locales par ville/rayon, (4) Défis en binôme ou Équipe vs Équipe, (5) Défi Communautaire Coopératif), l'utilisateur indique séparément : **`D4a` (effet sur la motivation : Favorable / Neutre / Défavorable / Non utilisé)**, **`D4b` (effet perçu sur le maintien des séances : Favorable / Neutre / Défavorable / Non utilisé)**, et signale si un mécanisme a généré une pression ressentie.
   - _D5 (Priorisation)._ Fonctionnalité préférée à garder et amélioration principale à apporter.

### 6.2. Modalités de réponse dans l'application (fenêtres souples `J14–J18` / `J28–J32`, suivi tous les 14 jours et micro-formulaire d'inactivité)

- **Consigne neutre affichée en haut de chaque formulaire :** _« Il n'y a ni bonne ni mauvaise réponse : ce n'est pas vous qui êtes évalué(e), mais l'application Myrte. Merci de répondre simplement selon votre situation réelle. »_
- **À `J0` (Inscription) :** Intégré au parcours d'arrivée (4 à 5 minutes). Si l'inscription a lieu en milieu de semaine, les premiers jours avant le premier lundi complet sont rattachés au prorata des séances prévues sur les jours restants.
- **Fenêtre `J14` (`J14 à J18`, 4 à 5 minutes) :** Disponible dès le 14e jour sur une fenêtre souple de 5 jours avec possibilité de reporter une fois au lendemain (_« Me le rappeler demain »_).
- **Fenêtre `J28` (`J28 à J32`, 5 à 8 minutes) :** Les traces principales du pilote de 4 semaines sont arrêtées à `J28` (même si le questionnaire `T1` est validé jusqu'à `J32`). L'onglet `Bilan` et les cartes récapitulatives restent en accès libre et permanent sans jamais être verrouillés par le questionnaire.
- **Au-delà de `J28` (`J42`, `J56`... jusqu'à la clôture de la collecte du mémoire en avril 2027) :** Le point court (Volets A, B et C) continue de se déclencher automatiquement **tous les 14 jours** pour observer le maintien post-étude.
- **Micro-formulaire prioritaire en cas de 14 jours consécutifs sans utilisation (30 secondes, Volet E / item `E1`) :** Si un utilisateur ne se connecte plus pendant 14 jours consécutifs, ce micro-formulaire prend la priorité sur le jalon bi-hebdomadaire avec 6 options distinctes sans donnée médicale : `Manque de temps / travail / imprévus`, `Fatigue ou baisse de motivation`, `Vacances ou déplacement`, `Gêne physique passagère ou besoin de repos`, `Je continue mon sport mais sans le noter dans l'application`, `L'application ne me convenait pas (phrase optionnelle)`.

---

## 7. Dictionnaire des KPI défini avant la Bêta et tableau de bord chercheur

Pour que l'analyse du mémoire soit cohérente, traçable et définie avant l'analyse, le dictionnaire des métriques et leurs règles de calcul sont arrêtés avant l'ouverture de la Bêta :

### 7.1. Ce que voit l'utilisateur dans son espace (Indicateurs factuels de suivi et d'évolution)

1. **Taux de Régularité Hebdomadaire & Mensuel ($A\_{\text{actif}}$) :**
   $$A_{\text{actif}} = \frac{N_{\text{fait}} + N_{\text{fait+}} + N_{\text{adapté}}}{N_{\text{contrat actif}}}$$
   - **Dénominateur ($N\_{\text{contrat actif}}$) :** Nombre de séances prévues dans le contrat hebdomadaire actif arrivées à échéance (hors séances mises en `Repos choisi pour fatigue importante ou gêne physique passagère` ou semaine placée en `Mode Pause / Allégée`). En parallèle, l'export recherche conserve également le taux sur contrat initial du lundi ($A_{\text{initial}} = (N_{\text{fait}} + N_{\text{fait+}} + N_{\text{adapté}}) / N_{\text{contrat initial lundi}}$) afin de documenter tout écart par rapport à ce qui avait été prévu au début de la semaine.
   - **Règle sur les séances déplacées (`Décalé`) :** `Décalé` est un événement horodaté intermédiaire (`rescheduled_at`) à l'intérieur de la semaine (Lundi 00h00 – Dimanche 23h59, fuseau `Europe/Paris`) ; la séance est comptabilisée selon son **état final au dimanche soir** (`Fait comme prévu`, `Fait +`, `Adapté`, `Repos choisi` ou `Annulé`).
   - **Règle sur les remplacements et séances spontanées :** Une activité ajoutée le dimanche qui **remplace explicitement** une séance prévue non faite valide cette séance en `Adapté` (et compte dans le numérateur de $A_{\text{actif}}$). Une activité ajoutée en **Séance Bonus Spontanée** (au-delà du contrat prévu, ex. 5e séance sur 4 prévues) s'ajoute au volume total d'heures/km mais ne gonfle pas artificiellement $A_{\text{actif}}$ au-delà de 100 % (ni au-delà du plafond de score de 110 % en mode coopératif ou 115 % en duel relatif).
2. **Volume réalisé lors de séances adaptées ($M\_{\text{adapt}}$) :**
   - Durée, distance et dénivelé effectivement réalisés dans les séances dont l'état final est `Adapté` (ex. _« 3 séances prévues ont été réalisées sous une forme adaptée ce mois-ci, représentant **2h10 et 18 km réalisés lors de séances adaptées** »_).
   - **Règle méthodologique sur le contrefactuel :** L'expression _« activité maintenue grâce à l'adaptation »_ n'est utilisée que pour les séances où l'utilisateur a explicitement coché la case facultative du tiroir d'adaptation : _« Sans cette adaptation, j'aurais probablement annulé ma séance »_ ; sinon, l'interface affiche uniquement _« activité réalisée lors de séances adaptées »_.
3. **Progression sur ses Objectifs (`J0 -> J14 -> J28 -> J42+`) :**
   - Choix libre d'au moins un objectif parmi **Régularité liée à la Semaine-Type** + **Cap sportif (ex. `2/3 tractions` ou `8/10 km`)** + **Bien-être sur 10 et/ou suivi poids/mensurations facultatif** (avec suivi en permanence de l'item `B1` sur la tenue de la Semaine-Type sur les 2 dernières semaines).
4. **Compteur d'Interactions Sociales & Encouragements :**
   - Nombre d'encouragements envoyés et nombre de réactions reçues indiquant qu'une publication a motivé un ami (`Ça me motive`).

### 7.2. Ce que voit l'Admin dans le Dashboard Chercheur (`apps/admin`)

1. **Double suivi du Contrat de la Semaine (Contrat initial du lundi vs Contrat actif/révisé en cours de semaine) :**
   - Pour éviter qu'une baisse tardive du contrat en cours de semaine ne fasse artificiellement disparaître l'écart initial, la base enregistre à la fois le `initial_weekly_contract` (figé le lundi à 00h00 ; ou au prorata des séances prévues sur les jours restants avant le premier lundi complet en cas d'inscription en milieu de semaine) et le `revised_weekly_contract`, et restitue séparément $A_{\text{initial}}$ et $A_{\text{actif}}$ dans l'export recherche.
2. **Les 5 KPI Analytiques du Mémoire (avec règles de décision H1/H2 et dénominateurs d'exposition explicites) :**
   - **KPI 1 (Adhérence au plan $A\_{\text{initial}}$ et $A\_{\text{actif}}$) :** % de séances prévues terminées (`Fait comme prévu`, `Fait +` ou `Adapté`), calculé à la fois sur le contrat initial du lundi ($A_{\text{initial}}$) et sur le contrat actif ($A_{\text{actif}}$), et ventilé descriptivement selon le contexte (`En groupe ex. Blablarun` vs `À deux` vs `En solo`).
   - **KPI 2 (Taux d'adaptation $D\_{\text{adapt}}$, Volume adapté $M\_{\text{adapt}}$, Taux de replanification réussie $R$ et Règle de décision exclusive H1) :** part des séances réalisées sous forme adaptée ($D_{\text{adapt}} = N_{\text{séances adaptées}} / N_{\text{contrat actif}}$), volume réalisé lors de ces séances ($M_{\text{adapt}}$), part des séances décalées ou avec plan de secours qui ont finalement été réalisées avant le dimanche 23h59 ($R = N_{\text{décalé puis fait ou adapté}} / N_{\text{décalé}}$), et comparaison des mêmes obstacles (météo, retard, fatigue, légère gêne) entre séances maintenues, adaptées et annulées. Chaque participant est classé à `J28` dans l'une des **4 catégories mutuellement exclusives** (Annexe E.2 du Livrable 2) : _(1) Cas favorable_ (au moins un imprévu rencontré + au moins un ajustement tracé en base + retour positif `C2a >= 4` ou `D2/D3` positif + charge `C1 <= 3`) ; _(2) Cas défavorable_ (imprévus sans ajustement tracé et `C2a <= 2` ou `D1 < 5`, ou abandon lié à une charge `C1 >= 4`) ; _(3) Cas mixte_ (dossier évaluable combinant un critère favorable et un critère défavorable, divergence traces/déclaratif, ou `T1` manquant malgré `J14` rempli et traces d'adaptation présentes) ; _(4) Cas non évaluable pour H1_ (arrêt avant `J14` sans questionnaire de suivi, ou 4 semaines terminées sans aucun imprévu rencontré ni en traces ni en `D2`). H1 est soutenue si $\ge 5$ cas sont évaluables (catégories 1 à 3) et qu'une majorité est favorable.
   - **KPI 3 (Dénominateurs d'exposition H2 par mécanisme & Liaison aux séances) :** Pour chaque mécanisme social (Cercle, SOS `Coup de mou`, sorties locales ville/rayon, défis d'équipes, défi coopératif global), décompte : **(a) des participants exposés** (ayant au moins 1 Ami mutuel actif pour le Cercle/SOS/défis d'amis, ou ayant consulté l'onglet sorties locales / défi coopératif), **(b) des utilisateurs effectifs** (au moins une action tracée), et **(c) de l'effet observé** en séparant motivation déclarée (`C3`, `D4a`), maintien perçu (`D4b`), pression ressentie (`C4` global + signalement par mécanisme en `D4`) et traces de séances. La liaison horodatée directe à 24h avec l'état final unique d'une séance (`Fait comme prévu`, `Fait +`, `Adapté`, `Repos choisi`, `Annulé`, ou **`Aucune séance prévue dans la fenêtre de 24h`**) s'applique aux signaux SOS `Coup de mou` et aux sorties collectives locales inscrites au planning, tandis que le Cercle et les défis sont mis en regard du taux de régularité hebdomadaire ($A_{\text{actif}}$) de façon descriptive.
   - **KPI 4 (Entonnoir & Maintien d'usage Bêta) :** Suivi complet (`Inscrits J0` -> `Actifs S1..S4` -> `Point J14–J18` -> `Bilan J28–J32` avec traces principales arrêtées à `J28`, puis suivi continu tous les 14 jours `J42, J56...` jusqu'à avril 2027 et micro-formulaire prioritaire d'inactivité `Volet E` après 14 jours sans connexion).
   - **KPI 5 (Évolution dans le temps `J0 -> J14 -> J28 -> J42+` & Perception UX) :** Évolution individuelle sur les Volets A (1 à 5) et B (1 à 10 + poids/mensurations) et scores des Volets C et D (`C1, C2a, C2b, C3, C4, D1..D5`).

---

## 8. Cas particuliers et règles de protection d'usage

Pour éviter tout point de blocage pendant les 4 semaines de test (et au-delà), les 5 cas suivants sont prévus dès la conception :

### 8.1. Mode « Semaine en Pause / Semaine Allégée » (Vacances, déplacement pro, coup de fatigue prolongé)

- **Problème :** Si un utilisateur part en déplacement, est en congés ou ne peut pas pratiquer pendant une semaine entière, une application classique fait chuter son taux de régularité et pénalise son binôme de défi.
- **Solution dans Myrte :** Un bouton **`[ Adapter ma semaine (Pause / Semaine allégée) ]`** permet de réduire temporairement le contrat actif de la semaine (ex. passer de 4 à 1 séance, ou mettre la semaine en pause) sans que cela soit compté comme des séances annulées dans $A_{\text{actif}}$, tout en conservant trace du contrat initial du lundi ($A_{\text{initial}}$) pour l'analyse recherche.

### 8.2. Les 3 scénarios du dimanche (Rattrapage de validation vs Remplacement d'une séance prévue vs Séance Bonus Spontanée)

Myrte distingue trois cas le dimanche :

1. **Scénario 1 — Rattraper un oubli de validation (`Rattrapage du dimanche soir`) :** L'utilisateur avait bien fait son footing du jeudi mais avait oublié de le cocher -> il le valide a posteriori en 1 clic sur sa carte du jeudi.
2. **Scénario 2 — Remplacer sa 4e séance prévue par une Marche de 45 min le dimanche (3/4 faites, 1 séance prévue restante) :** Dès qu'il clique sur `Ajouter une séance -> Marche 45 min`, Myrte lui propose : **`[ Utiliser cette Marche de 45 min pour valider / adapter ma 4e séance prévue ]`** -> sa 4e séance passe en `Adapté (Remplacée par Marche 45 min)` et il boucle son contrat actif à **4/4 (100 %)**.
3. **Scénario 3 — Ajouter une 5e séance Bonus Spontanée le dimanche (4/4 déjà faites) :** Il a déjà validé ses 4 séances prévues de la semaine et va marcher 45 min le dimanche -> Myrte l'enregistre comme **5e séance (Séance Bonus Spontanée hors contrat initial)** : sa semaine affiche **4/4 séances prévues (100 % de régularité) + 1 séance bonus (+45 min ajoutées à son volume du mois)**.

### 8.3. Lien d'invitation avec demande de relation pré-remplie (éviter un Cercle vide à l'arrivée)

- **Problème :** Un nouvel utilisateur qui crée son compte et arrive sur un onglet Cercle vide risque d'oublier d'ajouter ses proches.
- **Solution dans Myrte :** Chaque utilisateur dispose d'un **lien d'invitation personnel** (ex. `myrte.app/invite/AXEL-xxx` avec option _« Inviter comme Ami »_ ou _« Inviter comme Binôme / Ami proche ★ »_). Le lien d'invitation pré-remplit une demande de relation à l'arrivée de l'invité. Aucun lien `Ami` n'est activé sans action positive (acceptation) de l'invité, et le statut `Ami proche ★` nécessite en plus l'accord explicite des deux personnes.

### 8.4. Confidentialité granulaire par objectif et par séance

- Certains objectifs (comme _« Perdre 3 kg »_) peuvent être personnels pour certains utilisateurs, tandis que d'autres souhaitent partager leurs paliers (_« -3 kg atteints ! »_).
- Sur chaque objectif, chaque séance et chaque post libre, un sélecteur de visibilité en 1 clic permet de choisir : **`Privé (Moi seul)`**, **`Amis proches uniquement`**, ou **`Tous mes Amis`**.

### 8.5. Politique de notifications sobres et non culpabilisantes

Conformément au Livrable 1 (où 9 répondants sur 19 rejetaient les notifications intrusives) et à **Kidman et al. (2024)** :

- **Aucune notification quotidienne culpabilisante** du type _« Tu n'as pas encore fait de sport aujourd'hui ! »_.
- **Uniquement 3 notifications utiles et choisies :**
  1. **Alertes sociales des proches :** signal _« Coup de mou »_ d'un Ami proche `★`, réception d'un boost, commentaire ou réaction sur une sortie.
  2. **Rappel doux du dimanche soir** (uniquement s'il reste des séances de la semaine non renseignées) : _« Valide ta semaine pour générer ta carte bilan ! »_.
  3. **Jalons Bêta et suivi tous les 14 jours (`J14–J18`, `J28–J32`, puis `J42, J56...` ou micro-formulaire de pause `Volet E` après 14 jours consécutifs sans connexion)**.

---

## 9. Identité utilisateur, parcours d'inscription (onboarding) et architecture des écrans

### 9.1. Identité : Prénom + Nom dans l'application, et pseudonymisation automatique (`P01`) pour le mémoire

- **Dans l'application (entre utilisateurs) :** On utilise le **Prénom + Nom (ou initiale du nom, ex. `Axel Momper` ou `Prisca M.`) + Photo de profil/Avatar**, afin que les personnes qui se connaissent ou pratiquent dans le même groupe (ex. _U&Run_) puissent s'identifier facilement sans devoir deviner qui correspond à un pseudonyme opaque.
- **Dans l'export recherche du mémoire (RGPD) :** Chaque compte ayant consenti à l'étude (`study_opt_in = true`) possède en base un identifiant d'étude interne (`P01`, `P02`, `P03`...). Lorsque les données sont exportées depuis le Dashboard Admin pour l'analyse du mémoire Epitech, seuls les comptes `study_opt_in = true` (hors compte du créateur) sont inclus et les noms/prénoms sont automatiquement remplacés par `P01`, `P02`.

### 9.2. Parcours d'inscription et questionnaire `T0` intégré (durée cible : 4 à 5 minutes si étude acceptée, ou 2 minutes hors étude)

L'inscription dissocie la création du compte applicatif (base : exécution du service demandé, `art. 6.1.b`) et le consentement explicite au volet recherche (`art. 6.1.a` et `9.2.a`). **Les questionnaires de recherche (`T0/J0`, `J14`, `J28`, `J42+`, `Volet E`) et la collecte à des fins d'étude sont strictement réservés aux comptes ayant validé les deux cases de consentement (`study_opt_in = true`)** :

- **Étape 1 : Création du compte & Consentement éclairé facultatif au volet Étude (RGPD)**
  - Saisie : `Prénom`, `Nom`, `Email`, `Mot de passe` (et photo de profil optionnelle).
  - Lecture de la notice d'information complète (Annexe B : destinataires Axel Momper + sous-traitants Supabase en région UE et Netlify sous Clauses Contractuelles Types UE, durées de conservation dissociées, droits RGPD et réclamation CNIL) et présentation des **deux cases distinctes non pré-cochées dédiées exclusivement à la participation volontaire à l'étude**.
  - **Comportement en cas de refus (`study_opt_in = false`) :** un ami invité qui ne coche pas ces deux cases crée normalement son compte (`study_opt_in = false`), **saute automatiquement l'Étape 2 (`Q1–Q4` et `Volet A`) ainsi que toutes les relances de questionnaires (`J14`, `J28`, `J42+`, `Volet E`)**, passe directement au choix de ses objectifs personnels et de sa Semaine-Type, et ses données sont exclues de toute collecte et de tout export recherche (de même en cas de retrait ultérieur en 1 clic, qui purge également ses données des jeux d'analyse déjà extraits avant publication).
- **Étape 2 (uniquement si `study_opt_in = true`) : Questionnaire initial `T0` intégré — Profil (`Q1–Q4`) et Volet A (`A1–A7`)**
  - Tranche d'âge (`18+`), genre, situation actuelle vis-à-vis du sport, rythme moyen sur les 4 dernières semaines et obstacles habituels (_Fatigue, Travail, Manque de temps, Coup de mou, Météo ou gêne physique passagère_).
  - Réponse aux **7 affirmations du socle commun `A1 à A7`** notées de `1 à 5` (planification, anticipation d'un plan B, flexibilité, culpabilité, plaisir et sens, confiance, lien social).
- **Étape 3 : Choix d'au moins un Objectif (pour tous) & Volet B du `T0` (enregistré pour l'étude uniquement si `study_opt_in = true`)**
  - L'utilisateur choisit librement **au moins un objectif** parmi les trois catégories (Catégorie A : Régularité liée à la Semaine-Type ; Catégorie B : Cap sportif ; Catégorie C : Bien-être sur 10 et/ou suivi personnel facultatif du poids et des mensurations, encadré hors étude par un consentement explicite spécifique révocable à tout moment par suppression des mesures dans le profil), avec choix de l'échéance (_À mon rythme / Période souple / Date précise_).
  - **`B1` (Rythme hebdomadaire lié à la Semaine-Type — fenêtre de 2 semaines)** : nombre de séances par semaine prévu dans la Semaine-Type et note de tenue de ce rythme sur les 2 dernières semaines de `1 à 10` (cible active journalisée à chaque passation).
  - **`B2` (Cap sportif — si choisi)** : ex. _Courir 10 km_, _Passer 3 tractions_, valeur actuelle et note de `1 à 10`.
  - **`B3` (Bien-être sur 10 et/ou poids et mensurations — si choisis)** : auto-évaluation personnalisée propre à Myrte notée de `1 à 10` sur les 2 dernières semaines (ex. _Monter 3 étages d'escaliers sans être essoufflé_) et/ou saisie facultative et privée du poids (`kg`) et des mensurations (`cm`).
- **Étape 4 : Paramétrage de la Semaine-Type et du Cercle (immédiat ou complétable ultérieurement)**
  - Sélection des sports principaux (_Course, Trail, Vélo, Piscine, Marche, Renfo, Autre_) et des créneaux habituels ou flottants (pouvant être complétés ou ajustés après le premier accès pour ne pas allonger l'inscription).
  - Si l'utilisateur est arrivé via le lien d'invitation d'un proche (ex. Axel), la demande de relation avec ce proche lui est présentée pré-remplie afin qu'il puisse l'accepter en un clic (aucun lien `Ami` n'est activé sans validation positive de l'invité).

---

### 9.3. Règle d'interface : aucun émoji Unicode (icônes vectorielles SVG uniquement)

- **Aucun émoji Unicode** ne doit apparaître dans l'interface de l'application (les émojis présentent un rendu variable selon les systèmes Android, iOS ou Windows).
- **Toutes les icônes sont des icônes SVG issues d'une bibliothèque unique et utilisées selon des règles visuelles communes** (bibliothèque `Lucide Icons` / `Phosphor Icons` en trait fin `stroke-width: 2px`, aux couleurs de la charte Myrte) :
  - Icônes SVG dédiées pour chacun des 7 sports (`Footprints` / Coureur, `Mountain` pour le Trail, `Bike` pour le Vélo, `Waves` pour la Piscine, `Dumbbell` pour le Renforcement, `Compass` pour la Marche, `Sparkles` pour Autre).
  - Icônes SVG pour les statuts de séance (`CheckCircle2` = Fait comme prévu, `TrendingUp` = Fait +, `RefreshCw` = Adapté, `CalendarClock` = Décalé, `Moon` = Repos choisi, `Zap` / `BellRing` = SOS Coup de mou).
  - Icônes SVG pour les réactions sociales (`Flame` = Ça me motive, `Award` = Solide la régularité, `HeartHandshake` = Bien joué d'avoir adapté) et `Star` pour Ami proche.

---

### 9.4. Les 5 écrans de l'application utilisateur (`apps/web`) et le site Admin séparé (`apps/admin`)

#### Séparation stricte App Utilisateur / Site Admin :

- **Application Utilisateur (`apps/web`, Mobile iOS/Android PWA & Ordinateur) :** L'ensemble des utilisateurs (y compris le créateur du projet pour sa pratique personnelle avec ses amis) utilisent exactement la même application web, aussi bien sur smartphone (iPhone, Android) que sur ordinateur (pour quelqu'un qui n'utiliserait pas de téléphone). Les réponses et données du compte personnel du créateur sont automatiquement exclues des moyennes et statistiques de l'étude.
- **Site Web Admin séparé (`apps/admin`, pensé pour PC avec compatibilité mobile) :** Déployé sur une URL distincte et sécurisée (ex. `admin-myrte.netlify.app`), connecté à la même base de données Supabase, servant à la fois à l'administration globale de la plateforme Myrte (suivi des sports et étiquettes personnalisées créés, gestion technique) et au suivi scientifique de l'étude (graphes d'amis pseudonymisés, entonnoir `J0 -> J14 -> J28 -> J42+`, statistiques descriptives moyennes/médianes par profil et export JSON des KPI).

#### Les 5 Onglets de l'Application Utilisateur (`apps/web`) :

1. **Onglet 1 : `Aujourd'hui / Ma Semaine` (Icône SVG `CalendarCheck`)**
   - **En haut :** Bandeau discret d'activité du jour de mes `Amis proches` (icône SVG `Star`) ou alerte si un ami proche a déclenché le bouton **`Coup de mou / Besoin d'un boost`** (icône SVG `Zap`) pour lui répondre en 1 clic.
   - **Au centre : Mes cartes de séances de la semaine** (pré-remplies par la routine) :
     - Sur la séance du jour : les boutons d'action en 1 geste (`Fait comme prévu`, `Fait +`, `Adapté`, `Décalé`, `Repos choisi`, `Coup de mou`).
     - **Droit à l'erreur :** sur toute séance déjà validée, un bouton discret (`Icône Crayon : Modifier ma saisie`) permet de corriger un clic fait par erreur (ex. changer `Fait comme prévu` en `Adapté` ou corriger les kilomètres).
     - En validant une séance : tiroir rapide pour ajuster km/durée/D+/D-, indiquer le ressenti (_Feeling Scale_ `-5 à +5`), ajouter une photo optionnelle, et générer la **Carte visuelle format Story/Post**.
   - **En bas de l'écran :** Bouton `Ajouter une séance spontanée` (icône `PlusCircle`) et bouton `Adapter ma semaine (Pause / Allégée)` (icône `SlidersHorizontal`), plus la carte de **Rattrapage rapide** le dimanche soir.

2. **Onglet 2 : `Mon Cercle & Défis` (Icône SVG `Users`)**
   - **Sous-onglet 1 : Le Fil des Proches & Publications Libres**
     - **Bouton `Publier dans mon Cercle` (en haut du fil) :** permet de publier un **Post libre** même en dehors d'une séance (partager une découverte de parcours, une photo, une question comme _« Qui vient au Blablarun mercredi soir ? »_, un nouveau matériel ou un conseil), avec visibilité au choix (`Tous mes Amis` ou `Amis proches uniquement`).
     - Cartes automatiques de sorties validées, cartes bilans de la semaine et paliers d'objectifs atteints par mes `Amis` et `Amis proches` (avec photos).
     - Boutons de réaction avec icônes SVG (`Flame : Ça me motive`, `ShieldCheck : Solide la régularité`, `ThumbsUp : Bien joué d'avoir adapté`) et espace **Commentaires** entre amis (avec modification/suppression).
   - **Sous-onglet 2 : Nos Défis Normalisés**
     - Vue en direct du défi en cours (Jauge **Effort Relatif Pondéré** `25 km vs 50 km` plafonnée à 110–115 %, grille **Bingo d'Équilibre** avec la case _Renforcement musculaire_, et **Caps Croisés**).
   - **Sous-onglet 3 : Rechercher & Gérer mes Amis (`Amis` & `Amis proches`)**
     - **Comment trouver et ajouter un ami (4 méthodes) :**
       1. **Barre de recherche par `Prénom` ou `Nom`** (ex. taper _« Prisca »_ affiche les profils correspondants avec leur photo de profil et le bouton `[ Ajouter en ami ]`, sans jamais afficher leur adresse e-mail privée).
       2. **Lien d'invitation direct** partageable en 1 clic sur WhatsApp / SMS / Instagram (qui pré-remplit une demande de relation soumise à l'acceptation de l'invité).
       3. **QR Code personnel** affichable sur son téléphone (qui facilite l'ajout d'un contact lors d'une rencontre en présentiel, par exemple après une sortie de groupe).
       4. **Suggestions « Amis en commun »** (ex. _« Vous avez 2 amis en commun avec Lucas »_).
     - Gestion de l'icône `Star (Ami proche)` (réciproque : nécessite l'accord explicite des deux personnes, et si l'une la retire, les deux redeviennent simples Amis).

3. **Onglet 3 : `Objectifs & Routine` (Icône SVG `Target`)**
   - **Mes Objectifs actifs (Créer, Lire, Modifier, Archiver/Supprimer) :** barres de progression sur les objectifs choisis par l'utilisateur (Régularité liée à la Semaine-Type, Cap sportif comme `2/3 tractions` ou `10 km`, Bien-être noté de 1 à 10 sur son repère concret et/ou suivi privé du poids en kg et des mensurations en cm).
   - **Ma Semaine-Type (Créer, Lire, Modifier, Supprimer) :** édition rapide des créneaux habituels ou souples et du créneau de secours pré-configuré (7 sports, étiquettes prédéfinies ou personnalisées, km/durée/D+/D- pré-remplis, mode `Solo / À deux / En groupe`).

4. **Onglet 4 : `Bilan & Statistiques` (Icône SVG `BarChart3`) — Le tableau de bord personnel**
   - **1. Les 4 Cartes KPI en haut :**
     - Taux de régularité ($A_{\text{actif}}$) du mois et évolution vs mois précédent.
     - Volume réalisé lors de séances adaptées ($M_{\text{adapt}}$) et taux d'adaptation ($D_{\text{adapt}}$) (ex. _« 3 séances adaptées = 2h10 et 18 km réalisés lors de séances adaptées »_, ou _« maintenus »_ lorsque le contrefactuel a été coché).
     - Volume total cumulé (Séances, Heures, Km, D+/D-) avec filtre par sport.
     - Compteur d'encouragements & d'interactions sociales.
   - **2. Graphique d'évolution semaine par semaine (`S1 -> S2 -> S3 -> S4...`) :**
     - Barres visuelles montrant la constance hebdomadaire (séances _Faites comme prévu_, _Faites +_, _Adaptées_ et _Bonus_) et la progression du volume.
   - **3. Courbe d'évolution de ses Objectifs (`J0 -> J14 -> J28`) :**
     - Visualisation de sa progression sur ses caps sportifs (ex. `0 -> 2 -> 3 tractions`, record de distance) et sur son repère concret de bien-être (ex. _Aisance dans les escaliers : passé de 4/10 à 8/10_).
   - **4. Synthèse des créneaux et contextes :**
     - Comparaison descriptive `En groupe` vs `À deux` vs `En solo` et repérage des créneaux qui sont le plus souvent annulés ou adaptés pour permettre à l'utilisateur d'ajuster sa semaine-type en 1 clic.
   - **5. Générateur de Carte Bilan (Semaine & Mois)** téléchargeable en image et partageable.

5. **Onglet 5 : `Profil` (Icône SVG `User`)**
   - Paramètres du profil (`Prénom`, `Nom`, Photo, Mot de passe), préférences de confidentialité par défaut (visibilité des publications et mode d'affichage des commentaires entre non-amis), export JSON RGPD et retrait de l'étude.

---

## 10. Règles complémentaires (cycle de vie des défis, mode hors-ligne et modération)

Cette section couvre les principaux cas particuliers identifiés avant la Bêta :

### 10.1. Cycle de vie d'un défi entre amis

- **Qui peut lancer un défi ?** Tout utilisateur peut inviter **1 à 5 amis** dans un défi (et le modifier ou l'arrêter).
- **Durée du défi :** Au choix lors de la création : **1 semaine (du Lundi 00h00 au Dimanche 23h59)** ou **4 semaines (1 mois)**.
- **Que se passe-t-il si on crée un défi en milieu de semaine (ex. un mercredi) ?** Le créateur choisit entre :
  - _« Démarrer dès aujourd'hui (en prenant en compte toutes les séances déjà faites depuis lundi) »_ (option par défaut pour démarrer sans attendre).
  - _« Démarrer lundi prochain »_.

### 10.2. Mode hors-ligne (Offline PWA) et réinitialisation de mot de passe

- **Fonctionnement sans réseau (forêt / trail / piscine) :** Grâce au cache local (`Dexie / IndexedDB`), un utilisateur peut ouvrir Myrte et valider sa séance même sans réseau 4G/5G ; la synchronisation avec Supabase se fait automatiquement dès que le téléphone retrouve du réseau.
- **Mot de passe oublié :** Lien standard _« Mot de passe oublié ? »_ sur l'écran de connexion envoyant un lien sécurisé Supabase Auth par e-mail.

### 10.3. Gestion des photos, posts, commentaires entre non-amis et tests RLS associés

- **Photos :** Compressées automatiquement dans le navigateur en format `WebP` (max `1080px`, ~80 à 100 Ko par photo) avant stockage dans le bucket privé `Supabase Storage`. L'utilisateur peut supprimer sa photo à tout moment en 1 clic.
- **Posts & Commentaires (dont gestion de la visibilité entre non-amis, ex. Prisca et un collègue sous un post d'Axel) :**
  - **Que se passe-t-il si Axel publie un post (ou une séance) visible par ses Amis, et que Prisca et un collègue d'Axel commentent alors qu'ils ne sont pas amis entre eux ?** L'utilisateur dispose d'un réglage clair dans ses **Préférences de confidentialité (`Onglet 5 : Profil`)**, complété par une option par commentaire :
    1. **Mode par défaut (« Salon convivial sous mes posts ») :** Toute personne autorisée par Axel à voir son post voit les commentaires et encouragements publiés sous ce post (avec uniquement le `Prénom + Initiale` de l'auteur du commentaire), **mais sans que le collègue puisse cliquer ou accéder au profil, aux séances ou aux objectifs de Prisca** s'ils ne sont pas amis entre eux.
    2. **Mode « Commentaires cloisonnés entre non-amis » (activable en 1 clic dans les Préférences du Profil) :** Si Axel active cette option, chaque lecteur ne voit sous les publications d'Axel que les commentaires d'Axel et ceux des personnes avec qui il est lui-même ami (le collègue ne voit pas le commentaire de Prisca).
    3. **Option « Commentaire privé pour l'auteur uniquement » (icône cadenas au moment d'écrire un commentaire) :** En écrivant un commentaire sous la séance ou le post d'un ami, on peut cocher en 1 clic _« Visible uniquement par [Axel] »_ pour glisser un mot personnel sans que les autres amis ou collègues de l'auteur puissent le lire.
  - L'auteur d'un post ou d'un commentaire peut le modifier ou le supprimer en 1 clic à tout moment, et l'auteur d'un post peut supprimer tout commentaire sous sa publication.
- **Blocage / Retrait d'un ami :** Retirer ou bloquer un utilisateur coupe immédiatement la visibilité mutuelle des séances, des posts, des commentaires et des défis en cours.
- **Scénarios de tests RLS obligatoires (`pgTAP`) pour les posts et commentaires V2 :** Avant l'ouverture terrain, les politiques RLS des tables `posts` et `comments` doivent être validées par des tests automatisés couvrant explicitement `SELECT`, `INSERT`, `UPDATE` et `DELETE` sur les cas suivants : (a) lecteur ami de l'auteur du post mais non-ami de l'auteur du commentaire selon le mode choisi par l'auteur du post (`salon` vs `cloisonné`) ; (b) commentaire marqué `privé pour l'auteur uniquement` (invisible pour tout tiers ami de l'auteur) ; (c) retrait d'amitié ou blocage entre deux utilisateurs ; (d) suppression d'un commentaire par son auteur ou par l'auteur du post ; (e) changement de visibilité du post parent (`Tous mes Amis` -> `Amis proches uniquement` ou `Privé`).

---

## 11. Exigences de conception : direction artistique, accessibilité, opérations métier, sécurité et RGPD

### 11.1. Principes de direction artistique

- L'interface utilisateur V2 vise une **présentation visuellement sobre, cohérente et adaptée à un usage sportif quotidien** (inspirée des standards de lisibilité de _Strava_, _Linear_, _Apple Fitness_ et _Gentler Streak_).
- **Règles graphiques :**
  - Aucun émoji Unicode dans l'interface (uniquement des icônes vectorielles SVG issues d'une même bibliothèque).
  - Absence de dégradés décoratifs artificiels ou d'ombres visuellement lourdes.
  - Cartes épurées limitant la densité textuelle sur mobile.
- **Direction artistique :** Palette sobre à haut contraste (fond clair chaud / ardoise sombre nette), avec le **Violet Myrte (`#4727A8` / `#6F4EE8`)** comme couleur d'identité principale, l'**orange énergie (`#D97214` / `#F59E3F`)** en accent, et des couleurs sémantiques strictes (le **Vert Émeraude** est réservé exclusivement au statut `Fait / Succès`, conformément à la Règle 2 §12.2). Typographie lisible (`Inter` / `Plus Jakarta Sans` avec chiffres tabulaires `tabular-nums` pour les données chiffrées : kilomètres, temps et pourcentages), transitions discrètes respectant `prefers-reduced-motion`.

### 11.2. Exigences d'accessibilité (WCAG 2.1 AA / WCAG 2.2 AA / RGAA 4.1.2)

- **Contrastes vérifiés :** Ratio de contraste $\ge 4,5:1$ sur les textes courants et $\ge 3:1$ sur les composants graphiques et jauges.
- **Ne jamais reposer sur la couleur seule :** Chaque état de séance ou jauge combine **Couleur + Icône SVG + Libellé explicite** (accessible aux personnes présentant un daltonisme).
- **Cibles tactiles :** Objectif interne de **`44 × 44 CSS px` minimum** pour les contrôles interactifs principaux sur mobile. Cette cible dépasse le minimum de `24 × 24 CSS px` du critère WCAG 2.2 AA `2.5.8 (Target Size Minimum)` et rejoint le niveau renforcé de `44 × 44 CSS px` du critère `2.5.5 (Target Size Enhanced)`.
- **Référentiel et recette d'accessibilité (RGAA 4.1.2 ou version applicable lors de l'audit final) :** Composants HTML sémantiques, attributs `aria-label` et annonces d'erreurs `aria-live` sur les formulaires. La recette vérifiera que les parcours critiques sont utilisables intégralement au clavier (`Tab`, `Enter`, `Escape` sur les modales avec `focus-trap` et indicateur de focus visible) et combinera **une vérification automatisée sans violation détectée par `axe-core` sur les écrans critiques avec des tests manuels clavier, focus, zoom 200 %, lecteur d'écran et parcours d'erreur**.

### 11.3. Opérations utilisateur prévues pour les principales entités métier (CRUD)

Chaque entité métier gérée par l'utilisateur dispose des opérations nécessaires (**Créer, Lire, Modifier, Supprimer / Archiver**) afin de permettre la correction d'erreurs de saisie en autonomie :

- **Séances** (modifier une séance validée par erreur, corriger la distance/durée, changer une étiquette, supprimer une séance ajoutée en double).
- **Créneaux de la Semaine-Type** (ajouter, modifier l'horaire/sport/distance de base, mettre en pause, supprimer).
- **Objectifs** (créer, mettre à jour sa progression, modifier l'échéance, archiver/supprimer).
- **Posts libres, Photos & Commentaires** (publier, éditer son texte, remplacer/supprimer une photo, supprimer un commentaire).
- **Amis, Amis proches & Défis** (inviter, accepter/refuser, activer/retirer l'étoile Ami proche, quitter ou supprimer un défi, bloquer).

### 11.4. Exigences de sécurité et matrice RLS

- **Row Level Security (RLS) sur PostgreSQL/Supabase (`deny by default`) :** Aucune table métier n'est accessible au rôle `anon` ; chaque table (`sessions`, `routine_slots`, `goals`, `posts`, `comments`, `friendships`, `challenges`) est protégée par des politiques RLS explicites sur `SELECT`, `INSERT`, `UPDATE` et `DELETE`, vérifiées par tests automatisés (`pgTAP` avec cas autorisés et cas refusés).
- **Stockage Photos sécurisé :** Bucket Supabase Storage privé protégé par des règles RLS (seuls l'auteur et ses amis autorisés selon le niveau de visibilité du post/séance peuvent charger l'image via URL signée à durée limitée).
- **Validation des entrées et cloisonnement Admin :** Validation des entrées côté client et serveur (schémas `Zod` et contraintes SQL), rendu échappé/sanitisé selon le contexte et tests de sécurité sur les contenus utilisateurs, limitation de taille et de type MIME des fichiers images, et isolation du site Admin (`apps/admin` sur URL dédiée) protégé par vérification du rôle administrateur côté serveur et double authentification (`MFA AAL2`).

### 11.5. Sobriété numérique mesurable et décision documentée sur l'AIPD (RGPD)

- **Budgets techniques de sobriété mesurables :**
  1. **Bundle JavaScript initial :** $< 150\text{ Ko}$ gzippé (`apps/web`), sans bibliothèque lourde superflue.
  2. **Médias & Photos :** Compression côté navigateur en `WebP` (max `1080px`, budget $\le 100\text{ Ko}$ par image), chargement différé (`loading="lazy"`), aucune vidéo en lecture automatique (`autoplay` interdit).
  3. **Réseau :** Pagination du fil du Cercle (par tranches de 15 éléments), aucun suivi GPS continu en arrière-plan, aucun traqueur publicitaire tiers.
- **Qualification RGPD, bases légales dissociées par finalité, garanties d'hébergement UE et réalisation formelle d'une AIPD avant `J0` :**
  - Bien que Myrte soit une application d'organisation et de bien-être non médicale (hors Règlement UE 2017/745, sans diagnostic ni suivi pathologique), le croisement répété d'informations d'activité physique, de ressenti de fatigue/gêne physique passagère ou de poids/mensurations facultatifs sur plusieurs semaines peut, selon la doctrine de la CNIL (2018b, 2024), se rapprocher de données sensibles relatives à la santé. Le registre RGPD (Annexe F du Livrable 2) dissocie strictement : (1) la création et le fonctionnement du compte applicatif (base : exécution du service demandé par l'utilisateur, `art. 6.1.b`, complétée par un consentement explicite spécifique révocable pour le suivi personnel facultatif du poids/mensurations hors étude), (2) la participation volontaire à l'étude et l'exploitation pseudonymisée des questionnaires et traces pour le mémoire (base : consentement explicite `art. 6.1.a` et `9.2.a` via deux cases distinctes non pré-cochées ; tout utilisateur qui ne les coche pas saute automatiquement les questionnaires `T0, J14, J28, J42+, Volet E`, conserve son accès applicatif avec `study_opt_in = false` et est exclu de toute collecte et de tout export recherche ; en cas de retrait ultérieur, ses données sont également purgées des jeux d'analyse déjà extraits avant publication), et (3) le partage social facultatif entre amis mutuels. La base de données Supabase est hébergée dans l'Union européenne (région UE) et l'hébergement web statique Netlify est encadré par les Clauses Contractuelles Types (CCT) de la Commission européenne et le Data Privacy Framework. Aucun enregistrement audio ou vocal n'est effectué.
  - **Décision AIPD (examen explicite des 9 critères WP248 / CNIL consigné en Annexe F.2 du Livrable 2) :**
    1. _Évaluation ou notation (scoring) :_ **Retenu par précaution** — calcul d'indicateurs individuels descriptifs restitués à l'utilisateur ($A_{\text{actif}}$, $D_{\text{adapt}}$, évolution `J0–J28`), sans profilage algorithmique prédictif ni décision externe.
    2. _Décision automatisée produisant des effets juridiques ou significatifs :_ **Non applicable** — aucune décision automatisée imposée.
    3. _Surveillance ou suivi systématique :_ **Retenu par précaution** — aucun suivi GPS du téléphone ni surveillance d'espace public, mais collecte répétée de traces d'usage et de questionnaires sur 4 semaines (et suivi bi-hebdomadaire volontaire).
    4. _Données sensibles ou à caractère hautement personnel :_ **Retenu par précaution** — aucun diagnostic médical ou pathologique, mais croisement répété de l'état de forme, d'une gêne physique passagère et du poids/mensurations facultatifs encadré sous consentement explicite (`art. 9.2.a`).
    5. _Données traitées à grande échelle :_ **Non applicable** — échantillon pilote restreint (socle minimum de 7 à 10 adultes volontaires au départ pour garantir au moins 5 suivis complets sur 4 semaines, ouvert aux invitations d'amis jusqu'à la clôture `J0` tout en restant à petite échelle).
    6. _Croisement ou combinaison d'ensembles de données :_ **Non applicable** — base unique dédiée au projet, aucune interconnexion avec des services ou fichiers tiers.
    7. _Données concernant des personnes vulnérables :_ **Non applicable** — adultes majeurs volontaires (18 ans et plus) hors parcours de soin ou rééducation ; exclusion des comptes du créateur des résultats statistiques.
    8. _Usage innovant ou nouvelle technologie :_ **Non applicable** — application web PWA standard sans capteur biométrique ni IA décisionnelle.
    9. _Exclusion du bénéfice d'un droit, d'un service ou d'un contrat :_ **Non applicable** — accès à l'application maintenu même en cas de refus ou retrait du volet étude (`study_opt_in = false`) et effacement immédiat en un clic.
    - **Décision formelle :** Bien que l'étude pilote ne soit pas à grande échelle (critère 5 non rempli), la présence retenue par précaution des critères 1, 3 et 4 conduit à **réaliser et consigner formellement une Analyse d'Impact relative à la Protection des Données (AIPD) complète avant `J0`** (couvrant nécessité, proportionnalité, risques d'accès illégitime ou de ré-identification, et mesures techniques/organisationnelles : dissociation compte/étude, double consentement explicite `art. 9.2.a`, pseudonymisation `P01`, chiffrement, isolation RLS testée sous `pgTAP`, MFA AAL2 sur `apps/admin` et purge en 1 clic).
  - **Durées de conservation dissociées :** Le compte applicatif personnel est conservé tant qu'il est actif (et supprimé en 1 clic à la demande de l'utilisateur ou après **12 mois d'inactivité totale**), tandis que les données pseudonymisées de l'étude sont intégralement supprimées au plus tard à la première des deux échéances suivantes : **six mois après la soutenance ou douze mois après la fin de la collecte**.

---

## 12. Architecture UX en Divulgation Progressive (3 niveaux de lecture) et les 10 Règles du Design System

### 12.1. Principe de Divulgation Progressive (_Progressive Disclosure_ — Nielsen, 2006 ; Forsey et al., 2025)

Lorsqu'un utilisateur ouvre Myrte avant ou après sa séance (souvent sur smartphone), il ne doit jamais être submergé par 40 informations simultanées. Inspirée du principe de **divulgation progressive** (Jakob Nielsen, _Nielsen Norman Group_, `https://www.nngroup.com/articles/progressive-disclosure/` ; Forsey et al., 2025, _Designing for Learnability: Improvement Through Layered Interfaces_, `https://doi.org/10.1177/10648046241273291`) et d'une séparation claire entre **Vue Pratique (Action)** et **Vue Comprendre (Explications & Pédagogie)**, chaque page de Myrte est structurée en **trois niveaux de lecture** :

1. **NIVEAU 1 — COMPRENDRE & AGIR EN 3 SECONDES (Vue principale épurée, 3 à 5 indicateurs clés maximum) :**
   - Répond immédiatement aux 3 questions prioritaires : _« Où en est ma semaine ? »_, _« Qu'est-ce qui nécessite mon attention ? »_, _« Quelle est mon action du jour ? »_.
   - Sur l'accueil (`Onglet 1 : Aujourd'hui / Ma Semaine`) :
     - En-tête synthétique : **`2 / 3 séances • 1 adaptée • Semaine-Type active`** + bandeau discret d'activité ou d'alerte SOS des `Amis proches ★`.
     - Carte de la **séance du jour** prête à l'emploi (ex. _Mercredi • Après le travail • Course EF 45 min • 7 km_) avec **1 bouton principal mis en avant** (`[ Fait comme prévu ]`) et les actions d'ajustement rapide (`[ Activer mon plan de secours : Jeudi matin ]`, `[ Adapter / Décaler ]`, `[ SOS Coup de mou ]`).
     - Maximum 3 prochaines séances visibles directement ; le reste de la semaine est replié ou accessible d'un glissement.
2. **NIVEAU 2 — IDENTIFIER & AJUSTER (Tiroirs fluides contextuels sans quitter l'écran) :**
   - S'ouvre uniquement au clic sur une action (avec une transition CSS fluide `cubic-bezier(0.22, 1, 0.36, 1)`) :
     - **Tiroir de validation / adaptation :** sélection en 1 tap des **conditions du jour** (_Météo défavorable / Pluie_, _Rentré plus tard du travail_, _Fatigue_, _Légère gêne physique_), choix de l'adaptation (_Passé en EF au lieu de Fractionné_, _Durée réduite à 25 min_, _Autre sport_), case contrefactuelle (_« Sans cette adaptation, j'aurais probablement annulé »_) et curseur visuel _Feeling Scale_ (`-5 à +5`).
3. **NIVEAU 3 — APPROFONDIR À LA DEMANDE (Bouton « Comprendre / Le saviez-vous ? » & Détails du Bilan) :**
   - Au lieu d'alourdir la carte de séance avec de longs textes théoriques, chaque carte ou étiquette (`EF`, `Fractionné`, `Sortie longue`, `Renforcement`, `Progressivité`) comporte un bouton discret **`[ Comprendre / Le saviez-vous ? ]`** (icône SVG `BookOpen` ou `Lightbulb`).
   - En cliquant dessus, un panneau pédagogique (« Vue Comprendre ») s'ouvre sans faire perdre l'étape en cours : objectif de ce type de séance en 1 phrase, repère concret (ex. _« En Endurance Fondamentale, tu dois pouvoir parler sans être essoufflé »_), pourquoi c'est utile, et conseils pratiques étiquetés par sport (`Course à pied / Trail` ou `Tous sports`).

---

### 12.2. Les 10 Règles UX/UI du Design System Myrte (inspirées du système de design Banko)

Ces 10 règles s'appliquent obligatoirement au **Prototype HTML interactif** comme à l'application finale **React / PWA (`apps/web` et `apps/admin`)** :

| #            | Règle UX/UI                                                     | Application concrète et repères chiffrés dans Myrte                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| :----------- | :-------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Règle 1**  | **Hiérarchie typographique stricte selon l'importance**         | Grille typographique stable (`Inter` / `Plus Jakarta Sans` + chiffres `font-variant-numeric: tabular-nums`) :<br>• **Titre de page / Chiffre KPI majeur :** `26–30 px` (`font-weight: 700`)<br>• **Titre de section :** `20–22 px` (`font-weight: 600`)<br>• **Texte principal / Carte :** `15–16 px` (`font-weight: 400/500`, interligne `1.5`)<br>• **Texte secondaire / Métadonnée :** `13–14 px` (contraste vérifié $\ge 4,5:1$)                                                                                                                                                                                                                                                                                                                 |
| **Règle 2**  | **Couleurs sémantiques stables (jamais décoratives ni seules)** | Une couleur d'état = une signification unique partout dans l'application, **toujours associée à une icône SVG + un libellé explicite** :<br>• **Vert Émeraude (`#10B981` / surface `#ECFDF5`) :** `Fait comme prévu`, `Fait +`, objectif tenu.<br>• **Ambre / Terracotta (`#F59E0B` / `#EA580C`) :** `Adapté`.<br>• **Bleu Indigo (`#4F46E5` / `#6366F1`) :** `Décalé`, `Information / Capsule Le saviez-vous ?`, `Repos choisi`.<br>• **Corail / Rouge doux (`#E11D48`) :** `Annulé`, alerte `SOS Coup de mou`, erreur.<br>• **Violet Myrte (`#4727A8` / `#6F4EE8`) :** Identité de marque, navigation active, défis coopératifs, `Plan de secours activé` et séance sauvée (slogan _« Votre semaine a un Plan B(aies) »_, décision du 14/12/2026). |
| **Règle 3**  | **Une priorité claire par écran**                               | Chaque onglet possède **1 bloc dominant** (Niveau 1), **quelques cartes d'identification** (Niveau 2) et **les détails à la demande** (Niveau 3). La page d'accueil ne affiche jamais toute l'application d'un coup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Règle 4**  | **Regrouper ce qui va ensemble**                                | Sur une séance : l'horaire, le sport, l'objectif, le plan de secours et les conditions du jour appartiennent au même bloc de pilotage. Les commentaires des amis, les photos et l'historique détaillé sont séparés dans leur zone dédiée.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Règle 5**  | **Réduire la densité initiale**                                 | Maximum **3 à 5 indicateurs clés** en haut d'un écran ; maximum **3 prochaines séances** développées sur l'accueil ; utilisation de sous-onglets, filtres par sport et panneaux extensibles (_Vue Compacte vs Vue Détaillée_).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Règle 6**  | **Échelle d'espacement cohérente (4 / 8 px)**                   | Échelle unique : `4 px`, `8 px`, `12 px`, `16 px`, `24 px`, `32 px`. Espacement interne (_padding_) des cartes de **`16 à 24 px`** avec surfaces différenciées (fond de page `#F8F7FA` en clair / `#0F1117` en sombre, cartes `#FFFFFF` / `#181B23`, bordures subtiles `1px solid`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Règle 7**  | **1 seul bouton principal fortement mis en avant par zone**     | Sur la carte du jour, `[ Valider ma séance ]` est le bouton primaire plein ; les actions secondaires (`[ Plan de secours ]`, `[ Adapter ]`, `[ Décaler ]`, `[ Modifier ]`) utilisent des boutons secondaires/contours sobres pour ne jamais mettre 5 boutons au même poids visuel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Règle 8**  | **Navigation organisée par intentions (5 entrées)**             | Barre de navigation claire séparée du contenu :<br>1. **`Aujourd'hui`** (Agir sur ma semaine)<br>2. **`Cercle & Défis`** (Soutenir et partager)<br>3. **`Objectifs & Routine`** (Préparer ma semaine-type et mes repères)<br>4. **`Bilan`** (Comprendre mes progrès et mes flux)<br>5. **`Profil`** (Gérer mes réglages, la confidentialité et mes données)                                                                                                                                                                                                                                                                                                                                                                                          |
| **Règle 9**  | **Composants réutilisables et transitions fluides**             | Les badges de statut, cartes de séance, barres de progression en %, jauges de défis et tiroirs modaux utilisent exactement les mêmes composants partout, avec des micro-transitions fluides (`180–240 ms cubic-bezier`, désactivées si `prefers-reduced-motion: reduce`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Règle 10** | **Lisibilité et accessibilité avant la décoration**             | Contrastes WCAG 2.1 AA / 2.2 AA $\ge 4,5:1$, cibles tactiles $\ge 44 \times 44\text{ px}$, focus clavier visible (`:focus-visible`), zéro émoji Unicode (100 % icônes vectorielles SVG `Lucide`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

---

## 13. Diagramme de Flux / Sankey et visualisations de données (`Onglet Bilan` & `apps/admin`)

Pour rendre immédiatement parlante l'hypothèse principale `H1` (_comment l'utilisateur réagit face aux imprévus et sauve sa régularité grâce à l'adaptation et au plan de secours_), l'**Onglet 4 (`Bilan & Statistiques`)** ainsi que le **Dashboard Chercheur (`apps/admin`)** intègrent un **Diagramme de Flux / Sankey interactif en SVG** accompagné de graphiques clairs :

### 13.1. Le Diagramme de Sankey « Du Prévu au Réalisé face aux aléas »

Le diagramme de Sankey trace visuellement le parcours des séances sur les 4 semaines (ou le mois sélectionné) en **3 colonnes reliées par des rubans proportionnels** :

1. **Colonne 1 (Gauche — Origine) :**
   - `Séances prévues au contrat initial` (ex. `16 séances prévues sur 4 semaines`) + `Séances spontanées bonus` (ex. `+2 séances`).
2. **Colonne 2 (Milieu — Conditions & Contexte rencontrés) :**
   - `Créneau normal (sans obstacle)` (ex. `9 séances`)
   - `Imprévus & Obstacles documentés` (ex. `7 séances` : _Retard travail / Manque de temps_, _Fatigue_, _Météo / Pluie_, _Légère gêne physique_).
3. **Colonne 3 (Droite — Issue / État final de la séance) :**
   - **Flux Vert Émeraude :** `Fait comme prévu` & `Fait +` (séances normales + séances maintenues telles quelles malgré un imprévu).
   - **Flux Bleu Indigo :** `Sauvées par Plan de secours / Décalées puis faites` (séances qui auraient sauté le jour J mais ont été réalisées sur le créneau de repli).
   - **Flux Ambre / Terracotta :** `Adaptées` (durée raccourcie, passage en EF au lieu de fractionné, ou remplacement par renfo/marche).
   - **Flux Ardoise :** `Repos choisi` (décision raisonnable de récupération).
   - **Flux Corail discret :** `Annulées` (séances perdues).

- **Adaptation responsive (Règle 10) :** affichage horizontal à 3 colonnes sur Ordinateur (`Desktop`), et bascule automatique en **flux vertical / compact avec puces filtrantes** sur Smartphone (`390 px`) pour garantir la lisibilité sans scroll horizontal.

> **Lecture immédiate (Niveau 1 + Niveau 2 au survol/clic) :** Au-dessus du Sankey, une phrase de synthèse explicable résume le flux : _« Sur **7 séances perturbées par un imprévu** ce mois-ci (fatigue, pluie, travail), tu en as **sauvé 5 (71 %)** grâce à ton plan de secours ou en adaptant la séance, représentant **3h15 et 26 km maintenus** ! »_ En cliquant sur un ruban du Sankey (ex. _Adaptées_), la liste filtrée des séances correspondantes s'affiche juste en dessous.

### 13.2. Les 3 autres graphiques complémentaires de l'Onglet Bilan

1. **Graphique en barres empilées semaine par semaine (`S1 → S2 → S3 → S4`) :** montre la constance hebdomadaire (`Fait comme prévu`, `Fait +`, `Adapté`, `Plan de secours`, `Bonus`) par rapport à la ligne de cible du contrat hebdomadaire.
2. **Courbes d'évolution multi-objectifs (`J0 → J14 → J28 → J42+`) :**
   - Progression des **Caps sportifs** (ex. `Tractions : 0 → 1 → 2 → 3` ; `Course : 5 km → 8 km → 10 km`).
   - Évolution du **repère concret du quotidien sur 10** (ex. _Monter 3 étages sans être essoufflé : `4/10 → 6/10 → 8/10`_).
   - Courbe privée facultative du **poids (`kg`) et des mensurations (`cm`)**.
3. **Comparaison descriptive par contexte social (`En solo` vs `À deux` vs `Sortie groupe / Blablarun`) :** barres horizontales montrant le taux de maintien selon que la séance est prévue seul, en binôme ou en rendez-vous collectif.

---

## 14. Système intégré de signalement visuel et contextuel : « Bug ou idée ? »

Afin de permettre aux pré-testeurs (dès le Prototype HTML déployé sur Netlify) puis aux participants de la Bêta de signaler un bug ou de proposer une idée d'amélioration **en pointant directement l'élément concerné sur l'écran**, Myrte intègre nativement le module **« Bug ou idée ? »**.

### 14.1. Parcours utilisateur en 4 étapes fluides

**`[ Bug ou idée ? ]` → 1. Je pointe un élément sur l'écran → 2. Je choisis Bug ou Idée et j'explique → 3. Je vérifie l'aperçu et le contexte → 4. Je confirme.**

1. **Point d'entrée discret mais toujours accessible :**
   - Un bouton sobre **`[ Bug ou idée ? ]`** (icône SVG `MessageSquarePlus` ou `Crosshair`) placé dans la barre supérieure de l'application (et dans `Onglet 5 : Profil / Aide`).
2. **Étape 1 — Mode sélection visuelle d'un élément (avant toute ouverture de formulaire) :**
   - Le clic sur `Bug ou idée ?` active immédiatement le **mode ciblage visuel** sans ouvrir de modale bloquante :
     - Un bandeau flottant compact en haut/bas de l'écran affiche : _« Cliquez ou touchez l'élément que vous voulez signaler »_ avec deux boutons : **`[ Pas d'élément précis (retour général) ]`** et **`[ Annuler (Échap) ]`**.
     - Au survol (souris), au focus clavier (`Tab` + `Entrée`) ou au premier toucher (mobile), l'élément d'interface ciblé (carte, bouton, jauge, graphique Sankey, champ, onglet via attributs `data-myrte-target` ou sélecteur sémantique) est entouré d'un **contour visuel net (`2px solid #F08A24` + halo doux)** et son nom lisible s'affiche en infobulle (ex. `Aujourd'hui → Carte Séance → Bouton « Activer mon plan de secours »`).
     - Le clic intercepte l'événement (`event.preventDefault()`, `event.stopPropagation()`) pour **ne jamais déclencher l'action habituelle du bouton**.
3. **Étape 2 — Formulaire léger adapté au choix « Un bug » ou « Une idée » :**
   - Affiche en haut l'élément ciblé : **`Élément concerné : Aujourd'hui → Bouton « Activer mon plan de secours »`** (avec un lien `[ Changer d'élément ]` qui conserve le texte déjà saisi).
   - Sélecteur en 1 tap : **`[ Un bug (quelque chose ne fonctionne pas) ]`** ou **`[ Une idée (amélioration ou suggestion) ]`**.
   - **Si « Un bug » :**
     - Titre court (ex. _« Le bouton ne décale pas au mardi »_).
     - Accordéon discret `Préciser (facultatif)` : gravité (`Visuel`, `Gênant`, `Fonction indisponible`, `Bloquant`) et _« Comment reproduire ? »_.
     - Champ principal en bas au-dessus des boutons d'action : _« Que s'est-il passé ? »_.
   - **Si « Une idée » :**
     - Titre court.
     - Accordéon discret `Préciser (facultatif)` : _« Quel problème cela résoudrait-il ? »_.
     - Champ principal en bas : _« Quelle est votre idée ? »_.
4. **Étape 3 — Capture automatique du contexte non sensible (`Privacy by Design`) :**
   - Le module attache uniquement les métadonnées techniques et structurelles sûres :
     - `screen_name` (ex. `Onglet 1 : Aujourd'hui`),
     - `target_type` & `target_label` (ex. `button` / `Activer mon plan de secours`, lu depuis `data-myrte-label` et **jamais** depuis `innerText` ou `value` d'un champ contenant des données personnelles comme le poids, l'e-mail, un commentaire privé ou le nom d'un ami),
     - `viewport_mode` (`Mobile 390x844` ou `Desktop 1440x900`, thème `light`/`dark`, version de l'application).
5. **Étape 4 — Prévisualisation, validation explicite et envoi (compatible Netlify Forms dès la maquette HTML + Supabase en V2) :**
   - Avant l'envoi, un écran d'aperçu montre exactement ce qui sera transmis (texte + chemin de l'élément + métadonnées techniques visibles par l'utilisateur).
   - **Fonctionnement réel dès la Maquette HTML sur Netlify (`0 €`) :**
     - Le prototype inclut un formulaire HTML caché configuré avec **`data-netlify="true" name="myrte-feedback"`**.
     - Lorsqu'un testeur (Prisca, William, Stéphane...) confirme son signalement sur l'URL Netlify de la maquette, une requête `POST` envoie le rapport directement dans l'onglet **Forms** de ton compte Netlify (qui peut t'envoyer un e-mail instantané sur `momper.axel.99@gmail.com`), tout en le sauvegardant aussi dans le `localStorage` du navigateur (consultable et exportable en JSON dans un petit tiroir _« Mes retours envoyés »_).
   - **Fonctionnement en V2 Production :** enregistré en plus dans la table Supabase `feedback_reports` et consultable dans `apps/admin`.

---

## 15. Prototype interactif (`apps/prototype` + `@myrte/ui`), Site Vitrine, Switch PC/Mobile et Jeu de données fictives vivantes

Conformément à la démarche itérative d'Approche Projet (§2.6 du Livrable 2), la Phase V2 démarre par une **mini-application prototype interactive React 19 / Vite (`apps/prototype`) partageant directement le Design System `@myrte/ui`** (`packages/ui`). Ce choix évite de coder deux fois l'interface : **100 % des tokens CSS, icônes SVG et composants UX** validés avec les proches sur Netlify sont directement réutilisables dans `apps/web` lors du branchement backend Supabase, et les priorités `P0` (socle `H1` + noyau `H2`) vs `P1` (fonctionnalités secondaires) sont arbitrées à l'issue des retours terrain sur la maquette.

### 15.1. Architecture d'accès : Site Vitrine + Prototype Interactif + Switch Vue PC / Vue Mobile

1. **Barre de contrôle du Prototype (en haut sur PC) :**
   - Lorsqu'on ouvre la maquette sur un ordinateur, une barre supérieure discrète propose :
     - **Switch d'affichage instantané :** **`[ Vue Ordinateur (Desktop large) ]`** $\leftrightarrow$ **`[ Vue Smartphone (Cadre mobile 390×844 interactif centré) ]`** (et sur un vrai smartphone, la vue mobile plein écran s'affiche nativement).
     - **Sélecteur de persona en 1 clic :** permet de basculer instantanément entre le point de vue d'**`Axel (Pratiquant régulier, 4 séances/sem.)`**, **`Prisca (Binôme & Ami proche ★, 2–3 séances/sem.)`**, **`Stéphane (Collègue, horaires chargés & plan de secours)`**, **`Nouvel inscrit (Parcours J0 & Questionnaire T0)`**, et **`Admin Chercheur (apps/admin)`**.
     - **Switch Thème Clair / Sombre** et bouton **`[ Bug ou idée ? ]`**.
2. **Page d'accueil « Site Vitrine Myrte » (intégrée en entrée ou onglet `Présentation du projet`) :**
   - Présente l'identité de Myrte (_« Bouger à son rythme. Observer, comprendre, ajuster. »_), les 3 piliers scientifiques, un aperçu visuel du Sankey et des défis équilibrés, et deux boutons : **`[ Explorer la démo interactive ]`** et **`[ Tester en Vue Smartphone ]`**.
3. **Déploiement Netlify dédié (`netlify.prototype.toml`) et lancement local sous Windows (`scripts/launch-prototype.bat`) :**
   - `netlify.prototype.toml` publie `apps/prototype/dist` avec `Netlify Forms` (`myrte-feedback`) actif dès la maquette.
   - `scripts/launch-prototype.bat` permet de démarrer Vite en 1 double-clic sur PC et d'ouvrir automatiquement `http://localhost:5175` pour tester les vues Desktop et Mobile.

### 15.2. Panel réel de pré-testeurs et Jeu de données fictives vivantes (« Le Cercle d'Axel »)

Pour que la maquette interactive soit immédiatement vivante et parlante lors des tests avec la famille et les collègues, les données fictives du prototype mettent en scène les vrais prénoms du panel identifié (avec des données sportives fictives réalistes sur 4 semaines) :

- **Cercle Famille & Proches (pré-testeurs identifiés) :**
  1. **Axel (Créateur — Lunéville / Nancy, 4 séances/semaine) :** Course à pied (`EF`, `Fractionné`, `Blablarun Lunéville` du mercredi 18h30), Trail (`Sortie longue D+`) et Renforcement musculaire. _Objectifs :_ Régularité 4 séances/sem. + Cap _« Passer 3 tractions (actuel : 2/3) »_ & _« 10 km course »_ + Bien-être/Poids _« Monter 3 étages sans essoufflement (8/10) & Affûtage -2 kg »_.
  2. **Prisca (`Ami proche ★` — 100 % sûre) :** Course à pied (`EF`, `Blablarun`) & Renforcement / Marche active (2 à 3 séances/semaine). En défi _Effort Relatif Pondéré_ et _Bingo 5 cases_ avec Axel ; utilise le bouton _SOS Coup de mou_ un soir de fatigue et valide une séance adaptée de 25 min grâce au boost reçu.
  3. **Marie (100 % sûre) & Mathieu (frère de Marie) :** pratique régulière / reprise souple, contribuent au _Défi Communautaire Coopératif (« Pierre à l'édifice »)_ et aux sorties locales (`Nancy + 10 km`).
  4. **William (100 % sûr) & Maëllia (sœur d'Axel) :** Course / Vélo / Renfo (3 séances/semaine), participent au défi _Équipe contre Équipe équilibré (2v2 / 3v3)_.
  5. **Samuel (100 % sûr), Vincent & Gérôme :** profils complémentaires (reprise et maintien hebdomadaire, usage des fiches repères _« Comprendre l'EF / Le saviez-vous ? »_).
  6. **Matis, Florian (frères de Prisca) & Océane (copine de Matis) :** jeunes adultes actifs en duo/groupe, testeurs des défis _Caps Croisés_ et du _Bingo d'équilibre_.
- **Cercle Collègues (pré-testeurs identifiés) :** 7. **Stéphane (100 % sûr), Thomas (100 % sûr) & Maxime :** adultes avec contraintes d'horaires de travail (_créneaux relatifs « Après le travail »_ ou _« Pause midi »_). Illustrent parfaitement l'activation en 1 clic du **Plan de secours pré-configuré** (_« Réunion tardive le mardi soir → basculé sur le créneau de secours du jeudi midi »_) et la baisse de culpabilité mesurée par `H1`.
- **Piste communautaire locale :** 8. **Groupe `Lun&Run / Blablarun Lunéville` :** représenté dans le module de **Sorties collectives locales par sélection manuelle de ville et rayon** (_« Lunéville + 15 km autour • Mercredi 18h30 • Sortie EF conviviale 45 min »_).

---

## 16. Système d'e-mails transactionnels et gouvernance GitHub (Branches, Issues, PR)

### 16.1. Système d'envoi d'e-mails sobres et utiles (4 scénarios uniquement)

Conformément à la politique de sobriété (§8.5 — zéro spam quotidien culpabilisant), l'architecture prévoit uniquement **4 e-mails transactionnels** (via Supabase Auth + Edge Function connectée à un service transactionnel gratuit type _Resend_ ou _Netlify Emails_) :

1. **E-mail d'authentification & sécurité :** confirmation d'adresse e-mail à l'inscription et lien sécurisé _« Mot de passe oublié »_.
2. **E-mail d'invitation au Cercle (à la demande explicite d'un utilisateur) :** lorsqu'Axel invite un proche par e-mail avec son lien pré-rempli (`myrte.app/invite/...`).
3. **E-mail doux d'ouverture des jalons d'étude (`J14–J18` et `J28–J32`, ou `Volet E` après 14 jours d'inactivité) :** envoyé **uniquement aux participants `study_opt_in = true`** qui n'ont pas encore ouvert l'application sur la fenêtre du jalon (_« Ton point d'étape de 4 minutes est disponible dans Myrte »_).
4. **E-mail de notification « Bug ou idée ? » pour l'administrateur (`momper.axel.99@gmail.com`) :** envoyé automatiquement lorsqu'un testeur soumet un signalement visuel sur la maquette Netlify ou sur l'application V2.

### 16.2. Gouvernance GitHub : Branches, Nomenclature des Issues et Pull Requests

1. **Règles de branches strictes (aucun push direct sur `main`) :**
   - **`main` :** branche de référence stable (production / livrables validés). **Aucun commit direct sur `main` n'est autorisé** ; toute mise à jour de `main` passe par une Pull Request depuis `dev`.
   - **`dev` :** branche d'intégration continue du projet.
   - **Branches de travail courtes depuis `dev` :**
     - `feat/<issue>-<slug>` (nouvelle fonctionnalité ou écran, ex. `feat/26-interactive-html-prototype`)
     - `fix/<issue>-<slug>` (correction de bug)
     - `ui/<issue>-<slug>` (design system, divulgation progressive, Sankey, animations)
     - `db/<issue>-<slug>` (migrations Supabase PostgreSQL, RLS et tests `pgTAP`)
     - `docs/<issue>-<slug>` (documentation académique, AIPD, cahier des charges)
2. **Nomenclature des commits (Conventional Commits) :**
   - `feat(scope): ...`, `fix(scope): ...`, `ui(scope): ...`, `db(scope): ...`, `test(scope): ...`, `docs(scope): ...`, `chore(scope): ...`.
3. **Templates standardisés dans `.github/` :**
   - `.github/ISSUE_TEMPLATE/bug_report.yml` (aligné sur les champs du module _« Bug ou idée ? »_)
   - `.github/ISSUE_TEMPLATE/feature_request.yml` (aligné sur les niveaux de divulgation progressive et les critères de recette _By Design_)
   - `.github/PULL_REQUEST_TEMPLATE.md` (checklist de vérification : conformité CDC V2, 10 règles UX/UI, accessibilité WCAG/RGAA, tests `pgTAP` / `pnpm check`, absence de données réelles).
