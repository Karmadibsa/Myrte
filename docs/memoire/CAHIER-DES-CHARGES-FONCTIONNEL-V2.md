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

### Catégorie C : Objectifs de Bien-être & Transformation Rendus 100 % Factuels (Outcome Goals — Optionnel)
Pour éviter un objectif flou du type *« Je veux être plus en forme »* impossible à mesurer, Myrte s'appuie sur la méthode d'opérationnalisation fonctionnelle (**Stratford et al., 1995**, *Patient-Specific Functional Scale - PSFS* ; **Locke & Latham, 2002**) : dès que l'utilisateur choisit un objectif de bien-être, il choisit **son repère concret de la vie réelle** évalué de **1 à 10** à `J0`, `J14` et `J28` (ou en kilos/chiffres) :
* **Exemples de repères concrets proposés en 1 clic (ou personnalisables) :**
  1. *« Monter plusieurs étages d'escaliers sans être essoufflé »* (Noté de `1/10` à `10/10` à `J0`, `J14`, `J28`).
  2. *« Jouer au foot / courir avec mon enfant sans fatiguer »* (Noté de `1/10` à `10/10`).
  3. *« Finir ma journée de travail avec encore de l'énergie »* (Noté de `1/10` à `10/10`).
  4. *« Faire ma boucle habituelle avec une sensation d'aisance respiratoire »* (Évolution du ressenti sur le même parcours).
  5. *« Perte de poids / Affûtage : -X kg »* (Suivi factuel de l'avancement vers la cible, ex. `-1,5 kg / -3 kg`).
  6. *« Prévention & Équilibre : Maintenir au moins 1 séance de renforcement ou mobilité chaque semaine »*.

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

### 5.3. Les 5 types de Défis entre Amis (Défis équitables même avec des niveaux ou sports différents)
Appuyés par l'étude de Stanford de **Shameli et al. (2017)** (`10.1145/3041021.3054172`, 2 500 défis analysés), la méta-analyse de **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`, *Effet Köhler*), l'essai randomisé d'**Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`, objectifs personnalisés) et **Boss et al. (2023)** (`10.1002/pchj.662`, risque de surcompensation), Myrte normalise les défis sur le **contrat personnel de chaque participant** avec un **plafond de sécurité anti-surentraînement** :

> **Positionnement scientifique retenu pour le mémoire :** *« Myrte ne cherche pas à prétendre que deux sports sont physiologiquement identiques ; il garantit une **règle du jeu équitable** en évaluant chaque ami en pourcentage de son propre contrat hebdomadaire. »*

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

## 6. Parcours Bêta Unifié (`J0 -> J14 -> J28`) & Formulaire Longitudinal Unique, Dynamique et 100 % Intégré dans l'App (4 à 5 min)

Pour pouvoir comparer scientifiquement l'évolution de chaque participant entre son arrivée (`J0`), le point à 2 semaines (`J14`) et le bilan à 4 semaines (`J28`), **les 3 questionnaires reposent exactement sur la même grille de base (4 à 5 minutes)** :
* **100 % intégré nativement dans l'application (zéro Google Forms ni lien externe) :** Le formulaire s'affiche directement sous forme d'écran natif fluide dans Myrte. Cela garantit un taux de réponse maximal et relie automatiquement les réponses `J0`, `J14` et `J28` à l'identifiant d'étude (`P01`) en base de données Supabase sans ressaisie d'e-mail.
* **Formulaire dynamique personnalisé selon ce que l'utilisateur a déclaré à `J0` :** Le formulaire injecte automatiquement dans les questions les **intitulés exacts des objectifs et du repère concret** que la personne a choisis lors de son inscription (ex. *« À ton inscription, tu as choisi comme repère : "Monter mes 3 étages d'escaliers sans être essoufflé". Où en es-tu aujourd'hui de 1 à 10 ? »*).

### 6.1. Le Socle Commun de Questions posées à `J0`, `J14` et `J28`
1. **Volet A — Habitudes d'organisation, adaptation & ressenti (7 questions notées de 1 à 5, identiques à `J0`, `J14` et `J28`) :**
   * *A1 (Planification).* J'ai l'habitude de planifier précisément mes jours et créneaux de sport à l'avance (`1 Pas du tout d'accord` à `5 Tout à fait d'accord`).
   * *A2 (Anticipation d'obstacle).* J'anticipe à l'avance une solution de secours quand j'ai un imprévu (travail, fatigue, météo) (`1 à 5`).
   * *A3 (Flexibilité).* Quand ma séance prévue saute, j'arrive facilement à la décaler ou à faire une séance plus courte plutôt que d'abandonner ma semaine (`1 à 5`).
   * *A4 (Culpabilité — score inversé).* Quand je rate une séance ou que je lève le pied, je culpabilise et j'ai l'impression d'avoir gâché ma semaine (`1 à 5`).
   * *A5 (Autonomie / Plaisir).* Je fais du sport parce que ça me fait du bien et que j'en ai envie, pas par contrainte (`1 à 5`).
   * *A6 (Compétence perçue).* Je me sens capable de tenir mon rythme sportif sur la durée, même les semaines chargées (`1 à 5`).
   * *A7 (Lien social).* Je me sens entouré(e) et soutenu(e) par mes proches/amis dans ma pratique sportive (`1 à 5`).
2. **Volet B — Suivi factuel et dynamique de ses 3 Objectifs personnels (présent à `J0`, `J14` et `J28`) :**
   * *B1 (Régularité).* Nombre moyen de séances par semaine visé (à `J0`) et ressenti de tenue de son contrat hebdomadaire (`1 à 10` à `J0`, `J14`, `J28`).
   * *B2 (Cap sportif dynamique).* L'application affiche l'objectif de cap sportif déclaré par l'utilisateur (ex. *Courir 10 km*, *Passer 3 tractions*, *400 m D+*) : saisie de la valeur actuelle + auto-évaluation d'avancement de **`1 à 10`**.
   * *B3 (Bien-être / Transformation opérationnalisé dynamique — PSFS, Stratford et al., 1995).* L'application ré-affiche **la phrase exacte du repère concret du quotidien** choisi par l'utilisateur à `J0` (ex. *Monter les escaliers sans être essoufflé / Jouer au foot avec mon enfant sans fatiguer / Énergie en fin de journée*) : notation de **`1 à 10`** à `J0`, `J14` et `J28` (permettant de calculer la progression factuelle en points entre les 3 jalons, complétée par le delta en kg/cm si un objectif de poids/affûtage a été choisi).
3. **Volet C — Évaluation de l'application Myrte, de la saisie et du Cercle social (activé à `J14` et `J28`) :**
   * *C1.* Temps et effort ressentis pour valider mes séances au quotidien (`1 Très léger` à `5 Trop lourd`).
   * *C2.* Utilité perçue des fonctions d'adaptation (`Adapté`, `Décalé`, `Repos choisi`) et de la *Zone Verte (80–110 %)* (`1 à 5`).
   * *C3.* Dans quelle mesure le Cercle d'amis, le bouton *Coup de mou* et les Défis à effort relatif m'ont-ils donné envie de bouger (`1 à 5`) ?
   * *C4.* Ai-je ressenti une pression sociale négative ou un sentiment d'injustice dans les défis (`1 Pas du tout` à `5 Beaucoup`) ?
   * *C5.* Note globale d'aide apportée par Myrte (`0 à 10`) + **1 exemple concret** d'une séance sauvée/adaptée + **1 chose à garder / 1 chose à améliorer**.

### 6.2. Mécanisme de Complétion Garantie
* **À `J0` (Inscription) :** Intégré au parcours d'arrivée.
* **À `J+14` :** Modale plein écran à l'ouverture de l'app avec **1 seul joker de report de 24h** (*« Me le rappeler demain »*).
* **À `J+28` :** Modale plein écran qui **débloque en récompense immédiate la Grande Carte Bilan du Mois et le Dashboard complet des 4 semaines** !
* **Au-delà de `J+28` :** Utilisation libre et continue sans blocage (avec un point bonus facultatif à `J+60`).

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

### 8.2. Ajout d'une Activité le Dimanche (Séance Spontanée vs Remplacement d'une Séance Prévue)
* **Scénario concret :** L'utilisateur a prévu **4 séances** dans sa semaine. Le dimanche, il va faire une **marche de 45 minutes**. Comment Myrte gère-t-il cela ?
* **Cas A — Il a déjà validé ses 4 séances prévues de la semaine :**
  * Il clique sur `Ajouter une séance` -> sélectionne `Marche • 45 min`.
  * Myrte l'enregistre comme **5e séance (Séance Bonus Spontanée)** : sa semaine affiche **4/4 séances prévues (100 % de régularité) + 1 séance bonus (+45 min ajoutées à son volume du mois et à ses défis)**.
* **Cas B — Il n'avait fait que 3 séances sur 4 et il lui restait 1 séance prévue non faite (ex. une course qu'il n'avait pas eu l'énergie de faire) :**
  * Dès qu'il ajoute sa `Marche de 45 min`, Myrte lui demande en 1 clic :
    1. **`[ Utiliser cette Marche de 45 min pour valider / adapter ma 4e séance prévue ]`** -> Sa 4e séance passe en `Adaptée (Remplacée par Marche 45 min)` et il boucle sa semaine à **4/4 (100 %)** !
    2. **`[ L'ajouter à part comme séance spontanée ]`**.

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

### 9.3. Règle Design Stricte : ZÉRO Émoji dans l'Interface (100 % Icônes Vectorielles SVG)
* **Aucun émoji Unicode** ne doit apparaître dans l'interface de l'application (les émojis changent d'aspect selon Android/iOS/Windows et font amateur).
* **100 % des icônes sont des icônes vectorielles SVG propres et homogènes** (bibliothèque `Lucide Icons` / `Phosphor Icons` en trait fin `stroke-width: 2px`, aux couleurs de la charte Myrte) :
  * Icônes SVG dédiées pour chacun des 7 sports (`Footprints` / Coureur, `Mountain` pour le Trail, `Bike` pour le Vélo, `Waves` pour la Piscine, `Dumbbell` pour le Renforcement, `Compass` pour la Marche, `Sparkles` pour Autre).
  * Icônes SVG pour les statuts de séance (`CheckCircle2` = Fait, `TrendingUp` = Fait +, `RefreshCw` = Adapté, `CalendarClock` = Décalé, `Moon` = Repos choisi, `Zap` / `BellRing` = SOS Coup de mou).
  * Icônes SVG pour les réactions sociales (`Flame` = Ça me motive, `Award` = Solide la régularité, `HeartHandshake` = Bien joué d'avoir adapté) et `Star` pour Ami proche.

---

### 9.4. Les 5 Écrans de l'Application Utilisateur (`apps/web`) vs Le Site Admin PC Séparé (`apps/admin`)

#### Séparation stricte App Utilisateur / Site Admin :
* **Application Utilisateur (`apps/web`, Mobile PWA & PC) :** Vous utilisez **exactement la même application que tous les autres participants**, sans aucun menu ou bouton Admin visible qui alourdirait votre interface.
* **Site Web Admin séparé (`apps/admin`, pensé pour PC avec compatibilité mobile) :** Déployé sur une URL distincte et sécurisée (ex. `admin-myrte.netlify.app`), connecté à la même base de données Supabase, réservé uniquement à votre compte chercheur pour visualiser les graphes d'amis, suivre l'entonnoir Bêta (`T0 -> J14 -> J28`) et exporter les KPI du mémoire.

#### Les 5 Onglets de l'Application Utilisateur (`apps/web`) :

1. **Onglet 1 : `Aujourd'hui / Ma Semaine` (Icône SVG `CalendarCheck`)**
   * **En haut :** Bandeau discret d'activité du jour de mes `Amis proches` (icône SVG `Star`) ou alerte si un ami proche a déclenché le bouton **`Coup de mou / Besoin d'un boost`** (icône SVG `Zap`) pour lui répondre en 1 clic.
   * **Au centre : Mes cartes de séances de la semaine** (pré-remplies par la routine) :
     * Sur la séance du jour : les boutons d'action en 1 geste (`Fait`, `Fait +`, `Adapté`, `Décalé`, `Repos choisi`, `Coup de mou`).
     * **Droit à l'erreur :** sur toute séance déjà validée, un bouton discret (`Icône Crayon : Modifier ma saisie`) permet de corriger un clic fait par erreur (ex. changer `Fait` en `Adapté` ou corriger les kilomètres).
     * En validant une séance : tiroir rapide (3 secondes) pour ajuster km/durée/D+/D-, indiquer le ressenti, ajouter une photo optionnelle, et générer la **Carte visuelle format Story/Post**.
   * **En bas de l'écran :** Bouton `Ajouter une séance spontanée` (icône `PlusCircle`) et bouton `Adapter ma semaine (Pause / Allégée)` (icône `SlidersHorizontal`), plus la carte de **Rattrapage rapide** le dimanche soir.

2. **Onglet 2 : `Mon Cercle & Défis` (Icône SVG `Users`)**
   * **Sous-onglet 1 : Le Fil des Proches & Publications Libres**
     * **Bouton `Publier dans mon Cercle` (en haut du fil) :** permet de publier un **Post libre** même en dehors d'une séance (partager une découverte de parcours, une photo, une question comme *« Qui vient au Blablarun mercredi soir ? »*, un nouveau matériel ou un conseil), avec visibilité au choix (`Tous mes Amis` ou `Amis proches uniquement`).
     * Cartes automatiques de sorties validées, cartes bilans de la semaine et paliers d'objectifs atteints par mes `Amis` et `Amis proches` (avec photos).
     * Boutons de réaction avec icônes SVG (`Flame : Ça me motive`, `ShieldCheck : Solide la régularité`, `ThumbsUp : Bien joué d'avoir adapté`) et espace **Commentaires** entre amis (avec modification/suppression).
   * **Sous-onglet 2 : Nos Défis Équitables**
     * Vue en direct du défi en cours (Jauge **Effort Relatif Pondéré** `25 km vs 50 km` plafonnée à 110–115 %, grille **Bingo d'Équilibre** avec la case *Renforcement musculaire*, et **Caps Croisés**).
   * **Sous-onglet 3 : Rechercher & Gérer mes Amis (`Amis` & `Amis proches`)**
     * **Comment trouver et ajouter un ami (4 méthodes simples comme sur Strava) :**
       1. **Barre de recherche par `Prénom` ou `Nom`** (ex. taper *« Prisca »* affiche les profils correspondants avec leur photo de profil et le bouton `[ Ajouter en ami ]`, sans jamais afficher leur adresse e-mail privée).
       2. **Lien d'invitation direct** partageable en 1 clic sur WhatsApp / SMS / Instagram (qui connecte automatiquement les deux comptes dès l'inscription).
       3. **QR Code personnel** affichable sur son téléphone (ultra-pratique le mercredi soir après le *U&Run* pour s'ajouter en 2 secondes !).
       4. **Suggestions « Amis en commun »** (ex. *« Vous avez 2 amis en commun avec Lucas »*).
     * Gestion de l'icône `Star (Ami proche)` (réciproque : nécessite l'accord des deux, et si l'un la retire, les deux redeviennent simples Amis).

3. **Onglet 3 : `Objectifs & Routine` (Icône SVG `Target`)**
   * **Mes Objectifs actifs (CRUD complet : Créer, Lire, Modifier, Archiver/Supprimer) :** barres de progression sur l'objectif de Régularité (obligatoire), de Cap sportif (`2/3 tractions`, `10 km`) et de Bien-être factuel (noté de 1 à 10 sur son repère concret comme *monter les escaliers sans être essoufflé*).
   * **Ma Semaine-Type (CRUD complet) :** édition rapide des créneaux habituels ou souples (7 sports, tags `EF / Fractionné / Blablarun`, km/durée/D+/D- pré-remplis, mode `Solo / À deux / En groupe`).

4. **Onglet 4 : `Bilan & Statistiques` (Icône SVG `BarChart3`) — Le Dashboard de Progression Personnel**
   * **1. Les 4 Cartes KPI en haut :**
     * Taux de régularité ($A$) du mois et évolution vs mois précédent.
     * Activité maintenue par adaptation ($D$) (ex. *« 3 séances adaptées = 2h10 et 18 km maintenus »*).
     * Volume total cumulé (Séances, Heures, Km, D+/D-) avec filtre par sport.
     * Compteur d'encouragements & d'inspiration sociale.
   * **2. Graphique d'évolution semaine par semaine (`S1 -> S2 -> S3 -> S4...`) :**
     * Barres visuelles propres montrant la constance hebdomadaire (séances *Faites*, *Faites +*, *Adaptées* et *Bonus*) et la progression du volume.
   * **3. Courbe d'évolution de ses Objectifs (`J0 -> J14 -> J28`) :**
     * Visualisation de sa progression sur ses caps sportifs (ex. `0 -> 2 -> 3 tractions`, record de distance) et sur son repère concret de bien-être (ex. *Aisance dans les escaliers : passé de 4/10 à 8/10*).
   * **4. Analyse intelligente de ses créneaux & contextes :**
     * Comparaison automatique `En groupe` vs `À deux` vs `En solo` et repérage des créneaux qui sautent le plus souvent pour proposer un ajustement en 1 clic.
   * **5. Générateur de Carte Bilan (Semaine & Mois)** téléchargeable en image et partageable.

5. **Onglet 5 : `Profil` (Icône SVG `User`)**
   * Paramètres du profil (`Prénom`, `Nom`, Photo, Mot de passe), préférences de confidentialité par défaut, export JSON RGPD et retrait de l'étude.

---

## 10. Règles Complémentaires (Cycle de vie des Défis, Mode Hors-Ligne & Modération)

Pour que le cahier des charges couvre 100 % des situations techniques et fonctionnelles :

### 10.1. Cycle de vie exact d'un Défi entre Amis
* **Qui peut lancer un défi ?** Tout utilisateur peut inviter **1 à 5 amis** dans un défi (et le modifier ou l'arrêter).
* **Durée du défi :** Au choix lors de la création : **1 semaine (du Lundi 00h00 au Dimanche 23h59)** ou **4 semaines (1 mois)**.
* **Que se passe-t-il si on crée un défi en milieu de semaine (ex. un mercredi) ?** Le créateur choisit entre :
  * *« Démarrer dès aujourd'hui (en prenant en compte toutes les séances déjà faites depuis lundi) »* -> recommandé pour ne pas attendre !
  * *« Démarrer lundi prochain »*.

### 10.2. Mode Hors-Ligne (Offline PWA) & Réinitialisation de mot de passe
* **Fonctionnement sans réseau (forêt / trail / piscine) :** Grâce au cache local (`Dexie / IndexedDB`), un utilisateur peut ouvrir Myrte et valider sa séance même sans réseau 4G/5G ; la synchronisation avec Supabase se fait automatiquement dès que le téléphone retrouve du réseau.
* **Mot de passe oublié :** Lien standard *« Mot de passe oublié ? »* sur l'écran de connexion envoyant un lien sécurisé Supabase Auth par e-mail.

### 10.3. Gestion des Photos, Posts, Commentaires entre Non-Amis et Blocage (Sécurité & RGPD)
* **Photos :** Compressées automatiquement dans le navigateur en format `WebP` (max `1080px`, ~80 à 100 Ko par photo) avant stockage dans le bucket privé `Supabase Storage`. L'utilisateur peut supprimer sa photo à tout moment en 1 clic.
* **Posts & Commentaires (dont gestion de la visibilité entre non-amis, ex. Prisca et un collègue sous un post d'Axel) :**
  * **Que se passe-t-il si Axel publie un post (ou une séance) visible par ses Amis, et que Prisca et un collègue d'Axel commentent alors qu'ils ne sont pas amis entre eux ?** L'utilisateur dispose d'un réglage clair dans ses **Préférences de confidentialité (`Onglet 5 : Profil`)**, complété par une option par commentaire :
    1. **Mode par défaut (« Salon convivial sous mes posts », comme sur Strava) :** Toute personne autorisée par Axel à voir son post voit les commentaires et encouragements publiés sous ce post (avec uniquement le `Prénom + Initiale` de l'auteur du commentaire), **mais sans que le collègue puisse cliquer ou accéder au profil, aux séances ou aux objectifs de Prisca** s'ils ne sont pas amis entre eux.
    2. **Mode « Commentaires cloisonnés entre non-amis » (activable en 1 clic dans les Préférences du Profil) :** Si Axel active cette option, chaque lecteur ne voit sous les publications d'Axel que les commentaires d'Axel et ceux des personnes avec qui il est lui-même ami (le collègue ne voit pas le commentaire de Prisca).
    3. **Option « Commentaire privé pour l'auteur uniquement » (icône cadenas au moment d'écrire un commentaire) :** En écrivant un commentaire sous la séance ou le post d'un ami, on peut cocher en 1 clic *« Visible uniquement par [Axel] »* pour glisser un mot personnel sans que les autres amis ou collègues de l'auteur puissent le lire.
  * L'auteur d'un post ou d'un commentaire peut le modifier ou le supprimer en 1 clic à tout moment, et l'auteur d'un post peut supprimer tout commentaire sous sa publication.
* **Blocage / Retrait d'un ami :** Retirer ou bloquer un utilisateur coupe immédiatement la visibilité mutuelle des séances, des posts, des commentaires et des défis en cours.

---

## 11. Exigences de Qualité : Design Premium (Zéro « AI Slop »), Accessibilité Parfaite, CRUD Complet & Sécurité

### 11.1. Refonte Design Premium (« Zéro AI Slop »)
* Nous pouvons repartir de zéro sur toute l'interface utilisateur pour offrir un **rendu visuel haut de gamme, éditorial et sportif** (inspiré de *Strava*, *Linear*, *Apple Fitness* et *Gentler Streak*).
* **Interdictions strictes (« Anti-AI Slop ») :**
  * Zéro émoji dans l'interface (100 % icônes vectorielles SVG fines et cohérentes).
  * Zéro dégradé néon violet/bleu générique typique des interfaces générées par IA.
  * Zéro ombre baveuse ou carte surchargée de texte inutile.
* **Direction artistique :** Palette sobre à haut contraste (fond clair chaud / ardoise sombre nette, vert forêt/émeraude dynamique et orange terracotta/corail sportif pour l'énergie), typographie ultra-lisible (`Inter` / `Plus Jakarta Sans` avec chiffres tabulaires `tabular-nums` pour les kilomètres, temps et pourcentages), micro-animations sobres et fluides.

### 11.2. Accessibilité Parfaite (Conformité WCAG 2.1 AA / RGAA)
* **Contrastes vérifiés :** Ratio de contraste $\ge 4,5:1$ sur tous les textes et $\ge 3:1$ sur tous les composants graphiques et jauges.
* **Ne jamais reposer sur la couleur seule :** Chaque état de séance ou jauge combine **Couleur + Icône SVG + Libellé explicite** (parfait pour les daltoniens).
* **Cibles tactiles :** Tous les boutons sur mobile mesurent au minimum **`44 x 44 px`** pour être cliquables d'une main après une séance de sport.
* **Sémantique HTML & Clavier :** Navigation 100 % utilisable au clavier (`Tab`, `Enter`, `Escape` sur les modales avec `focus-trap`), attributs `aria-label` sur chaque bouton d'icône SVG, et vérification automatisée `axe-core` à 0 erreur sur tous les écrans.

### 11.3. CRUD Complet sur 100 % des Entités
Chaque élément créé par l'utilisateur dispose systématiquement des 4 opérations (**Créer, Lire, Modifier, Supprimer**) sans jamais se retrouver bloqué :
* **Séances** (modifier une séance validée par erreur, corriger la distance/durée, changer un tag, supprimer une séance ajoutée en double).
* **Créneaux de la Semaine-Type** (ajouter, modifier l'horaire/sport/distance de base, mettre en pause, supprimer).
* **Objectifs** (créer, mettre à jour sa progression, modifier l'échéance, archiver/supprimer).
* **Posts libres, Photos & Commentaires** (publier, éditer son texte, remplacer/supprimer une photo, supprimer un commentaire).
* **Amis, Amis proches & Défis** (inviter, accepter/refuser, activer/retirer l'étoile Ami proche, quitter ou supprimer un défi, bloquer).

### 11.4. Sécurité Maximale (Security by Design)
* **Row Level Security (RLS) stricte sur PostgreSQL/Supabase :** Aucune table n'est accessible publiquement ; un utilisateur ne peut lire les séances/posts d'un autre compte que s'il existe une ligne `accepted` dans `friendships` (et selon le niveau de visibilité choisi : `private`, `close_friends_only` ou `friends`).
* **Stockage Photos sécurisé :** Bucket Supabase Storage privé protégé par des règles RLS (seuls les amis autorisés peuvent charger l'image via URL signée/authentifiée).
* **Validation stricte des entrées (Zod + contraintes SQL) :** Protection contre toute injection XSS dans les posts/commentaires, limitation de taille des fichiers images et isolation totale du site Admin (`apps/admin`) protégé par rôle administrateur serveur + MFA.




