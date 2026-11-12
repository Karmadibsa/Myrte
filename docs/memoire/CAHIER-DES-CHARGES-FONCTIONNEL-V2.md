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

### 4.2. Créneaux horaires relatifs (Zéro heure fixe culpabilisante)
Conformément à **Keller et al. (2017)**, on n'utilise jamais d'heure stricte (`18h00`), mais des **repères de journée** :
* `Au réveil / Matin`
* `Pause midi`
* `Après le travail / Fin de journée`
* `En soirée`
* `Moment libre dans la journée`

### 4.3. Validation en 3 secondes et Progression automatique de la routine
Le jour J, la carte de séance est déjà prête avec ses valeurs habituelles (ex. `Course EF • 45 min • 7 km`) :
* **`[ ✅ Fait comme prévu ]`** : valide instantanément `45 min` et `7 km`.
* **`[ 📈 Fait + (J'ai fait plus !) ]`** : si l'utilisateur a fait `8 km` ou `1 traction de plus`, il ajuste le chiffre. Myrte le félicite et lui propose : *« Veux-tu mettre à jour ta routine habituelle à 8 km pour les prochaines semaines ? »*.
* **`[ 🔄 Adapté (Séance sauvée) ]`** : en 2 taps, il indique **pourquoi** (*Fatigue / Manque de temps / Imprévu / Gêne physique / Flemme*) et **comment** il a sauvé la séance (*Passé en EF au lieu de Fractionné / Durée réduite / Fait à la maison*).
* **`[ 📅 Décalé ]`** : reporte la séance à plus tard dans la semaine.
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
   * **Garde-fou scientifique (Boss et al., 2023) :**
     * En **Mode Cagnotte / Relais d'équipe**, chacun apporte jusqu'à 100 % de sa part, plus un petit **Bonus Coup de Pouce plafonné à +10 % ou +15 % max** si le binôme a eu un imprévu. Cela évite à la fois le « passager clandestin » (*social loafing*, Karau & Williams, 1993) et le surentraînement dangereux.
     * En **Mode Duel d'Effort Relatif**, le score est plafonné à **110 % – 115 % (« Zone Verte »)** (règle physiologique de progressivité maximale de +10 à +15 % par semaine en course à pied/endurance) pour valoriser un léger dépassement sans jamais pousser à la blessure.
   * Fonctionne sur **la distance (km)** (même sport) ou sur **la durée prévue (minutes)** (sports différents, ex. Vélo vs Course).
2. **Défi « Contrat de Semaine / Relais de Constance » (Jetons de séances) :**
   * Chacun dispose d'autant de jetons que de séances dans sa routine (ex. 2 jetons pour un débutant, 5 jetons pour un confirmé). Le score du binôme est la moyenne des % de jetons validés (séances faites ou adaptées).
3. **Défi « Bingo d'Équilibre » (5 cases communes multi-sports, incluant le Renforcement musculaire) :**
   * Une grille hebdomadaire de **5 cases** valable quel que soit le sport ou le niveau, pensée notamment pour **se motiver entre amis à ne pas zapper la séance de renforcement musculaire** (souvent délaissée par les coureurs/cyclistes) :
     * **`[1. Séance d'endurance / EF]`**
     * **`[2. Séance de Renforcement musculaire / Gainage]`**
     * **`[3. Séance Rythme / Fractionné / Côtes]`**
     * **`[4. Sortie Sociale (ex. Blablarun) ou Souple / Récup]`**
     * **`[5. Rebooster ou féliciter un ami]`**
   * Deux amis qui font 2 et 5 séances de sports différents peuvent tous les deux faire **5/5 (Bingo)** !
4. **Défi « Caps Croisés » (Chacun son défi, même échéance) :**
   * Chacun choisit son défi personnel sur la même période (ex. *Axel : passer 3 tractions* / *Ami : courir 10 km*) avec des jalons intermédiaires, et on suit la barre de progression en % de chacun côte à côte.
5. **Défi « Zéro Abandon (Sauvetage) » :**
   * *« Pendant 4 semaines, aucune séance annulée sèchement : 100 % des imprévus sont gérés par une adaptation (EF / séance courte) ou un décalage ! »*.

---

## 6. Parcours Bêta Unifié (`T0 -> J14 -> J28`) intégré dans l'application

Pour que **chaque personne inscrite** (y compris les amis invités en cours de route) soit exploitable scientifiquement dans le mémoire :
1. **Inscription (J1 de l'utilisateur) :** Consentement RGPD (2 cases) + mini-questionnaire `T0` directement intégré dans l'onboarding de Myrte (2 minutes, même compte, zéro perte).
2. **À `J+14` (14 jours après son inscription) :** Carte interactive directement dans Myrte (3 questions rapides en 1 minute sur la simplicité et les premiers ajustements).
3. **À `J+28` (28 jours après son inscription) :** Carte bilan `T1` directement dans Myrte.
4. **Au-delà de `J+28` :** Utilisation libre et continue sans blocage (permettant de mesurer la **rétention spontanée post-protocole**), avec un court point bonus facultatif à `J+60`.

---

## 7. Les KPI Utilisateur (Motivation factuelle) & Dashboard Admin (Mémoire)

### 7.1. Ce que voit l'utilisateur (Preuve factuelle qu'il progresse)
1. **Score de Régularité (%) & Évolution :** ex. *« 90 % de ton rythme tenu ce mois-ci (+15 % vs mois dernier) »*.
2. **Volume & Séances Sauvées grâce à l'adaptation :** ex. *« 3 séances sauvées ce mois-ci (soit 2h10 et 18 km gagnés qui auraient été annulés sans adaptation) »*.
3. **Progression sur ses 3 Piliers d'Objectifs :** barres de progression claires (Régularité + Cap sportif ex. `2/3 tractions` ou `8/10 km` + Bien-être ex. `-2/3 kg`).
4. **Score d'Impact Motivant :** *« Tes séances et tes boosts ont motivé tes amis 8 fois ce mois-ci ! »*.

### 7.2. Ce que voit l'Admin dans le Dashboard Chercheur (`/admin`)
1. **Carte visuelle du graphe social :** visualisation des liens `Amis` et `Amis proches ★` et des défis actifs.
2. **Entonnoir de la Bêta :** suivi automatique des complétions `T0 -> J14 -> J28` et rétention à `J+28`.
3. **Statistiques comparatives pour le Livrable 3 :**
   * Taux de maintien des séances **`En groupe (ex. Blablarun)` vs `À deux` vs `En solo`**.
   * Taux de sauvetage des séances menacées (`Adaptées` + `Décalées` vs `Annulées`).
   * Efficacité de la chaîne temporelle **`SOS J'ai la flemme envoyé -> Boost reçu -> Séance réalisée/adaptée`**.
   * Top des sports personnalisés créés par les utilisateurs.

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

