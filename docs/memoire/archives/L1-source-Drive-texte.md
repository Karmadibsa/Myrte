# Copie de référence — 05 — Livrable 1 — Note de cadrage

Source Google Drive : https://docs.google.com/document/d/1v70dUrRx84K92DxmQGmXyzd81EFA-mQ7cesqIHCLc7M/edit

> Export textuel de référence : la mise en forme et les tableaux peuvent être moins fidèles que dans le document source. Document antérieur au recentrage KISS du 6 novembre 2026. Ne pas appliquer directement les consignes historiques qui entreraient en conflit avec le protocole validé.

---

﻿LIVRABLE 1 — NOTE DE CADRAGE
Conception et évaluation d’une application numérique pour soutenir la régularité de l’activité physique au quotidien
Nom de l’application / MVP : Myrte


1. Contexte général et besoin identifié


Commencer ou reprendre une activité physique est fréquent, mais réussir à l’intégrer durablement dans son quotidien est une autre difficulté. Le problème étudié ici n’est donc pas seulement le manque d’activité physique au sens large, mais le maintien d’une pratique lorsqu’elle doit cohabiter avec le travail, la fatigue, les imprévus, les interruptions ou les baisses de motivation.


Ce besoin est documenté dans la littérature récente. Le Baromètre de Santé publique France 2024 montre que la pratique physique régulière varie selon les profils et les conditions de vie (Santé publique France, 2025). La revue systématique de Madigan et al. (2025), qui synthétise 68 études qualitatives menées dans 14 pays, souligne notamment l’importance des habitudes, de la flexibilité, du plaisir et de l’intégration de l’activité dans la vie quotidienne. D’autres travaux mettent également en avant la motivation autonome, la planification et la capacité à reprendre après une interruption (Peng et al., 2022; Rhodes & Kates, 2015; Rhodes & Sui, 2021; Teixeira et al., 2012).


Le besoin retenu est donc le suivant : aider des adultes qui commencent ou reprennent une activité physique à construire une pratique régulière, réaliste et adaptable à leur quotidien. La cible principale est constituée d’adultes majeurs en démarrage ou reprise, ou dont la pratique reste récente ou instable. Les personnes en rééducation ou nécessitant une prise en charge médicale ne sont pas la cible de Myrte.


Le numérique est une piste crédible mais non garantie. Une méta-analyse récente de 18 essais randomisés conclut que des interventions numériques autonomes peuvent améliorer l’activité physique chez l’adulte, tout en soulignant un niveau de certitude faible pour cet effet (Lee & Park, 2025). L’objectif du projet est donc de tester une manière particulière d’utiliser le numérique, et non de supposer qu’une application suffit à rendre quelqu’un régulier.


2. Diagnostic initial


Pour confronter ce besoin au terrain, je me suis appuyé sur trois sources : littérature, questionnaire exploratoire et analyse de solutions existantes. La littérature documente le phénomène, le questionnaire apporte des signaux sur un petit échantillon et l’analyse concurrentielle permet de voir ce qui est déjà couvert.


Le questionnaire a obtenu 19 réponses exploitables. L’échantillon est réduit, majoritairement jeune et non représentatif. Sur les 19 répondants, 10 indiquent que leur dernière reprise sportive est toujours en cours et 9 qu’elle a diminué ou s’est arrêtée. Parmi ces 9 personnes, les motifs les plus fréquents sont la fatigue ou le manque d’énergie (4/9), le manque de temps (3/9), la baisse de motivation ou d’envie (3/9) et une interruption ayant fait perdre le rythme (3/9).


Les éléments les plus cités comme aidant à tenir sont un rythme compatible avec le quotidien (10/19), un objectif qui compte réellement (9/19), la perception d’une progression (9/19) et le plaisir (9/19). Les fonctions d’application les plus demandées sont également très concrètes : aider à choisir un rythme compatible avec le quotidien (12/19) et planifier en pouvant facilement adapter sa semaine (11/19). Cela renforce l’idée que le besoin porte surtout sur l’intégration de la pratique dans la vie réelle.


Le questionnaire a aussi permis de remettre en cause certaines intuitions. Les quatre personnes ayant prévu au moins quatre séances par semaine ont toutes une reprise encore en cours : l’enquête ne soutient donc pas l’idée simple selon laquelle « commencer trop fort » provoquerait nécessairement l’abandon. Les fonctions explicitement liées à la compréhension de sa propre pratique ne sont choisies que par 4/19 répondants parmi les plus utiles : elles restent une hypothèse à tester.


