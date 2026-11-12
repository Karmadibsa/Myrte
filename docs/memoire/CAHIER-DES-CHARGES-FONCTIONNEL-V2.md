# Cahier des Charges Fonctionnel & Scientifique V2 : Myrte

**Statut :** Spécification de référence consolidée (Pré-développement V2 & Protocole Bêta MBA2 EPITECH)  
**Hébergement & Architecture :** Frontend PWA + Desktop (Netlify, 0 €) • Backend PostgreSQL, Auth, RPC & Storage (Supabase Free Tier, 0 €)  
**Cadre RGPD :** Bien-être, organisation et motivation personnelle (hors dispositif médical UE 2017/745, aucune donnée clinique ou pathologique).

---

## 1. Philosophie du produit et ancrage scientifique

Myrte n'est ni un coach prescriptif qui impose des programmes d'entraînement, ni un réseau social de performance brute où les plus rapides écrasent les débutants.  
C'est un **compagnon de régularité, d'adaptation et d'émulation entre proches**, conçu pour des adultes autonomes (débutants en reprise ou pratiquants réguliers de 1 à 4+ séances/semaine) qui veulent tenir leurs objectifs malgré la fatigue, le travail et les imprévus.

### Les 8 piliers scientifiques du modèle Myrte V2

| Pilier fonctionnel dans Myrte | Études scientifiques de référence (avec DOI) | Ce que prouve la littérature |
| :--- | :--- | :--- |
| **1. Combinaison de 3 types d'objectifs** (Régularité + Cap sportif + Bien-être/Transformation) | **Filby, Maynard & Graydon (1999)** (`10.1080/10413209908404202`) ; **Wilson & Brookfield (2009)** (`10.1123/jsep.31.6.761`) ; **Swann et al. (2021)** | Combiner un objectif de processus hebdomadaire (régularité) avec un objectif de maîtrise (cap sportif, ex. 3 tractions ou 10 km) et un objectif de résultat (ex. perte de poids) maximise à la fois la motivation à moyen terme et l'adhésion quotidienne. |
| **2. Routine pré-remplie et créneaux relatifs** (*Après le travail* plutôt que *18h00*) | **Keller et al. (2017)** (`10.1016/j.socscimed.2017.07.025`) ; **Schroé et al. (2020)** (`10.1186/s12966-020-01001-x`) | Planifier par rapport à un moment de vie relatif (*Après le travail*, *Matin*) évite le sentiment d'échec si la journée prend 30 min de retard. Pré-remplir la semaine-type supprime la double saisie. |
| **3. Adaptation déculpabilisante** (Sauver sa séance plutôt qu'annuler) | **Scholz et al. (2008)** (`10.1348/135910707X216062`) ; **Caudroit et al. (2014)** (`10.1080/08870446.2014.884223`) ; **Braun et al. (2023)** (`10.2196/50573`) | Ceux qui durent ne sont pas ceux qui ne ratent jamais une séance, mais ceux qui adaptent (passer d'un fractionné à de l'EF, réduire la durée ou décaler le jour) quand la fatigue survient. |
| **4. Pratique Solo vs Duo vs Groupe** (ex. *Blablarun / U&Run*) | **Stevens, Rees & Polman (2019)** (`10.1080/02640414.2018.1489360`) ; **Stevens et al. (2017)** (`10.1007/s40279-017-0720-4`) | Les séances associées à un rendez-vous collectif ou en duo présentent un taux d'annulation nettement inférieur aux séances isolées grâce à l'engagement social. |
| **5. Contagion positive entre pairs** (*Social Modeling*) | **Aral & Nicolaides (2017)** (*Nature Communications*, `10.1038/ncomms14753`) | Étude sur 1,1 million de coureurs : voir qu'un ami proche a réalisé ou adapté sa séance du jour déclenche par contagion ses propres séances. |
| **6. Bouton SOS « Coup de mou » & Boosts bienveillants** | **Höhener et al. (2026)** (`10.2196/67136`) ; **Berli et al. (2018)** (`10.1177/0146167217739264`) | Un encouragement dyadique reçu juste au moment où l'on hésite (*Just-In-Time*) augmente l'activité moyenne de +25 min le jour même, s'il est encourageant et non contrôlant. |
| **7. Impact motivant (« Combien de fois tu as inspiré tes amis »)** | **Inagaki & Orehek (2017)** (`10.1177/0963721417695459`) | Aider, encourager et inspirer ses proches (*Support Giving*) renforce directement sa propre motivation et son maintien comportemental. |
| **8. Défis équitables entre amis de niveaux différents** | **Shameli et al. (2017)** (`10.1145/3041021.3054172`) ; **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`) ; **Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`) ; **Patel et al. (2019)** (`10.1001/jamainternmed.2019.3505`) ; **Boss et al. (2023)** (`10.1002/pchj.662`) | Sur 2 500 défis (800 000 journées), les compétitions brutes échouent quand les niveaux sont inégaux (Shameli et al., 2017). Normaliser le score en % du contrat personnel de chacun avec un plafond anti-surentraînement combine équité procédurale, effet Köhler ($g=0,60$) et sécurité. |

