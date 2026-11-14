# Cahier des Charges Fonctionnel & Scientifique V2 : Myrte

**Statut :** Spécification de référence consolidée (Pré-développement V2 & Protocole Bêta MBA2 EPITECH)  
**Hébergement & Architecture :** Frontend PWA + Desktop (Netlify, 0 €) • Backend PostgreSQL, Auth, RPC & Storage (Supabase Free Tier, 0 €)  
**Cadre RGPD :** Bien-être, organisation et motivation personnelle (hors dispositif médical au sens du Règlement UE 2017/745 ; aucune donnée médicale ou pathologique collectée, et encadrement strict par consentement explicite, pseudonymisation `P01` et isolation RLS des données d'activité et de forme).

---

## 1. Philosophie du produit et ancrage scientifique

Myrte n'est ni un coach prescriptif qui impose des programmes d'entraînement, ni un réseau social de performance brute où les écarts de niveau rendent la comparaison décourageante.  
C'est une **application d'organisation souple, d'adaptation et de soutien choisi entre proches**, conçue pour des adultes autonomes (18 ans et plus, débutants en reprise ou pratiquants réguliers de 1 à 4+ séances/semaine) qui veulent tenir leur rythme malgré la fatigue, le travail et les imprévus.

### Les 8 piliers scientifiques du modèle Myrte V2

| Pilier fonctionnel dans Myrte | Études scientifiques de référence (avec DOI) | Ce que la littérature documente |
| :--- | :--- | :--- |
| **1. Combinaison de 3 types d'objectifs** (Régularité + Cap sportif + Bien-être/Transformation) | **Filby, Maynard & Graydon (1999)** (`10.1080/10413209908404202`) ; **Wilson & Brookfield (2009)** (`10.1080/1612197X.2009.9671894`) ; **Stratford et al. (1995)** (`10.3138/ptc.47.4.258`) | Combiner un objectif de régularité hebdomadaire avec un cap sportif concret (ex. 3 tractions ou 10 km) et un repère personnel du quotidien soutient à la fois la motivation à moyen terme et la continuité d'une semaine à l'autre. |
| **2. Routine pré-remplie et créneaux relatifs** (*Après le travail* plutôt que *18h00*) | **Keller et al. (2017)** (`10.1016/j.socscimed.2017.07.025`) ; **Schroé et al. (2020)** (`10.1186/s12966-020-01001-x`) | Planifier par rapport à un moment de la journée (*Après le travail*, *Matin*) est associé à une meilleure tenue des séances qu'une heure trop rigide, et pré-remplir la semaine-type évite la double saisie. |
| **3. Adaptation déculpabilisante** (Maintenir sa séance plutôt qu'annuler) | **Scholz et al. (2008)** (`10.1348/135910707X216062`) ; **Caudroit et al. (2014)** (`10.1080/08870446.2014.884223`) ; **Braun et al. (2023)** (`10.2196/50573`) | Ceux qui durent ne sont pas ceux qui ne ratent jamais une séance, mais ceux qui adaptent (passer d'un fractionné à de l'EF, réduire la durée ou décaler le jour) quand la fatigue survient. |
| **4. Pratique Solo vs Duo vs Groupe** (ex. *Blablarun / U&Run*) | **Stevens, Rees & Polman (2019)** (`10.1080/02640414.2018.1489360`) | Les séances associées à un rendez-vous collectif ou en duo présentent un meilleur maintien que les séances isolées grâce au sentiment d'appartenance et au rendez-vous partagé. |
| **5. Entraînement positif entre proches** | **Aral & Nicolaides (2017)** (*Nature Communications*, `10.1038/ncomms14753`) | Étude sur 1,1 million de coureurs : voir qu'un ami proche a réalisé ou adapté sa séance du jour encourage la réalisation de ses propres séances. |
| **6. Bouton SOS « Coup de mou » & Boosts bienveillants** | **Höhener et al. (2026)** (`10.2196/67136`) ; **Berli et al. (2018)** (`10.1177/0146167217739264`) | Un encouragement envoyé au bon moment par un proche favorise le passage à l'action le jour même, à condition qu'il reste bienveillant et sans pression. |
| **7. Soutien donné aux proches** | **Inagaki & Orehek (2017)** (`10.1177/0963721417695459`) | Encourager et soutenir activement ses proches renforce aussi sa propre motivation et son engagement personnel. |
| **8. Défis équitables entre amis de niveaux différents** | **Shameli et al. (2017)** (`10.1145/3041021.3054172`) ; **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`) ; **Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`) ; **Boss et al. (2023)** (`10.1002/pchj.662`) | Sur 2 500 défis (800 000 journées), les compétitions en volume brut découragent quand les niveaux sont inégaux (Shameli et al., 2017). Calculer le score en % du contrat personnel de chacun (avec un plafond de jeu à 110–115 %) permet à deux amis de niveaux différents de jouer à armes égales. |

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

### Catégorie C : Objectifs de Bien-être & Transformation Rendus Factuels (Outcome Goals — Optionnel)
Pour éviter un objectif flou du type *« Je veux être plus en forme »* difficile à suivre, Myrte s'inspire de l'approche fonctionnelle personnalisée de **Stratford et al. (1995)** (*Patient-Specific Functional Scale - PSFS*, adaptée ici hors cadre clinique sur une échelle de 1 à 10) et de l'opérationnalisation des buts (**Locke & Latham, 2002**) : dès que l'utilisateur choisit un objectif de bien-être, il choisit **son repère concret de la vie quotidienne** évalué de **1 à 10** à `J0`, `J14` et `J28` (ou en kilos/chiffres) :
* **Exemples de repères concrets proposés en 1 clic (ou personnalisables) :**
  1. *« Monter plusieurs étages d'escaliers sans être essoufflé »* (Noté de `1/10` à `10/10` à `J0`, `J14`, `J28`).
  2. *« Jouer au foot / courir avec mon enfant sans fatiguer »* (Noté de `1/10` à `10/10`).
  3. *« Finir ma journée de travail avec encore de l'énergie »* (Noté de `1/10` à `10/10`).
  4. *« Faire ma boucle habituelle avec une sensation d'aisance respiratoire »* (Évolution du ressenti sur le même parcours).
  5. *« Perte de poids / Affûtage : -X kg »* (Suivi factuel de l'avancement vers la cible, ex. `-1,5 kg / -3 kg`).
  6. *« Prévention & Équilibre : Maintenir au moins 1 séance de renforcement ou mobilité chaque semaine »*.

### Choix de l'échéance pour chaque objectif (3 modes au choix)
Pour éviter toute pression inutile tout en permettant de préparer une échéance :
1. **`À mon rythme (sans date limite)`** : barre de progression simple, sans compte à rebours stressant.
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
* **`En solo`**
* **`À deux (Binôme / Proche)`**
* **`En groupe / Club / Run collectif`** (ex. *U&Run du mercredi soir*)

> **Intérêt pour l'analyse du mémoire :** observer et comparer descriptivement dans le Livrable 3 le maintien des séances selon qu'elles sont prévues en groupe (ex. *Blablarun / U&Run*), à deux ou en solo, et voir dans quels cas les fonctions d'adaptation et d'encouragement de Myrte sont le plus utilisées.

---

## 4. La « Semaine-Type » (Routine fixe, souple et évolutive)

### 4.1. Deux modes de planification (et combinaison possible)
1. **Séances à jour habituel :** ex. *Mercredi • Après le travail • Course à pied (Blablarun, 8 km, 50 min, En groupe)*.
2. **Séances à jour flottant (« Banque de la semaine ») :** pour ceux qui n'ont pas de jour fixe (ex. *« Je veux faire 2 courses EF de 45 min et 1 renfo de 30 min cette semaine, mais je décide du jour au fur et à mesure »*).

### 4.2. Créneaux horaires : Repères relatifs OU Heure précise (au choix)
Conformément à **Keller et al. (2017)**, l'utilisateur peut choisir par défaut un **repère de journée relatif** (pour éviter de se sentir en retard si sa journée décale de 30 min), **ou une heure précise** (pratique pour un rendez-vous collectif à heure fixe comme le *Blablarun / U&Run* de 19h00 ou un créneau piscine) :
* `Au réveil / Matin`
* `Pause midi`
* `Après le travail / Fin de journée`
* `En soirée`
* `Moment libre dans la journée`
* `Heure fixe optionnelle (ex. 19h00 pour un run en groupe)`

### 4.3. Cycle de vie complet d'une séance et Validation rapide
*(« Décalé » est un événement intermédiaire dans la semaine, pas un état final, et le repos en cas de douleur ou maladie est reconnu comme une décision raisonnable).*
Le jour J, la carte de séance est déjà prête avec ses valeurs habituelles (ex. `Course EF • 45 min • 7 km`) :
* **`[ Fait comme prévu ]`** (État final : `completed_as_planned`) : valide `45 min` et `7 km`.
* **`[ Fait + (J'ai fait plus !) ]`** (État final : `completed_plus`) : si l'utilisateur a fait `8 km` ou `1 traction de plus`, il ajuste le chiffre. Myrte le félicite et lui propose : *« Veux-tu mettre à jour ta routine habituelle à 8 km pour les prochaines semaines ? »*.
* **`[ Adapté ]`** (État final : `completed_adapted`) : en 2 clics, il indique **pourquoi** (*Fatigue / Manque de temps / Imprévu / Gêne physique / Flemme*) et **comment** il a adapté la séance (*Passé en EF au lieu de Fractionné / Durée réduite / Autre sport de remplacement*).
* **`[ Décalé ]`** (Événement intermédiaire : `rescheduled_at`) : déplace la carte à un autre jour de la semaine, où elle connaîtra ensuite son état final (`Fait`, `Adapté`, `Repos choisi` ou `Annulé`).
* **`[ Repos choisi / Annulé ]`** (État final : `rest_decision` si maladie/douleur/fatigue importante, ou `cancelled` si imprévu/abandon) : prendre du repos en cas de douleur ou maladie est affiché comme une décision raisonnable, sans culpabilisation.
* **`[ Coup de mou / Besoin d'un boost ]`** : envoie une alerte immédiate à ses `Amis proches (★)`.
* **Mode Rattrapage du dimanche soir :** permet de cocher rapidement les séances de la semaine qu'on aurait oublié de valider sur le moment.

---

## 5. Écosystème Social : `Amis`, `Amis proches (★)`, Posts, Cartes Visuelles & Défis

### 5.1. Règle de réciprocité stricte `Ami` et `Ami proche (★)`
Le graphe social est **personnel et repose sur l'accord mutuel réciproque** (je ne vois jamais les contacts de mes amis si nous ne sommes pas nous-mêmes amis, et chaque personne choisit individuellement la visibilité de ce qu'elle partage), avec deux niveaux :
1. **`Ami` (accord mutuel des deux personnes) :**
   * On voit les cartes de séances validées, les posts libres, les bilans de semaine/mois, les photos et les objectifs partagés.
   * On peut réagir (`Ça me motive !`, `Solide la régularité !`, `Bien joué d'avoir adapté !`, `Cap franchi !`) et **commenter** pour s'encourager.
2. **`Ami proche ★` (accord mutuel des deux personnes) :**
   * En plus des fonctions d'ami, les `Amis proches ★` forment le **cercle de soutien rapproché** :
     * Ils reçoivent les notifications du bouton **`Coup de mou / Besoin d'un boost`** et peuvent répondre en 1 clic par un boost bienveillant (*« Même 20 min en EF, ça compte ! »*, *« Lance juste les 5 premières minutes ! »*, *« On lâche rien, tu vas te sentir bien après ! »*) ou un message d'encouragement.
     * Leur activité du jour apparaît directement en haut de l'écran d'accueil (*« Prisca a validé sa séance aujourd'hui »*).
   * **Règle de désactivation symétrique :** si l'une des deux personnes retire l'étoile `★ Ami proche`, **les deux repassent automatiquement simples `Amis`**.

### 5.2. Cartes visuelles partageables (Séance, Semaine, Mois) + Photos
Grâce à une **compression automatique côté navigateur client** (format `WebP` ~80 à 100 Ko/image avant envoi vers le bucket privé `Supabase Storage`, permettant de stocker jusqu'à 10 000 photos dans le quota gratuit de 1 Go), chaque utilisateur peut :
1. **Ajouter une photo** sur sa sortie ou sur un post libre (paysage, montre, photo de groupe au Blablarun...).
2. **Générer automatiquement une Carte Visuelle (format Story / Post) :**
   * **Carte de Séance :** Photo (ou fond graphique Myrte) + Sport & Tag + Durée / Km / D+ / D- + Badge (*Séance validée*, *Séance adaptée malgré la fatigue*, ou *Nouveau cap atteint*).
   * **Carte Bilan de la Semaine (le dimanche) :** *« Semaine bouclée : 3/3 séances • 24 km • 450 m D+ • 1 séance adaptée »*.
   * **Carte Bilan du Mois :** Le récapitulatif mensuel complet avec les progrès réalisés.
   * Ces cartes s'affichent dans le fil des amis (avec réactions motivantes et commentaires) et peuvent être **téléchargées en image en 1 clic** pour les partager sur Instagram/WhatsApp si l'utilisateur le souhaite.

### 5.3. Les 5 types de Défis entre Amis (Défis équitables même avec des niveaux ou sports différents)
Appuyés par l'étude de Stanford de **Shameli et al. (2017)** (`10.1145/3041021.3054172`, 2 500 défis analysés), la méta-analyse de **Weber & Hertel (2007)** (`10.1037/0022-3514.93.6.973`, *Effet Köhler*), l'essai randomisé d'**Adams et al. (2022)** (`10.1016/j.amepre.2021.09.014`, objectifs personnalisés) et **Boss et al. (2023)** (`10.1002/pchj.662`, compensation d'effort en binôme), Myrte normalise les défis sur le **contrat personnel de chaque participant** avec un **plafond de score destiné à éviter la course au volume** :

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
   * *B3 (Bien-être / Transformation opérationnalisé dynamique — inspiré de l'approche fonctionnelle de Stratford et al., 1995, adaptée hors cadre clinique sur une échelle de 1 à 10).* L'application ré-affiche **la phrase exacte du repère concret du quotidien** choisi par l'utilisateur à `J0` (ex. *Monter les escaliers sans être essoufflé / Jouer au foot avec mon enfant sans fatiguer / Énergie en fin de journée*) : notation de **`1 à 10`** à `J0`, `J14` et `J28` (permettant de calculer la progression factuelle en points entre les 3 jalons, complétée par le delta en kg/cm si un objectif de poids/affûtage a été choisi).
3. **Volet C — Évaluation de l'application Myrte, de la saisie et du Cercle social (activé à `J14` et `J28`) :**
   * *C1.* Temps et effort ressentis pour valider mes séances au quotidien (`1 Très léger` à `5 Trop lourd`).
   * *C2.* Utilité perçue des fonctions d'adaptation (`Adapté`, `Décalé`, `Repos choisi`) et de la *Zone Verte (80–110 %)* (`1 à 5`).
   * *C3.* Dans quelle mesure le Cercle d'amis, le bouton *Coup de mou* et les Défis à effort relatif m'ont-ils donné envie de bouger (`1 à 5`) ?
   * *C4.* Ai-je ressenti une pression sociale négative ou un sentiment d'injustice dans les défis (`1 Pas du tout` à `5 Beaucoup`) ?
   * *C5.* Note globale d'aide apportée par Myrte (`0 à 10`) + **1 exemple concret** d'une séance maintenue/adaptée + **1 chose à garder / 1 chose à améliorer**.

### 6.2. Mécanisme de Complétion dans l'Application
* **À `J0` (Inscription) :** Intégré directement au parcours d'arrivée.
* **À `J+14` :** Écran dédié à l'ouverture de l'app avec **1 seul joker de report de 24h** (*« Me le rappeler demain »*).
* **À `J+28` :** Écran dédié qui **débloque en récompense immédiate la Grande Carte Bilan du Mois et le Dashboard complet des 4 semaines**.
* **Au-delà de `J+28` :** Utilisation libre et continue sans blocage (avec un point bonus facultatif à `J+60`, traité hors analyse principale).

---

## 7. Dictionnaire Figé des KPI Utilisateur & Dashboard Admin (Mémoire)

Pour que l'analyse du mémoire soit rigoureuse et reproductible, le dictionnaire des métriques et leurs règles de calcul sont figés avant l'ouverture de la Bêta :

### 7.1. Ce que voit l'utilisateur dans son espace (Indicateurs factuels de suivi et d'évolution)
1. **Taux de Régularité Hebdomadaire & Mensuel ($A$) :**
   $$A = \frac{N_{\text{fait}} + N_{\text{fait+}} + N_{\text{adapté}}}{N_{\text{contrat actif}}}$$
   * **Dénominateur ($N_{\text{contrat actif}}$) :** Nombre de séances prévues dans le contrat hebdomadaire actif arrivées à échéance (hors séances mises en `Repos choisi pour douleur/maladie` ou semaine placée en `Mode Pause / Allégée`).
   * **Règle sur les séances déplacées (`Décalé`) :** `Décalé` est un événement horodaté intermédiaire (`rescheduled_at`) à l'intérieur de la semaine (Lundi 00h00 – Dimanche 23h59, fuseau `Europe/Paris`) ; la séance est comptabilisée selon son **état final au dimanche soir** (`Fait`, `Adapté`, `Repos choisi` ou `Annulé`).
   * **Règle sur les remplacements et séances spontanées :** Une activité ajoutée le dimanche qui **remplace explicitement** une séance prévue non faite valide cette séance en `Adapté` (et compte dans le numérateur de $A$). Une activité ajoutée en **Séance Bonus Spontanée** (au-delà du contrat prévu, ex. 5e séance sur 4 prévues) s'ajoute au volume total d'heures/km mais ne gonfle pas artificiellement $A$ au-delà de 100 % (ni au-delà du plafond de score 110–115 % dans les défis).
2. **Activité Réalisée lors de Séances Adaptées ($D$) :**
   * *« 3 séances prévues ont été réalisées sous une forme adaptée ce mois-ci, représentant **2h10 et 18 km d'activité maintenue** »* (formulation factuelle pure, complétée dans le tiroir d'adaptation par une case facultative : *« Sans cette adaptation, j'aurais probablement annulé ma séance »*).
3. **Progression sur ses Objectifs (`J0 -> J14 -> J28`) :**
   * **Objectif de Régularité (Obligatoire)** + **Objectif de Cap sportif (Optionnel, ex. `2/3 tractions` ou `8/10 km`)** + **Objectif Bien-être factuel (Optionnel, évolution de la note sur 10 sur son repère concret du quotidien)**.
4. **Compteur d'Interactions Sociales & Encouragements :**
   * Nombre d'encouragements envoyés et nombre de réactions reçues indiquant qu'une publication a motivé un ami (`Ça me motive`).

### 7.2. Ce que voit l'Admin dans le Dashboard Chercheur (`apps/admin`)
1. **Double suivi du Contrat de la Semaine (Contrat initial du lundi vs Contrat révisé en cours de semaine) :**
   * Pour éviter tout biais si un utilisateur baisse son contrat en fin de semaine, la base enregistre à la fois le `initial_weekly_contract` (figé le lundi à 00h00) et le `revised_weekly_contract`, et restitue les deux taux d'adhérence dans l'export recherche.
2. **Les 5 KPI Analytiques du Mémoire (avec dénominateurs d'exposition explicites) :**
   * **KPI 1 (Adhérence au plan $A$) :** % de séances prévues terminées (`Fait`, `Fait +` ou `Adapté`), ventilé descriptivement selon le contexte (`En groupe ex. Blablarun` vs `À deux` vs `En solo`).
   * **KPI 2 (Taux d'adaptation $D$ et Taux de replanification réussie $R$) :** part des séances réalisées sous forme adaptée ($D = N_{\text{adapté}} / N_{\text{contrat actif}}$) et part des séances décalées qui ont finalement été réalisées avant le dimanche 23h59 ($R = N_{\text{décalé puis fait ou adapté}} / N_{\text{décalé}}$).
   * **KPI 3 (Dénominateur d'exposition H2 & Séquence SOS `Coup de mou`) :** Nombre de participants ayant activé le Cercle ($N_{\text{cercle}}$) -> Nombre de signaux `Coup de mou` envoyés ($N_{\text{SOS}}$) -> Part ayant reçu au moins un boost d'un Ami proche `★` et délai médian de réponse -> Issue finale de la séance dans les 24h (`Faite`, `Adaptée`, `Décalée`, `Repos choisi` ou `Annulée`).
   * **KPI 4 (Entonnoir & Maintien d'usage Bêta) :** Suivi longitudinal complet (`Inscrits J0` -> `Actifs S1..S4` -> `Point J14` -> `Bilan J28`, et suivi exploratoire séparé post-étude à `J60`), incluant l'analyse transparente des baisses d'usage ou abandons éventuels.
   * **KPI 5 (Évolution longitudinale `J0 -> J14 -> J28` & Perception UX) :** Évolution individuelle sur les Volets A (1 à 5) et B (1 à 10) et scores du Volet C (charge de saisie, utilité perçue de l'adaptation, absence de pression sociale négative).

---

## 8. Cas Particuliers Anticipés & Garde-fous UX

Pour éviter tout point de blocage pendant les 4 semaines de test (et au-delà), les 5 cas suivants sont prévus dès la conception :

### 8.1. Mode « Semaine en Pause / Semaine Allégée » (Vacances, déplacement pro, coup de fatigue prolongé)
* **Problème :** Si un utilisateur part en déplacement, est en congés ou ne peut pas pratiquer pendant une semaine entière, une application classique fait chuter son taux de régularité et pénalise son binôme de défi.
* **Solution dans Myrte :** Un bouton **`[ Adapter ma semaine (Pause / Semaine allégée) ]`** permet de réduire temporairement le contrat de la semaine (ex. passer de 4 à 1 séance, ou mettre la semaine en pause) sans que cela soit compté comme des séances annulées, tout en conservant trace du contrat initial du lundi pour l'analyse recherche.

### 8.2. Les 3 Scénarios du Dimanche (Rattrapage de validation vs Remplacement d'une séance prévue vs Séance Bonus Spontanée)
Myrte distingue sans aucune ambiguïté trois actions différentes le dimanche :
1. **Scénario 1 — Rattraper un oubli de validation (`Rattrapage du dimanche soir`) :** L'utilisateur avait bien fait son footing du jeudi mais avait oublié de le cocher -> il le valide a posteriori en 1 clic sur sa carte du jeudi.
2. **Scénario 2 — Remplacer sa 4e séance prévue par une Marche de 45 min le dimanche (3/4 faites, 1 séance prévue restante) :** Dès qu'il clique sur `Ajouter une séance -> Marche 45 min`, Myrte lui propose : **`[ Utiliser cette Marche de 45 min pour valider / adapter ma 4e séance prévue ]`** -> sa 4e séance passe en `Adaptée (Remplacée par Marche 45 min)` et il boucle son contrat à **4/4 (100 %)** !
3. **Scénario 3 — Ajouter une 5e séance Bonus Spontanée le dimanche (4/4 déjà faites) :** Il a déjà validé ses 4 séances prévues de la semaine et va marcher 45 min le dimanche -> Myrte l'enregistre comme **5e séance (Séance Bonus Spontanée)** : sa semaine affiche **4/4 séances prévues (100 % de régularité) + 1 séance bonus (+45 min ajoutées à son volume du mois)**.

### 8.3. Lien d'invitation « Pré-connecté » (Éviter un Cercle vide à l'arrivée)
* **Problème :** Un nouvel utilisateur qui crée son compte et arrive sur un onglet Cercle vide risque d'oublier d'ajouter ses proches.
* **Solution dans Myrte :** Chaque utilisateur dispose d'un **lien d'invitation personnel** (ex. `myrte.app/invite/AXEL-xxx` avec option *« Inviter comme Ami »* ou *« Inviter comme Binôme / Ami proche ★ »*). Dès que l'invité termine son inscription, la demande de connexion entre les deux comptes est pré-remplie automatiquement.

### 8.4. Confidentialité granulaire par Objectif et par Séance
* Certains objectifs (comme *« Perdre 3 kg »*) peuvent être personnels pour certains utilisateurs, tandis que d'autres aiment partager leurs paliers (*« -3 kg atteints ! »*).
* Sur chaque objectif, chaque séance et chaque post libre, un sélecteur de visibilité en 1 clic permet de choisir : **`Privé (Moi seul)`**, **`Amis proches uniquement`**, ou **`Tous mes Amis`**.

### 8.5. Politique de Notifications Sobres et Non Culpabilisantes
Conformément au Livrable 1 (où 9 répondants sur 19 rejetaient les notifications intrusives) et à **Kidman et al. (2024)** :
* **Aucune notification quotidienne culpabilisante** du type *« Tu n'as pas encore fait de sport aujourd'hui ! »*.
* **Uniquement 3 notifications utiles et choisies :**
  1. **Alertes sociales des proches :** signal *« Coup de mou »* d'un Ami proche `★`, réception d'un boost, commentaire ou réaction sur une sortie.
  2. **Rappel doux du dimanche soir** (uniquement s'il reste des séances de la semaine non cochées) : *« Valide ta semaine en quelques secondes pour générer ta carte bilan ! »*.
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

### 11.2. Accessibilité Parfaite (Conformité WCAG 2.1 AA / WCAG 2.2 AA / RGAA)
* **Contrastes vérifiés :** Ratio de contraste $\ge 4,5:1$ sur tous les textes et $\ge 3:1$ sur tous les composants graphiques et jauges.
* **Ne jamais reposer sur la couleur seule :** Chaque état de séance ou jauge combine **Couleur + Icône SVG + Libellé explicite** (accessible aux personnes daltoniennes).
* **Cibles tactiles :** Tous les boutons sur mobile mesurent au minimum **`44 x 44 px`** (respectant et dépassant les critères WCAG 2.1 AA et WCAG 2.2 AA `Target Size`).
* **Sémantique HTML, Focus visible & Clavier :** Navigation 100 % utilisable au clavier (`Tab`, `Enter`, `Escape` sur les modales avec `focus-trap` et indicateur de focus net), attributs `aria-label` et annonces d'erreurs `aria-live` sur chaque champ, et vérification automatisée `axe-core` à 0 erreur sur tous les écrans critiques.

### 11.3. CRUD Complet sur 100 % des Entités
Chaque élément créé par l'utilisateur dispose systématiquement des 4 opérations (**Créer, Lire, Modifier, Supprimer**) sans jamais se retrouver bloqué :
* **Séances** (modifier une séance validée par erreur, corriger la distance/durée, changer un tag, supprimer une séance ajoutée en double).
* **Créneaux de la Semaine-Type** (ajouter, modifier l'horaire/sport/distance de base, mettre en pause, supprimer).
* **Objectifs** (créer, mettre à jour sa progression, modifier l'échéance, archiver/supprimer).
* **Posts libres, Photos & Commentaires** (publier, éditer son texte, remplacer/supprimer une photo, supprimer un commentaire).
* **Amis, Amis proches & Défis** (inviter, accepter/refuser, activer/retirer l'étoile Ami proche, quitter ou supprimer un défi, bloquer).

### 11.4. Sécurité Maximale (Security by Design & Matrice RLS)
* **Row Level Security (RLS) stricte sur PostgreSQL/Supabase (`deny by default`) :** Aucune table n'est accessible en `anon` ; chaque table métier (`sessions`, `routine_slots`, `goals`, `posts`, `comments`, `friendships`, `challenges`) est protégée par des politiques RLS distinctes sur `SELECT`, `INSERT`, `UPDATE` et `DELETE`, vérifiées par tests automatisés (`pgTAP` avec cas autorisés et refusés).
* **Stockage Photos sécurisé :** Bucket Supabase Storage privé protégé par des règles RLS (seuls l'auteur et ses amis autorisés selon le niveau de visibilité du post/séance peuvent charger l'image via URL signée).
* **Validation stricte des entrées (Zod + contraintes SQL) :** Protection contre toute injection XSS dans les posts/commentaires, limitation de taille des fichiers images et isolation totale du site Admin (`apps/admin` sur URL dédiée) protégé par rôle administrateur serveur + double authentification (MFA AAL2).

### 11.5. Sobriété Numérique Mesurable (Sustainability by Design) & Qualification RGPD / Décision AIPD
* **Budgets techniques de sobriété mesurables :**
  1. **Bundle JavaScript initial :** $< 150\text{ Ko}$ gzippé (`apps/web`), sans bibliothèque lourde superflue.
  2. **Médias & Photos :** Compression côté navigateur en `WebP` (max `1080px`, budget $\le 100\text{ Ko}$ par image), chargement différé (`loading="lazy"`), aucune vidéo en lecture automatique (`autoplay` interdit).
  3. **Réseau :** Pagination du fil du Cercle (par tranches de 15 éléments), aucun suivi GPS continu en arrière-plan, aucun traqueur publicitaire tiers.
* **Qualification RGPD & Décision documentée sur l'AIPD (Analyse d'Impact) :**
  * Bien que Myrte soit une application d'organisation et de bien-être non médicale (hors Règlement UE 2017/745), le croisement d'informations d'activité physique, de ressenti de fatigue/gêne passagère ou d'objectif de poids pourrait, selon la doctrine de la CNIL (2018b, 2024), se rapprocher de données sensibles relatives à l'état de forme.
  * **Fiche de décision AIPD :** Au regard des 9 critères de la CNIL (ligne directrice CEPD WP248), l'étude pilote porte sur un très petit groupe de volontaires majeurs ($N \le 10$ à 15 adultes, absence manifeste de « traitement à grande échelle », absence de personnes vulnérables ou mineures, absence de profilage automatisé ou de géolocalisation). Une AIPD formelle n'est donc pas requise par l'article 35 du RGPD ; néanmoins, nous appliquons volontairement les garanties d'un traitement sensible (double consentement explicite non pré-coché au titre de l'article 9.2.a, pseudonymisation `P01`, chiffrement, isolation RLS stricte, droit de retrait et purge intégrale 6 mois après la soutenance).