Le social doit également rester secondaire. Les proches peuvent influencer la pratique, mais seulement 1/19 a retenu une fonction d’encouragement par des proches parmi les fonctions les plus utiles. La littérature montre aussi des effets variables selon les personnes et la forme du soutien (Kritz et al., 2026; Tong & Laranjo, 2018).


Enfin, la faible friction est une contrainte forte : 11/19 citent une saisie manuelle trop importante comme frein potentiel, 9/19 trop de notifications et 5/19 la ressaisie d’une séance déjà enregistrée ailleurs. Les travaux sur l’adhérence aux applications et le self-tracking montrent eux aussi que la charge de suivi peut dégrader l’expérience (Werner & Bischof, 2024; Yang et al., 2020).


L’analyse de Gentler Streak, Goals, Iterofit, Doz, Motion et WeSweat montre que beaucoup de briques existent déjà : objectifs, planning, suivi, régularité, recommandations, gamification ou social (Gentler Streak, n.d.; Goals Inc., n.d.; Iterofit, n.d.; Les Ignobles, 2026; Motion, n.d.; WeSweat, n.d.). Myrte ne cherchera donc pas à revendiquer leur invention, mais à tester un parcours centré sur une organisation réaliste, l’observation de ce qui se passe réellement et la décision d’ajustement laissée à l’utilisateur.


3. Analyse de l’environnement : PESTEL et SWOT


PESTEL
Politique — la Stratégie Nationale Sport-Santé 2025-2030 cherche à développer l’activité physique et à lever les freins à la pratique (Ministère des Sports, 2025).
Économique — le marché est déjà dense et de nombreuses applications sont gratuites ou freemium ; la priorité du mémoire est donc de vérifier l’utilité avant de traiter un modèle économique.
Socioculturel — les niveaux de pratique varient selon les profils et les conditions de vie, ce qui favorise une approche adaptable (Santé publique France, 2025).
Technologique — smartphones, montres et plateformes sportives facilitent le suivi mais créent aussi des attentes de simplicité et d’interopérabilité.
Environnemental — l’Arcep rappelle l’empreinte du numérique et l’importance des terminaux, ce qui encourage un service léger et une infrastructure proportionnée (Arcep, 2026).
Légal — Myrte devra respecter le RGPD, limiter les données collectées et rester dans le champ du bien-être : certaines données sportives peuvent devenir des données de santé selon leur usage et leur croisement (CNIL, 2024), tandis que le règlement européen distingue les logiciels de bien-être des logiciels ayant une finalité médicale (Parlement européen & Conseil de l’Union européenne, 2017).


SWOT
Forces — besoin documenté par plusieurs sources, problématique testable, positionnement non prescriptif, MVP réalisable et possibilité d’une expérimentation réelle.
Faiblesses — questionnaire limité à 19 personnes, développement seul, peu de testeurs, durée d’expérimentation courte et certaines fonctions encore hypothétiques.
Opportunités — contexte public favorable au sport-santé, usage multisport et intégrations futures possibles avec Strava ou des montres.
Menaces — marché très concurrentiel, risque d’être perçu comme « une application de plus », abandon si la saisie devient trop lourde, enjeux de confidentialité et capacité de grands acteurs à intégrer des fonctions proches.


4. Cartographie des parties prenantes


La partie prenante principale est l’utilisateur cible : un adulte qui commence ou reprend une activité physique et cherche à construire une pratique plus stable. Il choisit ses objectifs, organise ses séances et décide de ses ajustements. Son usage et ses retours seront au centre de l’expérimentation.


L’entourage peut devenir une partie prenante secondaire si des fonctions sociales sont conservées. Les applications sportives et montres connectées font aussi partie de l’environnement, même si Myrte doit rester utilisable sans elles. Je suis responsable de la conception, du développement, des tests et de l’analyse ; le tuteur et EPITECH encadrent la démarche académique.


5. Problématique et hypothèse


À partir de ce diagnostic, j’ai retenu la problématique suivante :


« Dans quelle mesure une application numérique peut-elle aider des adultes qui démarrent ou reprennent une activité physique à construire une pratique plus régulière et compatible avec leur quotidien ? »


Mon hypothèse est qu’une application légère peut aider si elle ne prescrit pas automatiquement le bon programme mais permet à l’utilisateur de choisir un rythme réaliste, organiser sa semaine de manière souple, comparer ce qui était prévu avec ce qui s’est réellement passé et repérer progressivement les obstacles ou organisations récurrents. L’application peut proposer des constats, mais l’utilisateur reste décisionnaire.