---

## 2. Système d'Objectifs Multiples (Les 3 Piliers)

Lors de son inscription (et à tout moment dans son profil), l'utilisateur est invité à définir **au moins 2 ou 3 objectifs complémentaires** répartis dans **3 catégories** :

### Catégorie A : Objectif de Régularité (Process Goal — Obligatoire, socle de Myrte)
* **Exemples :**
  * *« Tenir X séances par semaine »* (ex. 3 séances/semaine, tous sports confondus ou par sport).
  * *« Réaliser X séances sur le mois »* (ex. 12 séances/mois).
  * *« Cumuler X heures d'activité par semaine / mois »*.

### Catégorie B : Objectifs de Cap Sportif (Performance / Milestone Goals — Recommandé)
L'utilisateur peut en activer un ou plusieurs selon ses sports :
* **Course à pied :** *« Courir X km en une seule sortie »* (ex. 5 km, 10 km, 21 km) ou *« Cumuler X km sur le mois »*.
* **Trail :** *« Boucler une sortie de X km et Y m de D+ »* ou *« Cumuler X m de D+ sur le mois »*.
* **Vélo :** *« Faire une sortie de X km »* (ex. 50 km, 100 km) ou *« Cumuler X km / X m D+ sur le mois »*.
* **Piscine / Natation :** *« Nager X mètres en une séance »* (ex. 1 000 m, 1 500 m, 2 000 m) ou *« X longueurs sans pause »*.
* **Marche :** *« Réaliser une marche/rando de X km »* ou *« Marcher X fois par semaine »*.
* **Renforcement musculaire (Cap d'exercice) :** *« Réussir X répétitions d'un exercice cible »* (ex. **« Passer 3 tractions »**, **« Faire 25 pompes »**, **« Tenir 2 min de gainage »**) avec suivi du record actuel (`0 -> 1 -> 2 -> 3`).

### Catégorie C : Objectifs de Bien-être & Transformation (Outcome Goals — Recommandé)
* **Exemples :**
  * *« Perte de poids / Affûtage : -X kg »* (ex. perdre 3 kg, suivi par paliers de réussite sans calcul médical).
  * *« Énergie & Santé : Bouger chaque semaine sans coupure de plus de 7 jours »*.
  * *« Prévention & Équilibre : Maintenir au moins 1 séance de renforcement ou mobilité par semaine en complément de mon sport d'endurance »*.

### Choix de l'échéance pour chaque objectif (3 modes au choix)
Pour éviter toute pression inutile tout en permettant de préparer une échéance :
1. **`À mon rythme (sans date limite)`** : barre de progression pure, zéro compte à rebours stressant.
2. **`Période souple`** : *« Ce mois-ci »*, *« D'ici 3 mois »*, *« D'ici 6 mois »*, *« Cet été »*.
3. **`Date précise (Événement / Défi)`** : ex. *« Course du 14 juin »* (modifiable à tout moment sans pénalité).

---

## 3. Les 7 Sports, les Tags Métiers et le Contexte Social de Séance

Pour chaque séance (dans la routine ou en séance libre), on dispose des paramètres adaptés au sport choisi :

| Sport | Métriques pré-remplies dans la routine (modifiables en 1 clic) | Tags spécifiques (choix simple ou multiple) |
| :--- | :--- | :--- |
| **1. Course à pied** | Durée (`min`), Distance (`km`) | `EF (Endurance fondamentale)`, `Fractionné`, `Sortie longue`, `Souple / Récup`, **`Blablarun / Sortie sociale`** |
| **2. Trail** | Durée (`min`), Distance (`km`), **Dénivelé positif (`m D+`)**, **Dénivelé négatif (`m D-`)** | `EF`, `Côtes / D+`, `Sortie longue`, `Rando-course`, `Souple` |
| **3. Vélo** | Durée (`min`), Distance (`km`), **Dénivelé (`m D+`)** | `Endurance / Plat`, `Bosses / Grimpe`, `Sortie longue`, `Souple / Récup`, `Home-trainer` |
| **4. Piscine / Natation** | Durée (`min`), Distance (`mètres` ou `longueurs`) | `Endurance`, `Fractionné`, `Technique / Éducatifs`, `Détente / Récup` |
| **5. Marche** | Durée (`min`), Distance (`km`), D+ optionnel | `Marche active`, `Randonnée`, `Balade / Récup` |
| **6. Renforcement musculaire** | Durée (`min`), Exercice repère optionnel (`X rép.`) | **Multi-sélection possible :** `Full body`, `Haut du corps`, `Bas du corps`, `Gainage / Core`, `Poids du corps`, `Mobilité` |
| **7. Autre / Sport personnalisé** | Durée (`min`), **Nom du sport créé par l'utilisateur** (ex. *Padel, Escalade, Boxe, Yoga, Foot...*) | `Cardio`, `Technique`, `Match / Collectif`, `Mobilité / Détente` *(Remontée automatique dans l'Admin pour voir les sports les plus créés)* |