Cette hypothèse doit pouvoir être contredite. Si les utilisateurs comprennent Myrte mais n’apprennent rien d’utile, n’utilisent pas les informations pour s’adapter ou trouvent le suivi trop contraignant, le mécanisme central devra être revu. Une interface appréciée ne suffira pas à valider l’hypothèse. Les fonctions sociales resteront secondaires tant qu’elles n’apportent pas une valeur claire.


6. Approche méthodologique et MVP


J’ai choisi une approche Projet : partir du besoin, construire un MVP qui matérialise une réponse possible puis le confronter à de vrais utilisateurs. Une expérimentation de quelques semaines ne permettra pas de démontrer qu’une application rend durablement quelqu’un sportif. Je chercherai plutôt des signaux indiquant si elle aide à mieux organiser sa pratique, comprendre certaines difficultés et prendre des décisions d’ajustement jugées pertinentes par l’utilisateur.


Le parcours central restera simple : définir ce que l’on cherche à atteindre, choisir soi-même un rythme, planifier de manière souple puis indiquer ce qui s’est réellement passé. Une séance pourra être réalisée comme prévu, déplacée, adaptée ou non réalisée. Lorsque cela est utile, Myrte demandera rapidement le contexte ou la raison. Des bilans périodiques feront ressortir quelques tendances afin que l’utilisateur décide s’il souhaite conserver ou modifier quelque chose.


La saisie devra rester courte et non culpabilisante. Les connexions à Strava, au GPS ou aux montres ne sont pas nécessaires pour tester le mécanisme central et seront écartées du premier MVP. Les fonctions sociales pourront également être réduites ou reportées si elles menacent le périmètre principal.


Le MVP sera testé pendant environ quatre semaines avec au minimum cinq participants correspondant à la cible et, si possible, davantage. Des mesures seront réalisées au début, autour de quinze jours et après environ un mois. Je regarderai notamment si les participants comprennent mieux ce qui les aide ou les bloque, se sentent plus capables d’adapter leur organisation et utilisent réellement les constats de l’application pour prendre des décisions.


Ces réponses seront comparées aux traces d’usage : séances prévues, réalisées, adaptées, déplacées ou non réalisées, raisons renseignées et utilisation des bilans. Avec un petit échantillon et une durée courte, les résultats ne seront pas généralisables ; l’objectif sera d’identifier des signaux et de comprendre pourquoi certains mécanismes semblent utiles ou non.


7. Plan de travail, moyens et calendrier


La note de cadrage constitue la première étape en septembre 2026. La fin septembre et octobre seront consacrés à la conception des écrans et au développement du parcours central. Novembre servira aux tests pilotes et à la préparation du protocole du Livrable 2. Décembre et janvier permettront de stabiliser le MVP et de préparer le recrutement. Si l’application est suffisamment stable, l’expérimentation principale pourra commencer en janvier ou février 2027 pour environ quatre semaines, puis les résultats seront analysés jusqu’au mémoire final en juillet 2027.


Le projet étant développé seul, l’architecture restera simple : application web mobile-first installable en PWA, API, base de données et petit hébergement. Les choix techniques devront être faciles à maintenir et sécuriser : HTTPS, authentification correcte, sauvegardes, collecte limitée et interface accessible sur les appareils courants. Myrte n’aura pas de finalité médicale et ne produira ni diagnostic ni prescription de santé.


Les principaux risques sont le périmètre, la concurrence, la charge de saisie, le faible nombre de testeurs et une valeur réelle des mécanismes inférieure à ce qui est attendu. La stratégie est donc de garder un MVP resserré, tester tôt et présenter clairement les limites.


Glossaire
MVP : version minimale mais fonctionnelle du produit utilisée pour tester les hypothèses principales.
PWA : application web pouvant être installée sur un appareil comme une application classique.
Non prescriptif : l’application n’impose pas un programme ou une décision ; l’utilisateur garde le choix.
Self-tracking : suivi de sa propre activité à l’aide de données ou d’outils numériques.
SWOT : analyse des forces, faiblesses, opportunités et menaces d’un projet.
PESTEL : analyse des facteurs politiques, économiques, socioculturels, technologiques, environnementaux et légaux.
RGPD : règlement européen encadrant la protection et le traitement des données personnelles.


Références bibliographiques — APA 7




Arcep. (2026, May 22). L’empreinte environnementale du numérique. https://www.arcep.fr/la-regulation/grands-dossiers-thematiques-transverses/lempreinte-environnementale-du-numerique.html
CNIL. (2024, June 18). Dans quels cas et à quelles conditions des données de santé peuvent-elles être collectées sur les sportifs ? https://www.cnil.fr/fr/sportifs-quels-cas-et-conditions-collecte-des-donnees-de-sante
Gentler Streak. (n.d.). How to find and understand your daily workout recommendations. Retrieved September 8, 2026, from https://docs.gentler.app/daily-workout-recommendations/how-to-find-and-understand-your-daily-workout-recommendation
Goals Inc. (n.d.). Goals: Fitness accountability [Mobile app]. App Store. Retrieved September 8, 2026, from https://apps.apple.com/fr/app/goals-fitness-accountability/id6744724683
Iterofit. (n.d.). Iterofit—Consistency-first fitness for India. Retrieved September 8, 2026, from https://www.iterofit.com/
Kritz, M., Riddell, H., Olsen, D., Harden, S. M., Burke, S. M., Ntoumanis, N., & Thøgersen-Ntoumani, C. (2026). Individual versus group-based interventions: A systematic review and meta-analysis of physical activity, functional, psychosocial and health outcomes. Nature Human Behaviour, 10(6), 1109–1121. https://doi.org/10.1038/s41562-026-02429-0
Lee, S.-A., & Park, J.-H. (2025). Systematic review and meta analysis of standalone digital behavior change interventions on physical activity. npj Digital Medicine, 8, Article 436. https://doi.org/10.1038/s41746-025-01827-4
Les Ignobles. (2026, April 13). Doz - Sport au quotidien [Mobile app]. Google Play. https://play.google.com/store/apps/details?id=com.lesignobles.doz
Madigan, C. D., Grimmett, C., Sweet, S. N., Daley, A. J., Kettle, V. E., Phillips, B., & Graham, H. E. (2025). Understanding adult's experiences and perceptions of how to maintain physical activity: A systematic review and qualitative synthesis. International Journal of Behavioral Medicine, 32(5), 687–701. https://doi.org/10.1007/s12529-024-10335-w
Ministère des Sports, de la Jeunesse et de la Vie associative. (2025, September 5). Stratégie Nationale Sport-Santé 2025–2030. https://www.sports.gouv.fr/strategie-nationale-sport-sante-2025-2030-9927
Motion. (n.d.). À propos de Motion. Retrieved September 8, 2026, from https://motion-app.com/fr/a-propos/
Parlement européen & Conseil de l’Union européenne. (2017). Règlement (UE) 2017/745 relatif aux dispositifs médicaux. https://eur-lex.europa.eu/eli/reg/2017/745/oj/fra
Peng, S., Othman, A. T., Yuan, F., & Liang, J. (2022). The effectiveness of planning interventions for improving physical activity in the general population: A systematic review and meta-analysis of randomized controlled trials. International Journal of Environmental Research and Public Health, 19(12), Article 7337. https://doi.org/10.3390/ijerph19127337
Rhodes, R. E., & Kates, A. (2015). Can the affective response to exercise predict future motives and physical activity behavior? A systematic review of published evidence. Annals of Behavioral Medicine, 49(5), 715–731. https://doi.org/10.1007/s12160-015-9704-5
Rhodes, R. E., & Sui, W. (2021). Physical activity maintenance: A critical narrative review and directions for future research. Frontiers in Psychology, 12, Article 725671. https://doi.org/10.3389/fpsyg.2021.725671
Santé publique France. (2025). Activité physique : pratiques et connaissance de la recommandation. Baromètre de Santé publique France : résultats de l’édition 2024. https://www.santepubliquefrance.fr/nutrition-et-activite-physique/rapportsynthese/activite-physique-pratiques-et-connaissance-de-la-recommandation-barometre-de-sante-publique-france
Teixeira, P. J., Carraça, E. V., Markland, D., Silva, M. N., & Ryan, R. M. (2012). Exercise, physical activity, and self-determination theory: A systematic review. International Journal of Behavioral Nutrition and Physical Activity, 9, Article 78. https://doi.org/10.1186/1479-5868-9-78
Tong, H. L., & Laranjo, L. (2018). The use of social features in mobile health interventions to promote physical activity: A systematic review. npj Digital Medicine, 1, Article 43. https://doi.org/10.1038/s41746-018-0051-3
WeSweat. (n.d.). WeSweat—The fitness accountability app for consistent habits. Retrieved September 8, 2026, from https://wesweat.fit/
Werner, M., & Bischof, A. (2024). The double-edged sword of self-tracking: Investigating factors of technostress in performance-oriented cycling and triathlon. Frontiers in Sports and Active Living, 6, Article 1465515. https://doi.org/10.3389/fspor.2024.1465515
Yang, X., Ma, L., Zhao, X., & Kankanhalli, A. (2020). Factors influencing user's adherence to physical activity applications: A scoping literature review and future directions. International Journal of Medical Informatics, 134, Article 104039. https://doi.org/10.1016/j.ijmedinf.2019.104039