### Paramètre transversal sur TOUTES les séances : « Avec qui ? »
Chaque séance (dans la routine ou lors de la validation) comporte un sélecteur en 1 tap :
* **`👤 En solo`**
* **`👥 À deux (Binôme / Proche)`**
* **`🏃‍♂️🏃‍♀️ En groupe / Club / Run collectif`** (ex. *U&Run du mercredi soir*)

> **Intérêt majeur pour le mémoire :** démontrer statistiquement dans le Livrable 3 que les créneaux prévus en groupe (ex. *Blablarun / U&Run*) ont un taux de maintien quasi parfait, tandis que Myrte (adaptation + bouton SOS) agit comme filet de sécurité décisif sur les séances en solo !

---

## 4. La « Semaine-Type » (Routine fixe, souple et évolutive)

### 4.1. Deux modes de planification (et combinaison possible)
1. **Séances à jour habituel :** ex. *Mercredi • Après le travail • Course à pied (Blablarun, 8 km, 50 min, En groupe)*.
2. **Séances à jour flottant (« Banque de la semaine ») :** pour ceux qui n'ont pas de jour fixe (ex. *« Je veux faire 2 courses EF de 45 min et 1 renfo de 30 min cette semaine, mais je décide du jour au fur et à mesure »*).

### 4.2. Créneaux horaires : Repères relatifs OU Heure précise (au choix)
Conformément à **Keller et al. (2017)**, l'utilisateur peut choisir par défaut un **repère de journée relatif** (pour ne pas culpabiliser s'il débauche 30 min plus tard), **ou une heure précise** (très utile pour un rendez-vous collectif à heure fixe comme le *Blablarun / U&Run* de 19h00 ou un créneau piscine) :
* `Au réveil / Matin`
* `Pause midi`
* `Après le travail / Fin de journée`
* `En soirée`
* `Moment libre dans la journée`
* `Heure fixe optionnelle (ex. 19h00 pour un run en groupe)`

### 4.3. Cycle de vie complet d'une séance et Validation en 3 secondes
*(Correction issue de l'audit méthodologique : « Décalé » est un événement intermédiaire, pas un état final, et le repos en cas de douleur/maladie est valorisé comme une décision saine).*
Le jour J, la carte de séance est déjà prête avec ses valeurs habituelles (ex. `Course EF • 45 min • 7 km`) :
* **`[ ✅ Fait comme prévu ]`** (État final : `completed_as_planned`) : valide instantanément `45 min` et `7 km`.
* **`[ 📈 Fait + (J'ai fait plus !) ]`** (État final : `completed_plus`) : si l'utilisateur a fait `8 km` ou `1 traction de plus`, il ajuste le chiffre. Myrte le félicite et lui propose : *« Veux-tu mettre à jour ta routine habituelle à 8 km pour les prochaines semaines ? »*.
* **`[ 🔄 Adapté ]`** (État final : `completed_adapted`) : en 2 taps, il indique **pourquoi** (*Fatigue / Manque de temps / Imprévu / Gêne physique / Flemme*) et **comment** il a adapté la séance (*Passé en EF au lieu de Fractionné / Durée réduite / Fait à la maison*).
* **`[ 📅 Décalé ]`** (Événement intermédiaire : `rescheduled_at`) : déplace la carte à un autre jour de la semaine, où elle connaîtra ensuite son état final (`Fait`, `Adapté` ou `Annulé`).
* **`[ 🛌 Repos choisi / Annulé ]`** (État final : `rest_decision` si maladie/douleur/fatigue importante, ou `cancelled` si imprévu/abandon) : prendre du repos en cas de douleur ou maladie est affiché comme une décision raisonnable, sans culpabilisation.
* **`[ 🆘 J'ai la flemme / Besoin d'un boost ]`** : envoie une alerte immédiate à ses `Amis proches (★)`.
* **Mode Rattrapage du dimanche soir :** permet de cocher en 10 secondes les séances de la semaine qu'on aurait oublié de valider sur le moment.

---

## 5. Écosystème Social : `Amis`, `Amis proches (★)`, Posts, Cartes Instagram & Défis

### 5.1. Règle de réciprocité stricte `Ami` et `Ami proche (★)`
Le graphe social est **personnel et asymétrique** (je ne vois jamais les amis de mes amis si je ne les ai pas moi-même ajoutés), avec deux niveaux basés sur le **consentement mutuel** :
1. **`Ami` (accord mutuel) :**
   * On voit les cartes de séances validées, les bilans de semaine/mois, les photos et les objectifs atteints.
   * On peut réagir (`🔥 Ça me motive !`, `💪 Solide la régularité !`, `👏 Bravo d'avoir adapté !`, `🚀 Record battu !`) et **commenter** pour s'encourager.
2. **`Ami proche ★` (accord mutuel des deux personnes) :**
   * En plus des fonctions d'ami, les `Amis proches ★` forment le **cercle de régularité serré** :
     * Ils reçoivent les notifications du bouton **`🆘 J'ai la flemme ce soir`** et peuvent répondre en 1 clic par un boost bienveillant (*« Même 20 min en EF, ça compte ! »*, *« Lance juste les 5 premières minutes ! »*, *« On lâche rien, tu vas te sentir bien après ! »*) ou un message d'encouragement.
     * Leur activité du jour apparaît directement en haut de l'écran d'accueil (*« Prisca a validé sa séance aujourd'hui »*) pour déclencher l'effet d'entraînement.
   * **Règle de désactivation :** si l'une des deux personnes retire l'étoile `★ Ami proche`, **les deux repassent automatiquement simples `Amis`**.

### 5.2. Cartes visuelles « Style Instagram » (Séance, Semaine, Mois) + Photos
Grâce à **Supabase Storage** (compression automatique côté client à ~100 Ko/image -> jusqu'à 10 000 photos gratuites dans le quota de 1 Go), chaque utilisateur peut :
1. **Ajouter une photo** sur sa sortie (paysage, montre, photo de groupe au Blablarun...).
2. **Générer automatiquement une Carte Visuelle (format Story / Post Instagram) :**
   * **Carte de Séance :** Photo (ou fond graphique Myrte) + Sport & Tag + Durée / Km / D+ / D- + Badge (*Séance validée*, *Séance sauvée malgré la fatigue*, ou *Nouveau cap atteint*).
   * **Carte Bilan de la Semaine (le dimanche) :** *« Semaine bouclée : 3/3 séances • 24 km • 450 m D+ • 1 séance sauvée »*.
   * **Carte Bilan du Mois :** Le récapitulatif mensuel complet avec les progrès réalisés.
   * Ces cartes s'affichent dans le fil des amis (avec likes motivants et commentaires) et peuvent être **téléchargées en image en 1 clic** pour les partager sur Instagram/WhatsApp si l'utilisateur le souhaite.

### 5.3. Les 5 types de Défis entre Amis (Équité procédurale même avec des niveaux ou sports différents)
Appuyés par l'étude de Stanford de **Shameli et al. (2017)** (`10.1145/3041021.3054172`, 2 500 défis analysés), la méta-analyse de **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`, *Effet Köhler*), l'essai randomisé d'**Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`, objectifs personnalisés) et **Boss et al. (2023)** (`10.1002/pchj.662`, risque de surcompensation), Myrte normalise les défis sur le **contrat personnel de chaque participant** avec un **plafond de sécurité anti-surentraînement** :

> **Positionnement scientifique retenu pour le mémoire :** *« Myrte ne cherche pas à prétendre que deux sports sont physiologiquement identiques ; il garantit une **équité procédurale** en évaluant chaque ami en pourcentage de son propre contrat hebdomadaire. »*

1. **Défi « Effort Relatif Pondéré » (Volume en km, en temps ou en D+ proportionnel à la base de chacun, avec Plafond Zone Verte à 110–115 %) :**
   * **Principe :** Si Axel court habituellement **25 km/semaine** et Prisca **50 km/semaine** ($2\times$ plus), le score individuel est calculé en pourcentage de son contrat personnel ($R_i = X_i / T_i$) : **2 km de Prisca = 1 km d'Axel = 4 % de leur contrat d'effort** !
   * **Garde-fou de design (Plafond de jeu anti-surenchère) :**
     * En **Mode Cagnotte / Relais d'équipe**, chacun apporte jusqu'à 100 % de sa part, plus un petit **Bonus Coup de Pouce plafonné à +10 % ou +15 % max** si le binôme a eu un imprévu.
     * En **Mode Duel d'Effort Relatif**, le score du défi est plafonné à **110 % – 115 % (« Zone Verte »)**. *Note méthodologique : ce plafond est un choix de design ludique pour éviter que le jeu ne récompense une surenchère de volume, et non un seuil médical.*
   * Fonctionne sur **la distance (km)** (même sport) ou sur **la durée prévue (minutes)** (sports différents, ex. Vélo vs Course).
2. **Défi « Contrat de Semaine / Relais de Constance » (Jetons de séances) :**
   * Chacun dispose d'autant de jetons que de séances dans sa routine (ex. 2 jetons pour un débutant, 5 jetons pour un confirmé). Le score du binôme est la moyenne des % de jetons validés (séances faites ou adaptées).
3. **Défi « Bingo d'Équilibre Configurable » (5 cases multi-sports, incluant le Renforcement musculaire) :**
   * Une grille hebdomadaire de **5 cases personnalisables** valable quel que soit le sport ou le niveau, pensée notamment pour **se motiver entre amis à ne pas zapper la séance de renforcement musculaire** sans jamais imposer du fractionné à un débutant :
     * **`[1. Séance principale / Endurance (EF)]`**
     * **`[2. Séance de Renforcement musculaire / Gainage]`**
     * **`[3. Séance Plaisir / Variété (ou Rythme / Côtes au choix)]`**
     * **`[4. Sortie Sociale (ex. Blablarun) ou Extérieur]`**
     * **`[5. Séance Souple / Récupération + Encourager un ami]`**
   * Deux amis qui font 2 et 5 séances de sports différents peuvent tous les deux faire **5/5 (Bingo)** !
4. **Défi « Caps Croisés » (Chacun son défi, même échéance) :**
   * Chacun choisit son défi personnel sur la même période (ex. *Axel : passer 3 tractions* / *Ami : courir 10 km*) avec des jalons intermédiaires, et on suit la barre de progression en % de chacun côte à côte.
5. **Défi « Gestion Intelligente des Imprévus » :**
   * Valorise le fait que chaque séance prévue donne lieu à une **décision explicite et adaptée** (faite, adaptée, décalée ou repos raisonnable en cas de douleur/maladie) plutôt qu'à un oubli ou un abandon de l'application.

---

## 6. Parcours Bêta Unifié (`T0 -> J14 -> J28`) intégré dans l'application

Pour que **chaque personne inscrite** (y compris les amis invités en cours de route) soit exploitable scientifiquement dans le mémoire :
1. **Inscription (J1 de l'utilisateur) :** Consentement RGPD (2 cases) + mini-questionnaire `T0` directement intégré dans l'onboarding de Myrte (2 minutes, même compte, zéro perte).
2. **À `J+14` (14 jours après son inscription) :** Carte interactive directement dans Myrte (3 questions rapides en 1 minute sur la simplicité et les premiers ajustements).
3. **À `J+28` (28 jours après son inscription) :** Carte bilan `T1` directement dans Myrte.
4. **Au-delà de `J+28` :** Utilisation libre et continue sans blocage (permettant de mesurer la **rétention spontanée post-protocole**), avec un court point bonus facultatif à `J+60`.

---

## 7. Définition Figée des KPI Utilisateur & Dashboard Admin (Mémoire)

Pour que l'analyse du mémoire soit irréprochable, les formules de tous les KPI sont figées dès maintenant :

### 7.1. Ce que voit l'utilisateur dans son espace (Retour factuel de progression)
1. **Taux de Régularité Hebdomadaire & Mensuel ($A$) :**
   $$A = \frac{\text{Séances prévues réalisées (comme prévu ou adaptées)}}{\text{Séances prévues arrivées à échéance}}$$
   *(Note : une séance décalée dans la semaine est comptabilisée selon son état final en fin de semaine).*
2. **Activité Maintenue par Adaptation ($D$) :**
   * *« 3 séances prévues ont été réalisées sous une forme adaptée ce mois-ci, représentant **2h10 et 18 km d'activité maintenue** »* (formulation factuelle irréprochable, sans inventer de contre-factuel).
3. **Progression sur ses Objectifs :**
   * **Objectif de Régularité (Obligatoire)** + **Objectif de Cap sportif (Optionnel, ex. `2/3 tractions` ou `8/10 km`)** + **Objectif Bien-être (Optionnel)**.
4. **Compteur d'Interactions Sociales & Encouragements :**
   * *« Tu as envoyé X encouragements ce mois-ci, et Y séances d'amis proches ont été réalisées ou adaptées dans les 24h suivant un boost ou une réaction `🔥 Ça me motive` ! »*.

### 7.2. Ce que voit l'Admin dans le Dashboard Chercheur (`/admin`)
1. **Double suivi du Contrat de la Semaine (Contrat initial du lundi vs Contrat révisé en cours de semaine) :**
   * Pour éviter tout biais si un utilisateur baisse son contrat le vendredi soir, la base enregistre le `initial_weekly_contract` (figé le lundi à 00h00) et le `revised_weekly_contract`, et affiche les deux scores dans l'export recherche.
2. **Les 5 KPI Analytiques du Mémoire :**
   * **KPI 1 (Adhérence au plan $A$) :** % de séances prévues terminées (comme prévu ou adaptées), avec distinction `En groupe (ex. Blablarun)` vs `À deux` vs `En solo`.
   * **KPI 2 (Taux d'adaptation $D$ et Taux de replanification réussie $R$) :** part des séances réalisées sous forme adaptée ($D$) et part des séances décalées qui ont finalement été réalisées avant la fin de la semaine ($R$).
   * **KPI 3 (Séquence temporelle SOS `J'ai la flemme`) :** Nombre de SOS envoyés -> Délai médian de réponse des Amis proches `★` -> Issue finale de la séance (`Faite`, `Adaptée`, `Décalée`, `Annulée`).
   * **KPI 4 (Entonnoir & Rétention Bêta) :** Suivi complet des trajectoires (`Inscrits T0` -> `Actifs S1` -> `Point J14` -> `Bilan J28` -> `Actifs spontanés à J60`), incluant l'analyse des abandons éventuels.
   * **KPI 5 (Perception UX & Pression sociale) :** Scores aux questions `J14` et `T1` (dont l'item de contrôle : *« Ce défi / ce cercle m'a donné envie de bouger sans me mettre la pression »* de 1 à 5).

---

## 8. Cas Particuliers Anticipés & Garde-fous UX

Pour éviter tout point de blocage pendant les 4 semaines de test (et au-delà), les 5 cas suivants sont prévus dès la conception :

### 8.1. Mode « Semaine en Pause / Semaine Allégée » (Vacances, déplacement pro, coup de fatigue prolongé)
* **Problème :** Si un utilisateur part en déplacement, est en congés ou ne peut pas pratiquer pendant une semaine entière, une application classique fait chuter son taux de régularité et fait échouer le défi de son binôme.
* **Solution dans Myrte :** Un bouton **`[ ⏸️ Adapter ma semaine (Pause / Semaine allégée) ]`** permet de réduire temporairement le contrat de la semaine (ex. passer de 4 à 1 séance, ou mettre la semaine en pause) sans que cela soit compté comme des séances annulées et en ajustant automatiquement le contrat du défi d'équipe.

### 8.2. Ajout de « Séance Spontanée » (et substitution intelligente)
* **Problème :** Il fait beau le samedi et l'utilisateur part faire du vélo ou une marche non prévue dans sa routine.
* **Solution dans Myrte :** Le bouton **`[ ➕ Séance spontanée ]`** permet de l'enregistrer en 3 secondes, avec une question intelligente : *« Est-ce une séance bonus en plus de ta semaine, ou remplace-t-elle une séance prévue (ex. ta sortie de dimanche) ? »*.

### 8.3. Lien d'invitation « Pré-connecté » (Zéro syndrome de la page blanche)
* **Problème :** Un nouvel utilisateur qui crée son compte et arrive sur un onglet Cercle vide risque d'oublier d'ajouter ses amis.
* **Solution dans Myrte :** Chaque utilisateur dispose d'un **lien d'invitation personnel** (ex. `myrte.app/invite/AXEL-xxx` avec option *« Inviter comme Ami »* ou *« Inviter comme Binôme / Ami proche ★ »*). Dès que l'invité termine son inscription, le lien entre les deux comptes est créé automatiquement !

### 8.4. Confidentialité granulaire par Objectif et par Séance
* Certains objectifs (comme *« Perdre 3 kg »*) peuvent être personnels pour certains utilisateurs, tandis que d'autres adorent partager leurs paliers (*« -3 kg atteints ! »*).
* Sur chaque objectif et chaque séance, un sélecteur de visibilité en 1 clic permet de choisir : **`🔒 Privé (Moi seul)`**, **`★ Amis proches uniquement`**, ou **`👥 Tous mes Amis`**.

### 8.5. Politique de Notifications Sobres (Zéro harcèlement algorithmique)
Conformément au Livrable 1 (où 9 répondants sur 19 rejetaient les notifications intrusives) et à **Kidman et al. (2024)** :
* **Aucune notification quotidienne culpabilisante** du type *« Tu n'as pas encore fait de sport aujourd'hui ! »*.
* **Uniquement 3 notifications à haute valeur :**
  1. **Alertes sociales temps réel des proches :** SOS *« J'ai la flemme »* d'un Ami proche `★`, réception d'un boost, commentaire ou réaction `🔥 Ça me motive` sur une sortie.
  2. **Rappel doux du dimanche soir** (uniquement s'il reste des séances de la semaine non cochées) : *« Valide ta semaine en 10 secondes pour générer ta carte bilan ! »*.
  3. **Jalons Bêta (`J+14` et `J+28`)**.

---

## 9. Identité Utilisateur, Parcours d'Inscription (Onboarding) & Architecture des Écrans

### 9.1. Identité : Prénom + Nom (comme sur Strava) dans l'App, et Anonymisation automatique (`P01`) pour le Mémoire
* **Dans l'application (entre utilisateurs) :** On utilise le **Prénom + Nom (ou initiale du nom, ex. `Axel Momper` ou `Prisca M.`) + Photo de profil/Avatar**, exactement comme sur Strava. C'est indispensable pour que des amis ou des membres d'un groupe de course (ex. *U&Run*) se reconnaissent immédiatement sans devoir deviner qui se cache derrière un pseudo obscur.
* **Dans l'export recherche du mémoire (RGPD) :** Chaque compte possède en base un identifiant d'étude interne (`P01`, `P02`, `P03`...). Lorsque vous exportez les données depuis le Dashboard Admin pour rédiger votre mémoire Epitech, les vrais noms sont automatiquement remplacés par `P01`, `P02` !

### 9.2. Le Parcours d'Inscription & Onboarding Bêta (en 4 étapes fluides, moins de 2 minutes)
Lorsqu'un utilisateur ouvre Myrte pour la première fois (via le lien normal ou via un **lien d'invitation d'un ami** `myrte.app/invite/...`) :

* **Étape 1 : Compte & Consentement Bêta (30 sec)**
  * Saisie : `Prénom`, `Nom`, `Email`, `Mot de passe` (et photo de profil optionnelle).
  * Validation des cases de consentement éclairé Bêta RGPD.
* **Étape 2 : Mini-Profil Initial `T0` intégré (30 sec)**
  * Tranche d'âge + Rythme moyen sur les 4 dernières semaines (à titre de contexte initial) + Principaux obstacles habituels (*Fatigue, Travail, Manque de temps, Flemme*) + les 3 questions rapides d'auto-évaluation (1 à 5).
* **Étape 3 : Mes Objectifs (30 sec)**
  * **1 Objectif de Régularité (Obligatoire)** : ex. *« 3 séances par semaine »*.
  * **Optionnel (en 1 clic) : +1 Objectif de Cap sportif** (ex. *Courir 10 km*, *Passer 3 tractions*) et/ou **+1 Objectif Bien-être** (ex. *Remise en forme / Affûtage*, *Bouger chaque semaine*), avec choix de l'échéance (*À mon rythme / Période souple / Date précise*).
* **Étape 4 : Ma Semaine-Type & Mon Cercle (30 sec)**
  * L'utilisateur sélectionne ses sports principaux (*Course, Trail, Vélo, Piscine, Marche, Renfo, Autre*) et configure ses créneaux habituels (ex. *Mercredi • 19h00 • Course Blablarun 8 km En groupe* ; *Vendredi • Après le travail • Course EF 45 min Solo* ; + *1 Renfo 30 min libre dans la semaine*).
  * S'il est venu via le lien d'invitation d'un ami (ex. Axel), son ami est **déjà affiché et pré-connecté** ! Sinon, un bouton lui permet de partager son propre lien d'invitation sur WhatsApp.

---

### 9.3. Les 5 Écrans Principaux de l'Application (Navigation Mobile en bas & Sidebar sur PC)

L'application comporte **5 onglets clairs** (barre de navigation fixe en bas sur smartphone PWA, menu latéral à gauche sur écran PC) :

#### Écran 1 : `🏠 Aujourd'hui / Ma Semaine` (Écran d'accueil)
* **En haut :** Bandeau discret d'émulation des `Amis proches ★` (*« 🔥 Prisca a validé sa sortie Course EF aujourd'hui »* ou alerte rouge si un ami proche a envoyé un **`🆘 J'ai la flemme`** pour le rebooster en 1 clic).
* **Au centre : Mes cartes de séances de la semaine** (pré-remplies par la routine) :
  * Sur la séance du jour : les boutons d'action en 1 geste (**`✅ Fait`**, **`📈 Fait +`**, **`🔄 Adapté`**, **`📅 Décalé`**, **`🆘 J'ai la flemme`**).
  * En validant une séance : ouverture d'un petit tiroir rapide (3 secondes) pour ajuster si besoin les km/durée/D+, ajouter le ressenti, une photo optionnelle, et générer la **Carte visuelle style Instagram**.
* **En bas de l'écran :** Bouton **`➕ Ajouter une séance spontanée`** et bouton **`⏸️ Adapter ma semaine (Pause / Allégée)`** (et le dimanche soir : la **Carte de Rattrapage rapide**).

#### Écran 2 : `👥 Mon Cercle & Défis` (L'espace social)
* **Sous-onglet 1 : Le Fil des Proches**
  * Les cartes de sorties validées, les cartes bilans de la semaine et les paliers d'objectifs atteints par mes `Amis` et `Amis proches ★` (avec photos).
  * Boutons de réaction rapide (**`🔥 Ça me motive !`**, **`💪 Solide la régularité !`**, **`👏 Bien joué d'avoir adapté !`**) et espace **Commentaires** entre amis.
* **Sous-onglet 2 : Nos Défis Équitables**
  * Vue en direct du défi en cours avec ses amis :
    * Jauge du **Défi à Effort Relatif Pondéré** (ex. *Axel : 20/25 km = 80 %* vs *Prisca : 42/50 km = 84 %*, plafond Zone Verte à 110–115 %).
    * Ou grille des **5 cases du Bingo d'Équilibre** (avec la case *Renforcement musculaire* à cocher !).
    * Ou barres des **Caps Croisés** (*3 tractions* vs *10 km*).
* **Sous-onglet 3 : Gérer mes Amis (`Amis` & `Amis proches ★`)**
  * Bouton **`Partager mon lien d'invitation`**, demandes reçues, et étoile `★ Ami proche` (réciproque : si l'un décoche l'étoile, les deux redeviennent simples Amis).

#### Écran 3 : `🎯 Mes Objectifs & Ma Routine`
* **Mes Objectifs actifs :** barres de progression visuelles sur mes objectifs (Régularité + Cap sportif ex. `2/3 tractions` + Bien-être), bouton pour mettre à jour un cap ou créer un nouvel objectif.
* **Ma Semaine-Type :** édition ultra-simple de mes créneaux habituels (ajout/modification d'un sport, des tags `EF / Fractionné / Blablarun`, des km/durée/D+/D- pré-remplis, et du mode `Solo / À deux / En groupe`).

#### Écran 4 : `📊 Bilan & Progression` (Mes KPI personnels)
* **Mes 4 compteurs factuels de progression :**
  1. **Taux de Régularité ($A$)** du mois et évolution vs mois précédent.
  2. **Activité maintenue grâce à l'adaptation ($D$)** (ex. *« 3 séances adaptées = 2h10 et 18 km maintenus »*).
  3. **Volume cumulé par sport** (Séances, Heures, Km, D+/D-).
  4. **Compteur d'encouragements & d'inspiration sociale**.
* **Générateur de Carte Bilan (Semaine & Mois) :** carte visuelle format Story Instagram prête à être partagée dans le Cercle ou téléchargée en image.
* **Analyse intelligente de mes créneaux :** *« Ton créneau du mercredi en groupe (Blablarun) est tenu à 100 %, tandis que ton créneau du jeudi soir saute 1 fois sur 2 par fatigue : veux-tu le passer en séance courte ou le décaler au samedi ? »*.

#### Écran 5 : `👤 Profil & Bêta` (et `🛠️ Admin` pour votre compte)
* Paramètres du profil (Prénom, Nom, Photo), préférences de confidentialité, téléchargement de ses données JSON et retrait de l'étude en 1 clic.
* **Cartes des jalons Bêta (`J+14` et `J+28`)** quand l'échéance arrive.
* **Accès au Dashboard Admin (`/admin`, visible uniquement par Axel) :**
  * Graphe visuel des cercles d'amis, entonnoir Bêta (`T0 -> J14 -> J28 -> J60`), tableau complet des 5 KPI du mémoire (avec double score Contrat du lundi vs Contrat révisé), et bouton **`Exporter les données pseudonymisées (P01..Pxx) pour le Livrable 3`**.


