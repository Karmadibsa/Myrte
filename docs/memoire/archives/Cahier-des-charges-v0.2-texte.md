# Copie de référence — Myrte — Cahier des charges fonctionnel — v0.2 — pré-Figma

Source Google Drive : https://docs.google.com/document/d/1q1u3whzNT__B5ByR_YRsG49XWK24jKPsNZ1JTssFWQU/edit

> Export textuel de référence : la mise en forme et les tableaux peuvent être moins fidèles que dans le document source. Document antérieur au recentrage KISS du 6 novembre 2026. Ne pas appliquer directement les consignes historiques qui entreraient en conflit avec le protocole validé.

---

﻿MYRTE — CAHIER DES CHARGES FONCTIONNEL
Version v0.2 — 1er octobre 2026 — revue pré-Figma
Statut : spécification fonctionnelle et UI en revue pré-Figma


Objet du document


Ce cahier des charges traduit la problématique, les hypothèses et le protocole du mémoire en exigences concrètes pour le MVP Myrte. Il doit servir de référence pour la conception des parcours, les maquettes, le développement, les tests utilisateurs et le suivi des évolutions. Il ne doit pas ajouter des fonctionnalités simplement parce qu’elles semblent intéressantes : chaque fonction du MVP doit soit permettre de tester H1 ou H2, soit rendre l’expérience utilisable, accessible, sûre et compréhensible.


1. Rappel du problème et du positionnement


Myrte s’adresse principalement à des adultes qui commencent, reprennent ou ont du mal à stabiliser une activité physique dans leur quotidien.


Le problème étudié n’est pas de pousser l’utilisateur à faire le plus de sport possible. Il s’agit de l’aider à construire une pratique compatible avec sa vraie vie : travail, fatigue, imprévus, contraintes personnelles, interruptions et variations de motivation.


Principe central :
observer → comprendre → ajuster.


Myrte n’est pas :
- un programme d’entraînement prescriptif ;
- une application médicale ou de rééducation ;
- un outil de performance sportive avancée ;
- un réseau social public ;
- une application basée sur la culpabilisation, les séries perdues ou la compétition obligatoire.


L’utilisateur reste décisionnaire. L’application peut restituer des constats, poser des questions et proposer une piste de réflexion, mais elle ne décide pas de l’organisation à sa place.


2. Hypothèses à tester


H1 — Comparer ce qui était prévu, ce qui a réellement été réalisé et le contexte des écarts peut aider l’utilisateur à comprendre son fonctionnement et à adapter lui-même son organisation.


H2 — Un petit cercle social choisi peut soutenir la motivation et la continuité de la pratique grâce aux encouragements et au soutien perçu, sans nécessiter une logique de compétition.


Conséquence produit : le MVP doit permettre d’observer ces deux mécanismes. Une fonctionnalité qui ne contribue ni à H1, ni à H2, ni à la qualité minimale de l’expérience doit être questionnée avant d’être ajoutée.


3. Utilisateurs cibles


Cible principale :
- adulte de 18 ans ou plus ;
- commence ou reprend une activité physique ;
- ou pratique déjà mais juge sa pratique irrégulière ou difficile à stabiliser ;
- capable d’utiliser l’application de façon autonome.


Profils exploratoires :
- pratiquants déjà réguliers, afin d’observer si certaines fonctions restent utiles dans une organisation déjà stabilisée.


Hors périmètre :
- rééducation ;
- prescription médicale ;
- suivi d’une pathologie ;
- accompagnement thérapeutique ;
- coaching sportif personnalisé au sens prescriptif.


4. Support et contraintes générales


Le MVP sera une application web responsive conçue mobile-first et installable sous forme de PWA.


Usage principal sur smartphone :
- consulter sa semaine ;
- planifier une séance ;
- renseigner rapidement ce qui s’est réellement passé ;
- indiquer une adaptation ou une annulation ;
- répondre à un bilan court ;
- interagir avec son cercle choisi.


Usage possible sur ordinateur :
- consulter l’historique ;
- lire des bilans ;
- voir des tendances ;
- gérer plus confortablement certains paramètres.


La stack technique précise reste ouverte. Elle devra être choisie selon la simplicité de développement, la maintenabilité, la sécurité, la facilité de déploiement et la capacité à produire un MVP démontrable avant les tests.


5. Périmètre du MVP


5.1 Fonctions indispensables — MUST


M01 — Création de compte et accès sécurisé.
M02 — Onboarding court présentant la philosophie de Myrte et le fait que l’application n’est pas un programme prescriptif.
M03 — Définition d’un objectif personnel et du « pourquoi » de la pratique.
M04 — Définition d’un rythme ou d’une intention de pratique compatible avec le quotidien.
M05 — Planning hebdomadaire souple des activités prévues. Pour créer une séance, seuls l’activité et le niveau de planification sont nécessaires. La durée, la distance et une note/intention sont facultatives. Myrte ne doit pas imposer de métriques de performance inutiles.
M06 — Enregistrement du résultat réel d’une séance, avec validation par l’utilisateur de la manière dont il considère l’écart éventuel entre prévu et réalisé.
M07 — Modèle d’état d’une séance : distinguer la planification et son historique (prévue, à placer, déplacée/reportée) du résultat final (réalisée comme prévu, réalisée avec adaptation ou annulée). Une activité spontanée constitue une séance distincte non planifiée. Une séance déplacée reste le même objet et peut ensuite être réalisée, adaptée ou annulée.
M08 — Pour une adaptation, un déplacement ou une annulation : possibilité d’indiquer une raison principale et, si utile, un contexte court.
M09 — Ressenti après une séance à l’aide de la Feeling Scale prévue dans le protocole.
M10 — Historique permettant de comparer simplement prévu et réalisé.
M11 — Bilan hebdomadaire court permettant de prendre du recul sur ce qui a aidé ou compliqué la semaine.
M12 — Restitution de constats simples lorsqu’une situation semble se répéter.
M13 — Possibilité pour l’utilisateur de décider lui-même d’un ajustement à partir de ces constats.
M14 — Cercle social choisi et facultatif, organisé en deux niveaux : Amis et Amis proches. Toute relation nécessite une acceptation réciproque.
M15 — Contrôle explicite de ce qui est partagé avec les membres du cercle, avec réglages généraux distincts pour Amis et Amis proches puis possibilité d’exceptions individuelles.
M16 — Interactions sociales minimales permettant au moins un encouragement simple et une demande volontaire d’encouragement adressée à un ou plusieurs Amis proches.
M17 — Application pleinement utilisable sans activer le cercle social.
M18 — Gestion des données nécessaires au protocole de recherche et association des traces à un identifiant pseudonymisé pour l’analyse.


5.2 Fonctions souhaitables — SHOULD


S01 — Rappels configurables et désactivables.
S02 — Raisons ou tags personnalisables pour compléter les catégories proposées.
S03 — Réactions ou commentaires simples dans le cercle social.
S04 — Réglages de confidentialité suffisamment fins sans devenir difficiles à comprendre, avec héritage des réglages de groupe et exceptions par personne.
S05 — Visualisation de tendances simples sur plusieurs semaines.
S06 — Journal de versions interne permettant de relier les retours utilisateurs à la version réellement utilisée.


5.3 Fonctions possibles plus tard — COULD


C01 — Personnalisation avancée des bilans.
C02 — Import depuis des services sportifs externes si cela réduit réellement la saisie.
C03 — Gamification légère uniquement si elle reste cohérente avec l’absence de culpabilisation et de compétition imposée.
C04 — Analyses plus avancées après validation de l’utilité des mécanismes centraux.


5.4 Hors premier MVP — WON’T


W01 — Enregistrement GPS continu.
W02 — Synchronisation Strava, Garmin, Apple Health ou montres connectées dans la première version testée.
W03 — Application mobile native Android/iOS séparée.
W04 — Plans d’entraînement générés ou prescrits.
W05 — Classements publics, scores entre utilisateurs ou compétition obligatoire.
W06 — Réseau social ouvert ou recherche publique de profils.
W07 — Messagerie sociale avancée.
W08 — Collecte systématique de données de santé non nécessaires : poids, fréquence cardiaque, sommeil, blessures, cycle menstruel, etc.
W09 — Vue calendrier secondaire de l’Historique dans le premier MVP.
W10 — Note de motivation supplémentaire 1–5 dans le parcours post-séance.
W11 — Gestion avancée des appareils / sessions et déconnexion distante, sauf si fournie presque sans coût par l’authentification choisie.
W12 — Récurrence automatique complexe des séances ; une duplication simple pourra être réévaluée après tests.


6. Parcours fonctionnels principaux


P01 — Première utilisation
Créer son compte → comprendre le rôle de Myrte → situer sa pratique actuelle → définir son pourquoi → définir ce qu’il souhaite réussir ou maintenir → choisir ses activités → définir un rythme initial souple → arriver sur sa première semaine.


Règle de rythme initial validée : Myrte distingue deux repères définis par l’utilisateur :
- un minimum réaliste qu’il aimerait préserver même pendant une semaine compliquée ;
- un rythme normal qui lui semblerait satisfaisant dans une semaine habituelle.


Ces deux valeurs sont des repères et non des objectifs imposés. Elles peuvent être modifiées à tout moment et ne doivent jamais servir à qualifier automatiquement une semaine de réussie ou d’échouée.


P02 — Préparer sa semaine
Consulter la semaine → ajouter ou modifier une activité prévue → choisir le niveau de précision qui correspond réellement à son organisation → pouvoir déplacer ou modifier facilement une séance.


Niveaux de précision validés pour une séance planifiée :
- jour + heure : pour les utilisateurs qui souhaitent un créneau précis ;
- jour uniquement : pour prévoir une activité sans imposer d’horaire ;
- à placer dans la semaine : pour conserver une intention de pratique sans choisir immédiatement un jour.


La précision temporelle reste facultative. Myrte ne doit jamais obliger l’utilisateur à inventer un horaire ou un jour s’il ne les connaît pas encore. Ces trois formes de planification sont considérées comme légitimes et ne sont pas hiérarchisées entre elles.


Données demandées lors de la création d’une séance :
- activité : obligatoire ;
- niveau de planification : obligatoire ;
- durée prévue : facultative ;
- distance prévue : facultative et affichée seulement lorsque cela a du sens pour l’activité ;
- note ou intention : facultative, par exemple « sortie tranquille », « reprise douce » ou « séance avec quelqu’un ».


Les champs de performance avancés (calories, zones cardio, charge d’entraînement, etc.) ne font pas partie du premier MVP. Si l’utilisateur ne renseigne ni durée ni distance, une intention simple comme « courir cette semaine » reste une séance planifiée valide.


P03 — Après une séance
Ouvrir une séance prévue → répondre à « Comment cette séance s’est-elle passée ? » → choisir l’état correspondant → renseigner seulement les informations utiles → indiquer le ressenti si une activité a réellement eu lieu → valider rapidement.


Premier choix proposé lorsqu’une séance prévue doit être renseignée :
- réalisée comme prévu ;
- réalisée avec une adaptation ;
- déplacée / reportée ;
- annulée.


« Déplacée / reportée » décrit un événement d’organisation et non nécessairement le résultat final : la même séance pourra ensuite être renseignée comme réalisée, adaptée ou annulée à son nouveau moment.


Une séance spontanée est ajoutée séparément lorsqu’une activité non prévue a été réalisée.


Règle d’interprétation : Myrte ne détermine pas automatiquement qu’une séance est « adaptée » à partir d’un petit écart de durée, distance ou horaire. C’est l’utilisateur qui indique si la différence lui paraît significative. Par exemple, une séance prévue de 5 km réalisée sur 4,9 km peut rester « réalisée comme prévu » si l’utilisateur la considère ainsi.


Pour une séance adaptée, Myrte peut demander ce qui a changé : durée, distance, activité, moment, intensité ressentie ou autre. Une raison principale est ensuite demandée lorsque le contexte est utile à comprendre ; des raisons secondaires peuvent être ajoutées de façon facultative. L’utilisateur peut également ajouter une précision libre facultative pour expliquer le contexte avec ses propres mots.


La même logique de raison principale, avec raisons secondaires facultatives et précision libre facultative, s’applique aux séances déplacées ou annulées.


La Feeling Scale est proposée uniquement lorsqu’une activité a réellement eu lieu : réalisée comme prévu, adaptée ou spontanée. Elle n’est pas demandée au moment d’un déplacement/report ni pour une annulation ; si la séance reportée est finalement réalisée, le ressenti est demandé lors de son résultat final.


P04 — Séance annulée ou reportée
Sélectionner la séance → indiquer un déplacement/report ou une annulation → choisir une raison principale → éventuellement préciser le contexte → ne pas afficher de message culpabilisant. En cas de report, choisir un nouveau moment ou remettre la séance « À placer » ; la séance conserve ensuite un résultat final distinct lorsqu’elle a réellement lieu.


P05 — Comprendre sa semaine
Consulter le bilan → voir ce qui était prévu et ce qui s’est réellement passé → repérer les écarts et leurs raisons → répondre aux deux questions hebdomadaires → décider ou non d’ajuster la semaine suivante.


Le bilan hebdomadaire comporte deux niveaux distincts.


1. Observation immédiate de la semaine
Myrte présente uniquement des faits descriptifs : nombre de séances prévues ; résultats finaux (réalisées comme prévu, adaptées, annulées et spontanées) ; événements de déplacement/report comptés séparément ; raisons principales renseignées ; éventuels écarts entre prévu et réalisé. Une séance déplacée puis réalisée ne doit jamais être comptée comme deux séances. Exemple : « 2 séances ont été déplacées cette semaine, toutes les deux pour un problème de temps / emploi du temps. »


Cette restitution ne doit pas qualifier la semaine de bonne, mauvaise, réussie ou ratée.


2. Tendances dans le temps
Myrte ne formule pas de tendance à partir d’un seul événement. Un constat de type « ce créneau semble souvent compliqué » ou « cette contrainte revient régulièrement » n’apparaît que lorsqu’un motif se répète suffisamment sur plusieurs séances ou plusieurs semaines. Avant ce seuil, l’application se limite à l’observation descriptive.


Le seuil exact n’est pas verrouillé à ce stade. La littérature sur le feedback et les interventions numériques adaptatives soutient l’intérêt de retours personnalisés, contextualisés et fondés sur des règles de décision explicites, mais ne fournit pas de règle générale validant un seuil du type « 3 occurrences sur 4 semaines » pour le cas de Myrte. Le seuil devra donc être défini comme une règle produit testable, simple et transparente, puis ajusté à partir des tests utilisateurs et des données de l’expérimentation.


Questions hebdomadaires prévues :
- « Qu’est-ce qui vous a aidé ou compliqué votre pratique cette semaine ? »
- « Souhaitez-vous changer quelque chose pour la semaine prochaine ? »


L’ajustement n’est jamais obligatoire. L’utilisateur peut conserver exactement la même organisation s’il le souhaite.


P06 — Ajustement guidé mais non imposé
Lorsqu’un motif se répète suffisamment selon une règle de détection encore à préciser, Myrte peut présenter un constat factuel puis demander à l’utilisateur s’il souhaite changer quelque chose. L’application ne modifie jamais le planning seule et ne formule pas une solution comme une consigne.


Structure d’un constat :
- rappeler le fait observé avec une formulation neutre ;
- éviter de transformer l’observation en vérité générale ;
- demander à l’utilisateur s’il souhaite agir.


Exemple : « Vos séances prévues le mardi soir ont souvent été déplacées ces dernières semaines. Est-ce que vous souhaitez changer quelque chose ? »


Actions proposées :
- « Modifier mon organisation » : l’utilisateur choisit lui-même ce qu’il souhaite changer ;
- « Garder comme ça » : aucune modification n’est appliquée ;
- « Ce constat ne me paraît pas pertinent » : le retour est conservé afin d’éviter de répéter inutilement la même interprétation et de mesurer la pertinence des constats pendant les tests ;
- « Me le rappeler plus tard » : option possible si elle reste simple et utile dans le MVP.


Si l’utilisateur souhaite ajuster son organisation, Myrte peut lui ouvrir les éléments modifiables — jour, heure, durée prévue, activité, rythme minimum ou rythme normal — sans recommander automatiquement une solution précise.


Règle centrale : Myrte aide à observer et à réfléchir, mais l’utilisateur reste décisionnaire de l’ajustement.


P07 — Cercle social
Le cercle social de Myrte repose sur deux niveaux : « Amis » et « Amis proches ». Il n’y a pas de limite arbitraire au nombre de personnes dans l’un ou l’autre niveau. Une relation n’existe qu’après acceptation des deux côtés.


Parcours général :
Inviter une personne → la personne accepte → elle devient un ami → Myrte affiche immédiatement les réglages de partage par défaut applicables à ce niveau → l’utilisateur peut conserver ces réglages ou les personnaliser tout de suite → l’utilisateur peut éventuellement classer la personne parmi ses amis proches → Myrte affiche alors les réglages par défaut des Amis proches et propose à nouveau de les modifier immédiatement → les droits restent modifiables ou révocables à tout moment.


Réglages généraux :
- un réglage global définit ce que voient les Amis ;
- un second réglage global définit ce que voient les Amis proches ;
- par défaut, les Amis proches disposent d’un niveau de visibilité au moins équivalent à celui des Amis ;
- chaque ami ou ami proche peut ensuite avoir des réglages individuels pour adapter ce qui lui est visible, sans obliger l’utilisateur à modifier tout le groupe.


Le modèle doit donc fonctionner selon une logique de valeurs par défaut héritées du groupe, complétées si nécessaire par des exceptions par personne.


Notifications sociales :
Les notifications concernant l’activité d’un utilisateur ne sont possibles que pour les Amis proches. Elles nécessitent en plus un consentement explicite du destinataire : être classé comme Ami proche ne suffit pas à recevoir automatiquement des notifications. Le destinataire doit accepter de les recevoir et doit pouvoir les désactiver à tout moment.


Une personne qui n’est pas Ami proche ne reçoit pas de notification sociale de ce type, même si elle peut voir certaines informations selon les réglages de partage.


Le cercle social reste facultatif et Myrte doit rester pleinement utilisable sans aucun ami.


7. Règles d’expérience utilisateur


UX01 — Une séance déplacée, adaptée ou annulée ne doit pas être présentée comme un échec.
UX02 — La saisie après une séance doit rester très courte.
UX03 — Le produit doit privilégier une information utile plutôt qu’une accumulation de métriques.
UX04 — Les notifications doivent être limitées, configurables et avoir une raison claire.
UX05 — Les formulations doivent rester simples, directes et non culpabilisantes.
UX06 — L’utilisateur doit comprendre pourquoi une donnée lui est demandée.
UX07 — Une suggestion doit rester identifiable comme une proposition et non comme une consigne.
UX08 — Le fonctionnement central doit rester compréhensible sans tutoriel long.


8. By Design


Privacy — collecte minimale, contrôle du partage, pseudonymisation des données de recherche et suppression possible des données encore rattachables à une personne.


Accessibility — interface lisible, navigation compréhensible, contrastes suffisants, focus clavier visible, labels explicites et information jamais transmise uniquement par la couleur.


Sustainability — traitements et données limités à ce qui apporte une valeur réelle ; pas de collecte ou de calcul continu inutile.


Usability — priorité à la faible friction, à la rapidité des saisies et à la compréhension immédiate des actions principales.


Security — authentification, HTTPS, contrôle d’accès, protection du stockage et aucune donnée individuelle de participant en clair dans le dépôt Git.


9. Direction artistique


La charte graphique Myrte v0.2 constitue la référence visuelle actuelle.


Couleur principale : Violet Myrte #6F4EE8.
Violet profond : #4727A8.
Lavande : #C9B8FF.
Lavande très claire : #F1EDFF.
Accent orange : #F08A24.
Texte principal : #25212B.
Fond global : #FAF8FC.


Positionnement visuel : calme, humain, contemporain, très lisible. Le violet porte l’identité et les actions principales ; l’orange sert d’accent ponctuel ; la lavande sert aux zones calmes. Éviter les codes visuels agressifs de performance sportive.


10. Critères de réussite du MVP


Le MVP n’est pas considéré comme réussi uniquement parce qu’il fonctionne techniquement ou parce que les utilisateurs disent l’aimer.


L’évaluation portera sur :
- l’usage réel des fonctions centrales ;
- la possibilité d’observer les mécanismes associés à H1 ;
- l’utilité et les limites du cercle social pour H2 lorsqu’il est utilisé ;
- les frictions et problèmes d’utilisabilité ;
- les cinq dimensions By Design ;
- les abandons ou faibles usages, qui restent des résultats utiles.


11. Historique des décisions autrefois ouvertes


Cette section correspond à une étape antérieure de la spécification. Plusieurs points listés ci-dessous ont depuis été arbitrés. Ne pas l’utiliser comme liste actuelle des points ouverts : les sections 162 à 170 et le registre de cohérence pré-Figma priment.
- contenu exact de l’onboarding ;
- formulation finale de l’écran de rythme initial et éventuelles bornes de saisie ;
- règles d’affichage contextuel des raisons selon le type d’écart et éventuels ajustements après tests utilisateurs ;
- logique exacte déclenchant un constat ou une suggestion ;
- informations visibles dans l’historique et les bilans ;
- liste exacte des informations partageables et choix des réglages par défaut Amis / Amis proches, avec possibilité d’autoriser ou retirer certaines catégories personne par personne ;
- type d’encouragement minimal du cercle social et contenu exact des notifications réservées aux Amis proches ayant accepté de les recevoir ;
- politique exacte des rappels ;
- méthode d’authentification ;
- structure de données et architecture technique ;
- critères d’acceptation écran par écran ;
- instrumentation nécessaire au protocole de recherche.


12. Règle de versionnement


Une évolution importante du périmètre, d’un parcours central ou d’une règle fonctionnelle doit être tracée dans le cahier des charges et dans le journal de versions du MVP. Les corrections mineures de formulation ou de mise en forme ne nécessitent pas une nouvelle version à elles seules.


Prochaine étape de travail


Transformer les parcours P01 à P07 en exigences détaillées et critères d’acceptation, puis définir les écrans nécessaires avant de commencer les maquettes Figma.




13. Référentiel des raisons d’écart — version validée


Pour une séance adaptée, déplacée ou annulée, Myrte utilise une même base courte de raisons afin d’éviter les doublons et de faciliter l’analyse dans le temps.


Raisons proposées :
- temps / emploi du temps ;
- imprévu ou changement de dernière minute ;
- fatigue / manque d’énergie ;
- manque d’envie / motivation ;
- je ne me sentais pas en condition ;
- météo ou conditions extérieures ;
- matériel, lieu ou transport ;
- opportunité différente ou activité avec quelqu’un ;
- choix personnel de faire autrement ;
- autre.


Règles de saisie :
- une raison principale ;
- une ou deux raisons secondaires facultatives ;
- un champ libre facultatif « Préciser si vous le souhaitez » ;
- aucune obligation de justification détaillée ;
- pas de raison demandée pour une séance spontanée, sauf évolution ultérieure justifiée par les tests.


Le champ libre sert à conserver le contexte sans multiplier les catégories. Exemple : raison principale « temps / emploi du temps », précision facultative « réunion terminée tard ». Les catégories restent volontairement larges pour pouvoir repérer des tendances sans transformer chaque saisie en questionnaire.




14. Partage social — granularité et exceptions individuelles


Le partage social de Myrte fonctionne par catégories d’information et non par un simple bouton « tout partager ».


Principe général :
- chaque catégorie d’information possède un réglage par défaut pour les Amis ;
- chaque catégorie possède un réglage par défaut pour les Amis proches ;
- les Amis proches ont par défaut un accès au moins équivalent à celui des Amis ;
- l’utilisateur peut ensuite créer une exception pour une personne précise, afin d’autoriser davantage ou de retirer une catégorie sans modifier les réglages de tout le groupe.


Exemple : l’utilisateur peut choisir de ne pas partager son ressenti avec tous ses Amis proches, mais de l’autoriser uniquement pour une ou plusieurs personnes particulières, par exemple son ou sa partenaire.


Catégories de partage à prévoir dans le MVP :
- activité prévue ;
- activité réalisée ;
- résultat de la séance : comme prévu, adaptée, annulée ou spontanée ;
- événement de déplacement/report lorsqu’il est partagé ;
- durée et/ou distance lorsque ces informations existent ;


- objectif personnel ;
- ressenti post-séance ;
- raisons d’adaptation, de déplacement ou d’annulation ;




Certaines catégories sont considérées comme plus personnelles — notamment le ressenti, les raisons d’écart et certains objectifs — et devront donc avoir des réglages de partage particulièrement explicites. Elles ne doivent pas être rendues visibles par défaut à tous les contacts uniquement parce qu’ils sont Amis proches.


L’interface devra rendre compréhensible l’origine d’un droit : réglage général du groupe ou exception individuelle. L’utilisateur doit pouvoir revenir facilement au réglage général après avoir créé une exception.


15. Présentation des réglages sociaux dans le parcours utilisateur


Les réglages de partage par défaut ne doivent pas être appliqués silencieusement. Lorsqu’une nouvelle relation est créée ou qu’un Ami devient Ami proche, Myrte présente clairement ce qui sera visible avec les réglages actuels.


L’écran propose deux actions principales :
- « Garder ces réglages » ;
- « Personnaliser maintenant ».


Le parcours recommandé est donc : accepter la relation → voir immédiatement ce qui sera partagé → conserver ou modifier → continuer.


L’utilisateur n’est pas obligé de passer par une page de paramètres complète avant de poursuivre. Une personnalisation rapide doit être possible directement dans le parcours, puis les mêmes réglages restent accessibles plus tard depuis les paramètres de la relation.


Pour les catégories plus personnelles — ressenti, raisons d’écart, précision libre, objectif ou autres textes personnels — le réglage doit être présenté explicitement et ne pas être activé sans que l’utilisateur puisse le voir avant validation.


Cette logique permet de proposer des valeurs par défaut simples sans masquer les conséquences du partage et réduit le risque qu’un utilisateur pense qu’un Ami ou un Ami proche voit moins — ou davantage — que ce qui est réellement autorisé.


16. Notifications sociales des Amis proches


Le droit de voir une information et le droit de recevoir une notification à son sujet sont deux choses distinctes. Un Ami proche peut donc avoir accès à une information dans Myrte sans recevoir de notification push correspondante.


Dans le premier MVP, les notifications sociales push sont limitées aux interactions directement adressées à l’utilisateur :
- encouragement reçu ;
- demande volontaire d’encouragement envoyée par un Ami proche autorisé ;
- demande d’Ami ou évolution de relation nécessitant une action.


Une séance réalisée peut apparaître dans l’activité récente du Cercle selon les permissions, mais ne déclenche pas de notification push automatique dans le noyau MVP.


Aucune notification sociale automatique n’est envoyée pour une annulation, un déplacement, un mauvais ressenti, une semaine moins active ou un rythme non atteint. Ces informations peuvent éventuellement être visibles dans l’application selon les réglages de partage, mais elles ne doivent pas devenir des alertes susceptibles de créer pression, surveillance ou culpabilisation.


La fonction « J’aurais bien besoin d’un encouragement » constitue un mécanisme central à tester pour H2 : l’utilisateur choisit explicitement quand il souhaite solliciter un soutien et à quels Amis proches il adresse la demande.


Une notification sociale ne peut être envoyée que si deux autorisations sont réunies :
- l’utilisateur autorise cette personne à recevoir le type de notification concerné ;
- le destinataire a accepté de recevoir ce type de notification pour cet utilisateur.


Le destinataire peut désactiver toutes les notifications d’une personne sans supprimer la relation. L’émetteur peut également retirer cette autorisation à tout moment.


Les notifications sociales doivent respecter les préférences générales de notification et les plages de silence définies par le destinataire. Myrte ne doit pas utiliser les notifications sociales pour provoquer artificiellement l’engagement ou relancer un utilisateur à répétition.


17. Encouragements et demandes de soutien


Le soutien social doit rester simple, humain et non compétitif. Le MVP propose deux formes de réponse :
- réactions rapides positives, par exemple « Bravo », « Courage » ou « Bien joué », éventuellement accompagnées d’un emoji ;
- petit message libre facultatif.


Aucun compteur public de réactions, score social, classement ou mécanisme de compétition entre proches n’est affiché.


Lorsqu’un utilisateur choisit « J’aurais bien besoin d’un encouragement », il peut :
- sélectionner un seul Ami proche ;
- sélectionner plusieurs Amis proches ;
- éventuellement sélectionner tous ses Amis proches autorisés à recevoir ce type de notification ;
- ajouter un court message facultatif pour donner du contexte.


Exemple : « Pas trop la motivation pour ma sortie ce soir. »


Les destinataires peuvent répondre par une réaction rapide ou un message court. La demande de soutien ne doit pas devenir un fil de discussion complexe ou une messagerie générale dans le premier MVP.


18. Consultation de l’activité du cercle


Le cercle social ne prend pas la forme d’un réseau social complet ni d’un fil algorithmique.


Le MVP propose deux niveaux de consultation :
- une vue récente du cercle, présentant de façon chronologique les activités ou informations partagées récemment par les contacts ;
- une fiche individuelle par Ami ou Ami proche, affichant uniquement les informations que cette personne a autorisé l’utilisateur à voir.


La vue récente reste simple : pas de classement, pas d’algorithme de mise en avant, pas de compteur de vues ou de popularité, pas de scroll infini conçu pour retenir l’utilisateur.


La fiche individuelle peut regrouper selon les permissions : dernières activités, séances prévues, objectif, ressenti ou raisons d’écart explicitement partagés. Le « pourquoi » personnel, les notes libres et les bilans / tendances complets restent privés dans le MVP de base.


La logique de confidentialité reste prioritaire : la rubrique Cercle ne doit jamais permettre de déduire ou d’afficher une information qui n’a pas été autorisée dans les réglages de partage.


19. Partage des séances prévues — niveau de détail


Le partage d’une activité prévue et le partage de son moment précis sont deux permissions distinctes.


Catégories séparées :
- activité prévue : permet de voir qu’une activité est envisagée ;
- jour prévu : permet de voir le jour auquel elle est planifiée ;
- heure prévue : permet de voir l’horaire exact lorsqu’il existe.


Exemple : un Ami proche peut être autorisé à voir « Vélo prévu cette semaine » sans connaître le jour ni l’heure. Un autre contact peut être autorisé à voir « Vélo mardi », tandis qu’une personne plus proche peut voir « Vélo mardi à 18 h ».


Cette granularité évite qu’autoriser le partage d’une intention de pratique revienne automatiquement à partager son emploi du temps détaillé.


Les réglages suivent la même logique que le reste du cercle social : valeurs par défaut pour Amis et Amis proches, puis exceptions possibles par personne.


20. Séances partagées et activité réalisée avec un proche — extension niveau C


Proposer une séance ensemble


Lorsqu’un utilisateur est autorisé à voir une séance prévue, il peut, si le propriétaire de la séance autorise cette interaction, utiliser l’action « Proposer de la faire ensemble ».


Le propriétaire reçoit une proposition simple qu’il peut accepter ou refuser. Le premier MVP ne crée pas une séance unique appartenant à plusieurs comptes : chaque utilisateur conserve sa propre séance, son propre statut, son propre ressenti et ses propres données de suivi. Si la proposition est acceptée, les séances peuvent simplement être liées par l’information « prévue avec X ».


Une modification ou une annulation par l’un des participants ne modifie pas automatiquement la séance de l’autre. Une évolution plus avancée vers de vrais événements partagés pourra être étudiée plus tard si les tests montrent un besoin réel.


Indiquer après coup qu’une séance a été faite avec quelqu’un


Après une séance réalisée — prévue ou spontanée — l’utilisateur peut indiquer facultativement qu’elle a été faite avec une ou plusieurs personnes.


Deux cas sont prévus :
- avec un contact Myrte : sélectionner un ou plusieurs Amis / Amis proches ;
- avec une personne hors Myrte : possibilité d’indiquer simplement « avec quelqu’un » ou un libellé privé, sans créer de compte ni d’invitation obligatoire.


Le fait d’associer un contact Myrte à une séance ne doit pas modifier automatiquement ses propres données de pratique. Si cette association doit devenir visible à d’autres personnes dans le cercle social, le contact concerné doit pouvoir la confirmer ou refuser qu’elle apparaisse publiquement avec son identité.


Cette information peut être utilisée pour analyser, avec prudence, si la pratique accompagnée revient dans certaines semaines ou si elle semble jouer un rôle dans l’expérience de l’utilisateur, sans en déduire automatiquement un effet positif ou négatif.


21. Page d’accueil — principe de conception


La page d’accueil doit rester épurée et immédiatement compréhensible. L’utilisateur ne doit pas avoir à chercher où se trouve une information importante ni à interpréter un tableau de bord complexe.


Chaque information affichée sur l’accueil doit répondre à un besoin concret et identifiable. Une donnée n’est pas affichée simplement parce qu’elle est disponible techniquement.


Questions auxquelles l’accueil doit répondre rapidement :
- qu’est-ce que j’avais prévu cette semaine ?
- où en suis-je réellement ?
- y a-t-il une action utile à faire maintenant ?


Structure retenue :
- résumé simple de la semaine et du rythme personnel, sans score culpabilisant ;
- liste claire des séances prévues ou à placer ;
- accès direct à l’ajout d’une séance ;
- bloc « À faire » uniquement lorsqu’une action réelle est nécessaire : renseigner une séance passée, répondre au bilan, consulter un constat, répondre à une proposition ou invitation ;
- aperçu social éventuel, secondaire par rapport au suivi personnel.


Règles UX :
- priorité visuelle aux informations utiles aujourd’hui ou cette semaine ;
- pas de graphique ou statistique sans usage clair ;
- pas de surcharge de cartes ou de métriques ;
- pas de redondance entre plusieurs blocs ;
- hiérarchie visuelle stable et logique d’un écran à l’autre ;
- les informations secondaires restent accessibles sans envahir l’accueil ;
- si une information ne déclenche aucune compréhension, décision ou action utile, elle n’a pas vocation à être affichée sur la page d’accueil.


L’objectif est qu’un utilisateur comprenne la page en quelques secondes sans se demander « où est l’information ? » ni « à quoi sert ce chiffre ? ».


22. Navigation principale


La navigation principale mobile est limitée à quatre entrées afin de rester immédiatement compréhensible :
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle.


Le profil et les paramètres ne constituent pas un onglet principal. Ils sont accessibles depuis un bouton de profil dans l’en-tête, représenté par les initiales du display_name dans le MVP.


Rôle de chaque entrée :


Accueil
Vue utile à l’instant présent : résumé de la semaine, séances importantes, actions à faire et aperçu social secondaire si pertinent.


Ma semaine
Espace principal d’organisation : planning complet, séances à placer, ajout, déplacement, modification et consultation détaillée de la semaine.


Suivi
Espace de recul : historique, bilans hebdomadaires, comparaison prévu / réalisé, tendances détectées et constats passés.


Cercle
Espace social : Amis, Amis proches, activité partagée, encouragements, invitations et demandes de soutien.


Profil / Paramètres
Accessible hors barre principale : profil, objectif et rythme personnel, activités, confidentialité et partage, notifications, compte et sécurité, gestion des données.


Règles de navigation :
- une fonction importante possède un emplacement principal clair ;
- éviter de dupliquer un écran complet dans plusieurs sections ;
- l’Accueil peut résumer une information, mais la source complète reste dans la section dédiée ;
- les libellés doivent rester simples et compréhensibles sans apprentissage ;
- un bouton d’ajout de séance doit rester facilement accessible depuis Accueil et Ma semaine sans devenir un onglet supplémentaire.


Repère mental visé :
- savoir ce qui m’attend → Accueil ;
- organiser ma pratique → Ma semaine ;
- comprendre ce qui s’est passé → Suivi ;
- interagir avec mes proches → Cercle ;
- régler l’application → Profil / Paramètres.


23. Écran « Ma semaine »


Sur mobile, l’écran « Ma semaine » utilise une liste verticale chronologique plutôt qu’un calendrier en grille. L’objectif est de privilégier la lisibilité, l’accès rapide aux actions et la compréhension immédiate de la semaine.


Structure proposée :
- titre « Ma semaine » ;
- navigation semaine précédente / suivante ;
- accès rapide à « Cette semaine » ;
- rappel discret du minimum réaliste et du rythme normal ;
- bloc « À placer cette semaine » pour les séances sans jour défini ;
- liste des jours de la semaine avec les séances associées ;
- bouton « + Ajouter une séance » facilement accessible.


Chaque carte de séance affiche uniquement les informations utiles : activité, moment prévu, éventuelle durée ou distance si elles ont été renseignées, puis l’état réel lorsque la séance a été traitée.


Les statuts visibles doivent distinguer clairement l’organisation de la séance et son résultat. Une carte peut donc indiquer « À placer », « À renseigner » ou « Déplacée / reportée » tant que le résultat final n’est pas connu, puis « Réalisée », « Adaptée », « Annulée » ou « Spontanée » lorsque la situation est finalisée. Ces statuts ne doivent pas transformer l’écran en tableau statistique.


Actions principales :
- ouvrir une séance pour consulter ou modifier ses détails ;
- déplacer une séance vers un autre jour ;
- replacer une séance dans « À placer cette semaine » ;
- ajouter une nouvelle séance ;
- traiter une séance passée en indiquant ce qui s’est réellement produit.


Sur mobile, le déplacement par sélection d’un nouveau jour est la méthode principale. Le glisser-déposer peut être ajouté comme confort supplémentaire, mais il ne doit jamais être le seul moyen disponible.


Une journée sans séance peut rester visuellement légère avec une mention simple du type « Rien de prévu », sans créer une grande zone vide ou un bloc inutile.


Sur écran plus large, le MVP conserve une liste structurée des jours et exploite l’espace supplémentaire par une mise en page plus horizontale et un panneau de détail. Une grille calendrier complète est volontairement différée.


24. Cartes de séance et fiche séance unique


Les cartes de séance utilisées dans « Ma semaine », l’Accueil et les autres vues doivent rester compactes et cohérentes.


Informations affichées directement sur une carte :
- activité ;
- moment prévu : jour, heure ou mention « À placer cette semaine » selon le niveau de planification ;
- durée prévue et/ou distance prévue uniquement si elles ont été renseignées et si elles sont utiles ;
- statut utile de la séance : état de planification lorsque le résultat n’est pas encore connu, puis résultat final lorsqu’il existe ;
- mention discrète « Avec X » lorsqu’une séance a été prévue ou réalisée avec quelqu’un et que cette information est pertinente dans le contexte d’affichage.


Les informations détaillées — note personnelle, raisons d’écart, précision libre, ressenti post-séance, historique des modifications ou réglages de partage — ne sont pas affichées directement sur la carte afin d’éviter la surcharge.


Interaction principale :
Un appui sur une carte ouvre toujours la même fiche séance, quel que soit l’endroit de l’application depuis lequel elle est consultée.


La fiche séance centralise :
- détails prévus ;
- modification de la séance ;
- résultat réel ;
- adaptation, déplacement ou annulation ;
- raisons et précision facultative ;
- ressenti post-séance lorsque pertinent ;
- personnes avec qui la séance était prévue ou a été réalisée ;
- réglages de partage liés à cette séance si une exception spécifique est nécessaire.


Objectif UX : une même séance doit avoir un comportement cohérent partout dans l’application. L’utilisateur ne doit pas apprendre plusieurs façons différentes de consulter ou modifier le même objet.


25. Fiche séance contextuelle


La fiche séance ne doit pas être un grand formulaire fixe affichant toutes les informations en permanence. Son contenu s’adapte au moment où elle est consultée et à l’état de la séance.


Avant la séance
Priorité aux informations prévues et aux actions d’organisation :
- activité ;
- jour / heure ou mention « À placer cette semaine » ;
- durée / distance si renseignées ;
- note ou intention éventuelle ;
- personnes avec qui la séance est prévue ;
- actions : modifier, déplacer, remettre « À placer », proposer / gérer une séance avec quelqu’un, supprimer si nécessaire.


Après l’heure ou le jour prévu, tant que la séance n’est pas renseignée
La fiche met en avant l’action principale : « Comment cette séance s’est-elle passée ? » puis quatre réponses initiales : réalisée comme prévu, adaptée, déplacée / reportée ou annulée. Le déplacement reste un événement de planification : la même séance pourra ensuite recevoir son résultat final.


Une fois la séance renseignée
La fiche devient une lecture synthétique du prévu et du réel :
- ce qui était prévu ;
- ce qui a réellement été fait ;
- état final ;
- éventuelle adaptation ;
- raison principale, raisons secondaires et précision libre si elles existent ;
- ressenti post-séance lorsque pertinent ;
- personne(s) avec qui la séance a été réalisée ;
- partage social appliqué à cette séance.


Règles UX :
- mettre l’action la plus pertinente en premier selon le contexte ;
- masquer les champs qui n’ont aucun sens dans l’état actuel ;
- ne jamais obliger l’utilisateur à parcourir toutes les sections pour effectuer une action simple ;
- conserver une présentation cohérente entre séance prévue, spontanée et déjà renseignée ;
- permettre de corriger une saisie après coup, tout en gardant si nécessaire une trace technique minimale de la modification pour l’analyse de l’expérimentation.


26. Espace « Suivi »


L’espace « Suivi » sert à prendre du recul sur la pratique sans transformer Myrte en tableau de statistiques sportives. Il est organisé en trois sous-vues distinctes afin que l’utilisateur comprenne immédiatement ce qu’il cherche.


26.1 Historique
Répond à la question : « Qu’est-ce qui s’est réellement passé ? »


Contenu principal :
- séances passées classées chronologiquement ;
- distinction claire entre séance prévue, spontanée, adaptée, déplacée ou annulée ;
- accès à la fiche séance complète ;
- filtres simples si nécessaire : activité, état, période ;
- pas de filtres complexes dans le premier MVP.


26.2 Bilans
Répond à la question : « Comment ai-je vécu et compris mes semaines ? »


Contenu principal :
- bilans hebdomadaires passés ;
- réponses aux deux questions de réflexion ;
- résumé factuel de chaque semaine ;
- éventuels ajustements décidés par l’utilisateur à ce moment-là.


Les bilans ne doivent pas être réécrits automatiquement a posteriori par Myrte. Ils représentent ce que l’utilisateur avait observé et décidé à ce moment précis.


26.3 Tendances
Répond à la question : « Qu’est-ce qui semble revenir dans le temps ? »


Contenu principal :
- constats détectés sur plusieurs séances ou plusieurs semaines ;
- statut de chaque constat : nouveau, consulté, jugé pertinent, jugé non pertinent, ignoré ou utilisé pour effectuer un ajustement ;
- possibilité de revoir les constats passés ;
- explication simple de ce qui a conduit au constat lorsque cela est possible.


Aucune tendance ne doit être présentée comme une vérité ou un diagnostic. L’utilisateur garde la possibilité de la rejeter.


Règles UX de l’espace Suivi :
- séparer faits, réflexion personnelle et tendances ;
- limiter le nombre de graphiques ;
- ne pas afficher une statistique sans besoin clair ;
- privilégier des formulations compréhensibles plutôt que des indicateurs techniques ;
- permettre de remonter dans le temps sans noyer l’utilisateur dans toutes les données ;
- ne pas transformer le Suivi en outil de performance sportive avancée.


27. Historique — structure détaillée et repères issus des interfaces existantes


La conception de l’Historique doit s’appuyer sur des conventions déjà bien comprises dans les applications de suivi d’activité, sans recopier leur logique de performance lorsqu’elle ne correspond pas à Myrte.


Repères observés dans des applications existantes :
- les historiques sont généralement présentés de manière chronologique ;
- un appui sur une activité ouvre son détail ;
- les filtres principaux portent souvent sur la période et le type d’activité ;
- les vues calendrier ou par période servent surtout à naviguer rapidement dans l’historique ;
- les résumés de période permettent d’obtenir une lecture globale avant d’ouvrir une activité précise.


Myrte reprend ces conventions utiles, mais adapte leur contenu à sa philosophie : pas de classement, pas de records mis en avant par défaut, pas de séries obligatoires, pas de taux de réussite global.


Structure de l’écran Historique :
- en-tête avec période sélectionnée ;
- navigation simple entre périodes ;
- résumé descriptif de la période ;
- filtres légers ;
- liste chronologique des séances ;
- ouverture de la fiche séance unique au toucher.


Résumé descriptif de période
Le résumé doit uniquement montrer des informations qui aident à comprendre la pratique sur la période choisie. Exemples :
- nombre de séances réellement réalisées ;
- nombre de séances adaptées ;
- nombre de séances spontanées ;
- éventuellement nombre de séances déplacées ou annulées si cette information est utile à la lecture du contexte.


Il ne doit pas afficher automatiquement un « taux de réussite », un pourcentage de conformité au planning ou une note globale.


Filtres du premier MVP :
- période ;
- activité ;
- état de séance.


Une recherche textuelle ou des filtres avancés ne sont ajoutés que si les tests montrent qu’ils répondent à un besoin réel.


Organisation chronologique :
- regroupement par semaine ou par mois selon la période affichée ;
- conservation des mêmes cartes compactes que dans les autres écrans ;
- chaque séance reste ouvrable vers la même fiche détaillée.


Vue calendrier
Une vue calendrier secondaire n’est pas retenue dans le MVP initial. La liste chronologique reste la vue principale. Une vue calendrier pourra être réévaluée après les premiers tests si un besoin réel de navigation par date apparaît.


Principe de conception réutilisable pour les prochains écrans
Avant de concevoir un écran Myrte, vérifier les conventions d’interface déjà utilisées dans des produits comparables afin de ne pas réinventer inutilement des interactions connues. Conserver les patterns qui améliorent la compréhension et l’efficacité, mais écarter ceux qui contredisent le positionnement de Myrte, notamment les logiques centrées sur la performance, les séries, la compétition ou la surcharge de métriques.


28. Sous-vue « Bilans »


La sous-vue « Bilans » présente les semaines sous forme de cartes chronologiques compactes. Elle ne cherche pas à noter ou classer les semaines, mais à conserver la trace de ce qui s’est passé, de ce que l’utilisateur en a compris et des ajustements qu’il a éventuellement choisis.


Liste des bilans
Chaque carte hebdomadaire affiche au minimum :
- période de la semaine ;
- résumé descriptif très court : séances réalisées, adaptées, spontanées et autres états utiles ;
- état du bilan : à faire ou terminé.


Un bilan non réalisé peut être mis en avant comme action utile, sans message culpabilisant.


Détail d’un bilan
Le bilan ouvert est organisé en trois blocs.


1. Ce qui s’est passé
Résumé factuel de la semaine : séances prévues ; résultats finaux (réalisées comme prévu, adaptées, annulées et spontanées) ; déplacements / reports comptés séparément comme événements d’organisation ; principales raisons renseignées.


2. Mon recul sur la semaine
Conservation des deux questions prévues dans le protocole :
- « Qu’est-ce qui vous a aidé ou compliqué votre pratique cette semaine ? »
- « Souhaitez-vous changer quelque chose pour la semaine prochaine ? »


Les réponses sont conservées telles qu’elles ont été données à ce moment-là et ne sont pas réécrites automatiquement a posteriori.


3. Ce que j’ai décidé
Si l’utilisateur a choisi un ajustement, celui-ci est affiché clairement. S’il n’a souhaité aucun changement, Myrte affiche simplement qu’aucun changement n’a été décidé. Ne rien modifier est considéré comme une décision valide.


Ce que Myrte n’affiche pas dans les bilans :
- note de semaine ;
- étoiles ;
- pourcentage de réussite ;
- comparaison « meilleure / pire » ;
- classement ou jugement sur la qualité de la semaine.


Les comparaisons entre plusieurs semaines et les motifs récurrents appartiennent à la sous-vue « Tendances », pas au bilan hebdomadaire lui-même.


Moment du bilan
Le bilan n’est pas imposé à un jour ou une heure universels. L’utilisateur définit le moment qui correspond à la fin de sa semaine personnelle. Myrte propose alors le bilan à ce moment-là.


Un rappel configurable peut être envoyé si le bilan n’a pas encore été réalisé. Le rappel reste désactivable et ne doit pas être répété de manière insistante.


Principe UX : lorsque le bilan est pertinent au moment présent, il peut apparaître dans le bloc « À faire » de l’Accueil afin d’éviter à l’utilisateur d’avoir à le chercher dans Suivi.


29. Sous-vue « Tendances »


La sous-vue « Tendances » présente les motifs qui semblent se répéter dans le temps. Elle doit rester explicable, non prescriptive et compréhensible : Myrte montre ce qu’elle a observé, explique sur quelles données le constat repose et laisse l’utilisateur décider de sa pertinence.


Structure d’une carte de tendance :


1. Ce que Myrte a remarqué
Formulation courte, factuelle et prudente. Exemple : « Vos séances prévues le soir ont souvent été déplacées récemment. »


2. Sur quoi cela repose
Afficher les éléments qui ont conduit au constat, dans une forme simple : nombre d’occurrences, période concernée, type de séances ou motif récurrent. Exemple : « 3 séances concernées sur les dernières semaines. »


3. Qu’en pensez-vous ?
L’utilisateur peut indiquer :
- « Pertinent » ;
- « Pas pertinent » ;
- « Je ne sais pas encore ».


4. Avez-vous changé quelque chose ?
L’utilisateur peut indiquer :
- « Oui » ;
- « Non » ;
- « Plus tard ».


Si un ajustement a été réalisé depuis la carte, celui-ci peut être relié au constat afin de conserver la trace du raisonnement sans imposer de lien causal.


Organisation de la sous-vue :
- constats actifs ou récents ;
- constats jugés pertinents ;
- constats jugés non pertinents ;
- constats ayant conduit à un ajustement ;
- historique consultable des constats passés.


Règles UX et méthodologiques :
- toujours permettre de comprendre pourquoi un constat est affiché ;
- ne jamais présenter une tendance comme un diagnostic ou une vérité ;
- ne pas masquer les données sur lesquelles elle repose ;
- permettre de rejeter un constat sans conséquence négative ;
- éviter de répéter un constat rejeté sans nouvelle information significative ;
- ne pas multiplier les tendances affichées simultanément ;
- privilégier les constats susceptibles d’aider réellement l’utilisateur à comprendre son organisation.


Le seuil de détection d’une tendance reste volontairement ouvert à ce stade et devra être défini puis testé séparément.


30. Mode expérimentation — accès aux formulaires de recherche


Pendant la période de tests du mémoire, Myrte peut afficher un espace temporaire « Étude » réservé aux participants. Cet espace ne fait pas partie du produit permanent : il sert uniquement à faciliter le protocole de recherche et doit pouvoir être masqué ou supprimé lorsque l’expérimentation est terminée.


Accès
Sur mobile, la navigation principale reste limitée à Accueil / Ma semaine / Suivi / Cercle, y compris pendant l’étude. L’espace temporaire « Étude » est accessible depuis une entrée clairement identifiable dans l’en-tête ou Profil / Paramètres, et une action peut remonter dans « À faire » sur l’Accueil lorsqu’elle est attendue. Sur desktop, où l’espace est suffisant, une entrée « Étude » peut être ajoutée temporairement à la navigation latérale. Hors expérimentation, aucun accès Étude n’est affiché.


Objectif de l’espace
L’utilisateur doit pouvoir savoir rapidement :
- s’il a une action de recherche à réaliser ;
- quel formulaire ou entretien est concerné ;
- jusqu’à quand il peut le faire ;
- s’il l’a déjà complété.


Contenu possible :
- statut du questionnaire initial, normalement complété avant l’accès à Myrte ;
- formulaires additionnels propres au protocole lorsqu’ils existent ; le bilan hebdomadaire natif de Myrte n’est pas dupliqué dans un formulaire externe sauf besoin méthodologique explicite ;
- étapes d’entretien initial, intermédiaire et final lorsqu’elles doivent être rappelées dans Myrte ;
- formulaire externe supplémentaire uniquement s’il est explicitement ajouté au protocole ;
- informations pratiques sur l’étude, le consentement et le contact du porteur du mémoire ;
- rappel de la version de Myrte actuellement testée si cela aide à relier les retours à une version précise.


Présentation recommandée :
- une carte « À faire » pour le formulaire actuellement attendu ;
- un état clair « Terminé » lorsqu’il a été complété ;
- accès direct au formulaire concerné via un bouton unique ;
- pas de liste compliquée de tous les outils de recherche si aucune action n’est demandée à l’utilisateur.


Règle de séparation produit / recherche
Les formulaires servant uniquement au mémoire ne doivent pas être confondus avec les fonctions permanentes de Myrte. L’espace « Étude » constitue une couche temporaire de l’expérimentation. Les fonctions produit qui ont une valeur propre pour l’utilisateur — par exemple le bilan hebdomadaire — restent accessibles dans leur emplacement normal même si certaines de leurs données sont également utilisées dans le protocole.


Pour limiter le développement inutile, les formulaires de recherche peuvent rester hébergés dans un outil externe tel que Google Forms et être ouverts depuis Myrte pendant le MVP. Une intégration native ne sera envisagée que si elle apporte un bénéfice réel aux tests.


31. Profil et paramètres — structure générale


L’espace Profil / Paramètres regroupe les réglages qui ne nécessitent pas une présence permanente dans la navigation principale. Il doit rester organisé par besoin utilisateur et éviter une longue liste de réglages techniques.


Sections principales :
- Mon profil ;
- Mon objectif et mon rythme ;
- Mes activités ;
- Confidentialité et partage ;
- Notifications ;
- Compte et sécurité ;
- Mes données.


Mon profil
Informations de base nécessaires au fonctionnement du compte et à l’affichage dans le cercle social. Éviter de demander des informations personnelles sans utilité claire.


Mon objectif et mon rythme
Permet de consulter et modifier :
- le pourquoi personnel ;
- l’objectif actuel ;
- le minimum réaliste ;
- le rythme normal ;
- le moment choisi pour le bilan hebdomadaire.


Ces éléments restent modifiables à tout moment. Une modification ne doit pas être présentée comme un échec ou une baisse d’ambition.


Myrte conserve un historique léger des changements importants afin de replacer les périodes dans leur contexte, sans transformer cet historique en outil de performance. Exemples : changement d’objectif, modification du minimum réaliste, modification du rythme normal ou changement du moment du bilan hebdomadaire.


Exemple de restitution : « 12 octobre — rythme normal passé de 3 à 2 séances par semaine » ou « 3 novembre — objectif personnel modifié ». Ces changements peuvent être visibles dans Suivi lorsqu’ils aident à comprendre une évolution de la pratique, mais ne doivent pas être interprétés automatiquement comme une progression ou une régression.


Mes activités
Permet de gérer les activités utilisées régulièrement dans Myrte, d’en ajouter ou d’en masquer afin de simplifier la création des séances.


Confidentialité et partage
Accès aux réglages généraux Amis / Amis proches, aux exceptions individuelles, aux catégories de données partagées et aux permissions liées aux séances prévues.


Notifications
Sépare clairement :
- rappels personnels ;
- rappels de bilan ;
- notifications sociales ;
- plages de silence ;
- autorisations par Ami proche lorsque pertinent.


Compte et sécurité
Gestion de l’authentification, de la session, du mot de passe ou du moyen de connexion retenu, ainsi que des actions sensibles liées au compte.


Mes données
Permet de comprendre les données conservées, d’accéder aux fonctions d’export ou de suppression prévues, et aux informations spécifiques à l’étude lorsque l’utilisateur participe à l’expérimentation.


Règles UX :
- organiser les réglages par besoin et non par vocabulaire technique ;
- utiliser des libellés simples ;
- expliquer brièvement les réglages dont les conséquences ne sont pas évidentes ;
- éviter les options sans bénéfice utilisateur réel ;
- rendre les actions sensibles explicites et confirmées.


32. Mes activités


L’espace « Mes activités » permet de personnaliser les activités utilisées dans Myrte sans imposer une longue liste de sports inutiles.


Fonctions prévues :
- afficher les activités déjà utilisées ou sélectionnées comme fréquentes ;
- ajouter une activité depuis une liste de base ;
- rechercher une activité si elle n’apparaît pas immédiatement ;
- créer une activité personnalisée ;
- masquer une activité que l’utilisateur n’utilise plus sans supprimer l’historique associé.


Pour chaque activité, Myrte peut stocker quelques propriétés simples utiles à l’interface :
- nom ;
- icône ou pictogramme ;
- durée pertinente ou non ;
- distance pertinente ou non.


L’objectif est d’adapter les champs de création d’une séance au contexte. Par exemple, la distance peut être proposée pour la course ou le vélo, mais ne doit pas être affichée inutilement pour toutes les activités.


Une activité personnalisée doit fonctionner exactement comme une activité fournie par défaut dans le planning, l’historique, les bilans et les tendances. Elle ne doit pas être traitée comme une fonctionnalité secondaire ou limitée.


Règles UX :
- ne pas afficher une liste de dizaines d’activités par défaut ;
- proposer d’abord les activités fréquentes ou récemment utilisées ;
- permettre d’ajouter rapidement une activité manquante ;
- ne pas supprimer les anciennes séances lorsqu’une activité est masquée ;
- garder des libellés simples et compréhensibles.


33. Notifications


La section « Notifications » doit rester simple à comprendre. L’utilisateur voit d’abord les grandes catégories, puis peut ouvrir chaque catégorie pour personnaliser les détails s’il le souhaite.


Catégories principales :
- Rappels personnels ;
- Bilan hebdomadaire ;
- Notifications sociales ;
- Plages de silence.


Rappels personnels
Peuvent concerner :
- une séance prévue qui approche ;
- une séance passée qui n’a pas encore été renseignée ;
- une séance « À placer cette semaine » qui reste en attente lorsqu’il devient pertinent de la rappeler.


Chaque type de rappel doit être désactivable. Myrte ne doit pas multiplier les relances pour une même action.


Bilan hebdomadaire
Rappel envoyé autour du moment choisi par l’utilisateur pour son bilan de semaine. Si le bilan n’est pas réalisé, un rappel supplémentaire peut être proposé selon les préférences, sans répétition insistante.


Notifications sociales
Regroupent dans le noyau MVP :
- encouragement reçu ;
- demande d’encouragement reçue ;
- demande d’Ami ou évolution d’une relation sociale nécessitant une action.


Les notifications liées aux propositions de séance ensemble ne sont ajoutées que si cette fonction de niveau C est effectivement développée.


Les notifications sociales liées à l’activité d’un utilisateur restent soumises aux règles de double autorisation déjà définies pour les Amis proches.


Plages de silence
L’utilisateur peut définir une plage pendant laquelle aucune notification non essentielle n’est envoyée. Myrte n’ayant pas de notification critique dans le premier MVP, toutes les notifications peuvent respecter cette plage.


Présentation recommandée
L’écran principal des notifications affiche seulement un résumé de chaque catégorie, par exemple :
- Rappels personnels — Activés ;
- Bilan hebdomadaire — Activé ;
- Social — Activé ;
- Plage de silence — 22 h à 8 h.


L’utilisateur ouvre ensuite une catégorie uniquement s’il souhaite affiner ses réglages.


Règles UX :
- ne pas afficher une longue liste d’interrupteurs au premier niveau ;
- expliquer clairement la conséquence d’un réglage ;
- permettre de couper une catégorie entière rapidement ;
- éviter les relances répétées ;
- ne pas utiliser les notifications pour créer artificiellement de l’engagement ou de la culpabilisation ;
- toujours permettre à l’utilisateur de reprendre le contrôle facilement.


34. Compte et sécurité


La section « Compte et sécurité » regroupe uniquement les fonctions liées à l’accès au compte et à sa protection. Elle reste séparée des réglages de confidentialité et de partage social.


Fonctions prévues pour le MVP :
- consulter l’adresse e-mail ou l’identifiant associé au compte ;
- modifier l’adresse e-mail si la méthode d’authentification retenue le permet ;
- modifier le mot de passe si une authentification par mot de passe est utilisée ;
- récupérer l’accès au compte en cas d’oubli ;
- gestion détaillée des sessions / appareils et déconnexion distante : hors MVP initial, sauf si ces fonctions sont fournies presque sans coût par la solution d’authentification retenue ;
- se déconnecter du compte courant ;
- lancer une procédure de suppression du compte.


Actions sensibles
Les actions sensibles — changement d’adresse e-mail, changement de mot de passe, suppression du compte, déconnexion de toutes les sessions — doivent demander une confirmation claire et, lorsque cela est pertinent, une réauthentification.


Suppression du compte
La suppression du compte doit être accessible sans parcours volontairement compliqué. Avant confirmation, Myrte explique clairement ce qui sera supprimé, ce qui peut éventuellement rester conservé dans le cadre du protocole de recherche selon le consentement donné, et les délais applicables.


Une suppression ne doit jamais être déclenchée par un seul appui accidentel.


Séparation des responsabilités
- « Compte et sécurité » concerne l’accès et la protection du compte ;
- « Confidentialité et partage » concerne ce que les autres utilisateurs peuvent voir ;
- « Mes données » concerne la compréhension, l’export et la suppression des données personnelles.


Règles de sécurité minimales :
- HTTPS obligatoire ;
- mots de passe jamais stockés en clair ;
- contrôle d’accès côté serveur sur les ressources privées ;
- aucune confiance accordée au seul affichage côté client pour protéger une donnée ;
- limitation des données sensibles dans les journaux techniques ;
- séparation entre données applicatives et données de recherche lorsque cela est pertinent ;
- pas de données personnelles de participants stockées en clair dans le dépôt Git.


La solution d’authentification précise reste à choisir selon la stack technique. Le cahier des charges impose les besoins fonctionnels et de sécurité, mais ne force pas encore une technologie particulière.


35. Mes données


La section « Mes données » doit permettre à l’utilisateur de comprendre simplement quelles données Myrte conserve, à quoi elles servent et quelles actions il peut effectuer dessus. Elle ne doit pas être rédigée comme une page juridique difficile à lire.


Structure proposée


1. Ce que Myrte conserve
Présenter les grandes catégories de données avec des mots simples, par exemple :
- informations de compte ;
- objectif, pourquoi personnel et rythme choisi ;
- activités et séances planifiées ;
- séances réellement réalisées, adaptées, déplacées, annulées ou spontanées ;
- raisons et contexte renseignés volontairement ;
- ressenti post-séance ;
- bilans hebdomadaires et ajustements décidés ;
- relations sociales et paramètres de partage ;
- données techniques minimales nécessaires au fonctionnement et à la sécurité.


Les données qui n’existent que dans le cadre de l’étude sont clairement distinguées des données nécessaires au fonctionnement normal de Myrte.


2. Pourquoi ces données sont utilisées
Pour chaque grande catégorie, l’utilisateur doit pouvoir comprendre son utilité sans jargon. Exemples : organiser sa semaine, retrouver son historique, produire des constats personnels, gérer les autorisations de partage ou permettre le fonctionnement du protocole de recherche pendant l’expérimentation.


3. Exporter mes données
Prévoir une action « Exporter mes données » permettant de récupérer une copie exploitable des données personnelles associées au compte.


Pour le MVP, un export simple et structuré est suffisant. Le format exact sera choisi lors de la conception technique, avec une préférence pour un format ouvert et lisible tel que JSON et/ou CSV selon le type de données. L’objectif n’est pas de produire un rapport esthétique mais de permettre à l’utilisateur de récupérer ses informations.


4. Supprimer mes données
L’utilisateur doit disposer d’une action claire permettant de lancer la suppression de ses données et, si nécessaire, de son compte.


Avant confirmation, Myrte explique :
- ce qui sera supprimé ;
- les conséquences sur l’accès au compte ;
- le traitement éventuel des données déjà utilisées dans le cadre du protocole de recherche, selon les règles et consentements applicables ;
- les éventuels délais techniques de suppression.


La suppression doit demander une confirmation explicite mais ne doit pas être volontairement difficile à trouver.


5. Données de l’étude
Pendant l’expérimentation, une sous-section « Données de l’étude » peut être visible uniquement pour les participants concernés. Elle doit permettre de distinguer clairement :
- les données utilisées pour faire fonctionner Myrte ;
- les données collectées ou réutilisées pour le mémoire ;
- les formulaires externes liés au protocole ;
- les modalités prévues dans la notice et le consentement.


Cette sous-section disparaît lorsque le mode expérimentation n’est pas actif.


6. Transparence sur le partage
La section rappelle que les réglages de partage avec les Amis et Amis proches sont accessibles dans « Confidentialité et partage ». Un raccourci peut y renvoyer, afin d’éviter de dupliquer les mêmes réglages dans plusieurs endroits.


Principes de conception
- minimiser les données collectées ;
- ne pas demander une donnée simplement parce qu’elle pourrait être utile plus tard ;
- expliquer l’usage d’une donnée lorsque celui-ci n’est pas évident ;
- distinguer données produit et données de recherche ;
- rendre export et suppression accessibles ;
- éviter les doublons entre « Mes données », « Compte et sécurité » et « Confidentialité et partage » ;
- ne jamais présenter une donnée personnelle comme publique par défaut sans choix explicite de l’utilisateur lorsque sa nature est sensible ou intime.


L’objectif de cette section est que l’utilisateur puisse répondre facilement à trois questions : « Qu’est-ce que Myrte sait sur moi ? », « Pourquoi ? » et « Qu’est-ce que je peux en faire ? ».


36. Passe de cohérence globale — règles transversales


Après définition des principaux écrans et parcours, les règles suivantes doivent rester cohérentes partout dans Myrte.


Planning et suivi
- le minimum réaliste et le rythme normal sont des repères personnels, pas des quotas ;
- une séance adaptée n’est pas automatiquement une séance « moins réussie » ;
- l’utilisateur décide lui-même si l’écart entre prévu et réalisé mérite d’être qualifié d’adaptation ;
- les états de séance doivent conserver le même sens dans Ma semaine, Historique, Bilans et Tendances ;
- une séance spontanée reste une activité légitime et ne doit pas apparaître comme une anomalie.


Observation et tendances
- Myrte décrit avant d’interpréter ;
- un constat doit toujours pouvoir être expliqué par les données qui l’ont déclenché ;
- aucune tendance ne doit être formulée comme un diagnostic ou une vérité ;
- l’utilisateur peut juger un constat pertinent, non pertinent ou incertain ;
- aucun ajustement n’est appliqué automatiquement ;
- le seuil exact de détection des tendances reste à définir et à tester.


Social
- Myrte fonctionne complètement sans fonction sociale ;
- une relation nécessite une acceptation mutuelle ;
- « Amis » et « Amis proches » déterminent des réglages de départ, mais les exceptions individuelles restent possibles ;
- les informations personnelles telles que ressenti, raisons détaillées, notes, pourquoi personnel ou objectif libre ne deviennent pas visibles automatiquement du seul fait qu’une personne est « Ami proche » ;
- voir une information et recevoir une notification à son sujet sont deux autorisations différentes ;
- aucune logique de classement, score social ou compétition n’est introduite.


Hypothèse H2 et taille du cercle
L’hypothèse H2 parle d’un « petit cercle social choisi ». Le produit ne fixe cependant pas de limite technique arbitraire au nombre d’Amis ou d’Amis proches. Cette différence est assumée : le caractère choisi et proche du soutien doit être observé pendant l’expérimentation plutôt qu’imposé artificiellement par une limite de comptes. La taille effective et l’usage du cercle pourront être décrits lors de l’analyse des tests.


Produit et recherche
- les fonctions ayant une valeur propre pour l’utilisateur restent dans Myrte, même si leurs données servent aussi au protocole ;
- les outils uniquement nécessaires au mémoire sont regroupés dans le mode temporaire « Étude » ;
- en mode normal, la navigation principale reste Accueil / Ma semaine / Suivi / Cercle ;
- pendant l’expérimentation, « Étude » peut apparaître temporairement comme entrée supplémentaire clairement identifiable ;
- les formulaires externes ne doivent pas être confondus avec les fonctions permanentes de l’application.


Données et confidentialité
- collecter uniquement ce qui répond à un besoin produit ou protocolaire défini ;
- expliquer les usages non évidents ;
- séparer autant que possible données applicatives et données de recherche ;
- conserver une cohérence entre les réglages affichés et les contrôles d’accès réellement appliqués côté serveur ;
- permettre à l’utilisateur de comprendre, exporter et supprimer ses données selon les modalités applicables.


Interface
- mobile-first ;
- mêmes objets et mêmes comportements d’un écran à l’autre ;
- une séance ouvre toujours la même fiche séance ;
- éviter les métriques décoratives ou sans action possible ;
- reprendre les conventions d’interface déjà comprises par les utilisateurs lorsque celles-ci sont compatibles avec Myrte ;
- chaque écran doit répondre à une question claire de l’utilisateur.


37. Historique des points pré-Figma — désormais largement arbitrés


Les éléments suivants étaient ouverts à ce stade du document. Leur statut actuel doit être lu dans les sections de décisions finales et le registre de cohérence ; ne pas les rouvrir automatiquement.
- seuil et fenêtre temporelle utilisés pour faire apparaître une tendance ;
- wording exact de l’onboarding et des principaux messages de l’interface ;
- mécanisme de découverte / invitation d’un contact sans créer d’annuaire public ;
- niveau exact de personnalisation des rappels de séances ;
- liste initiale d’activités et logique des pictogrammes.


Les décisions techniques suivantes peuvent être préparées en parallèle de Figma mais doivent être verrouillées avant le développement principal :
- mode d’authentification et stack technique ;
- solution de Web Push / notifications ;
- détails du format d’export des données ;
- stratégie exacte de cache / brouillons hors ligne ;
- contenu et fréquence des formulaires externes de recherche.


Déjà arbitrés lors de la revue pré-Figma : la vue calendrier secondaire de l’Historique est reportée après le MVP ; la notion de jalon personnel est retirée du MVP initial ; aucune note de motivation supplémentaire n’est ajoutée au parcours post-séance.


38. Onboarding détaillé — parcours produit


L’onboarding doit être court, progressif et directement utile. Il ne doit pas demander à l’utilisateur de configurer dès le départ toutes les fonctions de Myrte. Les réglages secondaires restent accessibles plus tard dans Profil / Paramètres.


La logique reprend des conventions courantes des applications mobiles : une question principale par écran, progression visible mais discrète, choix modifiables plus tard, exemples concrets et sortie rapide vers la première action utile.


Le parcours de recherche reste séparé : notice, consentement et questionnaire initial sont réalisés avant l’accès à Myrte lorsqu’un utilisateur participe à l’étude. L’onboarding ci-dessous est celui du produit.


Écran 1 — Bienvenue / positionnement
Objectif : expliquer en quelques secondes ce qu’est Myrte.


Le message doit faire comprendre trois idées :
- Myrte aide à organiser une pratique compatible avec le quotidien ;
- il ne s’agit pas d’un programme d’entraînement imposé ;
- l’utilisateur pourra observer ce qui se passe réellement puis ajuster s’il le souhaite.


Un seul appel à l’action principal permet de commencer. Éviter un carrousel de cinq écrans marketing avant l’entrée dans l’application.


Écran 2 — Situation actuelle
Question simple permettant de situer le point de départ :
- pas de pratique actuellement mais envie de commencer ou reprendre ;
- reprise récente et recherche d’un rythme ;
- pratique irrégulière ou difficile à maintenir ;
- pratique déjà régulière et stable ;
- autre.


Cette réponse sert à contextualiser l’expérience et la recherche, pas à enfermer l’utilisateur dans un profil permanent. Elle reste modifiable.


Écran 3 — Pourquoi personnel
Myrte invite l’utilisateur à formuler ce qui lui donne envie de bouger ou de reprendre une activité.


Le champ reste libre. Quelques exemples très courts peuvent aider à démarrer sans transformer la réponse en questionnaire à choix imposé.


Le ton doit éviter les formulations moralisatrices. Si ce contenu est considéré comme personnel par l’utilisateur, il reste privé par défaut et n’est jamais partagé automatiquement dans le Cercle.


Écran 4 — Objectif actuel
L’utilisateur décrit ce qu’il aimerait réussir à installer ou atteindre dans sa pratique. L’objectif appartient à l’utilisateur : Myrte ne le transforme pas automatiquement en objectif chiffré de performance.


Des exemples peuvent être proposés uniquement comme aide à la formulation : reprendre doucement, réussir à bouger régulièrement, retrouver une activité qui fait du bien, préparer un retour progressif à une activité précise, etc.


L’objectif est modifiable à tout moment.


Écran 5 — Activités
Sélection rapide des activités que l’utilisateur pratique déjà ou envisage de pratiquer.


Afficher d’abord une sélection courte d’activités fréquentes avec recherche et option « Autre / activité personnalisée ». Éviter une liste exhaustive à faire défiler.


Ces choix servent à simplifier ensuite la création de séances ; ils ne limitent pas les activités disponibles plus tard.


Écran 6 — Repères de rythme
Introduire les deux repères personnels déjà définis :
- minimum réaliste : ce que l’utilisateur aimerait pouvoir préserver même lors d’une semaine difficile ;
- rythme normal : ce qui lui semblerait satisfaisant lors d’une semaine ordinaire.


Ces valeurs sont présentées comme des repères, jamais comme des obligations ou des objectifs à « réussir ».


Si le minimum réaliste dépasse le rythme normal, l’interface demande simplement de vérifier les valeurs car leur sens semble inversé, sans message d’erreur culpabilisant.


Écran 7 — Fin de semaine et bilan
Demander quel jour correspond le mieux à la fin de la semaine personnelle de l’utilisateur. Ce choix sert à proposer le bilan hebdomadaire au bon moment.


Le rappel du bilan peut être activé ou non. S’il est activé, l’heure peut être choisie immédiatement ou réglée plus tard dans Notifications.


Écran 8 — Première semaine
L’onboarding se termine directement sur une action concrète plutôt que sur une page de félicitations isolée.


Actions proposées :
- « Ajouter ma première séance » ;
- possibilité de commencer avec une séance « À placer cette semaine » afin de montrer immédiatement la flexibilité de Myrte ;
- accès à « Ma semaine » même si l’utilisateur préfère organiser plus tard.


Le produit ne doit pas forcer l’utilisateur à remplir toute sa semaine lors de l’onboarding.


Éléments volontairement repoussés après l’onboarding
- ajout d’Amis ou d’Amis proches ;
- réglages fins de confidentialité ;
- réglages détaillés des notifications ;
- export des données ;
- personnalisation avancée des activités ;
- paramètres techniques du compte.


Ces éléments suivent une logique de divulgation progressive : ils apparaissent lorsqu’ils deviennent utiles plutôt que d’alourdir la première utilisation.


Règles générales d’onboarding
- une intention principale par écran ;
- champs obligatoires limités au strict nécessaire ;
- toujours indiquer que les choix importants pourront être modifiés ;
- conserver les réponses déjà saisies si l’utilisateur revient en arrière ;
- validation immédiate et compréhensible des incohérences ;
- accessibilité clavier, lecteurs d’écran et tailles de texte prise en compte dès les maquettes ;
- pas de permission système ou de notification demandée sans expliquer d’abord son utilité ;
- aucune étape sociale obligatoire ;
- objectif : arriver rapidement à « Ma semaine » avec suffisamment de contexte pour que Myrte soit utile, sans transformer l’entrée dans l’application en formulaire long.


Wording exact
Les formulations finales des écrans restent à travailler dans Figma et lors des tests utilisateurs. La structure et l’intention de chaque étape sont verrouillées ; le texte exact ne l’est pas encore.


39. Accueil détaillé — hiérarchie et états


L’Accueil doit répondre immédiatement à trois questions :
- qu’est-ce qui est prévu maintenant ou cette semaine ?
- où en suis-je réellement ?
- y a-t-il une action utile à faire ?


Il ne doit pas devenir un tableau de bord rempli de statistiques. Sur mobile, l’ordre des blocs suit la priorité d’usage et reste stable afin que l’utilisateur sache toujours où chercher une information.


Structure principale


1. En-tête
Contenu minimal :
- salutation ou titre simple ;
- accès au Profil / Paramètres ;
- éventuellement une indication discrète de la semaine en cours.


Éviter les messages motivationnels génériques répétés à chaque ouverture. Myrte privilégie les informations utiles au contexte réel.


2. Bloc « Cette semaine »
Premier résumé de situation, très compact.


Il peut afficher :
- nombre de séances réellement réalisées ;
- nombre de séances encore prévues ou à placer ;
- rappel discret des repères personnels « minimum réaliste » et « rythme normal ».


Exemple de logique : « 2 séances réalisées · 1 prévue · 1 à placer » puis, en information secondaire, « Vos repères : minimum 2 · rythme normal 3 ».


Les repères ne doivent pas être transformés en jauge de réussite rouge/verte, score, pourcentage ou série. Lorsque le minimum réaliste ou le rythme normal est atteint, Myrte peut simplement le constater sans célébration disproportionnée ni pression pour faire davantage.


Un appui sur ce bloc ouvre « Ma semaine ».


3. Bloc « Prochaine séance » ou « À placer »
Si une séance est programmée prochainement, afficher la prochaine séance avec les informations réellement utiles : activité, jour, heure si définie, durée ou distance seulement si renseignée.


Actions rapides possibles :
- ouvrir la séance ;
- la déplacer ;
- renseigner ce qui s’est passé lorsque le moment est passé.


Si aucune séance précise n’est programmée mais qu’une séance reste « À placer cette semaine », ce bloc peut devenir prioritaire et proposer « Choisir un moment » sans obliger l’utilisateur à fixer une heure.


4. Bloc « À faire »
Ce bloc n’apparaît que lorsqu’une action réelle existe. Il ne doit jamais être présent comme une coquille vide.


Actions possibles :
- renseigner le résultat d’une séance passée ;
- faire le bilan hebdomadaire ;
- consulter un nouveau constat de tendance ;
- répondre à une proposition de séance ensemble ;
- répondre à une invitation sociale ;
- pendant l’expérimentation, ouvrir une action de l’espace Étude lorsque celle-ci mérite d’être visible depuis l’Accueil.


Les actions sont classées par utilité et temporalité, pas par objectif d’engagement. Une fois l’action réalisée, elle disparaît du bloc.


5. Bloc « À venir cette semaine »
Courte liste des prochaines séances, sans reproduire toute la vue « Ma semaine ».


Afficher seulement quelques éléments utiles et un lien « Voir ma semaine » si davantage de détails sont nécessaires.


Le rôle de ce bloc est l’anticipation rapide, pas la gestion complète du planning.


6. Constat utile / tendance
Si Myrte dispose d’un nouveau constat suffisamment pertinent, une seule carte peut être mise en avant sur l’Accueil.


Exemple : « Vos séances prévues le soir ont été déplacées plusieurs fois récemment. »


La carte indique qu’il s’agit d’une observation et propose d’ouvrir le détail dans Suivi > Tendances. Ne pas afficher plusieurs cartes de tendance simultanément sur l’Accueil.


Si aucun constat utile n’existe, le bloc n’apparaît pas.


7. Cercle — aperçu secondaire
Lorsque l’utilisateur utilise les fonctions sociales, un petit aperçu peut montrer une ou deux informations récentes autorisées : encouragement reçu, proposition de séance, demande d’encouragement ou activité récente d’un proche selon les permissions.


Le Cercle reste secondaire sur l’Accueil et ne doit pas prendre la place du suivi personnel. Un utilisateur sans cercle ne voit pas de bloc social vide permanent.


Bouton d’action principal
Un bouton « Ajouter une séance » reste facilement accessible depuis l’Accueil. Il peut être fixe ou flottant si cela reste compatible avec l’accessibilité et la navigation, mais ne doit pas masquer du contenu.


États particuliers


A. Première utilisation après onboarding
L’Accueil privilégie une seule action claire : ajouter une première séance ou organiser sa semaine. Les blocs sans contenu ne sont pas affichés sous forme de cartes vides.


B. Semaine sans séance prévue
Ne pas afficher « Vous n’avez rien fait » ou équivalent. Formulation possible : « Rien de prévu pour le moment ». Proposer « Ajouter une séance » et, si pertinent, rappeler qu’une activité spontanée pourra aussi être ajoutée après coup.


C. Semaine avec uniquement des séances spontanées
Les séances spontanées apparaissent normalement dans le résumé. Myrte ne les traite pas comme moins valables que les séances planifiées.


D. Séance passée non renseignée
Elle devient une action prioritaire dans « À faire » : « Comment s’est passée votre séance de vélo de mardi ? ».


E. Bilan disponible
Une carte courte « Votre bilan de semaine est disponible » apparaît dans « À faire » au moment choisi par l’utilisateur. Elle disparaît une fois le bilan complété.


F. Aucun élément urgent
L’Accueil reste volontairement calme. Il affiche le résumé de semaine, les prochaines séances et le bouton d’ajout sans inventer de contenu pour remplir l’écran.


Règles de cohérence
- l’Accueil résume ; les écrans dédiés permettent d’agir en profondeur ;
- éviter de dupliquer l’intégralité de « Ma semaine », « Suivi » ou « Cercle » ;
- chaque carte doit conduire soit à une compréhension utile, soit à une action claire ;
- priorité aux informations de la journée et de la semaine en cours ;
- pas de graphiques décoratifs ;
- pas de score global de semaine ;
- pas de message culpabilisant lorsque le planning change ;
- les mêmes libellés d’état et la même fiche séance sont utilisés partout.


Ordre mobile recommandé
En-tête → Cette semaine → Prochaine séance / À placer → À faire (si nécessaire) → À venir cette semaine → éventuel constat utile → éventuel aperçu Cercle.


Cet ordre pourra être ajusté dans Figma après vérification sur petit écran, mais les responsabilités de chaque bloc sont considérées comme définies.


40. Création d’une séance — parcours détaillé


La création d’une séance doit être l’une des interactions les plus rapides de Myrte. Elle reprend des conventions classiques des applications de calendrier et de suivi d’activité : formulaire court, champs secondaires révélés seulement si utiles, valeurs précédentes réutilisées lorsque cela accélère la saisie, et possibilité de modifier la séance plus tard depuis sa fiche unique.


Points d’entrée
La même création de séance est accessible depuis :
- le bouton « Ajouter une séance » de l’Accueil ;
- « Ma semaine » ;
- un jour précis dans « Ma semaine » ;
- le bloc « À placer cette semaine » ;
- éventuellement une action contextuelle après l’onboarding.


Quel que soit le point d’entrée, Myrte utilise le même objet séance et le même formulaire de base. Le contexte peut simplement préremplir une information, par exemple le jour sélectionné.


Ouverture du formulaire
Sur mobile, privilégier une feuille plein écran ou quasi plein écran plutôt qu’un petit modal difficile à utiliser. Sur ordinateur, un panneau ou une fenêtre dédiée peut reprendre la même logique.


Le formulaire commence par les éléments indispensables et masque les options secondaires derrière des champs facultatifs ou des sections dépliables.


Étape 1 — Activité
Champ obligatoire.


Afficher en priorité :
- activités fréquentes ;
- activités récemment utilisées ;
- recherche ;
- « Ajouter une activité » si nécessaire.


Une activité personnalisée est sélectionnable exactement comme une activité standard.


Étape 2 — Quand ?
Champ obligatoire sous la forme de trois niveaux de précision déjà définis :
- jour + heure ;
- jour uniquement ;
- à placer dans la semaine.


Ces trois choix doivent être présentés comme équivalents. L’interface ne doit pas donner l’impression que « jour + heure » est la bonne manière de planifier et « à placer » une solution incomplète.


Si la création est ouverte depuis un jour précis, « jour uniquement » ou « jour + heure » peut être prérempli avec ce jour, mais reste modifiable.


Si l’utilisateur choisit « à placer dans la semaine », aucun faux horaire n’est créé en arrière-plan.


Étape 3 — Détails facultatifs
Afficher uniquement les champs pertinents pour l’activité choisie :
- durée prévue ;
- distance prévue lorsque pertinente ;
- note / intention courte.


Exemples de note : « sortie tranquille », « reprise douce », « avec quelqu’un », « juste bouger un peu ».


Aucun de ces champs n’est obligatoire.


Ne pas demander par défaut :
- calories ;
- fréquence cardiaque cible ;
- zone d’entraînement ;
- charge ;
- allure cible ;
- puissance ;
- objectif de performance avancé.


Ces données sont hors du besoin principal du MVP.


Étape 4 — Avec quelqu’un ?
Option facultative et secondaire.


L’utilisateur peut :
- ne rien renseigner ;
- choisir un contact Myrte ;
- indiquer simplement « avec quelqu’un » ;
- utiliser un libellé privé pour une personne extérieure à Myrte si cette option est retenue dans l’implémentation.


Ajouter quelqu’un à une séance ne modifie jamais automatiquement son planning. Une véritable proposition de séance ensemble passe par le mécanisme social dédié et nécessite une acceptation.


Étape 5 — Partage
Le formulaire ne doit pas obliger l’utilisateur à réfléchir à toute sa confidentialité à chaque création.


Par défaut, la séance reprend les réglages de partage généraux définis pour Amis / Amis proches.


Une action secondaire « Modifier le partage pour cette séance » permet une exception si nécessaire. L’interface indique alors clairement que cette séance utilise un réglage différent du réglage habituel.


Validation
Le bouton principal peut être simplement « Ajouter la séance ».


Après validation :
- la séance apparaît immédiatement dans « Ma semaine » ;
- l’Accueil se met à jour ;
- si elle est « à placer », elle rejoint le bloc correspondant ;
- l’utilisateur revient au contexte d’où il venait, sauf lorsque l’onboarding prévoit explicitement de l’amener vers « Ma semaine ».


Édition après création
Toutes les informations restent modifiables depuis la fiche séance unique : activité, moment, durée, distance, note, personnes associées et exception de partage.


Une modification du planning avant la séance n’est pas automatiquement considérée comme une « séance déplacée » au sens du suivi. La qualification « déplacée » doit servir à décrire ce qui s’est réellement passé par rapport à une intention suffisamment établie, et non chaque petite correction faite pendant l’organisation de la semaine.


Ce point doit être testé dans le MVP afin d’éviter de produire artificiellement des écarts simplement parce que l’utilisateur réorganise son planning avant la séance.


Création rapide
Pour les utilisateurs réguliers, la création doit pouvoir devenir très rapide :
- activité récente proposée en premier ;
- dernier type de planification facilement réutilisable ;
- champs facultatifs non ouverts par défaut ;
- validation possible sans remplir de données secondaires.


Myrte ne doit toutefois pas préremplir silencieusement une durée, une distance ou une heure qui pourrait être interprétée comme une prescription.


États d’erreur et validation
- activité manquante : demander simplement de choisir une activité ;
- jour incohérent ou date passée lors d’une planification future : expliquer le problème et permettre la correction ;
- durée ou distance invalide : message local au champ concerné ;
- perte de connexion : conserver autant que possible la saisie en cours et éviter de forcer l’utilisateur à tout recommencer.


État vide après création annulée
Si l’utilisateur ferme le formulaire sans enregistrer, aucune séance brouillon ne doit apparaître dans son planning. Si plusieurs informations ont déjà été saisies, une confirmation de fermeture peut être proposée afin d’éviter une perte accidentelle.


Règles UX
- activité + niveau de planification sont les seuls éléments réellement nécessaires ;
- les champs avancés apparaissent seulement lorsqu’ils ont du sens ;
- limiter le nombre d’étapes visuelles : le parcours peut tenir dans un seul formulaire progressif plutôt que dans un assistant long ;
- proposer des valeurs familières sans créer de prescription ;
- ne pas afficher de notion de séance « réussie » au moment de la planification ;
- conserver les mêmes termes et mêmes états dans tout le produit ;
- permettre une saisie confortable au pouce sur mobile.


Hypothèse de confort à réévaluer après tests
La récurrence automatique de séances n’est pas intégrée au périmètre de base tant qu’un besoin clair n’est pas démontré. Une fonction de duplication d’une séance ou d’une semaine pourra être envisagée si les tests montrent qu’elle réduit réellement la friction sans rigidifier le planning.


41. Après une séance — « Comment cette séance s’est-elle passée ? »


Cette interaction est centrale pour H1. Elle doit permettre de comparer l’intention et la réalité sans transformer chaque séance en questionnaire. Le parcours suit une logique de divulgation progressive : l’utilisateur choisit d’abord l’état général de la séance, puis Myrte n’affiche que les questions utiles à cet état.


Déclenchement
Lorsqu’une séance planifiée est passée et n’a pas encore été renseignée, Myrte peut proposer l’action depuis :
- la fiche séance ;
- « À faire » sur l’Accueil ;
- « Ma semaine » ;
- éventuellement un rappel si l’utilisateur l’a autorisé.


Le message principal reste simple : « Comment cette séance s’est-elle passée ? »


Premier choix — état général
Quatre réponses :
- « Réalisée comme prévu » ;
- « Réalisée avec adaptation » ;
- « Déplacée » ;
- « Annulée ».


Ces choix décrivent la situation du point de vue de l’utilisateur. Myrte ne déduit pas automatiquement qu’une séance a été adaptée parce qu’une durée, une distance ou un horaire diffère légèrement du prévu.


A. Réalisée comme prévu
Le parcours doit être très court.


Myrte peut afficher les valeurs prévues déjà connues et permettre, sans obligation, de renseigner ou corriger les valeurs réellement réalisées lorsque cela a du sens :
- durée réelle ;
- distance réelle selon l’activité.


L’utilisateur n’a pas à justifier de petits écarts qu’il considère lui-même comme négligeables.


La dernière étape demande le ressenti post-séance avec la Feeling Scale de Hardy et Rejeski de -5 à +5. Le libellé doit bien présenter ce champ comme un ressenti général immédiatement après la séance, et non comme une mesure d’effort ou de performance.


Aucune seconde note de « motivation » n’est ajoutée au MVP de base afin de garder la saisie courte et d’éviter la confusion avec la Feeling Scale. Une mesure exploratoire distincte ne pourra être réintroduite que si le protocole final en démontre clairement l’utilité.


B. Réalisée avec adaptation
Après le choix de cet état, Myrte demande d’abord ce qui a changé. Choix possibles :
- durée ;
- distance ;
- activité ;
- moment ;
- intensité perçue ;
- autre.


Plusieurs changements peuvent être sélectionnés si nécessaire.


Lorsque cela est utile, les valeurs réellement réalisées peuvent être renseignées : durée, distance ou activité finale. Aucun champ n’est rendu obligatoire simplement parce qu’il existe.


Myrte demande ensuite une raison principale de l’adaptation, puis permet jusqu’à une ou deux raisons secondaires facultatives.


Liste de base :
- temps / emploi du temps ;
- imprévu ou changement de dernière minute ;
- fatigue / manque d’énergie ;
- manque d’envie / motivation ;
- je ne me sentais pas en condition ;
- météo ou conditions extérieures ;
- matériel, lieu ou transport ;
- opportunité différente ou activité avec quelqu’un ;
- choix personnel de faire autrement ;
- autre.


Un champ facultatif « Préciser si vous le souhaitez » permet d’ajouter du contexte sans demander une justification détaillée.


La Feeling Scale est ensuite proposée puisque l’activité a bien eu lieu.


C. Déplacée
Ce statut signifie que la séance prévue n’a pas eu lieu au moment initialement retenu mais que l’utilisateur souhaite la repositionner ou considère qu’elle a été reportée.


Myrte demande :
- la raison principale ;
- éventuellement une ou deux raisons secondaires ;
- facultativement une précision libre.


Ensuite, l’utilisateur peut :
- choisir un nouveau jour et éventuellement une heure ;
- remettre la séance dans « À placer cette semaine » ;
- la reporter à une semaine suivante ;
- décider finalement de l’annuler.


Le report produit un nouvel état de planification tout en conservant la trace que la séance initiale a été déplacée. Il ne faut pas créer deux séances indépendantes qui donneraient l’impression qu’une séance supplémentaire a existé.


Aucune Feeling Scale n’est demandée au moment du déplacement puisque l’activité n’a pas encore eu lieu.


D. Annulée
Myrte demande uniquement ce qui est utile à la compréhension :
- raison principale ;
- une ou deux raisons secondaires facultatives ;
- précision libre facultative.


Aucune Feeling Scale n’est demandée puisqu’aucune activité n’a eu lieu.


L’application ne propose pas automatiquement de « rattraper » la séance et n’ajoute pas de message culpabilisant. Une action secondaire peut permettre de planifier autre chose si l’utilisateur le souhaite, mais elle reste volontaire.


Séance spontanée
Une activité non prévue est ajoutée via « Ajouter une séance spontanée » ou « J’ai fait une activité non prévue ».


Le formulaire demande au minimum :
- activité ;
- date / moment réel.


Puis, facultativement :
- durée ;
- distance si pertinente ;
- avec quelqu’un ;
- note courte.


La Feeling Scale est proposée puisque l’activité a été réalisée.


Aucune raison d’écart n’est demandée par défaut : une séance spontanée n’est pas considérée comme une anomalie à expliquer.


Résumé avant validation
Pour les parcours simples, éviter une page de confirmation supplémentaire. Une validation directe est préférable.


Pour une adaptation, un déplacement ou une annulation comportant plusieurs informations, l’interface peut afficher un court résumé dans la même vue avant validation, par exemple : « Adaptée · durée modifiée · raison principale : fatigue ».


Correction après coup
L’utilisateur peut corriger ultérieurement l’état ou les informations d’une séance depuis la fiche séance unique.


Pour les besoins de recherche, Myrte peut conserver une trace technique minimale de certaines modifications importantes — par exemple date de création ou dernière modification — sans exposer à l’utilisateur un historique technique complexe et sans enregistrer davantage de données que nécessaire.


Temps de saisie visé
Le parcours le plus courant doit être extrêmement rapide :
- « Réalisée comme prévu » ;
- ressenti ;
- valider.


Les questions supplémentaires n’apparaissent que lorsqu’il y a effectivement adaptation, déplacement ou annulation.


Règles UX
- ne jamais demander à l’utilisateur de prouver qu’une séance était « vraiment » adaptée ;
- éviter les formulations « réussite », « échec », « séance manquée » ;
- conserver la liste de raisons courte et reconnaissable ;
- afficher le texte libre uniquement comme complément facultatif ;
- ne pas demander de ressenti lorsqu’aucune activité n’a eu lieu ;
- ne pas mélanger ressenti et intensité ;
- permettre la correction après validation ;
- maintenir le même vocabulaire dans l’Accueil, Ma semaine, Historique, Bilans et Tendances.


Principe de données
Le résultat doit permettre de relier proprement :
intention initiale → état final → éventuelle adaptation → contexte / raisons → ressenti si activité réalisée.


C’est cette chaîne, et non un simple compteur de séances réalisées, qui doit permettre ensuite à Myrte de produire des bilans descriptifs et des tendances utiles.


42. Bilan hebdomadaire — parcours de saisie détaillé


Le bilan hebdomadaire doit aider l’utilisateur à prendre du recul sur sa semaine sans devenir un long questionnaire. Il doit rester court, lisible et centré sur la compréhension plutôt que sur l’évaluation de performance.


Déclenchement
Le bilan devient disponible au moment correspondant à la fin de semaine choisie par l’utilisateur.


Il peut être accessible depuis :
- le bloc « À faire » de l’Accueil ;
- Suivi > Bilans ;
- éventuellement une notification si le rappel a été activé.


L’utilisateur peut le remplir plus tard. Myrte ne doit pas bloquer l’accès à l’application si le bilan n’est pas fait.


Écran d’introduction
Avant les questions, afficher un résumé très court et factuel de la semaine afin de remettre l’utilisateur dans le contexte.


Exemple :
« Cette semaine : 3 séances réalisées, dont 1 adaptée · 1 séance déplacée · 1 séance spontanée. »


Le résumé peut également montrer les raisons principales les plus présentes lorsqu’elles existent, sans interprétation.


Ne pas afficher :
- note de semaine ;
- taux de réussite ;
- pourcentage d’objectifs atteints ;
- comparaison meilleure / moins bonne avec la semaine précédente.


Question 1 — Ce qui a aidé ou compliqué
Question conservée :
« Qu’est-ce qui vous a aidé ou compliqué votre pratique cette semaine ? »


Réponse libre.


Pour réduire la page blanche, Myrte peut afficher quelques exemples contextuels très légers issus de ce qui a réellement été renseigné dans la semaine, par exemple :
- emploi du temps ;
- fatigue ;
- météo ;
- activité avec quelqu’un ;
- créneau qui a bien fonctionné.


Ces exemples servent uniquement d’aide à la réflexion et ne doivent pas préremplir la réponse ni imposer une interprétation.


Question 2 — Changer quelque chose ou non
Question conservée :
« Souhaitez-vous changer quelque chose pour la semaine prochaine ? »


Trois réponses de premier niveau :
- « Oui » ;
- « Non, je garde comme ça » ;
- « Je ne sais pas encore ».


Le choix « Non » est une réponse complète et légitime. Il ne déclenche aucune relance supplémentaire.


Si l’utilisateur répond « Oui »
Myrte demande ce qu’il souhaite ajuster lui-même.


Possibilités :
- jours ou moments habituels ;
- durée prévue ;
- activité ;
- minimum réaliste ;
- rythme normal ;
- autre élément d’organisation.


L’utilisateur peut choisir un élément puis modifier concrètement le réglage concerné. Myrte ne propose pas automatiquement une valeur « optimale ».


Avant validation, l’application reformule simplement la décision prise, par exemple :
« Pour la semaine prochaine, vous souhaitez essayer de placer votre séance de course le matin plutôt que le soir. »


L’utilisateur peut confirmer ou corriger.


Si l’utilisateur répond « Je ne sais pas encore »
Le bilan peut être terminé sans décision. Myrte conserve le fait qu’aucun ajustement n’a été choisi à ce moment-là.


Un éventuel constat de tendance pourra être présenté plus tard s’il existe suffisamment d’éléments, mais le bilan ne doit pas pousser artificiellement à une décision.


Lien avec les tendances
Si une tendance déjà détectée est directement liée à la semaine, Myrte peut la rappeler discrètement après les réponses, sans remplacer la réflexion personnelle.


Exemple :
« Vous aviez déjà remarqué que plusieurs séances prévues le soir avaient été déplacées. »


L’utilisateur peut ouvrir le détail ou ignorer cette information.


Fin du bilan
La confirmation finale doit rester simple.


Exemple :
« Bilan enregistré »
Puis afficher :
- ce que l’utilisateur a retenu ;
- l’éventuel ajustement choisi ;
- un accès vers « Ma semaine » s’il souhaite organiser la suivante.


Éviter une célébration disproportionnée, des confettis ou un score attribué au fait d’avoir rempli le bilan.


Temps de saisie visé
Le bilan doit pouvoir être réalisé en quelques minutes. Les deux questions principales restent le cœur du parcours. Les actions supplémentaires n’apparaissent que lorsque l’utilisateur souhaite réellement ajuster quelque chose.


Historisation
Une fois validé, le bilan est conservé dans Suivi > Bilans avec :
- le résumé factuel de la semaine au moment du bilan ;
- les réponses aux deux questions ;
- la décision ou absence de décision ;
- l’éventuel ajustement réalisé.


Le bilan historique ne doit pas être recalculé plus tard à partir de nouvelles données. Il représente ce que l’utilisateur a vu, compris et décidé à ce moment-là.


Correction
Une courte période de correction peut être prévue après validation pour corriger une faute ou une erreur de saisie. Une modification ultérieure importante ne doit pas réécrire silencieusement le contexte historique du bilan.


Règles UX
- deux questions principales seulement ;
- résumé factuel avant réflexion ;
- jamais d’obligation de changer quelque chose ;
- aucune recommandation prescriptive ;
- texte libre facultatif guidé par des exemples, pas par des réponses suggérées ;
- conserver un langage simple ;
- ne pas afficher de score ou de jugement ;
- permettre de terminer le bilan même sans décision ;
- si un ajustement est choisi, l’utilisateur doit voir clairement ce qui va réellement changer dans son organisation.


Lien avec H1
Le bilan hebdomadaire ne cherche pas à prouver qu’une semaine est réussie. Il sert à observer si, au fil des semaines, l’utilisateur devient capable d’identifier plus facilement ce qui l’aide ou le gêne, de reconnaître des motifs récurrents et de choisir lui-même des ajustements adaptés.


43. Cercle — parcours social détaillé


Le Cercle doit matérialiser H2 sans devenir un réseau social classique. Sa fonction principale est de permettre un soutien choisi, compréhensible et contrôlé : voir certaines informations autorisées, encourager, demander du soutien et éventuellement proposer une activité ensemble.


L’espace doit rester utile même avec très peu de relations. Il ne doit pas dépendre d’un flux abondant ni encourager l’accumulation d’Amis.


Structure principale de l’onglet Cercle


Sur mobile, l’écran peut être organisé autour de trois zones simples :
- activité récente du cercle ;
- Amis / Amis proches ;
- invitations et demandes en attente.


Une recherche / ajout de personne reste accessible depuis l’en-tête ou un bouton d’action clair.


1. Ajouter une personne


L’utilisateur peut rechercher une personne à partir d’un identifiant simple retenu lors de la conception technique : nom affiché, pseudo, adresse e-mail ou code / lien d’invitation.


La méthode exacte reste à choisir, mais elle doit éviter d’exposer inutilement l’ensemble des utilisateurs de Myrte dans une recherche publique.


Avant envoi, Myrte montre clairement la personne concernée afin d’éviter les erreurs.


Action principale : « Envoyer une demande ».


Une relation n’existe qu’après acceptation mutuelle.


2. Demande reçue


La personne sollicitée voit :
- identité affichée du demandeur ;
- bouton « Accepter » ;
- bouton « Refuser ».


Accepter crée une relation « Ami » par défaut. Le statut « Ami proche » n’est jamais attribué automatiquement.


Refuser n’envoie pas d’information inutile sur la raison et ne crée pas de relation.


3. Passage en Ami proche


Depuis la fiche d’un Ami, l’utilisateur peut choisir « Passer en Ami proche ».


Avant validation, Myrte affiche directement ce que cette personne pourra voir avec les réglages par défaut actuels.


Deux actions :
- « Garder ces réglages » ;
- « Personnaliser maintenant ».


Les informations plus personnelles — ressenti, raisons détaillées, notes, pourquoi personnel, objectif libre — restent désactivées tant qu’elles ne sont pas explicitement autorisées.


Le statut Ami proche peut être retiré à tout moment sans supprimer la relation d’amitié.


4. Fiche d’une personne


La fiche doit rester sobre et répondre à trois besoins : voir ce que cette personne partage, interagir avec elle et gérer la relation.


Contenu possible selon autorisations :
- nom / pseudo et initiales ;
- statut Ami ou Ami proche ;
- activité récente partagée ;
- séances prévues si autorisées ;
- éléments de progression personnelle autorisés ;
- actions sociales disponibles.


Actions :
- encourager ;
- proposer une séance ensemble si une séance compatible est visible ;
- demander ou gérer les notifications autorisées ;
- modifier les autorisations spécifiques à cette personne ;
- passer en Ami proche / revenir à Ami ;
- retirer des Amis ;
- bloquer si cette fonction est retenue dans le MVP de sécurité sociale.


La fiche ne doit pas afficher de score de relation, nombre d’encouragements total, classement ou indicateur de popularité.


5. Activité récente du Cercle


Le Cercle affiche une liste chronologique simple des éléments autorisés par leurs propriétaires.


Exemples possibles :
- « Camille a réalisé une séance de vélo » ;
- « Hugo a adapté sa séance de course » si cet état est partagé ;
- « Léa prévoit une marche samedi » si le planning est partagé ;
- demande volontaire de soutien.


Le flux n’est pas algorithmique et ne cherche pas à maximiser le temps passé dans l’application.


Chaque élément doit permettre une action claire ou une compréhension utile. Il n’y a pas de compteur public de vues, de likes ou de popularité.


6. Encourager quelqu’un


Depuis une activité ou la fiche d’une personne, l’utilisateur peut envoyer un encouragement.


Premier niveau : réactions rapides positives, par exemple :
- « Bravo » ;
- « Courage » ;
- « Bien joué » ;
- éventuellement quelques réactions visuelles simples.


Aucun second niveau de message libre dans le MVP.


Le soutien reste limité aux encouragements prédéfinis afin de ne pas créer une mini-messagerie, de réduire la collecte de texte libre et de simplifier confidentialité/modération.


7. Demander un encouragement


Cette action doit être volontaire et explicite.


L’utilisateur choisit « J’aurais bien besoin d’un encouragement » puis sélectionne :
- une personne autorisée ;
- plusieurs Amis proches autorisés ;
- tous les Amis proches pour lesquels la notification est permise.


La demande reste volontairement générique dans le MVP : aucun contexte libre n’est demandé. Le sens de la demande est « J’aurais bien besoin d’un encouragement ».


Avant l’envoi, Myrte montre clairement qui recevra la demande.


La réception de cette demande nécessite les permissions déjà définies : le demandeur autorise l’envoi à cette personne et le destinataire a accepté ce type de notification.


8. Proposer une séance ensemble


Lorsqu’une séance prévue est visible par un Ami ou Ami proche et que son propriétaire autorise l’interaction, une action « Proposer de la faire ensemble » peut être disponible.


Le propriétaire reçoit une demande et peut :
- accepter ;
- refuser.


En cas d’acceptation, chaque utilisateur conserve sa propre séance. Les deux séances peuvent être liées par une référence commune et afficher « prévue avec X ».


Les données restent indépendantes :
- chacun renseigne son propre état final ;
- chacun saisit son propre ressenti ;
- chacun peut déplacer ou annuler sa séance sans modifier automatiquement celle de l’autre.


Cette indépendance évite les conflits de données et reste cohérente avec la logique d’autonomie de Myrte.


9. Séance réalisée avec quelqu’un


Après une séance planifiée ou spontanée, l’utilisateur peut indiquer qu’elle a été réalisée avec une ou plusieurs personnes.


Si la personne possède un compte Myrte, son identité ne devient visible publiquement dans la séance qu’avec son accord lorsque cette association est partagée au-delà des deux personnes.


Si la personne n’utilise pas Myrte, l’utilisateur peut simplement enregistrer « avec quelqu’un » ou un libellé privé, sans créer de faux compte ni envoyer automatiquement une invitation.


10. Gestion des permissions individuelles


Depuis la fiche d’une personne, l’utilisateur peut consulter les droits applicables avec deux niveaux clairement distingués :
- réglages hérités du groupe Ami / Ami proche ;
- exceptions spécifiques à cette personne.


L’interface doit indiquer l’origine d’un réglage, par exemple « Selon vos réglages Amis proches » ou « Exception pour Camille ».


Une action « Revenir aux réglages du groupe » permet de supprimer l’exception sans devoir reconfigurer chaque permission.


11. Notifications sociales


La fiche d’un Ami proche permet aussi de gérer les notifications liées à cette personne, mais uniquement pour les catégories autorisées.


Exemples :
- demande d’encouragement ;
- encouragement reçu ;
- demandes de relation nécessitant une action ;
- proposition de séance ensemble uniquement si la fonction de niveau C est activée ;




Le simple fait d’être Ami proche ne crée jamais automatiquement un abonnement à toutes les activités de la personne.


12. États vides


Aucun Ami :
Afficher une explication simple du rôle du Cercle et une action « Ajouter quelqu’un ». Ne pas créer un faux flux d’exemple permanent.


Amis mais aucune activité partagée :
Expliquer sobrement que les éléments apparaîtront selon les choix de partage de chacun. Ne pas inciter à modifier la confidentialité pour remplir l’écran.


Demandes en attente :
Les montrer clairement sans qu’elles prennent toute la place de l’écran.


13. Sécurité sociale minimale


Même dans un petit cercle choisi, le produit doit prévoir des mécanismes simples de contrôle :
- retirer une personne ;
- désactiver les interactions ;
- idéalement bloquer une personne si la faisabilité du MVP le permet ;
- ne jamais révéler davantage d’informations après la fin d’une relation.


Le comportement précis du blocage sera défini avec la conception technique, mais la protection de l’utilisateur ne doit pas dépendre uniquement du fait de retirer quelqu’un de ses Amis.


14. Règles UX du Cercle


- pas de classement ;
- pas de compteur public de réactions ;
- pas de score social ;
- pas de suggestion automatique agressive de nouveaux contacts ;
- pas de publication publique ;
- permissions visibles et compréhensibles ;
- actions principales accessibles en peu d’étapes ;
- toujours distinguer voir une information, pouvoir interagir et recevoir une notification ;
- ne jamais utiliser une annulation, un mauvais ressenti ou une baisse d’activité comme déclencheur automatique de notification sociale.


15. Lien avec H2


L’expérimentation doit permettre d’observer notamment :
- si les encouragements sont réellement utilisés ;
- si les demandes volontaires de soutien sont comprises et acceptables ;
- si certaines personnes préfèrent un ou quelques proches plutôt qu’un réseau plus large ;
- si la possibilité de pratiquer avec quelqu’un aide certains utilisateurs à maintenir leur pratique ;
- si les réglages de confidentialité sont suffisamment simples pour que le soutien ne devienne pas intrusif.


Myrte ne doit pas conclure automatiquement qu’une interaction sociale a causé une séance ou une amélioration de régularité. Le rôle perçu du soutien sera surtout exploré dans les bilans et entretiens du protocole.


44. Confidentialité et partage — parcours et écrans détaillés


La confidentialité doit être compréhensible sans obliger l’utilisateur à devenir expert en permissions. L’interface reprend une logique familière : des réglages généraux simples, des valeurs par défaut selon le type de relation, puis des exceptions individuelles ou par séance uniquement lorsque l’utilisateur en a besoin.


Objectif principal
À tout moment, l’utilisateur doit pouvoir répondre facilement à trois questions :
- qui peut voir cette information ?
- pourquoi cette personne peut-elle la voir ?
- comment changer ce réglage ?


L’interface ne doit jamais dépendre d’une règle implicite difficile à retrouver.


1. Écran principal « Confidentialité et partage »


Le premier niveau affiche seulement les grandes catégories :
- Partage avec mes Amis ;
- Partage avec mes Amis proches ;
- Exceptions par personne ;
- Séances et planning ;
- Informations personnelles ;
- Vérifier ce que voit quelqu’un.


Chaque ligne présente un résumé court de l’état actuel plutôt qu’une succession de dizaines d’interrupteurs.


Exemple :
« Amis proches — activités réalisées, planning et durée partagés ».


Un appui ouvre le détail.


2. Réglages par défaut — Amis


Les Amis reçoivent un niveau de partage volontairement limité.


Réglages de départ proposés :
- activité réalisée : visible ;
- type d’activité : visible ;
- état général « réalisée comme prévu / adaptée / spontanée » : visible ;


- activité prévue : non visible par défaut ;
- jour / heure de séance prévue : non visibles ;
- durée / distance détaillées : non visibles par défaut ;
- séance déplacée / annulée : non visible par défaut ;
- ressenti post-séance : privé ;
- raisons détaillées : privées ;
- notes libres : privées ;
- pourquoi personnel : privé ;
- objectif libre : privé.


Ces choix sont des réglages de départ et restent modifiables.


3. Réglages par défaut — Amis proches


Les Amis proches peuvent recevoir davantage d’informations utiles au soutien, sans ouvrir automatiquement les contenus les plus personnels.


Réglages de départ proposés :
- tout ce qui est visible aux Amis ;
- activités prévues : visibles ;
- jour prévu : visible ;
- heure exacte : réglage séparé ;
- séances déplacées / annulées : visibles ;
- durée / distance : visibles ;
- vision plus complète de la semaine selon les choix de l’utilisateur.


Restent désactivés par défaut :
- ressenti post-séance ;
- raisons précises d’adaptation, déplacement ou annulation ;
- texte libre associé aux raisons, facultatif et accompagné d’une consigne de ne pas saisir d’informations médicales ou de santé détaillées ;
- pourquoi personnel ;
- objectif libre ;
- notes privées de séance.


Ces catégories plus personnelles nécessitent une activation explicite.


4. Catégories sensibles ou personnelles


Pour chaque catégorie personnelle, l’interface doit utiliser un réglage explicite du type :
- Personne ;
- certains Amis proches ;
- tous mes Amis proches ;
- éventuellement tous mes Amis si l’utilisateur choisit volontairement ce niveau.


Exemple pour le ressenti :
« Qui peut voir votre ressenti après une séance ? »
- Personne ;
- Tous mes Amis proches ;
- Choisir des personnes.


Le choix « Choisir des personnes » ouvre une liste des relations compatibles et montre précisément les personnes autorisées.


5. Exceptions par personne


La fiche d’une relation permet de surcharger les réglages généraux.


Chaque permission indique clairement son origine :
- « Réglage Amis » ;
- « Réglage Amis proches » ;
- « Exception pour cette personne ».


Une exception peut donner davantage ou moins de visibilité que le groupe par défaut.


Une action « Revenir aux réglages du groupe » supprime toutes les exceptions de cette personne sans supprimer la relation.


6. Changement de statut Ami → Ami proche


Avant confirmation, Myrte affiche un aperçu lisible :
« En passant cette personne en Ami proche, elle pourra voir : … »


Les informations très personnelles qui restent privées doivent aussi être indiquées clairement :
« Restent privés : votre ressenti, vos raisons détaillées, vos notes et votre pourquoi, sauf si vous les partagez séparément. »


Actions :
- « Garder ces réglages » ;
- « Personnaliser maintenant ».


Ainsi, le changement de statut ne modifie jamais silencieusement une grande quantité d’informations sans explication.


7. Partage des séances prévues


Les permissions doivent être séparées afin d’éviter le tout-ou-rien :
- partager l’existence d’une activité prévue ;
- partager le jour prévu ;
- partager l’heure exacte.


Exemple : un utilisateur peut autoriser « Vélo prévu cette semaine » sans révéler son horaire précis.


La durée ou distance prévue suit également une permission distincte si elle est affichée socialement.


8. Exception de partage pour une séance


Depuis la fiche séance, une action secondaire « Partage de cette séance » montre :
- le réglage actuellement appliqué ;
- les personnes ou groupes concernés ;
- la possibilité de créer une exception uniquement pour cette séance.


Exemples :
- rendre une séance privée ;
- la partager uniquement avec une personne ;
- élargir ponctuellement le partage à tous les Amis proches.


Lorsqu’une exception existe, la fiche séance doit l’indiquer discrètement afin que l’utilisateur ne l’oublie pas.


9. « Vérifier ce que voit quelqu’un »


Une fonction de contrôle simple est prévue dans les paramètres de confidentialité.


L’utilisateur sélectionne une relation et Myrte affiche un aperçu synthétique :
« Camille peut actuellement voir :
- vos activités réalisées ;
- vos séances prévues ;
- le jour prévu ;
- votre durée et votre distance.
Elle ne peut pas voir :
- votre ressenti ;
- vos raisons détaillées ;
- votre pourquoi personnel. »


Cette vue est une aide à la compréhension des permissions, pas une simulation visuelle complète du compte de l’autre personne.


10. Fin d’une relation


Lorsqu’un Ami est retiré :
- ses droits d’accès aux nouvelles données disparaissent immédiatement ;
- les exceptions spécifiques sont désactivées ;
- les éléments futurs ne restent pas visibles via une ancienne autorisation ;
- les notifications liées à cette relation cessent.


Les éventuels anciens messages courts ou traces d’interaction nécessaires à la cohérence de l’historique doivent être traités selon les règles de conservation définies techniquement, sans maintenir un accès aux données personnelles de l’autre utilisateur.


11. Blocage


Si le blocage est intégré au MVP, il doit aller plus loin que « retirer des Amis » :
- suppression de la relation active ;
- impossibilité de renvoyer une nouvelle demande tant que le blocage existe ;
- arrêt des interactions et notifications ;
- aucune nouvelle donnée partagée ;
- l’utilisateur bloqué ne doit pas pouvoir déduire des informations supplémentaires via le Cercle.


Le détail technique sera défini lors de l’architecture, mais l’expérience utilisateur doit rester simple : « Bloquer » est une action distincte de « Retirer de mes Amis ».


12. Notifications et confidentialité


Une permission de consultation ne vaut jamais permission de notification.


Exemple : Camille peut être autorisée à voir les séances réalisées, mais ne recevoir aucune notification lors de leur réalisation.


Les réglages de notifications restent donc séparés et nécessitent le double accord prévu : autorisation côté personne qui partage et préférence côté personne qui reçoit.


13. États vides et aide contextuelle


Si aucune relation n’existe, l’écran de confidentialité ne doit pas afficher des dizaines de réglages inutiles. Les réglages de groupe peuvent être préparés, mais les exceptions individuelles ne sont affichées qu’après la création d’une relation.


Les explications doivent être courtes et placées près du réglage concerné. Une aide plus complète peut être accessible via « En savoir plus », sans encombrer l’écran principal.


14. Règles UX


- éviter un écran unique avec toutes les permissions possibles ;
- utiliser des regroupements compréhensibles ;
- montrer les réglages actuels avant de demander une modification ;
- rendre les conséquences visibles avant validation ;
- distinguer clairement groupe, individu et séance ;
- permettre de revenir facilement aux valeurs par défaut ;
- ne jamais utiliser de case précochée pour partager une information intime qui était auparavant privée ;
- conserver une terminologie identique dans Cercle, Profil, fiche séance et notifications ;
- favoriser les réglages conservateurs par défaut pour les informations les plus personnelles.


15. Cohérence avec le positionnement de Myrte


La confidentialité n’est pas uniquement une contrainte technique. Elle conditionne directement la possibilité de tester H2 correctement : le soutien social ne peut être utile que si l’utilisateur garde le contrôle de ce qu’il expose.


Le produit doit donc permettre un soutien proche sans supposer que proximité sociale signifie accès automatique à toutes les données personnelles.


45. Ma semaine — interactions détaillées


« Ma semaine » est l’écran principal d’organisation. Il doit permettre de voir rapidement ce qui est prévu, ce qui reste à placer et ce qui s’est réellement passé, sans reproduire la rigidité d’un agenda professionnel.


L’écran doit rester particulièrement efficace sur smartphone. La vue principale est une liste verticale par jour, plus lisible et manipulable qu’une grille de calendrier étroite.


1. En-tête de semaine


L’en-tête affiche :
- la période de la semaine ;
- navigation semaine précédente / suivante ;
- action « Cette semaine » lorsque l’utilisateur consulte une autre période ;
- accès discret aux repères « minimum réaliste » et « rythme normal ».


Les repères personnels ne doivent pas occuper l’espace comme un objectif à atteindre. Ils servent seulement de contexte.


Le changement de semaine doit conserver le même écran et la même organisation afin de ne pas désorienter l’utilisateur.


2. Zone « À placer cette semaine »


Les séances sans jour précis sont regroupées dans une zone identifiable avant la liste des jours.


Chaque carte affiche uniquement les informations utiles :
- activité ;
- éventuelle durée ou distance prévue ;
- note courte si elle apporte réellement du contexte.


Actions principales :
- choisir un jour ;
- choisir un jour et une heure ;
- ouvrir la fiche séance ;
- supprimer la séance si nécessaire.


Une séance peut rester « À placer » jusqu’à la fin de la semaine. Myrte ne doit pas afficher de message culpabilisant parce qu’un horaire précis n’a pas été défini.


3. Liste des jours


Chaque jour est affiché comme une section légère : nom du jour, date, puis éventuelles séances.


Un jour sans séance reste compact avec une indication discrète du type « Rien de prévu » et une action d’ajout facilement accessible.


Le jour actuel peut être légèrement mis en évidence, sans écraser visuellement les autres jours.


4. Carte séance dans Ma semaine


La carte reprend la structure commune définie précédemment :
- activité ;
- horaire s’il existe ;
- durée / distance seulement si elles ont été renseignées ;
- état de la séance lorsqu’il existe ;
- indication discrète « Avec X » si pertinente ;
- éventuellement une petite indication si le partage de cette séance utilise une exception.


Un appui ouvre toujours la fiche séance unique.


La carte ne doit pas devenir un mini-formulaire. Les raisons, notes longues, ressenti et réglages de partage détaillés restent dans la fiche.


5. Déplacer une séance avant qu’elle ait lieu


Depuis une carte ou sa fiche, l’utilisateur peut :
- choisir un autre jour ;
- choisir ou modifier l’heure ;
- remettre la séance dans « À placer cette semaine » ;
- déplacer la séance vers une autre semaine.


Sur mobile, l’action principale doit fonctionner par appui et sélection. Le glisser-déposer peut être ajouté comme confort, mais ne doit jamais être la seule méthode.


Avant la séance, un simple changement d’organisation n’est pas automatiquement enregistré comme état final « Déplacée ».


Pour préserver H1, Myrte peut conserver l’intention initiale lorsqu’une séance avait été suffisamment établie, mais la qualification visible « Déplacée » intervient lorsque l’utilisateur décrit ce qui s’est réellement passé après coup. La règle précise de conservation de l’intention initiale devra être simple et transparente dans le modèle de données.


6. Déplacer une séance après son moment prévu


Si le moment prévu est passé et que la séance n’a pas été renseignée, Myrte privilégie l’action « Comment cette séance s’est-elle passée ? ».


Si l’utilisateur choisit « Déplacée », le nouveau placement se fait dans ce parcours afin de conserver le lien entre l’intention initiale et le report.


Il faut éviter qu’un déplacement après coup puisse contourner le suivi en transformant silencieusement une séance passée en nouvelle séance sans historique.


7. Ajouter une séance depuis un jour


Une action « + » ou « Ajouter » sur un jour ouvre le formulaire de création avec ce jour prérempli.


L’utilisateur peut toujours modifier ce choix ou sélectionner « À placer dans la semaine ».


Le préremplissage est un gain de temps, pas une contrainte.


8. Ajouter une séance spontanée


Depuis la semaine en cours ou une journée passée, une action claire permet d’ajouter une activité déjà réalisée mais non planifiée.


Le produit doit distinguer visuellement :
- « Ajouter une séance » = planifier ;
- « Ajouter une activité réalisée » / « Séance spontanée » = enregistrer quelque chose qui a déjà eu lieu.


Cette distinction évite de demander à l’utilisateur de créer artificiellement un planning après coup.


9. États visibles dans la semaine


Les états doivent être reconnaissables sans utiliser uniquement la couleur :
- prévue ;
- à placer ;
- réalisée comme prévu ;
- adaptée ;
- déplacée ;
- annulée ;
- spontanée.


Utiliser texte, icône et éventuellement couleur de soutien. L’accessibilité ne doit jamais dépendre d’un code couleur seul.


Les états ne sont pas hiérarchisés visuellement en « bon » et « mauvais ».


10. Fin de semaine


Une fois la semaine terminée :
- les séances passées non renseignées peuvent rester identifiées comme actions à compléter ;
- le bilan hebdomadaire devient disponible selon le jour choisi par l’utilisateur ;
- les séances encore « À placer » ne sont pas automatiquement transformées en échecs.


Lors du bilan, Myrte peut demander ou permettre de clarifier ce qui s’est passé pour une séance restée non renseignée, mais ne doit pas inventer son état.


Une séance à placer qui n’a finalement pas eu lieu pourra être qualifiée par l’utilisateur selon la logique retenue pour le suivi ; ce point doit rester explicite afin de ne pas confondre une intention vague et une séance annulée.


11. Semaine suivante


Myrte ne recopie pas automatiquement tout le planning précédent.


Après le bilan, l’utilisateur peut :
- organiser la nouvelle semaine à partir de zéro ;
- réutiliser ponctuellement une séance récente ;
- éventuellement dupliquer une semaine si cette fonction est validée après les tests.


Le produit ne doit pas transformer progressivement un planning flexible en programme fixe implicite.


12. Navigation temporelle


L’utilisateur peut consulter les semaines précédentes et futures.


Semaines passées : priorité à ce qui s’est réellement passé, avec accès aux fiches et au bilan correspondant.


Semaine actuelle : équilibre entre organisation et suivi.


Semaines futures : uniquement planification ; aucun état de réalisation ni faux bilan.


13. Actions contextuelles


Les actions proposées sur une carte dépendent de son état.


Séance future :
- modifier ;
- déplacer ;
- remettre à placer ;
- supprimer.


Séance passée non renseignée :
- renseigner le résultat ;
- ouvrir la fiche.


Séance terminée :
- ouvrir ;
- corriger les informations si nécessaire.


Séance annulée ou déplacée :
- ouvrir le détail ;
- consulter le contexte ;
- accéder au nouveau placement lorsqu’il existe.


Le menu ne doit pas présenter des actions impossibles ou incohérentes avec l’état actuel.


14. Résumé de semaine


Un petit résumé peut être présent en haut ou en bas de « Ma semaine » :
- séances réalisées ;
- encore prévues ;
- à placer.


Les détails sur les adaptations, déplacements et annulations restent accessibles mais ne doivent pas transformer cet écran d’organisation en tableau analytique. L’analyse plus complète appartient à Suivi.


15. Accessibilité et mobile


- zones tactiles suffisamment grandes ;
- ordre de lecture logique pour lecteur d’écran ;
- aucune interaction uniquement basée sur le glisser-déposer ;
- état exprimé autrement que par la couleur ;
- menus contextuels accessibles ;
- heures et dates formulées clairement ;
- éviter les colonnes trop étroites ou le défilement horizontal indispensable.


16. Principe central de l’écran


« Ma semaine » ne doit pas demander : « Avez-vous respecté votre programme ? ».


Il doit permettre de répondre simplement :
« Qu’est-ce que j’avais envisagé, qu’est-ce qui est encore possible, et qu’est-ce qui s’est réellement passé ? »


Cette différence doit rester visible dans toute la conception Figma.


46. Fiche séance unique — structure et interactions


La fiche séance est le point de référence unique pour une séance. Elle s’ouvre de la même manière depuis l’Accueil, Ma semaine, Historique, Bilans, Tendances ou le Cercle. Le contenu affiché dépend de l’état de la séance, mais l’utilisateur doit toujours reconnaître la même structure.


Sur mobile, privilégier une page plein écran ou une feuille suffisamment grande pour être confortable. Éviter une petite fenêtre modale contenant un formulaire long. Sur ordinateur, un panneau latéral large ou une page dédiée peut reprendre exactement la même logique.


1. En-tête de la fiche


L’en-tête affiche uniquement les informations permettant d’identifier immédiatement la séance :
- activité ;
- état actuel sous forme de libellé explicite ;
- date / moment prévu ou réel selon le contexte ;
- éventuellement « Avec X » lorsque cela est pertinent et autorisé.


L’état ne doit jamais être exprimé uniquement par une couleur. Un libellé et éventuellement une icône l’accompagnent.


Exemples d’états visibles :
- Prévue ;
- À placer ;
- À renseigner ;
- Réalisée comme prévu ;
- Réalisée avec adaptation ;
- Déplacée ;
- Annulée ;
- Spontanée.


2. Action principale contextuelle


Une seule action principale est mise en avant selon la situation.


Séance future : « Modifier la séance » ou aucune action dominante si tout est déjà clair.


Séance passée non renseignée : « Comment cette séance s’est-elle passée ? ».


Séance à placer : « Choisir un moment ».


Séance déplacée vers une nouvelle date : « Voir le nouveau moment » ou « Modifier le nouveau moment ».


Séance terminée : aucune action principale obligatoire ; la fiche devient surtout consultative, avec une action secondaire « Corriger » si nécessaire.


Le reste des actions reste secondaire afin d’éviter de présenter plusieurs boutons concurrents.


3. Bloc « Prévu »


Ce bloc montre l’intention initiale ou actuelle :
- activité prévue ;
- jour ;
- heure si définie ;
- durée prévue si renseignée ;
- distance prévue si pertinente et renseignée ;
- note / intention courte.


Pour une séance « À placer », le bloc indique simplement « À placer cette semaine ».


Les informations absentes ne créent pas de lignes vides.


4. Bloc « Ce qui s’est réellement passé »


Ce bloc apparaît seulement lorsque la séance a été renseignée ou lorsqu’un changement significatif a été enregistré.


Réalisée comme prévu :
- état final ;
- durée / distance réellement renseignées si elles existent.


Réalisée avec adaptation :
- état final ;
- éléments modifiés ;
- valeurs réelles utiles ;
- comparaison lisible avec le prévu lorsque cela aide à comprendre, sans signaler l’écart comme une erreur.


Annulée :
- état final ;
- aucune donnée de réalisation artificielle.


Spontanée :
- activité réelle ;
- moment réel ;
- durée / distance si renseignées.


5. Déplacement — distinction entre événement et résultat final


Un déplacement n’est pas nécessairement la fin de la séance : une séance peut avoir été déplacée puis finalement réalisée, adaptée ou annulée à son nouveau moment.


La fiche doit donc distinguer :
- l’historique de planification, par exemple « Initialement prévue mardi à 18 h → déplacée jeudi à 19 h » ;
- le résultat final de l’activité, lorsqu’il est ensuite connu.


Cette distinction évite qu’une séance réalisée après avoir été déplacée soit artificiellement comptée comme deux séances différentes.


Dans les résumés, « déplacée » doit être interprété comme un événement d’organisation pouvant coexister avec un résultat final. Le modèle de données devra donc séparer au minimum l’état de planification et le résultat final de la séance.


6. Bloc « Pourquoi / contexte »


Ce bloc apparaît uniquement lorsqu’une raison a été renseignée pour une adaptation, un déplacement ou une annulation.


Afficher :
- raison principale ;
- raisons secondaires éventuelles ;
- précision libre si elle existe.


La fiche ne doit pas afficher une rubrique vide « Pourquoi ? » lorsque la séance ne nécessite aucune explication.


7. Bloc « Ressenti après la séance »


Présent uniquement si l’activité a réellement eu lieu.


Afficher :
- valeur choisie sur la Feeling Scale -5 à +5 ;
- son libellé associé afin que le nombre ne soit pas isolé ;
- aucune note de motivation supplémentaire dans le MVP de base ;


Le ressenti ne doit pas être transformé en score de qualité de séance.


8. Bloc « Avec quelqu’un »


Présent uniquement si une information existe.


Peut afficher :
- contact Myrte confirmé ;
- plusieurs contacts ;
- mention simple « Avec quelqu’un » ;
- libellé privé pour une personne extérieure si cette fonction est retenue.


La visibilité de l’identité d’un contact Myrte reste soumise aux règles de consentement déjà définies lorsqu’elle est partagée avec d’autres personnes.


9. Bloc « Partage »


Le détail complet des permissions ne doit pas occuper la fiche par défaut.


Afficher un résumé court, par exemple :
- « Visible selon vos réglages Amis proches » ;
- « Privée » ;
- « Partagée uniquement avec Camille » ;
- « Exception de partage active ».


Une action « Gérer le partage » ouvre le réglage précis de cette séance.


10. Actions secondaires


Selon l’état :
- modifier les informations prévues ;
- déplacer ;
- remettre à placer ;
- supprimer une séance future ;
- corriger le résultat ;
- gérer le partage ;
- proposer la séance à quelqu’un si le contexte social l’autorise.


Les actions destructives ou rares sont regroupées dans un menu secondaire plutôt que placées au même niveau que l’action principale.


11. Correction après validation


L’action « Corriger » rouvre uniquement les champs pertinents au résultat déjà renseigné.


Exemple : si une séance était marquée « Réalisée avec adaptation », l’utilisateur peut corriger ce qui a changé, les raisons, les valeurs réelles ou le ressenti sans devoir recommencer le parcours entier.


Une correction ne doit pas être présentée comme une anomalie. Pour les besoins de recherche, la date de dernière modification peut être conservée techniquement si nécessaire.


12. Suppression


Une séance future peut être supprimée avec confirmation simple.


Pour une séance déjà utilisée dans un bilan ou dans l’analyse de recherche, la suppression doit respecter les règles de données définies pour l’étude. L’interface doit expliquer les conséquences lorsqu’elles diffèrent d’une suppression ordinaire.


Le produit ne doit pas empêcher artificiellement l’utilisateur de gérer ses propres données uniquement pour préserver la commodité de l’analyse.


13. Historique de planification léger


Lorsque des changements importants ont eu lieu, la fiche peut afficher une petite section « Historique » :
- créée pour mardi 18 h ;
- déplacée jeudi 19 h ;
- réalisée jeudi.


Cet historique reste compact et n’expose pas chaque micro-modification technique.


Il sert à comprendre la trajectoire de la séance, notamment pour H1, pas à surveiller le comportement de l’utilisateur.


14. Cas d’une séance spontanée


La fiche spontanée reprend la même structure mais sans bloc « Prévu » artificiel.


Elle affiche directement :
- activité ;
- moment réel ;
- durée / distance éventuelles ;
- ressenti ;
- avec qui ;
- partage.


Une séance spontanée ne doit jamais être décrite comme une séance « non conforme ».


15. Cas d’une séance à placer


La fiche affiche :
- activité ;
- éventuels détails prévus ;
- « À placer cette semaine » ;
- action principale « Choisir un moment ».


L’utilisateur peut également laisser la séance dans cet état sans être bloqué.


16. Cas d’une séance passée non renseignée


La fiche met immédiatement en avant :
« Comment cette séance s’est-elle passée ? »


Les détails de planification restent visibles juste en dessous afin que l’utilisateur se rappelle ce qu’il avait prévu.


17. Hiérarchie visuelle recommandée


Sur mobile :
En-tête → action principale éventuelle → Prévu → Réel / résultat → Contexte → Ressenti → Avec quelqu’un → Partage → actions secondaires / historique.


Les blocs absents sont simplement omis. L’écran doit se raccourcir naturellement lorsque la séance contient peu d’informations.


18. Règles UX


- une seule fiche séance dans tout le produit ;
- informations les plus importantes en premier ;
- ne pas afficher de sections vides ;
- une action principale maximum à la fois ;
- ne pas utiliser uniquement la couleur pour les états ;
- ne pas mélanger planning, résultat et confidentialité dans un même bloc ;
- afficher la différence prévu / réel seulement lorsqu’elle apporte une compréhension ;
- permettre la correction sans rendre le parcours complexe ;
- privilégier la lisibilité à la densité d’information ;
- conserver exactement le même vocabulaire que dans Ma semaine, l’Accueil, l’Historique et les Bilans.


19. Conséquence sur le modèle de données


La fiche met en évidence une distinction importante à prévoir techniquement :
- intention / planification ;
- événements de planification, notamment déplacements ;
- résultat final ;
- adaptation éventuelle ;
- contexte / raisons ;
- ressenti ;
- personnes associées ;
- permissions de partage.


Cette séparation évite de réduire une séance à un unique statut qui ne permettrait pas de représenter correctement des cas comme « séance déplacée puis réalisée avec adaptation ».


47. États vides, chargements, erreurs et cas limites globaux


Ces états doivent être conçus dès les maquettes et non ajoutés à la fin du développement. Un écran incomplet ou une erreur ne doit jamais laisser l’utilisateur se demander si Myrte fonctionne encore, si son action a été enregistrée ou ce qu’il doit faire ensuite.


1. Principes généraux


Chaque état particulier doit répondre à trois questions :
- que se passe-t-il ?
- est-ce que mes données sont conservées ?
- que puis-je faire maintenant ?


Les messages restent courts, concrets et orientés action. Éviter les formulations techniques comme « erreur 500 » ou « requête invalide » dans l’interface principale.


Les détails techniques utiles au diagnostic peuvent être conservés dans les journaux et, si nécessaire, accessibles via une référence d’erreur sans exposer de données personnelles.


2. États vides


Un état vide n’est pas une erreur. Il doit expliquer sobrement pourquoi l’écran est vide et proposer une action uniquement si elle est réellement utile.


Accueil — aucune séance
Texte possible : « Rien de prévu pour le moment. »
Action : « Ajouter une séance ».


Ma semaine — journée vide
Texte compact : « Rien de prévu ».
Action discrète d’ajout.


Historique — aucune activité
Expliquer que les séances réalisées ou renseignées apparaîtront ici. Ne pas afficher de faux exemple permanent.


Bilans — aucun bilan encore réalisé
Expliquer que les bilans apparaîtront à la fin des semaines choisies. Pas de bouton inutile si aucun bilan n’est encore disponible.


Tendances — aucun constat
Message possible : « Aucun constat pour le moment. Myrte attend d’avoir suffisamment d’éléments avant de vous montrer une tendance. »
Ne pas inventer de tendance pour remplir l’écran.


Cercle — aucun Ami
Présenter brièvement le rôle du Cercle et proposer « Ajouter quelqu’un ».


Cercle — aucune activité récente
Expliquer que les informations apparaissent selon les choix de partage de chacun. Ne pas suggérer d’élargir les permissions pour remplir le flux.


Étude — aucune action
Afficher clairement « Rien à faire pour le moment » plutôt qu’un écran vide ou une liste d’anciens formulaires.


3. Chargements


Les chargements courts utilisent des indicateurs discrets. Les écrans principaux peuvent afficher une structure de chargement de type skeleton afin d’éviter les sauts de mise en page.


Règles :
- ne pas bloquer toute l’application pour une donnée secondaire ;
- charger en priorité les informations nécessaires à l’action courante ;
- éviter les animations de chargement longues ou décoratives ;
- si un chargement dépasse quelques secondes, afficher un message explicite et éventuellement une action « Réessayer ».


Lors d’un enregistrement, le bouton concerné peut afficher un état « Enregistrement… » et être temporairement désactivé pour éviter les doubles envois.


4. Confirmation de sauvegarde


Pour les actions simples, éviter les pages de confirmation intermédiaires. Utiliser un retour immédiat :
- changement visible à l’écran ;
- message bref type « Séance ajoutée » ou « Bilan enregistré » lorsque nécessaire.


Les confirmations ne doivent pas masquer longtemps le contenu ni demander un clic supplémentaire sans utilité.


5. Perte de connexion


Myrte étant une PWA, la perte de réseau doit être gérée proprement.


Si l’utilisateur consulte déjà des données disponibles localement, l’application peut continuer à les afficher lorsque c’est techniquement possible.


Pour une saisie en cours :
- conserver localement les champs déjà saisis autant que possible ;
- ne pas vider un formulaire à cause d’une coupure réseau ;
- afficher clairement que l’enregistrement n’a pas encore été confirmé par le serveur.


Message possible : « Connexion perdue. Votre saisie est conservée sur cet appareil et sera à enregistrer dès que la connexion revient. »


Le comportement exact hors ligne dépendra de la stack technique, mais le besoin fonctionnel est de réduire au maximum la perte de saisie.


6. Échec d’enregistrement


Si une action échoue :
- conserver les données saisies ;
- expliquer que l’enregistrement n’a pas abouti ;
- proposer « Réessayer » ;
- éventuellement permettre de revenir sans perdre la saisie.


Ne jamais afficher « Enregistré » avant confirmation réelle du serveur.


7. Double clic / double soumission


Les actions de création ou validation doivent empêcher les doubles enregistrements causés par plusieurs appuis rapides.


Exemples concernés :
- création de séance ;
- validation du résultat d’une séance ;
- envoi d’une demande d’Ami ;
- encouragement ;
- bilan hebdomadaire.


Le serveur doit également être conçu pour éviter les doublons lorsque l’interface envoie accidentellement deux requêtes.


8. Conflits de modification


Un même compte peut potentiellement être ouvert sur plusieurs appareils.


Si une donnée a été modifiée ailleurs entre l’ouverture et l’enregistrement :
- éviter d’écraser silencieusement une modification récente ;
- lorsque le conflit est important, prévenir l’utilisateur et lui permettre de recharger la version actuelle ;
- pour les champs simples, une stratégie de dernière modification peut être utilisée uniquement si elle ne provoque pas de perte significative.


Le niveau exact de gestion des conflits sera choisi lors de l’architecture technique, mais les données de séance et de confidentialité ne doivent pas être écrasées silencieusement lorsqu’un conflit détectable existe.


9. Séance passée non renseignée depuis longtemps


Une séance peut rester non renseignée plusieurs jours ou semaines.


Myrte doit toujours permettre de la compléter plus tard.


Lors de la saisie tardive :
- conserver la date réelle prévue ;
- indiquer discrètement que l’information est renseignée après coup si cela est utile à l’analyse de recherche ;
- ne pas culpabiliser l’utilisateur pour le retard.


10. Séance à placer en fin de semaine


Si une séance « À placer » arrive en fin de semaine sans avoir été réalisée, Myrte ne décide pas automatiquement qu’elle est annulée.


Au bilan ou lors de la consultation suivante, l’utilisateur peut préciser ce qu’il en est :
- réalisée spontanément / autrement ;
- reportée ;
- finalement non réalisée ;
- intention abandonnée sans besoin de détail supplémentaire.


Le wording exact devra éviter de transformer une intention souple en engagement manqué.


11. Données partielles


Une séance peut contenir peu d’informations : activité uniquement, sans durée ni distance, ou un bilan très court.


L’interface doit accepter ces données partielles lorsqu’elles respectent les champs réellement obligatoires. Elle ne doit pas afficher de tirets, « N/A » ou blocs vides partout.


12. Suppression d’un élément utilisé ailleurs


Avant de supprimer une séance ou une donnée liée à un bilan, une tendance ou une interaction sociale, Myrte doit déterminer l’impact de cette suppression.


L’interface n’a pas besoin d’exposer la structure technique, mais elle doit avertir si la suppression modifie aussi un résumé historique ou rend certaines informations indisponibles.


Les vues dérivées doivent se recalculer ou gérer proprement l’absence de la donnée, sans laisser de lien cassé.


13. Relation sociale supprimée


Si une relation est supprimée :
- les nouveaux contenus privés ne sont plus accessibles ;
- les anciens écrans ne doivent pas conserver de lien fonctionnel vers des données désormais interdites ;
- une séance liée à « faite avec X » peut conserver une mention historique minimale si cela est nécessaire et autorisé, mais pas un accès au profil ou à de nouvelles données de X.


14. Compte supprimé d’un contact


Si un contact supprime son compte, les éléments partagés doivent être nettoyés ou anonymisés selon leur nature.


Exemple : une ancienne séance peut rester marquée « avec quelqu’un » plutôt que conserver un profil inexistant ou des données personnelles non nécessaires.


15. Formulaire externe indisponible dans l’espace Étude


Si Google Forms ou un autre service externe est temporairement inaccessible :
- ne pas marquer l’action comme terminée ;
- expliquer que le formulaire n’a pas pu être ouvert ;
- proposer de réessayer ;
- conserver une méthode de contact ou une solution alternative définie dans le protocole si nécessaire.


16. Permissions navigateur refusées


Si les notifications PWA sont refusées au niveau du navigateur :
- Myrte continue de fonctionner normalement ;
- l’écran Notifications indique clairement que les notifications système sont désactivées ;
- expliquer comment les réactiver sans afficher de boucle de demande de permission.


Aucune fonction essentielle ne doit dépendre d’une permission de notification.


17. Session expirée


Si la session expire pendant une consultation, demander une reconnexion.


Si une saisie est en cours, essayer de la conserver localement avant redirection. Après reconnexion, restaurer le contexte lorsque cela est techniquement raisonnable.


18. Accès interdit à une donnée


Lorsqu’un partage a été retiré ou qu’un utilisateur tente d’ouvrir un ancien lien devenu inaccessible, afficher un message simple : « Cette information n’est plus disponible. »


Ne pas révéler si la donnée existe toujours ni la raison détaillée du retrait d’accès.


19. Erreurs de validation


Les erreurs doivent être affichées au plus près du champ concerné.


Exemples :
- durée impossible ;
- distance négative ;
- heure invalide ;
- champ obligatoire vide.


Ne pas effacer les autres champs et placer le focus sur la première erreur de manière accessible.


20. Actions destructives


Suppression de compte, suppression définitive de données, blocage d’une personne ou suppression d’une séance importante nécessitent une confirmation adaptée au niveau de risque.


Éviter les doubles confirmations inutiles pour les petites actions réversibles.


Lorsque cela est possible et cohérent, préférer une annulation courte après action (« Annuler ») à une boîte de dialogue systématique.


21. Messages et ton


Les états d’erreur suivent le ton général de Myrte : calme, direct, non culpabilisant.


Préférer : « Impossible d’enregistrer pour le moment. Votre saisie est conservée. Réessayez. »


Éviter : « Une erreur est survenue ! », « Échec ! », « Vous avez oublié de… » ou tout message donnant l’impression que l’utilisateur est fautif.


22. Accessibilité


- les erreurs sont annoncées aux technologies d’assistance ;
- le focus est déplacé de manière logique lorsqu’une erreur bloque la validation ;
- les messages ne reposent pas uniquement sur une couleur rouge ;
- les états de chargement sont annoncés lorsque nécessaire ;
- les boutons désactivés gardent une raison compréhensible quand celle-ci n’est pas évidente.


23. Principe de finition


Un écran Myrte est considéré comme conçu seulement lorsque ses états principaux, vides, chargement, erreur, absence de réseau et permissions insuffisantes ont été pensés.


Ces cas doivent être présents dans les maquettes ou dans les spécifications associées avant le développement afin d’éviter une application fonctionnelle uniquement dans le scénario idéal.


48. Cartographie complète des écrans et sous-écrans à maqueter dans Figma


Cette cartographie sert de checklist de conception. Elle ne signifie pas qu’un fichier Figma doit contenir une maquette indépendante pour chaque micro-état : lorsque plusieurs états partagent le même écran, ils peuvent être représentés sous forme de variantes de composants ou de frames dédiées. En revanche, chaque comportement important doit être visible quelque part dans les maquettes ou les spécifications.


A. Accès, compte et entrée dans l’application


A1. Connexion
- adresse e-mail / identifiant selon la solution retenue ;
- mot de passe si authentification par mot de passe ;
- action de connexion ;
- accès récupération de compte ;
- lien vers création de compte.


A2. Création de compte
- informations strictement nécessaires ;
- acceptation des conditions nécessaires au produit ;
- validation et confirmation du compte selon la solution technique.


A3. Mot de passe oublié / récupération
- demande de récupération ;
- confirmation d’envoi ;
- définition d’un nouveau mot de passe si pertinent.


A4. Session expirée / reconnexion
- message clair ;
- conservation éventuelle du contexte ou d’une saisie en cours.


B. Parcours spécifique à l’étude


B1. Entrée dans l’étude
- information / lien vers notice ;
- consentements requis ;
- accès au questionnaire initial externe lorsque nécessaire.


B2. Onglet temporaire « Étude »
- action actuellement attendue ;
- statut terminé ;
- actions à venir ;
- informations pratiques ;
- contact ;
- éventuelle version Myrte testée.


B3. État Étude sans action
- « Rien à faire pour le moment ».


B4. Formulaire externe indisponible
- message d’erreur ;
- réessayer ;
- solution alternative / contact si prévue.


C. Onboarding produit


C1. Bienvenue / positionnement
C2. Situation actuelle
C3. Pourquoi personnel
C4. Objectif actuel
C5. Sélection des activités
C6. Minimum réaliste / rythme normal
C7. Fin de semaine et rappel de bilan
C8. Première action : ajouter une séance / ouvrir Ma semaine


Variantes à montrer :
- retour en arrière avec réponses conservées ;
- validation d’une incohérence minimum / rythme normal ;
- activité personnalisée ;
- refus ou report de la permission de notification.


D. Navigation principale


Navigation normale :
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle.


Accès secondaire :
- Profil / Paramètres via l’en-tête.


Mode expérimentation :
- la navigation basse reste inchangée ; « Étude » est une entrée temporaire secondaire sur mobile et peut devenir un item de navigation latérale sur desktop.


La maquette doit montrer la navigation mobile et son comportement sur écran plus large.


E. Accueil


E1. Accueil standard
- en-tête ;
- Cette semaine ;
- prochaine séance / à placer ;
- éventuel bloc À faire ;
- à venir ;
- éventuelle tendance ;
- éventuel aperçu Cercle ;
- Ajouter une séance.


E2. Première utilisation / aucune séance
E3. Séance passée à renseigner
E4. Bilan disponible
E5. Séance à placer prioritaire
E6. Tendance disponible
E7. Activité sociale pertinente
E8. Aucun élément urgent
E9. Chargement
E10. Erreur de chargement / hors ligne


F. Ma semaine


F1. Semaine actuelle — vue standard
F2. Zone « À placer cette semaine » avec une ou plusieurs séances
F3. Jour sans séance
F4. Jour avec plusieurs séances
F5. Séance future
F6. Séance passée non renseignée
F7. Séance réalisée comme prévu
F8. Séance adaptée
F9. Séance déplacée
F10. Séance annulée
F11. Séance spontanée
F12. Semaine passée
F13. Semaine future
F14. Fin de semaine avec séance restée à placer
F15. Ajout depuis un jour précis


Interactions à représenter :
- navigation entre semaines ;
- retour à « Cette semaine » ;
- déplacement par sélection de jour ;
- remise dans « À placer » ;
- passage à une semaine suivante ;
- ajout d’une activité réalisée après coup.


G. Création / édition d’une séance


G1. Formulaire de création — état initial
G2. Sélection d’activité
G3. Recherche d’activité
G4. Création d’activité personnalisée
G5. Choix « jour + heure »
G6. Choix « jour uniquement »
G7. Choix « à placer dans la semaine »
G8. Détails facultatifs ouverts
G9. Ajout « avec quelqu’un »
G10. Exception de partage de la séance
G11. Validation réussie
G12. Erreur de validation
G13. Perte de connexion avec saisie conservée
G14. Fermeture avec données non enregistrées
G15. Édition d’une séance existante


H. Fiche séance unique


H1. Séance future
H2. Séance à placer
H3. Séance passée non renseignée
H4. Réalisée comme prévu
H5. Réalisée avec adaptation
H6. Déplacée puis toujours en attente de résultat
H7. Déplacée puis réalisée
H8. Déplacée puis adaptée
H9. Déplacée puis annulée
H10. Annulée
H11. Spontanée
H12. Séance avec personne associée
H13. Séance avec exception de partage
H14. Historique léger de planification
H15. Mode correction


I. Saisie du résultat après séance


I1. Choix « Comment cette séance s’est-elle passée ? »
I2. Réalisée comme prévu
I3. Ressenti Feeling Scale
I4. Réalisée avec adaptation — choix de ce qui a changé
I5. Raisons principale / secondaires
I6. Précision libre
I7. Déplacée — choix du nouveau moment
I8. Déplacée — remise « À placer »
I9. Annulée
I10. Séance spontanée
I11. Résumé avant validation lorsque nécessaire
I12. Correction ultérieure


J. Suivi — structure générale


J1. Écran Suivi avec navigation entre :
- Historique ;
- Bilans ;
- Tendances.


La maquette doit montrer clairement la sous-navigation sans créer un deuxième système de navigation principal.


K. Suivi > Historique


K1. Liste chronologique standard
K2. Résumé de période
K3. Filtre période
K4. Filtre activité
K5. Filtre état
K6. Historique vide
K7. Regroupement semaine / mois
K8. vue calendrier secondaire — hors MVP initial, à réévaluer après tests
K9. chargement / erreur


L. Suivi > Bilans


L1. Liste des bilans
L2. Bilan à faire
L3. Bilan terminé
L4. Détail d’un bilan historique
L5. Aucun bilan disponible


M. Parcours de bilan hebdomadaire


M1. Résumé factuel de la semaine
M2. Question « Qu’est-ce qui vous a aidé ou compliqué… ? »
M3. Question « Souhaitez-vous changer quelque chose… ? »
M4. Réponse Oui — choix de l’élément à ajuster
M5. Modification concrète
M6. Réponse Non
M7. Réponse « Je ne sais pas encore »
M8. rappel discret d’une tendance existante
M9. confirmation et résumé de la décision


N. Suivi > Tendances


N1. Liste des constats actifs
N2. Carte de tendance détaillée
N3. « Pertinent »
N4. « Pas pertinent »
N5. « Je ne sais pas encore »
N6. ajustement effectué
N7. « Plus tard »
N8. historique des tendances
N9. aucune tendance disponible


La maquette doit montrer clairement la partie « Sur quoi cela repose » afin d’éviter l’effet boîte noire.


O. Cercle


O1. Cercle standard avec activité récente
O2. Aucun Ami
O3. Amis mais aucune activité partagée
O4. Demandes reçues
O5. Recherche / ajout de personne
O6. Résultat de recherche / confirmation de la bonne personne
O7. Demande envoyée
O8. Acceptation / refus
O9. Liste Amis
O10. Liste Amis proches


P. Fiche d’une relation


P1. Ami
P2. Ami proche
P3. passage Ami → Ami proche avec aperçu des permissions
P4. activité partagée
P5. séances prévues partagées
P6. encourager
P7. demander / gérer notifications
P8. permissions spécifiques
P9. retirer des Amis
P10. bloquer si retenu dans le MVP


Q. Encouragements et soutien


Q1. Choix d’une réaction rapide
Q2. court message facultatif
Q3. confirmation d’envoi
Q4. demande « J’aurais bien besoin d’un encouragement »
Q5. choix des destinataires
Q6. contexte facultatif
Q7. réception d’une demande de soutien
Q8. réponse rapide


R. Proposition de séance ensemble — niveau C, non bloquant pour le MVP expérimental


R1. action « Proposer de la faire ensemble »
R2. confirmation de l’envoi
R3. invitation reçue
R4. accepter
R5. refuser
R6. séance liée affichant « prévue avec X »
R7. cas où l’un déplace ou annule sans modifier automatiquement l’autre


S. Confidentialité et partage


S1. page principale de confidentialité
S2. réglages Amis
S3. réglages Amis proches
S4. partage du ressenti
S5. partage des raisons / contexte
S6. partage du pourquoi / objectif
S7. planning : activité / jour / heure séparés
S8. exceptions par personne
S9. exception par séance
S10. « Vérifier ce que voit quelqu’un »
S11. réinitialisation vers réglages du groupe
S12. fin d’une relation
S13. blocage


T. Notifications


T1. résumé des catégories
T2. rappels personnels
T3. bilan hebdomadaire
T4. notifications sociales
T5. plages de silence
T6. permissions par Ami proche lorsque nécessaire
T7. notifications navigateur refusées
T8. aucune permission système encore demandée


U. Profil / Paramètres


U1. page principale Profil / Paramètres
U2. Mon profil
U3. Mon objectif et mon rythme
U4. historique léger des changements
U5. Mes activités
U6. Confidentialité et partage
U7. Notifications
U8. Compte et sécurité
U9. Mes données


V. Mes activités


V1. activités fréquentes
V2. recherche / ajout
V3. activité personnalisée
V4. masquer une activité
V5. propriété distance pertinente / non pertinente
V6. propriété durée pertinente / non pertinente


W. Compte et sécurité


W1. informations du compte
W2. changement d’e-mail
W3. changement de mot de passe
W4. sessions / appareils — hors MVP sauf fonction fournie nativement par l’authentification
W5. déconnexion distante des autres sessions — hors MVP sauf fonction fournie nativement
W6. déconnexion
W7. suppression du compte
W8. confirmation / réauthentification d’une action sensible


X. Mes données


X1. catégories de données conservées
X2. explication de l’usage des données
X3. exporter mes données
X4. demande d’export / export prêt selon implémentation
X5. supprimer mes données
X6. confirmation de suppression
X7. données de l’étude lorsque le mode est actif
X8. raccourci vers Confidentialité et partage


Y. États système transversaux à prévoir sous forme de variantes


- skeleton de chargement ;
- enregistrement en cours ;
- enregistrement réussi ;
- échec d’enregistrement ;
- mode hors ligne ;
- reconnexion ;
- accès devenu interdit ;
- conflit de modification ;
- champ invalide ;
- contenu supprimé ;
- contact ayant supprimé son compte ;
- action vide / rien à faire ;
- action destructive avec confirmation ;
- feedback temporaire avec possibilité d’annuler lorsque approprié.


49. Organisation recommandée du fichier Figma


Pour éviter un fichier Figma illisible, organiser les maquettes par pages fonctionnelles plutôt que par centaines de frames mélangées.


Pages recommandées :
1. Foundations — couleurs, typo, grille, espacements, icônes et tokens ;
2. Components — boutons, champs, cartes, badges d’état, navigation, modales, feedback, skeletons ;
3. Onboarding & Auth ;
4. Accueil ;
5. Ma semaine & Séances ;
6. Suivi ;
7. Cercle ;
8. Profil & Paramètres ;
9. Étude ;
10. États & Cas limites ;
11. Prototypes — parcours cliquables retenus pour les tests.


Chaque écran principal doit être maquetté au minimum en mobile. Les versions desktop ne doivent pas être une simple mise à l’échelle : elles utilisent l’espace supplémentaire sans changer la logique fonctionnelle.


Les variantes proches doivent être traitées via composants et propriétés lorsque cela simplifie la maintenance. Exemple : une carte séance unique avec variantes prévue / réalisée / adaptée / annulée / spontanée plutôt que cinq composants sans lien.


50. Parcours prototypes prioritaires pour les tests utilisateurs


Les premiers prototypes cliquables doivent couvrir en priorité les parcours qui testent directement la valeur de Myrte et H1/H2.


Parcours P1 — Première prise en main
Création de compte / onboarding → définition des repères → ajout d’une première séance → arrivée dans Ma semaine.


Parcours P2 — Organiser une semaine flexible
Ajouter une séance à une date précise → ajouter une séance « À placer » → déplacer une séance → consulter la semaine.


Parcours P3 — Renseigner la réalité
Ouvrir une séance passée → réalisée comme prévu ou adaptée → raison si nécessaire → ressenti → retour à la semaine.


Parcours P4 — Comprendre et ajuster
Consulter le résumé de semaine → faire le bilan → identifier ce qui a aidé / compliqué → choisir ou non un ajustement → voir l’effet sur la semaine suivante.


Parcours P5 — Comprendre une tendance
Voir un constat → comprendre sur quoi il repose → le juger pertinent / non pertinent → éventuellement modifier l’organisation.


Parcours P6 — Soutien social
Ajouter / accepter un Ami → passer éventuellement en Ami proche → vérifier les données partagées → envoyer un encouragement ou demander du soutien.


Parcours P7 — Optionnel niveau C — Activité ensemble
Voir une séance autorisée → proposer de la faire ensemble → accepter → conserver deux suivis individuels indépendants.


Parcours P8 — Contrôle de la confidentialité
Modifier un réglage de groupe → créer une exception pour une personne → vérifier ce qu’elle voit → revenir au réglage de groupe.


Parcours P9 — Mode étude
Voir une action de recherche à faire → ouvrir le formulaire externe → revenir dans Myrte avec un état compréhensible.


Les parcours P1 à P6, P8 et P9 couvrent le noyau du MVP. P7 « Activité ensemble » est un parcours de niveau C : il peut être maquetté comme extension, mais ne doit pas retarder le premier prototype testable.


51. Design system opérationnel — identité, accessibilité et cohérence


Le design de Myrte doit être moderne, calme, identifiable et immédiatement compréhensible, sans reprendre les codes visuels génériques souvent associés aux interfaces générées automatiquement. En particulier, éviter les dégradés bleu-violet décoratifs, les halos lumineux inutiles, les cartes flottantes partout, les ombres excessives, les illustrations génériques et les effets visuels sans fonction.


L’identité repose sur la palette Myrte déjà définie : violet comme couleur principale d’identité et d’action, orange comme accent ponctuel lié à l’énergie et au mouvement, lavande pour les zones calmes ou réflexives, et une majorité de tons neutres pour conserver une interface lisible.


Principe de répartition des couleurs
La règle 60-30-10 peut servir de repère visuel, mais ne doit pas être appliquée mécaniquement à chaque écran.


Interprétation pour Myrte :
- environ 60 % : fonds et surfaces neutres ;
- environ 30 % : surfaces secondaires, lavande très claire, bordures, éléments structurants et variantes discrètes ;
- environ 10 % : couleurs d’accent et d’action, principalement violet, avec orange encore plus ponctuel.


Le violet et l’orange ne doivent pas se concurrencer. Le violet reste la couleur d’action principale. L’orange sert d’accent, de mise en valeur ponctuelle ou de signal secondaire. Les couleurs d’état — erreur, succès, avertissement, information — doivent avoir un rôle sémantique stable et ne jamais être utilisées comme simple décoration.


52. Modes clair et sombre


Myrte doit être conçu dès le départ avec un mode clair et un mode sombre. Le mode sombre ne doit pas être une inversion automatique des couleurs du mode clair : chaque token visuel doit avoir une valeur dédiée.


Mode clair — base recommandée :
- fond global : #FAF8FC ;
- surfaces principales : blanc ou quasi blanc ;
- texte principal : #25212B ;
- texte secondaire : #6F6977 ;
- bordures : #E5DFEB ;
- violet principal : #6F4EE8 ;
- violet profond : #4727A8 ;
- lavande claire : #F1EDFF ;
- orange énergie : #F08A24 ;
- orange clair : #FFF0E2 ;
- erreur : #B42318.


Mode sombre — principes :
- fond très sombre légèrement chaud plutôt qu’un noir pur ;
- surfaces différenciées par luminosité et bordure, pas par ombres lourdes ;
- texte principal presque blanc mais non éblouissant ;
- texte secondaire suffisamment contrasté ;
- violet et orange ajustés pour conserver leur identité sans devenir fluorescents ;
- lavande utilisée sous forme de surfaces sombres teintées plutôt qu’en aplats clairs ;
- aucune information ne dépend uniquement d’une variation de couleur.


Les valeurs finales du mode sombre devront être validées par contrôle de contraste et test visuel réel dans Figma.


Le choix clair / sombre suit par défaut le système de l’utilisateur, avec possibilité de forcer :
- Système ;
- Clair ;
- Sombre.


53. Contraste et accessibilité visuelle


Objectif minimal : respecter WCAG 2.2 niveau AA pour les écrans du MVP.


Règles :
- contraste texte normal : au moins 4,5:1 ;
- grands textes : au moins 3:1 ;
- composants interactifs, bordures et indicateurs essentiels : contraste suffisant avec leur environnement ;
- focus clavier très visible ;
- aucun état exprimé uniquement par rouge / vert ou par couleur ;
- textes redimensionnables sans perte de fonction ;
- taille de cible tactile confortable, idéalement autour de 44 px ou plus pour les actions principales ;
- aucune information importante cachée uniquement au survol sur desktop ;
- prise en charge de prefers-reduced-motion pour réduire les animations si l’utilisateur le demande.


Le design doit être testé en clair et sombre, avec navigation clavier, zoom navigateur et tailles de texte augmentées.


54. Typographie


La typographie doit être sobre, très lisible et commune au web moderne. Éviter une police trop expressive pour l’interface principale.


Choix recommandé pour le MVP : une police sans-serif moderne et accessible, avec excellent rendu écran. Le choix exact sera validé avant Figma final ; Inter, Source Sans 3 ou une police système équivalente sont des directions cohérentes.


Hiérarchie indicative :
- titre de page : 24–28 px ;
- titre de section : 20–22 px ;
- sous-titre / carte : 16–18 px ;
- corps : 16 px par défaut ;
- secondaire : 14 px minimum ;
- éviter les textes fonctionnels sous 13–14 px.


Le poids typographique sert à structurer l’information ; ne pas compenser une mauvaise hiérarchie avec trop de couleurs.


55. Grille, espacements et densité


Utiliser une base d’espacement cohérente, idéalement une échelle de 4 ou 8 px.


Exemple de tokens :
- 4 px : micro-espacement ;
- 8 px : espace interne serré ;
- 12 / 16 px : espacement courant ;
- 24 px : séparation de groupes ;
- 32 / 40 px : séparation de sections importantes.


L’objectif n’est pas de rendre chaque écran très aéré au point de multiplier le scroll, mais d’éviter les interfaces tassées. Les cartes et formulaires doivent garder une densité adaptée au mobile.


56. Rayons, bordures et élévation


Myrte doit avoir une esthétique douce mais pas infantile.


Direction recommandée :
- petits composants : rayon 8–10 px ;
- cartes / panneaux : 12–16 px ;
- boutons principaux : 10–12 px ;
- modales / drawers : 16–20 px selon contexte.


Éviter les rayons extrêmes systématiques de type « pill » sauf pour badges, filtres courts ou choix segmentés.


Les bordures légères doivent être préférées aux grosses ombres. Les ombres servent uniquement à exprimer une vraie superposition — modal, menu, élément flottant — et restent discrètes.


57. Boutons et hiérarchie d’action


Chaque écran doit avoir une hiérarchie d’action claire.


Types :
- bouton principal : violet plein ;
- bouton secondaire : surface neutre ou contour ;
- bouton tertiaire : texte / icône ;
- action destructive : rouge uniquement lorsqu’elle est réellement destructive.


Règles :
- une seule action principale dominante par zone ;
- état hover sur desktop ;
- état pressed / active ;
- état focus clavier visible ;
- état loading ;
- état disabled seulement lorsqu’il est impossible d’agir, avec explication si la raison n’est pas évidente.


Le bouton orange n’est pas un second bouton principal générique. L’orange reste un accent spécialisé.


58. Champs et formulaires


Chaque champ comporte :
- label visible ;
- aide courte lorsque nécessaire ;
- valeur / placeholder non utilisé comme seul label ;
- état focus ;
- état erreur ;
- message d’erreur local et compréhensible ;
- état validé uniquement lorsqu’il apporte réellement quelque chose.


Les formulaires utilisent la divulgation progressive : les champs facultatifs ou avancés restent cachés tant qu’ils ne sont pas nécessaires.


Les radios, checkboxes, segments et switches doivent respecter leur usage conventionnel :
- radio = un choix parmi plusieurs ;
- checkbox = plusieurs choix possibles ;
- switch = réglage immédiatement activé / désactivé ;
- bouton = action ponctuelle.


59. Cartes, badges et états


Les cartes servent à regrouper un contenu réellement lié ; elles ne doivent pas être utilisées autour de chaque ligne de texte.


Une carte séance doit avoir la même structure dans Accueil, Ma semaine, Historique et Cercle, avec des variantes contrôlées.


Les badges d’état restent courts et lisibles : Prévue, À placer, À renseigner, Adaptée, Annulée, Spontanée, etc.


Chaque badge associe :
- libellé ;
- éventuellement icône ;
- couleur secondaire non exclusive.


Ne pas utiliser de code couleur où vert = réussite et rouge = échec pour les états de pratique.


60. Feedback utilisateur


Chaque action importante doit avoir un retour visuel immédiat.


Exemples :
- bouton passe en « Enregistrement… » ;
- élément ajouté apparaît immédiatement après confirmation serveur ;
- toast bref « Séance ajoutée » ;
- suppression réversible : toast « Séance supprimée — Annuler » lorsqu’une annulation est techniquement possible ;
- erreur : message local + action de réessai.


Éviter les animations gratuites ou les confettis. Le feedback doit rassurer l’utilisateur sur ce qui vient de se passer.


61. Confirmations et actions sensibles


Ne pas demander une confirmation pour chaque action : trop de confirmations rendent l’interface lente et finissent par être ignorées.


Confirmation obligatoire ou fortement recommandée pour :
- suppression du compte ;
- suppression définitive de données ;
- retrait ou blocage d’une personne lorsque les conséquences sont importantes ;
- modification sensible de sécurité ;
- fermeture d’un formulaire long contenant des données non enregistrées.


Pour une action légère et réversible, préférer « Annuler » après l’action à une modal de confirmation avant l’action.


Les dialogues de confirmation doivent dire précisément ce qui va se passer. Éviter « Êtes-vous sûr ? » sans contexte.


62. Motion et transitions


Les animations servent uniquement à expliquer un changement d’état ou une navigation.


Utilisations pertinentes :
- ouverture d’un drawer ;
- changement d’onglet ;
- apparition d’un bloc conditionnel ;
- déplacement léger d’une carte ;
- feedback d’enregistrement.


Durées courtes et discrètes, généralement 150–250 ms.


Pas de parallaxe, de particules, d’animations permanentes ou de mouvements décoratifs. Respect de prefers-reduced-motion.


63. Iconographie


Choisir une seule famille d’icônes cohérente, simple et facilement disponible pour le web.


Direction recommandée : icônes linéaires modernes et lisibles, épaisseur homogène. Éviter de mélanger plusieurs bibliothèques ou styles.


Les icônes ne remplacent pas les libellés lorsqu’une action peut être ambiguë. Utiliser des tooltips sur desktop pour les icônes secondaires sans texte.


64. Navigation mobile


Navigation principale basse :
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle.


En mode étude, la barre basse mobile reste volontairement limitée à quatre éléments. « Étude » est accessible via une entrée temporaire dans l’en-tête ou Profil / Paramètres et remonte dans « À faire » lorsqu’une action est attendue. Sur desktop, une entrée temporaire peut être ajoutée à la navigation latérale.


L’onglet actif utilise couleur + forme / poids + libellé, jamais couleur seule.


Profil / Paramètres reste accessible depuis l’en-tête.


65. Interface desktop / web


La version desktop doit être pensée comme une vraie adaptation responsive, pas comme un téléphone étiré.


Principes :
- largeur maximale de contenu afin d’éviter les lignes de texte trop longues ;
- davantage d’informations peuvent être affichées côte à côte lorsque cela réduit la navigation ;
- conserver les mêmes concepts, libellés et objets que sur mobile ;
- ne pas créer une logique fonctionnelle différente entre mobile et desktop.


Structure recommandée à tester :
- à partir d’une largeur suffisante, navigation principale latérale gauche ;
- contenu central ;
- panneau contextuel droit facultatif pour fiche séance, résumé de semaine ou détail d’une relation lorsque cela évite une rupture de contexte.


Exemple desktop « Ma semaine » :
- colonne principale avec semaine ;
- panneau latéral optionnel pour la fiche de la séance sélectionnée ;
- pas besoin d’ouvrir systématiquement une nouvelle page.


Exemple desktop « Suivi » :
- sous-navigation Historique / Bilans / Tendances dans la zone de contenu ;
- filtres visibles sans prendre toute la largeur ;
- détails pouvant s’ouvrir en panneau.


La version desktop doit également être entièrement utilisable au clavier.


66. Breakpoints et responsive


Les breakpoints exacts seront définis dans Figma puis dans le code, mais la conception doit prévoir au minimum :
- petit mobile ;
- mobile standard ;
- tablette / petite fenêtre desktop ;
- desktop large.


Les composants ne doivent pas reposer sur une largeur fixe. Les formulaires gardent une largeur de lecture raisonnable sur desktop plutôt que de s’étirer sur tout l’écran.


67. Structure obligatoire des maquettes d’écran


Pour chaque écran Figma principal, documenter :
- objectif de l’écran ;
- information prioritaire ;
- action principale ;
- actions secondaires ;
- contenu exact affiché ;
- états vides ;
- chargement ;
- erreur ;
- comportement mobile ;
- comportement desktop ;
- navigation clavier / focus lorsque pertinente ;
- confirmation ou feedback après action ;
- données cachées ou protégées selon confidentialité.


Cette fiche de spécification empêche de produire une belle maquette statique sans comportement réel.


68. Identité visuelle et logo


Le logo actuel n’est pas considéré comme final. Une étape dédiée sera prévue pour reprendre :
- symbole ;
- logotype « Myrte » ;
- lisibilité en petite taille ;
- favicon / icône PWA ;
- variante claire ;
- variante sombre ;
- usage monochrome.


Le futur logo doit fonctionner sans dégradé obligatoire et rester identifiable en une couleur. Il doit être cohérent avec l’idée de mouvement adaptable, calme, autonomie et progression non linéaire, sans tomber dans les clichés de feuille + cœur + silhouette sportive générique.


69. Critère de qualité visuelle


Une maquette Myrte n’est pas considérée comme validée parce qu’elle est simplement « moderne ». Elle doit vérifier simultanément :
- clarté ;
- cohérence ;
- hiérarchie ;
- contraste ;
- accessibilité ;
- identité ;
- feedback ;
- responsive ;
- compréhension sans explication extérieure ;
- cohérence avec la philosophie non culpabilisante de Myrte.


Toute décision visuelle qui ne sert aucun de ces objectifs doit être questionnée.


70. Bibliothèque de composants — règles détaillées


Le design system Myrte doit être suffisamment précis pour que deux écrans différents utilisent les mêmes composants de la même manière. L’objectif n’est pas de créer beaucoup de variantes, mais un petit ensemble robuste, cohérent, accessible et réutilisable sur mobile comme sur desktop.


70.1 Boutons


Tailles recommandées :
- grand : hauteur 48 px, padding horizontal 20 px ;
- standard : hauteur 44 px, padding horizontal 16 px ;
- compact : hauteur 36–40 px uniquement pour actions secondaires ou desktop ;
- bouton icône seul : zone interactive minimum 44 × 44 px même si l’icône est plus petite.


Variantes :
- Primary : fond violet Myrte, texte contrasté ;
- Secondary : fond neutre / lavande très légère, texte principal ;
- Outline : fond transparent, bordure visible ;
- Ghost / Tertiary : sans fond permanent ;
- Destructive : rouge réservé aux actions réellement destructives.


États obligatoires : default, hover, pressed, focus-visible, loading, disabled.


Focus : contour externe très visible, non confondu avec la bordure du bouton. Ne jamais supprimer le focus navigateur sans le remplacer.


Un écran ne doit généralement pas afficher deux boutons Primary de même importance côte à côte.


70.2 Boutons d’icône


À réserver aux actions immédiatement reconnaissables : fermer, retour, menu, paramètres, filtre, modifier lorsque le contexte est évident.


Règles :
- tooltip sur desktop lorsque le sens peut être ambigu ;
- accessible name obligatoire ;
- jamais une icône seule pour une action sensible difficile à comprendre ;
- taille d’icône recommandée : 20–24 px dans une cible de 44 px minimum.


70.3 Champs texte


Hauteur standard cible : environ 48 px pour un champ simple.


Structure :
- label toujours visible au-dessus ;
- champ ;
- aide facultative ;
- message d’erreur sous le champ.


États : default, hover desktop, focus, rempli, erreur, disabled, readonly si nécessaire.


Le placeholder ne remplace jamais le label. Pour les champs longs, utiliser textarea avec redimensionnement contrôlé sur desktop et hauteur initiale raisonnable sur mobile.


70.4 Sélecteurs de date et d’heure


Utiliser les conventions natives du web lorsque cela améliore accessibilité et rapidité, tout en conservant une présentation cohérente avec Myrte.


Sur mobile : privilégier les contrôles natifs ou une feuille de sélection claire.


Sur desktop : popover calendrier possible, entièrement utilisable au clavier.


Ne jamais obliger l’utilisateur à saisir une date au format texte sans assistance.


70.5 Radio, checkbox et switch


Radio : choix unique dans un petit ensemble visible.
Checkbox : plusieurs choix possibles.
Switch : préférence immédiatement activée / désactivée.


Zone cliquable : toute la ligne, pas seulement le petit contrôle.


Le libellé doit décrire l’état ou le choix sans ambiguïté. Les switches ne servent pas à lancer une action ponctuelle.


70.6 Segmented control


À utiliser uniquement pour 2 à 4 choix courts et mutuellement exclusifs lorsque l’utilisateur doit comparer immédiatement les options.


Exemples possibles :
- Clair / Sombre / Système ;
- Historique / Bilans / Tendances si la largeur le permet, sinon tabs classiques.


Ne pas utiliser pour des phrases longues ni plus de quatre choix.


70.7 Tabs / sous-navigation


Utiliser pour les sous-vues d’un même espace fonctionnel, par exemple Suivi : Historique / Bilans / Tendances.


Règles :
- état actif visible par couleur + indicateur graphique + poids de texte ;
- navigation clavier avec flèches lorsque pertinente ;
- pas de deuxième barre de navigation complète en bas de l’écran ;
- sur petit mobile, autoriser une largeur adaptable sans masquer les intitulés essentiels.


70.8 Cartes


Une carte regroupe un objet ou un ensemble d’informations qui doivent être lus ensemble.


Structure commune :
- titre / information principale ;
- métadonnées courtes ;
- état éventuel ;
- action contextuelle si nécessaire.


Padding recommandé : 16 px mobile, 16–20 px desktop.


Bordure légère ou différence de surface. Ombre uniquement lorsqu’une élévation réelle doit être exprimée.


Ne pas imbriquer plusieurs cartes dans des cartes sauf nécessité exceptionnelle.


70.9 Carte séance


Composant central de Myrte.


Contenu possible, dans cet ordre :
- activité ;
- moment ;
- durée / distance si renseignées ;
- état ;
- « Avec X » si pertinent ;
- indicateur discret d’exception de partage si nécessaire.


Variantes fonctionnelles : prévue, à placer, à renseigner, déplacée / reportée en attente de résultat, réalisée, adaptée, annulée, spontanée.


La structure reste identique ; seuls les contenus et états changent.


Interaction : toute la carte est ouvrable, mais une action secondaire éventuelle doit rester distincte et accessible au clavier.


70.10 Badges d’état


Hauteur compacte, environ 24–28 px.


Utiliser un fond légèrement teinté + texte lisible + éventuellement une petite icône.


Les badges ne doivent jamais être uniquement rouge/vert. Exemple : « Adaptée » peut utiliser une teinte lavande ou neutre spécifique sans sous-entendre réussite ou échec.


Prévoir au minimum :
- Prévue ;
- À placer ;
- À renseigner ;
- Réalisée ;
- Adaptée ;
- Déplacée ;
- Annulée ;
- Spontanée.


70.11 Chips / filtres


Pour filtres légers comme activité, période, état.


Règles :
- sélection visible par fond + bordure / icône ;
- texte court ;
- possibilité d’effacer le filtre ;
- pas de dizaines de chips en ligne sur mobile : utiliser une feuille de filtres si nécessaire.


70.12 Navigation mobile basse


Hauteur cible : environ 64–72 px en tenant compte des zones sûres du téléphone.


Chaque item contient icône + libellé.


Maximum recommandé : 4 éléments permanents. Si « Étude » doit être visible pendant l’expérimentation, tester son intégration sans réduire les cibles ni rendre les libellés illisibles ; un accès temporaire alternatif peut être préférable.


État actif : icône / libellé plus marqués et repère visuel supplémentaire.


70.13 Navigation desktop latérale


Largeur recommandée à tester : 220–260 px ouverte, ou variante compacte autour de 72–80 px lorsque l’espace est réduit.


Contenu :
- logo / nom Myrte ;
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle ;
- éventuellement Étude en mode expérimentation ;
- zone Profil / Paramètres en bas.


La navigation ne doit pas défiler indépendamment sans nécessité.


Sur tablette ou petite fenêtre, elle peut se réduire en rail ou drawer.


70.14 Header / barre supérieure


Mobile : titre contextuel + éventuelle action + accès Profil.


Desktop : titre de page, éventuelles actions secondaires et contexte de navigation.


Éviter de répéter dans le header des informations déjà très visibles dans le contenu.


70.15 Drawer / panneau latéral


Mobile : bottom sheet ou page pleine selon quantité de contenu.


Desktop : panneau latéral droit utile pour fiche séance, détail d’un contact, filtres ou réglages rapides.


Largeur desktop recommandée à tester : 360–440 px selon le contenu.


Le panneau doit :
- avoir un titre ;
- avoir un bouton fermer ;
- piéger correctement le focus lorsqu’il est modal ;
- restaurer le focus au déclencheur à la fermeture.


70.16 Modal de confirmation


Réservée aux décisions qui demandent une confirmation réelle.


Structure :
- titre décrivant l’action ;
- conséquence en une ou deux phrases ;
- bouton secondaire « Annuler » ;
- bouton principal explicite, par exemple « Supprimer la séance » et non « Oui ».


Pour une action destructive, le bouton destructif utilise le rouge mais la modal ne doit pas transformer tout l’écran en alerte rouge.


70.17 Toast / snackbar


Utilisation : feedback bref après une action déjà terminée.


Durée indicative : 4 à 6 secondes lorsqu’aucune interaction n’est nécessaire.


Peut contenir :
- message court ;
- action « Annuler » lorsque possible.


Ne pas utiliser un toast pour une erreur qui exige une correction immédiate dans un formulaire.


Sur desktop, position cohérente en bas ou coin inférieur ; sur mobile, au-dessus de la navigation basse et des zones sûres.


70.18 Alertes inline


Pour une information importante liée au contenu courant : erreur de connexion, formulaire externe indisponible, information de confidentialité, conflit de modification.


Variantes sémantiques : information, attention, erreur, succès ponctuel.


Toujours : icône + titre ou texte explicite ; jamais couleur seule.


70.19 Skeleton / chargement


Reprendre la forme approximative du contenu final sans simuler de vraies données.


Limiter l’animation et respecter reduced-motion.


Ne pas afficher de skeleton pour une action instantanée où un petit spinner dans le bouton suffit.


70.20 Empty state


Structure type :
- icône ou illustration très simple facultative ;
- phrase principale ;
- explication courte ;
- action uniquement si elle est utile.


Pas d’illustration générique 3D ou pseudo-tech « IA ».


70.21 Tooltip


Desktop uniquement lorsque nécessaire pour préciser une icône ou une notion courte.


Ne jamais mettre une information essentielle uniquement dans un tooltip car elle n’est pas naturellement accessible sur écran tactile.


70.22 Menus contextuels


Pour actions secondaires : modifier, déplacer, supprimer, gérer partage, etc.


Sur mobile : menu bottom sheet si plusieurs actions.


Sur desktop : menu popover au clic, utilisable au clavier.


Les actions destructives sont visuellement séparées des actions courantes.


70.23 Breadcrumbs


Pas nécessaires dans la navigation mobile principale.


Sur desktop, peuvent être utilisés uniquement dans des parcours profonds de Paramètres ou de gestion de données si cela améliore réellement l’orientation.


Ne pas ajouter des breadcrumbs partout par réflexe.


70.24 Pagination / chargement progressif


Les listes usuelles de Myrte devraient rester courtes. Pour l’Historique, préférer un chargement progressif par période ou un bouton « Voir plus » plutôt qu’un scroll infini sans fin.


Éviter le scroll infini dans le Cercle afin de ne pas reproduire une logique de réseau social d’engagement.


70.25 Tableaux desktop


Les tableaux ne sont pas le composant principal de Myrte. Ils peuvent être utiles dans certains réglages ou exports, mais l’Historique utilisateur reste mieux servi par des listes de cartes.


Si un tableau est utilisé :
- en-têtes explicites ;
- ordre de lecture clavier correct ;
- adaptation mobile différente plutôt qu’un tableau horizontal impossible à lire.


71. Tokens de design à créer dans Figma


Créer des variables / tokens nommés par rôle plutôt que par couleur brute.


Couleurs principales :
- color.bg.canvas ;
- color.bg.surface ;
- color.bg.surface-subtle ;
- color.bg.brand-subtle ;
- color.text.primary ;
- color.text.secondary ;
- color.text.inverse ;
- color.border.default ;
- color.border.strong ;
- color.action.primary ;
- color.action.primary-hover ;
- color.action.primary-pressed ;
- color.accent.energy ;
- color.feedback.error ;
- color.feedback.warning ;
- color.feedback.success ;
- color.feedback.info ;
- color.focus.ring.


Les valeurs varient entre clair et sombre sans changer le nom du token.


Espacements : space.1 = 4 px, space.2 = 8 px, space.3 = 12 px, space.4 = 16 px, space.6 = 24 px, space.8 = 32 px, space.10 = 40 px, space.12 = 48 px.


Rayons : radius.sm, radius.md, radius.lg, radius.xl, radius.full.


Typographie : text.xs, text.sm, text.md, text.lg, heading.sm, heading.md, heading.lg.


Élévation : elevation.none, elevation.overlay, elevation.modal. Limiter volontairement le nombre de niveaux.


72. Layout mobile


Largeur : fluide.


Marge latérale standard : 16 px sur petits écrans, pouvant passer à 20 px sur mobile large.


Espacement vertical entre grandes sections : 24–32 px.


Les formulaires occupent la largeur utile. Les actions principales importantes peuvent être pleine largeur lorsqu’il n’y a qu’une action dominante.


Prévoir les safe areas iOS / Android pour barre basse, feuilles et toasts.


73. Layout desktop


Structure type :
- navigation gauche 220–260 px ;
- zone centrale flexible ;
- contenu principal avec largeur maximale adaptée à la tâche ;
- panneau droit 360–440 px uniquement quand nécessaire.


Largeurs indicatives :
- texte / formulaire simple : 560–720 px ;
- écran semaine / historique : 900–1200 px ;
- application globale : peut dépasser 1200 px, mais le contenu ne doit pas s’étirer sans limite.


Les grands écrans ajoutent de la respiration et de la simultanéité, pas des lignes de 180 caractères.


74. Breakpoints de travail Figma


À utiliser comme repères de conception, sans en faire une dépendance technique stricte :
- 360 px : petit mobile ;
- 390 / 393 px : mobile courant ;
- 768 px : tablette / fenêtre étroite ;
- 1024 px : desktop compact ;
- 1440 px : desktop de référence.


Pour les premiers prototypes, prioriser 390 px et 1440 px, puis vérifier les extrêmes 360 et 768 avant validation.


75. Focus, clavier et ordre de navigation


Chaque écran web doit être conçu pour fonctionner sans souris.


Règles :
- ordre de tabulation logique suivant l’ordre visuel ;
- aucune zone cliquable non atteignable au clavier ;
- Escape ferme les overlays lorsque cela est attendu ;
- Enter / Space activent les contrôles selon les conventions natives ;
- focus restauré après fermeture d’une modal / drawer ;
- skip link « Aller au contenu » sur desktop web si la navigation devient persistante ;
- éviter les tabindex positifs.


76. Confirmation et prévention des erreurs par type d’action


Niveau 1 — action légère et réversible
Exemples : changer un filtre, marquer une tendance pertinente, réorganiser un réglage simple.
Réponse : effet immédiat, pas de modal.


Niveau 2 — modification importante mais récupérable
Exemples : déplacer une séance, modifier le partage d’une séance, retirer une séance future.
Réponse : confirmation visuelle ou toast « Annuler » si possible.


Niveau 3 — action sensible / potentiellement irréversible
Exemples : supprimer un compte, supprimer définitivement des données, bloquer une personne, déconnecter toutes les sessions.
Réponse : modal explicite, conséquence claire, éventuellement réauthentification.


77. États de confidentialité visibles dans les composants


Pour éviter que la confidentialité ne soit cachée uniquement dans les paramètres, certains composants doivent pouvoir afficher un indice discret lorsque cela est utile :
- cadenas : contenu privé ;
- groupe / proches : visibilité limitée ;
- icône d’exception : réglage différent du défaut.


Ces indices restent secondaires et disposent d’un libellé ou tooltip accessible. Ils ne doivent pas encombrer toutes les cartes lorsqu’aucune exception n’existe.


78. Comportement clair / sombre des composants


Chaque composant doit être contrôlé dans les deux thèmes pour :
- contraste du texte ;
- contraste des bordures ;
- visibilité du focus ;
- états hover / pressed ;
- badges ;
- feedback d’erreur ;
- surfaces imbriquées ;
- skeletons ;
- overlays.


Aucune valeur de couleur ne doit être codée directement dans un composant Figma lorsqu’un token sémantique existe.


79. Règles anti-« slop IA » pour Myrte


À éviter explicitement :
- dégradé bleu-violet omniprésent ;
- glow / néon autour des boutons ;
- grosses cartes translucides type glassmorphism sans justification ;
- arrière-plans avec blobs abstraits ;
- icônes multicolores incohérentes ;
- illustrations 3D génériques de personnages ;
- textes marketing creux du type « Transformez votre potentiel » ;
- statistiques inventées ou données décoratives dans les maquettes ;
- trop de badges, chips et cartes pour donner une impression de richesse ;
- espaces énormes qui rendent une tâche simple inutilement longue ;
- animation sur chaque interaction ;
- coins arrondis extrêmes partout ;
- palette saturée utilisée sur toutes les surfaces.


À privilégier :
- vraie hiérarchie ;
- contenu réaliste ;
- composants sobres ;
- cohérence fonctionnelle ;
- détails utiles ;
- états réels ;
- couleur utilisée avec intention ;
- identité créée par la typographie, les proportions, les espacements et quelques signes distinctifs plutôt que par des effets décoratifs.


80. Première checklist de validation d’un composant Figma


Avant de considérer un composant comme prêt :
- fonctionne en clair et sombre ;
- possède tous les états nécessaires ;
- focus visible ;
- taille tactile suffisante ;
- texte supporte au moins une augmentation raisonnable de taille ;
- contraste vérifié ;
- variantes nommées clairement ;
- pas de duplication inutile ;
- comportement mobile et desktop défini ;
- libellé accessible prévu pour les icônes ;
- feedback défini si le composant déclenche une action ;
- pas de dépendance à la couleur seule.


81. Accueil mobile — layout Figma détaillé


Frame de référence : 390 px de large. Prévoir également une vérification à 360 px sans perte de lisibilité ni chevauchement.


Objectif de l’écran : permettre à l’utilisateur de comprendre sa semaine et d’agir en quelques secondes, sans transformer l’Accueil en tableau de bord analytique.


81.1 Structure générale


Ordre vertical recommandé :
1. barre supérieure ;
2. bloc « Cette semaine » ;
3. bloc « Prochaine séance » ou « À placer » ;
4. bloc « À faire » uniquement s’il existe une action ;
5. aperçu « À venir cette semaine » ;
6. éventuel constat utile ;
7. éventuel aperçu Cercle ;
8. espace de respiration avant navigation basse.


Marge horizontale : 16 px.
Espacement entre sections : 24 px.
Espacement entre cartes d’une même section : 12 px.
Navigation basse persistante : environ 64–72 px + safe area.


81.2 Barre supérieure mobile


Hauteur visuelle cible : 56–64 px hors safe area.


Contenu :
- à gauche : « Myrte » ou une salutation courte selon la décision finale ;
- à droite : bouton Profil / initiales dans une cible de 44 × 44 px.


Éviter de mettre plusieurs icônes dans le header. Les notifications n’ont pas besoin d’un centre global dédié dans le MVP si elles apparaissent directement dans les sections concernées.


81.3 Bloc « Cette semaine »


Carte pleine largeur.


Contenu exact :
- titre « Cette semaine » ;
- résumé principal, par exemple « 2 réalisées · 1 prévue · 1 à placer » ;
- ligne secondaire : « Vos repères : minimum 2 · rythme normal 3 » ;
- chevron ou affordance discrète indiquant que la carte ouvre « Ma semaine ».


Ne pas afficher de jauge circulaire, anneau, barre de progression rouge/verte ou pourcentage.


Le nombre de séances réalisées doit rester une information descriptive, pas une note.


Hauteur cible : environ 104–120 px selon contenu.


81.4 Bloc « Prochaine séance »


Affiché si une séance future suffisamment précise existe.


Structure :
- petit sur-titre « Prochaine séance » ;
- activité ;
- jour + heure si disponibles ;
- durée / distance facultatives ;
- badge d’état « Prévue » ;
- action secondaire éventuelle « Modifier » dans un menu contextuel, pas comme gros bouton concurrent.


La carte entière ouvre la fiche séance.


Si aucune séance datée mais une séance est « À placer », ce bloc devient :
- titre « À placer cette semaine » ;
- activité ;
- éventuels détails ;
- bouton secondaire « Choisir un moment ».


81.5 Bloc « À faire »


Section conditionnelle.


Titre : « À faire ».


Chaque action est une ligne ou petite carte compacte avec :
- icône ;
- texte principal ;
- contexte court ;
- chevron ou bouton d’action.


Ordre de priorité recommandé :
1. séance passée à renseigner ;
2. bilan hebdomadaire disponible ;
3. invitation / proposition nécessitant une réponse ;
4. nouveau constat pertinent ;
5. action Étude temporaire.


Limiter l’affichage initial à 2 ou 3 actions. Si davantage existent, proposer « Voir tout » plutôt que rallonger excessivement l’Accueil.


81.6 « À venir cette semaine »


Afficher 2 à 3 séances maximum.


Chaque ligne reprend la carte séance compacte mais sans détail complet.


En bas : lien « Voir ma semaine ».


Ne pas afficher cette section si le bloc « Prochaine séance » représente déjà l’unique séance future et qu’il n’y a rien d’autre à montrer.


81.7 Constat utile


Une seule carte maximum.


Structure :
- label discret « Observation » ;
- phrase courte ;
- ligne « Voir pourquoi » ou « Ouvrir dans Tendances ».


Exemple : « Vos séances prévues le soir ont été déplacées plusieurs fois récemment. »


La carte ne doit pas utiliser de ton alarmiste ni une couleur d’erreur.


81.8 Aperçu Cercle


Section secondaire, uniquement si contenu réellement utile.


Exemples :
- encouragement reçu ;
- demande d’encouragement ;
- proposition de séance ;
- activité récente d’un proche autorisée.


Afficher 1 à 2 éléments maximum puis « Voir le Cercle ».


81.9 Bouton « Ajouter une séance »


Option recommandée mobile : bouton flottant compact ou bouton sticky juste au-dessus de la navigation basse.


Il doit rester accessible sans masquer la dernière carte.


Préférence Figma à tester : bouton pill modéré avec icône + et texte « Ajouter une séance », fond violet, hauteur 48 px.


Éviter un gros FAB circulaire sans libellé si l’action peut être ambiguë.


81.10 Above the fold mobile


Sur un écran de hauteur courante, l’utilisateur doit idéalement voir sans scroll :
- header ;
- bloc « Cette semaine » ;
- bloc « Prochaine séance » / « À placer » ;
- début éventuel de « À faire ».


Ne pas chercher à tout faire rentrer artificiellement : priorité à la lisibilité et aux cibles tactiles.


82. Accueil desktop — layout Figma détaillé


Frame de référence : 1440 × 1024 px.


Structure globale :
- navigation latérale gauche : 240 px environ ;
- contenu principal centré ;
- largeur utile de contenu : environ 1040–1120 px ;
- possibilité d’une colonne secondaire, sans imposer un panneau droit permanent.


82.1 Navigation latérale


Contenu :
- logo / nom Myrte en haut ;
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle ;
- éventuel Étude en mode expérimentation ;
- Profil / Paramètres en bas.


État actif : fond léger + barre ou indicateur + texte renforcé.


82.2 En-tête contenu


Titre : « Accueil ».
Sous-titre contextuel facultatif : date ou semaine courante, sans phrase marketing.


À droite : bouton « Ajouter une séance » en Primary.


Le bouton d’ajout est ici intégré à l’en-tête plutôt que flottant.


82.3 Grille de contenu


Sur 1440 px, utiliser une grille de 12 colonnes ou équivalent.


Disposition recommandée :
- colonne principale 7–8 colonnes ;
- colonne secondaire 4–5 colonnes.


Colonne principale :
- Cette semaine ;
- Prochaine séance ;
- À venir cette semaine.


Colonne secondaire :
- À faire ;
- tendance éventuelle ;
- aperçu Cercle.


Si la colonne secondaire est vide, la colonne principale peut s’élargir légèrement, mais ne doit pas devenir une ligne de texte excessivement longue.


82.4 Bloc « Cette semaine » desktop


Plus horizontal que sur mobile.


Structure possible :
- titre à gauche ;
- résumé descriptif au centre ;
- repères personnels à droite ou sous forme de ligne secondaire.


Toujours sans graphique de performance.


82.5 Bloc « Prochaine séance » desktop


Carte plus large pouvant afficher sur une seule ligne :
activité · jour/heure · durée/distance · état.


À droite : actions secondaires compactes.


Un clic sur la carte peut ouvrir la fiche séance dans un panneau contextuel droit de 400 px plutôt que changer complètement de page.


82.6 « À faire » desktop


Carte verticale dédiée dans la colonne secondaire.


Chaque tâche :
- icône ;
- libellé ;
- contexte ;
- action courte.


Limiter à quelques actions prioritaires. « Voir tout » si nécessaire.


82.7 Desktop compact


À 1024 px :
- navigation latérale peut devenir rail compact ;
- la grille 2 colonnes peut passer en colonne unique si le contenu devient trop étroit ;
- le panneau droit de détail devient overlay ou page dédiée.


Ne pas maintenir deux colonnes au prix de cartes illisibles.


83. États Figma obligatoires pour l’Accueil


Pour mobile et desktop, prévoir au minimum les frames / variantes suivantes :


A. Accueil standard
- plusieurs séances ;
- aucune action urgente.


B. Première utilisation
- aucune séance ;
- CTA « Ajouter une séance » ;
- aucun faux contenu.


C. Séance passée à renseigner
- carte prioritaire dans « À faire ».


D. Bilan disponible
- action visible mais non intrusive.


E. Séance « À placer »
- mise en avant de « Choisir un moment ».


F. Tendance disponible
- une seule carte d’observation.


G. Cercle actif
- aperçu social secondaire.


H. Chargement
- skeleton de « Cette semaine » et des cartes principales.


I. Erreur réseau
- bandeau inline ;
- données déjà chargées conservées si disponibles ;
- action « Réessayer ».


J. Hors ligne
- état visible mais calme ;
- aucune fausse confirmation serveur.


K. Mode sombre
- au minimum Accueil standard + un état avec erreur / tendance afin de vérifier les contrastes.


84. Spécification d’écran — format à réutiliser dans Figma


Chaque frame principale doit être accompagnée d’une note de spécification concise :


Nom : Accueil — Mobile — Standard
Objectif : comprendre la semaine et accéder à l’action utile suivante.
Action principale : Ajouter une séance.
Informations prioritaires : résumé semaine, prochaine séance, actions à faire.
Actions secondaires : ouvrir Ma semaine, ouvrir une séance, voir les tendances, voir le Cercle.
Contenu conditionnel : À faire, tendance, Cercle.
État vide : aucune séance → « Rien de prévu pour le moment » + Ajouter une séance.
Chargement : skeleton.
Erreur : message inline + Réessayer.
Confidentialité : aucune donnée sociale personnelle non autorisée ne doit apparaître dans l’aperçu Cercle.
Accessibilité : ordre DOM identique à l’ordre visuel, focus visible, cartes ouvrables au clavier, pas de couleur seule pour les états.
Desktop : mêmes priorités, grille 2 colonnes si largeur suffisante.


Ce format doit être réutilisé pour les prochains écrans afin que Figma serve aussi de référence fonctionnelle et pas uniquement visuelle.


85. Ma semaine mobile — layout Figma détaillé


Frame de référence : 390 px de large. Vérification obligatoire à 360 px.


Objectif de l’écran : organiser une semaine souple, voir rapidement ce qui est prévu, ce qui reste à placer et ce qui s’est réellement passé, sans donner l’impression d’un agenda rigide à respecter.


85.1 Structure générale


Ordre vertical recommandé :
1. barre supérieure ;
2. navigation de semaine ;
3. repères personnels discrets ;
4. zone « À placer cette semaine » si elle contient au moins une séance ;
5. liste verticale des jours ;
6. résumé léger de semaine si utile ;
7. espace de respiration avant navigation basse.


Marge horizontale : 16 px.
Espacement entre grandes sections : 20–24 px.
Espacement entre journées : 16 px.
Espacement entre cartes d’une même journée : 8–12 px.


85.2 Barre supérieure


Contenu :
- titre « Ma semaine » ;
- accès Profil / Paramètres via le bouton initiales déjà cohérent avec l’Accueil.


Éviter d’ajouter un bouton filtre global par défaut : Ma semaine n’est pas un écran analytique.


85.3 Navigation entre semaines


Sous le titre, placer un contrôle clair :
- bouton semaine précédente ;
- période affichée, par exemple « 28 sept. – 4 oct. » ;
- bouton semaine suivante.


Lorsque l’utilisateur consulte une autre semaine, ajouter une action discrète « Cette semaine ».


Les boutons précédent / suivant ont une cible de 44 × 44 px minimum.


Le changement de semaine ne doit pas provoquer un rechargement visuel brutal. Conserver la position et animer très légèrement la transition si cela aide à comprendre le changement, avec prise en compte de reduced-motion.


85.4 Repères personnels


Afficher sous la navigation une ligne discrète :
« Minimum réaliste : 2 · Rythme normal : 3 ».


Cette information ne doit pas ressembler à une barre d’objectif.


Un appui peut ouvrir l’écran « Mon objectif et mon rythme » ou une aide courte expliquant les deux repères.


85.5 Zone « À placer cette semaine »


Visible uniquement lorsqu’au moins une séance est dans cet état.


Présentation recommandée : surface légèrement distincte du fond global, sans grosse carte colorée.


Contenu :
- titre « À placer cette semaine » ;
- courte aide facultative : « Vous pourrez choisir un jour plus tard. » ;
- liste des séances à placer.


Chaque carte affiche :
- activité ;
- durée / distance seulement si renseignées ;
- note courte uniquement si utile ;
- badge « À placer ».


Actions :
- toucher la carte → fiche séance ;
- action secondaire « Choisir un moment » ;
- menu contextuel pour modifier ou supprimer.


Ne pas afficher de date fictive.


85.6 Section d’un jour


Structure :
- ligne d’en-tête avec jour + date, par exemple « Mardi 29 septembre » ;
- indication « Aujourd’hui » lorsque pertinent ;
- bouton discret « + » ou « Ajouter » avec nom accessible complet « Ajouter une séance mardi 29 septembre » ;
- contenu de la journée.


Le jour courant peut utiliser une bordure, une surface très légère ou un petit repère violet. Éviter une grosse carte colorée qui donnerait l’impression que les autres jours sont moins importants.


85.7 Jour vide


Afficher une seule ligne calme : « Rien de prévu ».


Ne pas créer une grande carte vide.


L’action d’ajout du jour reste accessible depuis l’en-tête de la journée.


Pour une journée passée sans séance, ne pas afficher de message négatif ou de croix rouge.


85.8 Jour avec séances


Chaque séance utilise la carte séance commune.


Ordre des informations :
- activité ;
- heure si connue ;
- durée / distance si renseignées ;
- badge d’état ;
- « Avec X » si pertinent ;
- exception de partage seulement si elle existe.


La carte complète est ouvrable.


Lorsque plusieurs séances existent le même jour, les cartes s’empilent verticalement. Ne pas réduire leur taille au point de perdre les labels.


85.9 Séance passée à renseigner


La carte doit être identifiable par le libellé « À renseigner » et une action claire : « Renseigner ».


Ne pas utiliser de rouge ou d’alerte forte. C’est une action en attente, pas une erreur.


85.10 Séance réalisée / adaptée / annulée


Les états sont visibles via badge + texte.


Réalisée : aspect calme, éventuellement légèrement désaccentué par rapport aux séances futures.


Adaptée : badge « Adaptée » sans couleur négative.


Annulée : carte toujours lisible, mais l’activité peut apparaître avec une hiérarchie réduite. Éviter barré rouge agressif.


Spontanée : badge spécifique « Spontanée » et aucun faux horaire prévu.


85.11 Déplacement d’une séance sur mobile


Interaction principale :
- ouvrir la séance ou son menu ;
- choisir « Déplacer » ;
- bottom sheet avec options : autre jour de la semaine, autre semaine, remettre à « À placer » ;
- choix d’heure facultatif ensuite.


Le drag and drop peut être prototypé comme interaction de confort uniquement. Une alternative accessible par clic / clavier est obligatoire.


Avant confirmation, afficher le nouveau moment choisi dans la feuille.


Après déplacement, montrer un feedback court : « Séance déplacée à jeudi » + action « Annuler » lorsque techniquement possible.


85.12 Ajout depuis un jour


Le bouton « Ajouter » ouvre le formulaire avec le jour prérempli.


Le champ « Quand ? » reste modifiable : l’utilisateur peut finalement choisir une heure, un autre jour ou « À placer cette semaine ».


85.13 Ajout d’une séance spontanée


Prévoir une action secondaire accessible depuis le bouton d’ajout ou le menu de la journée passée : « Ajouter une activité déjà réalisée ».


Ne pas mélanger cette action avec « Planifier une séance » sans expliciter la différence.


85.14 Fin de semaine


Pour une semaine terminée, conserver les séances non renseignées avec l’état « À renseigner ».


Les séances restées « À placer » ne deviennent pas automatiquement « Annulées ».


Si le bilan est disponible, l’accès peut apparaître sous la liste ou dans Accueil > À faire, mais il ne doit pas recouvrir le planning.


85.15 Bouton principal mobile


Prévoir un bouton sticky ou flottant libellé « Ajouter une séance » au-dessus de la navigation basse.


Dans Ma semaine, ce bouton doit rester accessible même lorsque l’utilisateur est en bas de la liste.


Éviter de dupliquer ce bouton dans chaque section. Les actions « + » par jour servent uniquement au préremplissage contextuel.


85.16 Above the fold mobile


Sur une hauteur courante, viser :
- titre ;
- navigation de semaine ;
- repères ;
- zone À placer si présente, ou les premiers jours de la semaine.


Si « À placer » contient beaucoup de séances, afficher les premières puis permettre d’ouvrir la liste complète afin de ne pas repousser tout le calendrier sous la ligne de flottaison.


86. Ma semaine desktop — layout Figma détaillé


Frame de référence : 1440 × 1024 px.


Objectif desktop : utiliser l’espace supplémentaire pour rendre la semaine plus lisible et permettre l’édition sans rupture de contexte, sans transformer l’écran en agenda horaire complexe.


86.1 Structure globale


- navigation principale gauche : environ 240 px ;
- contenu central : environ 760–860 px ;
- colonne secondaire fixe ou semi-fixe : environ 280–320 px lorsque l’espace le permet ;
- panneau de détail séance : drawer droit 380–440 px lorsqu’une séance est sélectionnée.


La colonne secondaire n’est pas un troisième niveau obligatoire. À 1024 px, elle repasse au-dessus du contenu ou disparaît au profit d’un bloc intégré.


86.2 En-tête desktop


Contenu :
- titre « Ma semaine » ;
- navigation précédente / période / suivante ;
- bouton « Cette semaine » si nécessaire ;
- bouton Primary « Ajouter une séance » à droite.


Les repères minimum / rythme normal apparaissent sous le titre ou dans la colonne secondaire, pas comme compteur central.


86.3 Choix de layout desktop


Vue principale retenue : liste structurée des jours, pas grille horaire type agenda.


Raison : Myrte autorise des séances sans heure et même sans jour précis ; une grille horaire imposerait artificiellement une précision que le produit ne demande pas.


Sur écran large, les journées peuvent utiliser des lignes plus horizontales :
- colonne date étroite à gauche ;
- zone séances flexible à droite.


Cela permet de voir davantage de jours sans perdre la logique verticale.


86.4 Colonne « À placer » desktop


Lorsque des séances sont à placer, utiliser une petite colonne secondaire ou carte sticky :
- titre ;
- cartes compactes ;
- action « Choisir un moment » ;
- possibilité de déplacer vers un jour par menu ou drag and drop en amélioration progressive.


Cette zone ne doit pas être conçue comme une backlog complexe de gestion de projet.


Si aucune séance n’est à placer, la colonne peut afficher les repères et un résumé léger de semaine, ou disparaître.


86.5 Journée desktop


Chaque journée est une ligne / section avec :
- date ;
- éventuellement « Aujourd’hui » ;
- bouton d’ajout discret ;
- séances sous forme de cartes horizontales compactes.


Les séances peuvent afficher davantage d’informations qu’en mobile, mais uniquement celles déjà prévues par le modèle : heure, durée, distance, état, personne associée.


Ne pas ajouter de métriques supplémentaires juste parce qu’il y a de la place.


86.6 Sélection d’une séance


Au clic, ouvrir la fiche séance dans un panneau droit sans perdre la vue de semaine.


La séance sélectionnée reçoit un état visuel discret dans la liste.


Le panneau peut être redimensionné uniquement si cela est techniquement simple ; sinon largeur fixe cohérente.


Au clavier, Enter ouvre le panneau, Escape le ferme et le focus revient à la carte d’origine.


86.7 Déplacement desktop


Méthode principale toujours disponible : menu « Déplacer » + sélection du jour / semaine.


Drag and drop possible entre la zone « À placer » et les jours, ou entre jours, mais uniquement comme raccourci.


Lors d’un drag :
- zone de dépôt visible ;
- aucune action déclenchée avant relâchement ;
- feedback après déplacement ;
- possibilité d’annuler si faisable.


86.8 Semaine passée et semaine future


Semaine passée : priorité visuelle aux états réels. Les actions de planification deviennent secondaires.


Semaine actuelle : équilibre entre futur et réel.


Semaine future : seules les données de planification sont présentes. Aucun badge de résultat factice.


87. Composants spécifiques « Ma semaine » à créer dans Figma


- WeekHeader ;
- WeekNavigation ;
- RhythmReference ;
- UnscheduledSection / À placer ;
- DaySection ;
- DayEmptyState ;
- SessionCard ;
- SessionCardCompactDesktop ;
- AddSessionDayAction ;
- MoveSessionSheet ;
- WeekSummaryLight ;
- SelectedSessionState ;
- WeekLoadingSkeleton.


Chaque composant doit avoir les variantes clair / sombre, mobile / desktop lorsque nécessaire, et les états focus / hover applicables.


88. États Figma obligatoires pour « Ma semaine »


A. Semaine courante standard
- plusieurs séances ;
- plusieurs jours vides.


B. Avec séances « À placer »
- au moins deux activités ;
- une avec détails facultatifs, une sans.


C. Séance passée à renseigner
- CTA clairement visible.


D. Plusieurs états dans une même semaine
- prévue ;
- réalisée ;
- adaptée ;
- annulée ;
- spontanée.


E. Semaine vide
- aucun gros écran vide ;
- ajout évident.


F. Semaine passée
- vue principalement consultative.


G. Semaine future
- uniquement planning.


H. Déplacement d’une séance
- bottom sheet mobile ;
- menu / panneau desktop.


I. Séance sélectionnée desktop
- panneau droit ouvert.


J. Chargement
K. Erreur réseau
L. Hors ligne
M. Mode sombre
N. Petit mobile 360 px
O. Desktop compact 1024 px


89. Spécification d’écran — Ma semaine


Nom : Ma semaine — Mobile — Semaine actuelle
Objectif : organiser et comprendre la semaine sans rigidifier le planning.
Action principale : Ajouter une séance.
Informations prioritaires : séances à placer, journées, états des séances, repères personnels.
Actions secondaires : ouvrir séance, déplacer, ajouter depuis un jour, enregistrer une activité spontanée.
Contenu conditionnel : À placer, bilan disponible, séances à renseigner.
État vide : jours compacts « Rien de prévu » + possibilité d’ajout.
Chargement : skeleton des premières journées.
Erreur : conserver les données déjà chargées + message inline + Réessayer.
Confidentialité : seules les informations personnelles de l’utilisateur sont visibles dans ce planning ; les personnes associées sont affichées selon les règles de consentement définies.
Accessibilité : pas de drag obligatoire, états non basés sur la couleur, ordre de focus jour par jour, labels complets pour boutons « + ».
Desktop : liste structurée, zone À placer secondaire, fiche séance en panneau droit.


90. Principe visuel spécifique à « Ma semaine »


La semaine doit ressembler à un espace d’organisation souple et non à un emploi du temps scolaire ou professionnel.


À éviter :
- grille horaire de 6 h à 23 h ;
- cases vides nombreuses ;
- lignes verticales et horizontales omniprésentes ;
- couleurs saturées différentes pour chaque sport ;
- jauge de conformité au planning ;
- indicateur rouge lorsque quelque chose a été déplacé ou annulé.


À privilégier :
- rythme vertical calme ;
- journées faciles à scanner ;
- séances comme objets autonomes ;
- états explicites ;
- espace « À placer » pleinement légitime ;
- modifications simples et réversibles ;
- hiérarchie qui distingue clairement ce qui est encore à venir de ce qui s’est déjà passé.


91. Création de séance — layout Figma mobile


Frame de référence : 390 px de large.


Objectif : permettre de planifier une séance en quelques secondes, sans donner l’impression de remplir un formulaire sportif complexe.


91.1 Format général


Sur mobile, utiliser une page plein écran ou une bottom sheet haute occupant presque tout l’écran. Éviter une petite modal centrée.


Structure :
1. en-tête ;
2. activité ;
3. quand ? ;
4. détails facultatifs ;
5. avec quelqu’un ;
6. partage de cette séance ;
7. bouton de validation sticky en bas.


Le formulaire doit tenir naturellement dans un seul parcours, sans assistant en 6 écrans.


91.2 En-tête


Contenu :
- titre « Ajouter une séance » ;
- bouton fermer / retour ;
- aucun bouton « Enregistrer » supplémentaire dans le header si le bouton principal est déjà sticky en bas.


Si des données ont été saisies et que l’utilisateur ferme, afficher une confirmation uniquement si une perte réelle est possible.


91.3 Champ Activité


Premier champ et seul champ obligatoire avec « Quand ? ».


Présentation :
- label « Activité » ;
- valeur sélectionnée ;
- accès à un sélecteur.


Dans le sélecteur :
- activités fréquentes en premier ;
- activités récemment utilisées ;
- champ de recherche ;
- action « Ajouter une activité personnalisée ».


Ne pas afficher 40 sports sur un seul écran.


91.4 Bloc « Quand ? »


Utiliser trois choix très visibles et équivalents :
- Jour + heure ;
- Jour uniquement ;
- À placer dans la semaine.


Le choix actif peut être présenté comme segmented control si les libellés restent lisibles ; sinon trois radios sous forme de lignes sélectionnables.


Jour + heure : affiche sélecteur de date puis heure.
Jour uniquement : affiche seulement la date.
À placer : aucun champ date / heure ne doit être visible.


Le changement de mode conserve autant que possible les données déjà saisies sans créer de valeur cachée.


91.5 Détails facultatifs


Section repliée par défaut : « Ajouter des détails ».


Contenu selon activité :
- durée prévue ;
- distance prévue si pertinente ;
- note / intention.


Une fois ouverte, la section reste visuellement légère.


Les unités sont explicites et cohérentes avec les préférences définies dans l’application.


91.6 Avec quelqu’un


Ligne secondaire : « Avec quelqu’un ? ».


Valeur par défaut : « Non renseigné ».


Au clic :
- choisir un contact Myrte ;
- indiquer simplement « Avec quelqu’un » ;
- éventuellement saisir un libellé privé.


Le fait de sélectionner un contact ne crée pas automatiquement une séance chez lui.


91.7 Partage


Ligne compacte :
« Partage : selon vos réglages habituels ».


Action : « Modifier ».


Si une exception est créée, afficher ensuite :
« Partage personnalisé » + icône d’exception.


Ne pas exposer toutes les permissions directement dans le formulaire principal.


91.8 Validation sticky


Bouton plein width : « Ajouter la séance ».


Hauteur 48 px minimum, situé au-dessus de la safe area.


États :
- default ;
- loading « Ajout… » ;
- disabled uniquement si activité ou mode de planification manquent ;
- erreur serveur : conserver formulaire + message inline.


91.9 Préremplissage contextuel


Depuis un jour précis de Ma semaine :
- ce jour est prérempli ;
- mode par défaut « Jour uniquement » ou « Jour + heure » selon le contexte ;
- l’utilisateur peut toujours changer vers « À placer ».


Depuis « À placer » :
- mode « À placer dans la semaine » sélectionné.


Depuis onboarding :
- aucun détail avancé imposé.


91.10 États Figma création mobile


Prévoir :
- état initial ;
- activité sélectionnée ;
- jour + heure ;
- jour uniquement ;
- à placer ;
- détails facultatifs ouverts ;
- avec quelqu’un ;
- partage personnalisé ;
- erreur champ obligatoire ;
- erreur réseau ;
- loading ;
- confirmation fermeture avec saisie ;
- dark mode.


92. Création de séance — layout desktop


Frame de référence : 1440 × 1024 px.


Sur desktop, privilégier un panneau droit large ou une modal structurée de 480–560 px plutôt qu’une page complète lorsque la création est lancée depuis Ma semaine.


Le panneau permet de garder le contexte du planning visible.


92.1 Organisation


- header du panneau : titre + fermer ;
- formulaire vertical ;
- footer sticky avec actions ;
- largeur du contenu interne contrôlée pour éviter les champs trop larges.


Les trois modes de planification peuvent apparaître côte à côte si la largeur le permet.


92.2 Desktop depuis Accueil


Si la création est ouverte depuis l’Accueil, deux options acceptables :
- drawer droit ;
- modal centrée suffisamment large.


Le comportement doit rester identique fonctionnellement.


92.3 Clavier


- focus initial sur Activité ;
- navigation Tab logique ;
- Escape ferme avec confirmation si saisie non enregistrée ;
- Enter ne soumet pas accidentellement un formulaire lorsqu’un sélecteur est ouvert ;
- focus restauré au bouton d’origine à la fermeture.


93. Fiche séance — layout Figma mobile


Frame de référence : 390 px.


Objectif : comprendre immédiatement l’état d’une séance et agir selon son contexte sans parcourir plusieurs écrans.


93.1 Structure mobile


Ordre :
1. header ;
2. état + action principale ;
3. bloc Prévu ;
4. bloc Réel / résultat si disponible ;
5. contexte / raisons ;
6. ressenti ;
7. avec quelqu’un ;
8. partage ;
9. historique léger si nécessaire ;
10. actions secondaires.


Les blocs inexistants sont entièrement omis.


93.2 Header


Contenu :
- bouton retour ;
- activité ;
- menu secondaire « … ».


Sous le titre : badge d’état + date / moment.


Si la séance est associée à quelqu’un, afficher une mention discrète sous les métadonnées.


93.3 Zone d’action principale


Une seule action dominante selon l’état.


Exemples :
- « Choisir un moment » ;
- « Comment cette séance s’est-elle passée ? » ;
- « Modifier la séance » pour une future si nécessaire.


Pour une séance terminée, aucune grande CTA n’est imposée. Les actions deviennent secondaires.


93.4 Bloc Prévu


Surface simple, pas nécessairement carte avec ombre.


Afficher uniquement les champs présents :
- date ;
- heure ;
- durée ;
- distance ;
- note.


Libellés courts et alignés.


93.5 Bloc Résultat


Titre recommandé : « Ce qui s’est passé ».


Réalisée : données finales.
Adaptée : prévu / réel comparables côte à côte ou ligne par ligne lorsque pertinent.
Annulée : état + contexte, sans champs de réalisation vides.
Spontanée : ce bloc devient le contenu principal et le bloc Prévu disparaît.


Le comparatif prévu / réel ne doit pas utiliser flèche rouge ou code négatif.


93.6 Bloc Contexte


Visible uniquement si une raison existe.


Structure :
- raison principale mise en avant ;
- raisons secondaires en dessous ;
- texte libre ensuite.


Ne pas utiliser de gros badges multiples si une simple liste est plus lisible.


93.7 Ressenti


Afficher la valeur Feeling Scale avec son libellé verbal.


Exemple :
« Ressenti après la séance : +2 — Bien ».


Éviter un cadran ou score circulaire qui donnerait un poids excessif à la valeur.


93.8 Partage


Résumé sur une ligne :
« Partage : Amis proches » ou « Privée » ou « Partage personnalisé ».


Action secondaire « Gérer ».


93.9 Historique léger


Section repliée par défaut si plusieurs changements existent.


Exemple :
- prévue mardi 18 h ;
- déplacée jeudi 19 h ;
- réalisée jeudi.


Pas de timeline visuelle complexe si trois lignes suffisent.


93.10 Actions secondaires


Dans menu « … » :
- modifier ;
- déplacer ;
- corriger ;
- gérer le partage ;
- supprimer si possible.


Les actions disponibles dépendent de l’état.


Les actions destructives sont séparées visuellement en bas du menu.


94. Fiche séance — layout desktop


Sur desktop, la fiche s’ouvre de préférence dans un drawer droit de 400–440 px depuis Ma semaine ou Historique.


Objectif : garder le contexte de liste visible.


94.1 Panneau


Header sticky :
- activité ;
- état ;
- fermer ;
- menu secondaire.


Contenu scrollable.


Footer sticky uniquement si une action principale est nécessaire, par exemple « Renseigner la séance ».


Pour une fiche consultative, éviter un footer vide ou une grosse barre permanente.


94.2 Comparaison prévu / réel desktop


Lorsque suffisamment d’espace existe, afficher deux colonnes compactes :
- Prévu ;
- Réel.


Mais uniquement pour les champs réellement renseignés.


À 1024 px ou drawer étroit, revenir à une disposition verticale.


94.3 Navigation entre séances


Ne pas ajouter de flèches précédent / suivant dans le MVP sauf besoin démontré. L’utilisateur revient à la liste et choisit une autre séance.


95. États Figma obligatoires — fiche séance


Prévoir au minimum :
- future ;
- à placer ;
- passée à renseigner ;
- réalisée comme prévu ;
- adaptée ;
- déplacée en attente ;
- déplacée puis réalisée ;
- déplacée puis adaptée ;
- annulée ;
- spontanée ;
- avec contact ;
- partage personnalisé ;
- correction ;
- loading ;
- erreur ;
- dark mode ;
- drawer desktop.


96. Parcours post-séance — layout Figma mobile


Cette saisie doit être visuellement plus courte que la fiche séance complète.


96.1 Écran initial


Titre : « Comment cette séance s’est-elle passée ? »


Afficher en rappel compact :
- activité ;
- date / heure prévue ;
- éventuelle durée / distance prévues.


Puis quatre choix sous forme de grandes lignes sélectionnables :
- Réalisée comme prévu ;
- Réalisée avec adaptation ;
- Déplacée ;
- Annulée.


Éviter quatre gros boutons colorés différents.


96.2 Réalisée comme prévu


Après sélection :
- éventuels champs réels facultatifs ;
- Feeling Scale ;
- bouton « Enregistrer ».


Le chemin doit pouvoir se faire sans scroll excessif.


96.3 Adaptée


Afficher progressivement :
- ce qui a changé ;
- valeurs réelles éventuelles ;
- raison principale ;
- raisons secondaires facultatives ;
- précision libre ;
- Feeling Scale ;
- valider.


Utiliser accordéons ou apparition conditionnelle plutôt qu’un formulaire complet visible dès le départ.


96.4 Déplacée


Afficher :
- raison ;
- nouveau moment / À placer / semaine suivante ;
- valider.


Aucun ressenti.


96.5 Annulée


Afficher :
- raison ;
- précision facultative ;
- valider.


Aucun CTA de « rattrapage » dominant.


96.6 Feeling Scale — composant


Le composant doit être accessible et compréhensible sans couleur.


Direction Figma recommandée :
- échelle horizontale de -5 à +5 ;
- valeur sélectionnée clairement marquée ;
- libellés textuels aux extrêmes et/ou libellé dynamique de la valeur ;
- contrôlable au clavier sur web ;
- cible tactile suffisante sur mobile.


Ne pas utiliser un slider trop fin et difficile à viser. Une série de points / boutons ou un slider accessible avec graduation claire est à tester.


97. États de confirmation après saisie


Après enregistrement :
- fermeture du parcours ;
- retour au contexte précédent ;
- carte séance immédiatement mise à jour ;
- toast bref « Séance enregistrée ».


Si adaptation ou déplacement : le toast peut rester générique ; inutile de répéter toutes les informations.


En cas d’échec serveur :
- garder toutes les réponses ;
- message inline ;
- bouton « Réessayer ».


98. Spécification d’écran — Création de séance


Nom : Ajouter une séance — Mobile — Jour + heure
Objectif : planifier une activité avec le niveau de précision choisi par l’utilisateur.
Action principale : Ajouter la séance.
Informations prioritaires : activité, moment.
Actions secondaires : détails, avec quelqu’un, partage.
Obligatoire : activité + mode de planification.
État vide : champs initiaux non remplis.
Erreur : messages locaux, aucune perte de saisie.
Accessibilité : labels visibles, radios / boutons natifs ou équivalents accessibles, CTA sticky atteignable au clavier, focus clair.
Desktop : drawer / modal large, même ordre logique.


99. Spécification d’écran — Fiche séance


Nom : Fiche séance — Mobile — Adaptée
Objectif : comprendre ce qui était prévu, ce qui s’est réellement passé et pourquoi.
Action principale : aucune si résultat déjà renseigné.
Informations prioritaires : activité, état, prévu, réel, contexte, ressenti.
Actions secondaires : corriger, gérer partage, voir historique.
Contenu conditionnel : contexte, ressenti, avec quelqu’un, historique.
Erreur : chargement partiel conservé + Réessayer.
Confidentialité : résumé de partage toujours disponible ; informations sociales affichées uniquement si autorisées.
Accessibilité : ordre de lecture logique, état textuel, comparaison prévu / réel sans couleur seule.
Desktop : drawer droit, comparaison deux colonnes si largeur suffisante.


100. Principe de cohérence entre Création, Fiche et Saisie post-séance


Ces trois interfaces doivent partager :
- même nom d’activité ;
- mêmes unités ;
- mêmes libellés d’état ;
- même composant date / heure ;
- même logique de partage ;
- même carte / objet séance sous-jacent.


L’utilisateur ne doit jamais avoir l’impression de manipuler trois objets différents selon qu’il planifie, consulte ou renseigne une séance.


101. Installation PWA — parcours utilisateur et exigences


Myrte doit être installable facilement comme une application, sans obliger l’utilisateur à comprendre ce qu’est une PWA. L’installation reste facultative : toutes les fonctions essentielles doivent rester utilisables depuis le navigateur.


101.1 Point d’entrée « Installer Myrte »


Prévoir une action visible mais non intrusive :
- dans Profil / Paramètres ;
- éventuellement une carte contextuelle après l’onboarding ou après quelques utilisations lorsque l’installation devient pertinente ;
- jamais une popup bloquante dès la première ouverture.


Le libellé doit être explicite : « Installer Myrte sur cet appareil ».


101.2 Chromium / navigateurs compatibles avec le prompt d’installation


Lorsque le navigateur expose un mécanisme d’installation déclenchable par l’application :
- afficher un bouton « Installer Myrte » ;
- au clic, lancer le prompt natif du navigateur ;
- après installation, masquer les invitations répétées ;
- si l’utilisateur refuse, ne pas réafficher le prompt en boucle.


Le produit doit utiliser la détection de capacité plutôt qu’une logique fragile basée uniquement sur le nom du navigateur.


101.3 iPhone / iPad


Le parcours d’installation doit prévoir une aide spécifique lorsque le navigateur ne permet pas de déclencher directement le prompt depuis la page.


Afficher une fiche courte avec les étapes réellement nécessaires sur l’appareil, par exemple :
- ouvrir le menu de partage ;
- choisir « Ajouter à l’écran d’accueil » ;
- confirmer l’ajout comme application web lorsque l’option est proposée.


L’aide doit être illustrable dans Figma avec une mini-explication, mais sans faux screenshot figé si l’interface système peut varier.


101.4 État déjà installé


Lorsque Myrte est utilisée en mode standalone / application installée :
- masquer le CTA d’installation ;
- afficher éventuellement « Myrte est installée sur cet appareil » dans les paramètres ;
- ne pas afficher d’instructions navigateur inutiles.


101.5 Manifest et identité PWA


Le projet devra fournir au minimum :
- name ;
- short_name ;
- id stable ;
- start_url ;
- display adapté, typiquement standalone ;
- theme_color ;
- background_color ;
- icônes adaptées dont tailles 192 × 192 et 512 × 512 ;
- icônes maskable lorsque pertinent ;
- apple-touch-icon pour une intégration correcte sur les appareils Apple.


Les fichiers d’icône devront être dérivés du logo final et rester lisibles à très petite taille.


101.6 Écran de lancement et apparence système


Le mode installé doit reprendre les tokens clair / sombre autant que les plateformes le permettent :
- couleur de thème cohérente ;
- fond de lancement non agressif ;
- aucune transition visuelle avec un logo ou une couleur différente de l’identité Myrte.


101.7 Mises à jour de la PWA


Une nouvelle version ne doit jamais recharger brutalement l’application pendant une saisie.


Si une mise à jour nécessite un nouveau chargement :
- détecter la nouvelle version ;
- afficher un message discret « Une nouvelle version de Myrte est disponible » ;
- proposer « Mettre à jour » ;
- différer automatiquement si un formulaire ou une saisie non enregistrée est en cours.


Pour l’expérimentation, la version de l’application doit pouvoir être identifiée afin de relier les retours utilisateurs à une version précise.


102. Notifications — parcours d’activation


Les notifications doivent être simples à activer mais jamais demandées sans contexte. Une permission navigateur refusée peut être difficile à récupérer ; Myrte doit donc expliquer la valeur avant d’afficher la demande système.


102.1 Principe du double écran de consentement


Étape 1 — pré-demande Myrte
Afficher une explication interne :
« Activez les notifications si vous souhaitez recevoir vos rappels de séance, votre bilan hebdomadaire ou les demandes de soutien de vos proches. Vous pourrez les personnaliser à tout moment. »


Actions :
- « Activer les notifications » ;
- « Plus tard ».


Étape 2 — permission système
La vraie demande de permission du navigateur n’est lancée qu’après le clic explicite sur « Activer les notifications ».


Ne jamais déclencher Notification.requestPermission au chargement d’une page ou sans geste utilisateur.


102.2 Moment recommandé


Ne pas demander la permission dès l’écran de bienvenue.


Moments cohérents :
- lorsque l’utilisateur active un rappel de bilan ;
- lorsqu’il active un rappel de séance ;
- lorsqu’il choisit de recevoir les demandes d’encouragement ;
- éventuellement à la fin de l’onboarding après qu’il a compris l’utilité de Myrte, mais uniquement si une fonction de rappel a été choisie.


102.3 Cas permission accordée


Après autorisation :
- confirmer brièvement « Notifications activées » ;
- ouvrir ou proposer les réglages de catégories ;
- ne pas envoyer de notification test sans intérêt sauf action explicite « Envoyer une notification de test » dans les paramètres.


102.4 Cas permission refusée


Si la permission système est refusée :
- ne pas redemander automatiquement ;
- afficher dans Paramètres > Notifications : « Notifications bloquées dans votre navigateur / appareil » ;
- proposer une aide courte pour les réactiver ;
- Myrte continue de fonctionner sans notification.


102.5 Cas permission non encore demandée


Afficher l’état « Non activées » avec CTA « Activer ».


Ne pas confondre l’état navigateur avec les préférences internes de Myrte : une catégorie peut être activée dans Myrte mais impossible à envoyer tant que la permission système n’est pas accordée.


102.6 iPhone / iPad


Le parcours doit tenir compte du fait que les notifications Web Push sont liées à l’expérience d’application web installée sur l’écran d’accueil sur les versions iOS/iPadOS compatibles.


Si l’utilisateur tente d’activer les notifications depuis un contexte qui ne le permet pas :
- expliquer d’abord qu’il faut installer / ajouter Myrte à l’écran d’accueil ;
- proposer l’aide d’installation ;
- une fois lancée depuis l’écran d’accueil, proposer de reprendre l’activation des notifications.


Ne pas afficher un bouton d’activation qui échoue silencieusement.


102.7 Notifications push — exigences techniques


Le développement devra prévoir :
- HTTPS ;
- service worker lorsque nécessaire à la stratégie de push retenue ;
- gestion d’un abonnement push par appareil / installation ;
- révocation et renouvellement propre des abonnements ;
- suppression des abonnements devenus invalides ;
- aucun contenu sensible inutile dans le corps d’une notification ;
- ouverture vers l’écran concerné via une route / deep link interne cohérent.


Exemple : un rappel de bilan ouvre directement le bilan disponible, pas simplement l’Accueil.


102.8 Contenu des notifications


Les notifications restent courtes et non culpabilisantes.


Exemples acceptables :
- « Votre bilan de semaine est disponible. »
- « Vous aviez prévu une séance de vélo aujourd’hui. »
- « Camille vous a envoyé un encouragement. »
- « Camille aimerait un encouragement. »


À éviter :
- « Vous n’avez toujours pas fait votre séance ! » ;
- « Vous allez perdre votre série » ;
- contenu révélant un ressenti ou une raison personnelle sur écran verrouillé sans nécessité.


102.9 Préférences par appareil


Les préférences fonctionnelles de notification appartiennent au compte, mais l’autorisation système et l’abonnement push appartiennent à chaque appareil / installation.


L’interface doit donc accepter qu’un utilisateur ait les notifications activées sur son téléphone mais pas sur son ordinateur.


103. Centre d’état PWA dans Profil / Paramètres


Prévoir une petite section « Application » distincte des réglages métier :
- Installation : installée / non installée ;
- Notifications système : autorisées / non demandées / bloquées ;
- Version Myrte ;
- éventuellement statut de mise à jour.


Actions possibles :
- Installer Myrte ;
- Activer les notifications ;
- Voir comment réactiver une permission bloquée ;
- Envoyer une notification de test ;
- vérifier la version.


Cette section doit rester courte et principalement utile au support et à l’expérimentation.


104. Expérience hors ligne minimale


Le MVP n’a pas besoin d’être une application entièrement offline-first, mais l’installation PWA doit apporter un vrai bénéfice.


À prévoir au minimum :
- chargement de l’interface principale déjà mise en cache lors d’une coupure momentanée ;
- conservation locale temporaire des formulaires / brouillons en cours lorsque cela est raisonnablement fiable ;
- indication claire lorsqu’une donnée n’a pas encore été enregistrée côté serveur ;
- aucune fausse confirmation d’enregistrement serveur.


La consultation complète de l’historique et des données métier hors ligne n’est pas une exigence du premier MVP. Elle pourra être ajoutée seulement si l’architecture choisie la permet sans complexifier fortement la synchronisation.


Les opérations sociales ou nécessitant une donnée serveur récente peuvent être désactivées proprement hors ligne avec explication.


105. Vérification globale avant passage à Figma de production


Avant de commencer les maquettes finales, effectuer une revue complète du cahier des charges avec quatre objectifs :


1. Cohérence fonctionnelle
- aucun écran contradictoire ;
- états de séance identiques partout ;
- règles sociales et confidentialité compatibles ;
- produit et protocole de recherche clairement séparés.


2. Cohérence UX
- mêmes composants pour mêmes actions ;
- aucune action importante cachée ;
- confirmations proportionnées ;
- retours visuels définis ;
- cas vides, erreurs et hors ligne prévus ;
- installation PWA et notifications intégrées aux parcours.


3. Accessibilité
- contraste ;
- clavier ;
- focus ;
- lecteurs d’écran ;
- cibles tactiles ;
- zoom et texte augmenté ;
- reduced motion ;
- clair / sombre.


4. Faisabilité
- périmètre réalisable dans le temps du mémoire ;
- pas de fonctionnalité lourde sans rôle dans H1/H2 ou dans la qualité minimale ;
- risques techniques identifiés avant développement.


Toute anomalie trouvée pendant cette revue doit être corrigée dans le cahier des charges avant de figer le prototype Figma.


106. Vérification avant développement


Une seconde revue doit avoir lieu après les maquettes Figma et avant le début du développement principal.


Vérifier :
- tous les parcours prioritaires sont cliquables ou suffisamment spécifiés ;
- responsive mobile / desktop défini ;
- dark mode prévu ;
- composants et tokens stabilisés ;
- états erreur / chargement / vide prévus ;
- installation PWA dessinée ;
- activation / refus / révocation des notifications dessinés ;
- logo et icônes PWA prêts ou remplacés par des placeholders explicitement temporaires ;
- modèle de données compatible avec les écrans ;
- architecture d’authentification et de sécurité choisie ;
- instrumentation de l’expérimentation définie ;
- stratégie de tests définie.


Le code ne doit pas démarrer sur la base d’une maquette uniquement esthétique dont les comportements essentiels sont encore indécis.


107. Brief logo Myrte — ce que le logo doit exprimer


Le logo Myrte doit être traité comme une identité de produit durable, pas comme une illustration décorative. Il doit fonctionner avant tout comme un signe reconnaissable, simple et mémorisable.


Ce que le logo doit suggérer :
- mouvement souple plutôt que performance ;
- progression non linéaire ;
- autonomie ;
- adaptation ;
- calme ;
- proximité humaine ;
- énergie contenue, jamais agressive ;
- pratique physique compatible avec la vraie vie.


Le logo ne doit pas essayer de représenter littéralement toutes les fonctions de l’application.


À éviter :
- silhouette de coureur générique ;
- cœur + feuille + personne + check combinés dans un même pictogramme ;
- haltère, chronomètre ou flamme comme symbole principal ;
- look médical ;
- symbole de performance ou compétition ;
- cerveau / IA / étincelles technologiques ;
- dégradé bleu-violet obligatoire ;
- glow, néon, glassmorphism ;
- détails trop fins impossibles à lire en favicon ;
- symbole très tendance mais difficilement identifiable quelques années plus tard.


108. Construction du logo


Le système de logo doit prévoir au minimum :
- symbole seul ;
- logotype « Myrte » ;
- version horizontale symbole + logotype ;
- version compacte ;
- version monochrome ;
- version sur fond clair ;
- version sur fond sombre.


Le symbole doit rester reconnaissable :
- à 16–24 px ;
- en favicon ;
- en icône PWA ;
- en monochrome ;
- imprimé en noir et blanc ;
- sans effet ou dégradé.


Un bon test : si le symbole ne fonctionne plus lorsqu’il est réduit à une seule couleur, il est probablement trop dépendant de son traitement graphique.


109. Forme, proportions et lisibilité


Principes :
- silhouette globale simple ;
- masse visuelle équilibrée ;
- éviter les formes trop fines ;
- éviter les micro-détails ;
- suffisamment d’espace négatif ;
- pas plus de complexité que nécessaire ;
- cohérence avec des icônes d’application modernes sans devenir un simple pictogramme générique.


Prévoir une zone de protection autour du logo. Cette zone doit être définie relativement à une partie stable du symbole ou de la hauteur du logotype plutôt qu’en pixels fixes.


Ne pas étirer, incliner ou modifier arbitrairement les proportions du logo selon les supports.


110. Couleurs du logo


Le logo doit fonctionner en une couleur avant d’être décliné dans la palette Myrte.


Version principale recommandée :
- violet Myrte dominant ;
- orange éventuellement utilisé comme détail ponctuel si cela renforce réellement l’identité ;
- aucune obligation de faire apparaître toutes les couleurs de la charte dans le logo.


Les variantes doivent conserver un contraste suffisant sur fond clair et sombre.


Le logo ne doit pas dépendre d’un dégradé pour être reconnaissable.


111. Typographie du logotype


Le mot « Myrte » doit rester lisible en petite taille et ne pas reposer sur une police fantaisie difficile à maintenir.


Deux directions possibles :
- logotype basé sur la même famille que l’interface avec quelques ajustements subtils ;
- wordmark légèrement personnalisé mais restant très lisible.


Éviter :
- script manuscrit ;
- police futuriste ;
- caractères déformés au point de nuire à la lecture ;
- mélange de plusieurs styles typographiques dans le mot Myrte.


Le rapport entre symbole et logotype doit être défini et constant.


112. Livrables logo attendus avant validation


Demander au minimum :
- source vectorielle SVG ;
- symbole seul SVG ;
- logo horizontal SVG ;
- versions clair et sombre ;
- version monochrome noire ;
- version monochrome blanche ;
- favicon ;
- icône PWA 192 × 192 ;
- icône PWA 512 × 512 ;
- version maskable ;
- aperçu à 16, 24, 32, 48 et 64 px ;
- règle de zone de protection ;
- règles d’usage sur fonds ;
- couleur(s) officielles réellement utilisées.


Les exports PNG peuvent être fournis en complément, mais le SVG reste la source de référence.


113. Critères d’audit du logo


Avant validation, le logo doit être évalué selon les questions suivantes :
- est-il reconnaissable sans le nom ?
- fonctionne-t-il à 16–24 px ?
- fonctionne-t-il en monochrome ?
- fonctionne-t-il en clair et sombre ?
- est-il distinct d’un logo générique d’application fitness ?
- évite-t-il les clichés du sport, de la santé et de l’IA ?
- correspond-il à une application calme, souple et humaine ?
- reste-t-il sérieux pour un mémoire et un produit réel ?
- est-il suffisamment simple pour une icône PWA ?
- peut-il vivre plusieurs années sans dépendre d’une mode graphique très datée ?
- est-il cohérent avec la palette et la typographie de Myrte ?
- les formes restent-elles lisibles avec déficience visuelle ou faible résolution ?


Une proposition visuellement séduisante mais qui échoue sur plusieurs de ces critères ne doit pas être retenue uniquement parce qu’elle paraît « moderne ».


114. Brief d’audit externe de la direction artistique


L’audit externe doit évaluer la direction artistique comme un système complet et non seulement comme une collection de belles maquettes.


Points à faire vérifier :
- personnalité visuelle identifiable ;
- cohérence avec le positionnement de Myrte ;
- usage raisonné du violet et de l’orange ;
- respect d’une majorité de surfaces neutres ;
- hiérarchie typographique ;
- rythme des espacements ;
- cohérence des rayons et bordures ;
- absence de surutilisation des cartes ;
- distinction claire entre actions principales et secondaires ;
- cohérence des états ;
- qualité du mode clair ;
- qualité du mode sombre ;
- contraste ;
- lisibilité mobile ;
- qualité desktop ;
- densité d’information ;
- feedback utilisateur ;
- états vide / erreur / chargement ;
- cohérence des formulaires ;
- utilisation des icônes ;
- motion ;
- accessibilité clavier ;
- focus ;
- tailles tactiles ;
- compréhension sans explication du concepteur ;
- absence de codes visuels génériques « IA slop ».


L’auditeur doit être invité à signaler précisément :
- ce qui est incohérent ;
- ce qui est trop chargé ;
- ce qui paraît générique ;
- ce qui est difficile à comprendre ;
- ce qui manque de contraste ;
- ce qui ne fonctionne pas en desktop ;
- ce qui ne fonctionne pas en dark mode ;
- ce qui risque de poser un problème d’accessibilité ;
- ce qui devrait être simplifié avant développement.


115. Règle de validation de la direction artistique


Une DA n’est pas validée uniquement parce qu’elle plaît visuellement.


Elle doit simultanément :
- être identifiable comme Myrte ;
- servir la compréhension ;
- être cohérente sur tous les écrans ;
- fonctionner mobile et desktop ;
- fonctionner clair et sombre ;
- être accessible ;
- être réalisable dans le code ;
- rester maintenable ;
- ne pas dépendre d’effets visuels fragiles ;
- rester cohérente avec la philosophie non culpabilisante du produit.


116. Suivi — layout Figma global mobile


Frame de référence : 390 px.


Structure :
1. header « Suivi » ;
2. sous-navigation Historique / Bilans / Tendances ;
3. contenu de la sous-vue active ;
4. navigation principale basse.


La sous-navigation doit être immédiatement visible mais ne pas concurrencer la navigation principale.


Sur mobile, privilégier des tabs pleins ou un segmented control sobre si les trois labels restent lisibles à 360 px.


117. Suivi > Historique — layout mobile


En haut :
- période actuellement affichée ;
- résumé descriptif compact ;
- bouton / action Filtres.


Résumé type :
« Septembre 2026 — 8 séances réalisées · 3 adaptées · 2 spontanées ».


Aucun taux de réussite.


Sous le résumé : liste chronologique groupée par semaine ou par mois selon la période.


Chaque séance utilise la carte séance commune.


Filtres mobile : bottom sheet avec :
- période ;
- activité ;
- état.


Afficher les filtres actifs sous forme de chips uniquement lorsqu’ils sont réellement actifs.


État vide : expliquer simplement qu’aucune activité n’existe pour la période choisie et proposer d’effacer les filtres si ceux-ci sont responsables de l’absence de résultats.


118. Suivi > Historique — desktop


Sur 1440 px :
- sous-navigation en haut ;
- colonne principale 700–850 px ;
- colonne secondaire possible pour filtres et résumé ;
- clic sur séance → fiche dans panneau droit.


Les filtres peuvent rester visibles dans une colonne latérale ou une barre compacte.


Éviter les tableaux denses. Conserver une lecture chronologique proche du mobile.


119. Suivi > Bilans — layout mobile


En haut :
- éventuel bilan actuellement disponible ;
- ensuite liste des bilans précédents.


Carte « Bilan à faire » :
- période ;
- résumé factuel très court ;
- estimation « Quelques minutes » si utile ;
- CTA « Faire mon bilan ».


Carte bilan terminé :
- période ;
- résumé court ;
- indication « Terminé » ;
- éventuel aperçu de la décision prise.


Au clic : détail du bilan.


Détail bilan :
1. ce qui s’est passé ;
2. mon recul sur la semaine ;
3. ce que j’ai décidé.


Ne pas afficher toutes les réponses dès la liste.


120. Suivi > Bilans — desktop


Disposition recommandée :
- liste de bilans à gauche ;
- détail sélectionné dans un panneau ou une zone principale à droite lorsque la largeur le permet.


À 1024 px, revenir à une navigation liste → détail classique.


Le bilan actuellement à faire peut être placé en premier avec hiérarchie claire, mais sans alerte agressive.


121. Suivi > Tendances — layout mobile


En haut :
- éventuellement courte explication « Myrte vous montre ici des motifs qui semblent revenir dans le temps. » ;
- filtres / statuts uniquement si le nombre de tendances devient suffisant.


Une carte tendance affiche :
- label « Observation » ;
- constat ;
- base factuelle courte ;
- état utilisateur éventuel : pertinent / pas pertinent / incertain ;
- action « Voir le détail ».


Détail tendance :
1. Ce que Myrte a remarqué ;
2. Sur quoi cela repose ;
3. Qu’en pensez-vous ? ;
4. Avez-vous changé quelque chose ?


Les choix pertinent / non pertinent / incertain doivent être accessibles et ne pas utiliser rouge/vert comme jugement.


122. Suivi > Tendances — desktop


Sur grand écran :
- liste / cartes de tendances à gauche ;
- détail sélectionné à droite ou dans un panneau ;
- possibilité de voir plus clairement les occurrences qui ont mené au constat.


Même sur desktop, ne pas transformer Tendances en dashboard analytique avec multiples graphiques.


123. États Figma obligatoires — Suivi


Historique :
- standard ;
- filtres actifs ;
- aucun résultat ;
- fiche séance ouverte desktop ;
- dark mode.


Bilans :
- bilan disponible ;
- aucun bilan encore ;
- liste de bilans ;
- détail ;
- dark mode.


Tendances :
- aucune tendance ;
- tendance nouvelle ;
- pertinente ;
- non pertinente ;
- incertaine ;
- ayant conduit à un ajustement ;
- dark mode.


Pour les trois : chargement, erreur réseau et desktop compact.


124. Cercle — layout Figma mobile


Frame de référence : 390 px.


Objectif : permettre de voir les interactions utiles avec ses proches, encourager ou demander du soutien sans transformer Myrte en réseau social classique.


124.1 Structure générale


Ordre recommandé :
1. header « Cercle » ;
2. actions rapides ;
3. éventuelles demandes en attente ;
4. activité récente ;
5. accès Amis / Amis proches ;
6. navigation basse.


Marge horizontale : 16 px.
Espacement entre grandes sections : 24 px.


124.2 Header


Contenu :
- titre « Cercle » ;
- action « Ajouter quelqu’un » sous forme de bouton icône + libellé accessible ;
- accès éventuel aux réglages sociaux via menu secondaire, pas comme gros bouton principal.


124.3 Actions rapides


Afficher seulement les actions réellement utiles :
- Ajouter quelqu’un ;
- Demander un encouragement ;
- éventuellement voir les demandes reçues si plusieurs sont en attente.


Ne pas ajouter de bouton « Publier » : Myrte n’est pas un réseau social public.


124.4 Demandes en attente


Si une demande d’Ami, une proposition de séance ou une demande d’encouragement nécessite une réponse, afficher une section « À traiter » avant le flux récent.


Chaque item :
- personne ;
- nature de la demande ;
- action principale claire ;
- action secondaire refus / plus tard selon cas.


Limiter l’affichage à quelques éléments et proposer « Voir tout » si nécessaire.


124.5 Activité récente


Titre : « Activité récente ».


Liste chronologique simple, non algorithmique.


Une carte d’activité sociale peut afficher :
- initiales ;
- nom ;
- action ou activité partagée ;
- moment relatif ou date ;
- réaction rapide éventuelle.


Exemples :
« Camille a réalisé une séance de vélo »
« Hugo aimerait un encouragement »
« Léa vous propose une marche samedi »


Pas de compteur public de likes, vues ou popularité.


124.6 Réactions rapides


Sous une activité éligible, proposer 2 à 4 réactions simples maximum.


Exemple : Bravo · Courage · Bien joué.


Si l’utilisateur veut écrire davantage : action « Ajouter un message ».


Éviter une rangée d’émojis permanente sur chaque carte.


124.7 Accès Amis / Amis proches


Section compacte en bas ou sous forme de tabs secondaires :
- Amis ;
- Amis proches.


Chaque personne est une ligne avec :
- initiales ;
- nom ;
- statut ;
- éventuel indicateur de notification personnalisée ;
- chevron vers la fiche.


Ne pas afficher de nombre de followers / abonnés.


124.8 Cercle vide


État :
- petite illustration abstraite simple facultative ;
- texte : « Votre Cercle est vide pour le moment. » ;
- explication courte sur le soutien choisi ;
- CTA « Ajouter quelqu’un ».


Pas de faux profils ou faux flux d’exemple permanents.


124.9 Cercle sans activité récente


Afficher :
« Rien de nouveau pour le moment. Les activités apparaissent ici selon les choix de partage de chacun. »


Ne pas inviter à modifier les permissions uniquement pour remplir le flux.


125. Recherche et ajout d’une personne — mobile


125.1 Entrée


Ouverture depuis « Ajouter quelqu’un ».


Page ou bottom sheet haute avec :
- titre ;
- champ de recherche ;
- résultat(s) ;
- lien / code d’invitation si cette méthode est retenue.


125.2 Recherche


Le champ doit préciser le type d’identifiant accepté une fois la solution technique choisie.


Éviter d’exposer un annuaire public complet.


Un résultat affiche uniquement ce qui est nécessaire pour reconnaître la bonne personne :
- nom / pseudo ;
- initiales ;
- élément de disambiguïsation minimal autorisé.


125.3 Confirmation


Avant l’envoi :
« Envoyer une demande à Camille ? »


Action principale : « Envoyer la demande ».


Retour : toast « Demande envoyée ».


126. Fiche d’une relation — mobile


Structure :
1. identité ;
2. statut de relation ;
3. actions rapides ;
4. informations partagées ;
5. notifications ;
6. confidentialité / permissions ;
7. actions de relation.


126.1 Identité


Afficher :
- initiales ;
- nom ;
- badge Ami / Ami proche.


Aucune statistique sociale.


126.2 Actions rapides


Selon contexte :
- Encourager ;
- Demander un encouragement à cette personne si logique ;
- Voir une séance prévue partagée ;
- Proposer de faire une séance ensemble.


Limiter à deux actions visibles puis menu secondaire.


126.3 Informations partagées


Afficher uniquement les catégories réellement autorisées.


Exemple :
- activités récentes ;
- séances prévues ;
- jour / heure selon permissions ;
- durée / distance si autorisées.


Si peu d’informations sont partagées, l’écran reste compact plutôt que d’afficher des sections vides.


126.4 Permissions


Bloc : « Ce que vous partagez avec Camille ».


Résumé lisible + action « Modifier ».


Exemple :
« Activités réalisées, séances prévues et jour prévu ».


Indiquer si ces droits viennent des réglages Amis / Amis proches ou d’une exception.


126.5 Notifications


Bloc : « Notifications de Camille ».


Résumé :
« Demandes d’encouragement activées · séances terminées désactivées ».


Action « Modifier ».


126.6 Actions relationnelles


En bas :
- Passer en Ami proche / revenir à Ami ;
- Retirer de mes Amis ;
- Bloquer.


Les actions sensibles sont espacées et clairement nommées.


127. Passage Ami → Ami proche — Figma


Écran / sheet spécifique.


Structure :
- titre : « Passer Camille en Ami proche ? » ;
- résumé de ce qui deviendra visible avec les réglages actuels ;
- bloc séparé « Reste privé » ;
- boutons « Garder ces réglages » et « Personnaliser maintenant ».


Ce parcours doit être maquetté car il est central pour la compréhension de la confidentialité.


128. Demander un encouragement — mobile


128.1 Écran


Titre : « Demander un encouragement ».


Étapes dans une seule page :
- choisir les destinataires ;
- texte facultatif ;
- vérifier qui recevra la demande ;
- envoyer.


128.2 Destinataires


Liste uniquement des personnes autorisées et compatibles avec les règles de notification.


Choix :
- une personne ;
- plusieurs ;
- éventuellement « Tous mes Amis proches autorisés ».


Afficher le nombre de destinataires sélectionnés.


128.3 Message facultatif


Textarea courte.


Exemple d’aide : « Vous pouvez préciser ce qui vous aiderait, si vous le souhaitez. »


Ne pas préremplir une phrase émotionnelle.


128.4 Validation


Avant envoi, rappel clair : « 2 personnes recevront cette demande. »


CTA : « Envoyer la demande ».


Retour : « Demande envoyée ».


129. Proposition de séance ensemble — layout optionnel niveau C


129.1 Depuis une séance partagée


Action : « Proposer de la faire ensemble ».


Sheet :
- activité ;
- moment partagé ;
- court message facultatif ;
- bouton « Envoyer la proposition ».


129.2 Invitation reçue


Carte :
« Camille vous propose une séance de vélo samedi. »


Actions :
- Accepter ;
- Refuser.


129.3 Après acceptation


Sur la fiche séance :
« Prévue avec Camille ».


Une aide courte peut rappeler : « Chacun garde son propre suivi. »


Aucune modification automatique croisée.


130. Cercle — desktop


Frame de référence : 1440 × 1024 px.


130.1 Structure générale


- navigation gauche globale ;
- colonne principale 680–800 px pour activité récente ;
- colonne secondaire 300–360 px pour demandes, Amis proches ou actions rapides ;
- fiche relation ouvrable dans un panneau droit 380–440 px si nécessaire.


130.2 Activité récente desktop


Conserver la même logique chronologique.


Les cartes peuvent être légèrement plus horizontales mais ne doivent pas devenir de grandes publications.


130.3 Colonne secondaire


Priorités :
- demandes en attente ;
- Amis proches ;
- action « Ajouter quelqu’un ».


Si rien n’est pertinent, la colonne peut disparaître.


130.4 Fiche relation desktop


Ouvrir dans un drawer droit pour conserver le Cercle visible.


Les réglages plus complexes de confidentialité peuvent ouvrir ensuite une page Paramètres dédiée si nécessaire.


131. États Figma obligatoires — Cercle


Prévoir :
- Cercle standard ;
- aucun Ami ;
- Amis mais aucune activité ;
- demande d’Ami reçue ;
- demande d’encouragement reçue ;
- proposition de séance reçue ;
- recherche ;
- demande envoyée ;
- fiche Ami ;
- fiche Ami proche ;
- passage en Ami proche ;
- exception de partage ;
- notifications personnalisées ;
- relation retirée ;
- utilisateur bloqué ;
- chargement ;
- erreur ;
- hors ligne ;
- dark mode ;
- desktop compact.


132. Profil / Paramètres — layout mobile


Frame de référence : 390 px.


Objectif : retrouver rapidement un réglage sans créer une page interminable.


132.1 Page racine


Header : « Profil et paramètres ».


Sections sous forme de listes groupées :
- Mon profil ;
- Mon objectif et mon rythme ;
- Mes activités ;
- Confidentialité et partage ;
- Notifications ;
- Application ;
- Compte et sécurité ;
- Mes données.


Chaque ligne :
- icône sobre ;
- titre ;
- éventuel résumé d’état ;
- chevron.


Exemples de résumé :
« Notifications — Activées »
« Apparence — Système »
« Application — Installée ».


Éviter une mosaïque de cartes.


132.2 Apparence


La préférence Clair / Sombre / Système peut être placée dans « Application » ou « Mon profil » selon l’organisation finale, mais doit être facile à retrouver.


Utiliser segmented control ou radios accessibles.


132.3 Mon objectif et mon rythme


Écran dédié :
- pourquoi personnel ;
- objectif ;
- minimum réaliste ;
- rythme normal ;
- moment du bilan ;
- historique léger des changements.


Bouton d’édition contextuel plutôt qu’un long formulaire toujours actif.


132.4 Mes activités


Liste :
- actives / fréquentes ;
- masquées ;
- Ajouter une activité.


Actions par activité :
- modifier nom si personnalisée ;
- durée pertinente ;
- distance pertinente ;
- masquer.


Ne jamais supprimer l’historique associé en masquant une activité.


133. Confidentialité et partage — layout mobile


Page racine avec catégories résumées.


Ordre recommandé :
1. Amis ;
2. Amis proches ;
3. Informations personnelles ;
4. Planning ;
5. Exceptions par personne ;
6. Vérifier ce que voit quelqu’un.


Chaque sous-écran doit afficher le réglage actuel avant les contrôles de modification.


Pour les catégories sensibles, utiliser des choix simples « Personne / Amis proches / Choisir des personnes » plutôt qu’une matrice complexe.


134. Notifications — layout mobile


Écran principal :
- Rappels personnels ;
- Bilan hebdomadaire ;
- Social ;
- Plage de silence ;
- Notifications système.


Chaque ligne affiche son état.


Si permission navigateur bloquée, bandeau inline en haut :
« Les notifications sont bloquées dans votre navigateur. » + « Voir comment les réactiver ».


Ne pas afficher dix switches sur la première page.


135. Application — layout mobile


Section dédiée :
- Installer Myrte / Installée ;
- Notifications système ;
- Apparence ;
- Version ;
- Mise à jour disponible éventuelle ;
- Notification de test.


Si l’application est déjà installée, masquer les instructions d’installation.


136. Compte et sécurité — layout mobile


Sections :
- e-mail / identifiant ;
- mot de passe / méthode de connexion ;
- se déconnecter ;
- supprimer le compte ;
- gestion des sessions / autres appareils uniquement si la solution d’authentification la fournit nativement, sans développement spécifique important.


Les actions destructives restent en bas et séparées visuellement.


137. Mes données — layout mobile


Structure :
- Ce que Myrte conserve ;
- Pourquoi ;
- Exporter mes données ;
- Supprimer mes données ;
- Données de l’étude si actif ;
- raccourci Confidentialité et partage.


Les catégories de données utilisent accordéons ou listes simples, pas un mur de texte juridique.


138. Profil / Paramètres — desktop


Sur desktop, utiliser une navigation secondaire verticale dans le contenu :
- colonne gauche 240–280 px avec les catégories ;
- zone de contenu 600–760 px ;
- éventuellement aide / résumé dans une petite colonne droite.


Éviter de renvoyer vers une page différente pour chaque petit switch si le contenu peut rester dans une même zone structurée.


Le contenu ne doit pas s’étirer sur toute la largeur du moniteur.


139. États Figma obligatoires — Profil / Paramètres


Prévoir :
- page racine ;
- objectif et rythme ;
- historique des changements ;
- activités ;
- confidentialité ;
- vérifier ce que voit quelqu’un ;
- notifications système non demandées ;
- notifications accordées ;
- notifications bloquées ;
- application installable ;
- application installée ;
- mise à jour disponible ;
- compte et sécurité ;
- suppression du compte ;
- export de données ;
- données de l’étude ;
- clair / sombre ;
- desktop.


140. Étude — layout Figma mobile


Frame de référence : 390 px.


Objectif : permettre au participant de savoir immédiatement s’il a quelque chose à faire pour le protocole.


140.1 Header


Titre : « Étude ».
Sous-titre discret : « Mémoire MBA2 — Myrte » si utile.


140.2 Action principale


Si une action est attendue : grande carte unique « À faire ».


Contenu :
- titre du formulaire / entretien ;
- durée estimée ;
- date limite si elle existe ;
- bouton « Ouvrir le formulaire ».


140.3 Actions terminées


Liste compacte :
- Questionnaire initial — Terminé ;
- Entretien intermédiaire — À venir ;
- Entretien final — À venir.


Ne pas afficher une progression gamifiée en pourcentage.


140.4 Informations pratiques


Section repliable :
- notice ;
- consentement ;
- contact ;
- version de Myrte testée ;
- retrait / questions sur l’étude.


140.5 Aucun élément à faire


Message : « Rien à faire pour le moment. »


Afficher ensuite les éléments terminés ou à venir sans ajouter de CTA artificiel.


140.6 Formulaire externe


Au clic :
- ouvrir dans le navigateur / vue web adaptée ;
- retour simple vers Myrte ;
- ne marquer « Terminé » que lorsque le statut peut être confirmé de manière fiable ou lorsque l’utilisateur le confirme selon le mécanisme retenu.


Si la complétion ne peut pas être détectée techniquement, ne pas prétendre qu’elle l’est automatiquement.


141. Étude — desktop


Layout simple, largeur de contenu 720–860 px.


Pas besoin de dashboard complexe.


Action à faire en haut, puis historique / informations pratiques.


142. États Figma obligatoires — Étude


- questionnaire initial à faire ;
- entretien intermédiaire ;
- entretien final ;
- rien à faire ;
- action terminée ;
- formulaire externe indisponible ;
- hors ligne ;
- mode sombre ;
- desktop.


143. Règle de séparation visuelle Produit / Étude


L’espace Étude peut reprendre la DA de Myrte mais doit être identifiable comme une couche temporaire de recherche.


Utiliser un petit label « Étude » et éventuellement une surface neutre dédiée, sans créer une deuxième identité graphique.


Les cartes Étude ne doivent pas apparaître dans les écrans produit ordinaires sauf lorsqu’une action mérite réellement d’être remontée dans « À faire » sur l’Accueil.


Une fois le mode expérimentation désactivé, aucun trou de navigation ni élément vide ne doit rester.


144. Authentification — layout Figma mobile


Frame de référence : 390 px.


Objectif : entrer dans Myrte avec le moins de friction possible tout en gardant une expérience sérieuse, rassurante et cohérente avec le reste du produit.


144.1 Écran de connexion


Structure :
- logo / symbole Myrte compact ;
- titre « Connexion » ;
- courte phrase fonctionnelle, pas de slogan marketing ;
- champ e-mail / identifiant selon la solution retenue ;
- champ mot de passe si cette méthode est utilisée ;
- lien « Mot de passe oublié ? » ;
- bouton principal « Se connecter » ;
- lien secondaire « Créer un compte ».


Si une connexion par fournisseur externe est retenue plus tard, elle doit être ajoutée sans multiplier inutilement les options. Ne pas prévoir trois méthodes de connexion simplement parce qu’elles existent techniquement.


144.2 Création de compte


Ne demander que les informations nécessaires au compte.


Structure possible :
- titre « Créer mon compte » ;
- e-mail ;
- mot de passe si pertinent ;
- nom / pseudo uniquement si nécessaire pour le Cercle ;
- informations légales indispensables ;
- bouton « Créer mon compte ».


Les informations liées au sport, au rythme ou aux objectifs ne sont pas demandées ici : elles appartiennent à l’onboarding produit.


144.3 Affichage du mot de passe


Prévoir un bouton accessible « Afficher / Masquer le mot de passe » avec état lisible par lecteur d’écran.


Si des règles de mot de passe existent, les afficher avant validation et les mettre à jour en temps réel sans transformer l’écran en checklist anxiogène.


144.4 Vérification d’e-mail


Si la solution technique impose une vérification :
- écran dédié après inscription ;
- texte indiquant l’adresse ciblée ;
- action « Renvoyer l’e-mail » ;
- action « Modifier l’adresse » ;
- état d’attente clair.


Ne pas bloquer l’utilisateur avec un écran sans solution s’il s’est trompé d’adresse.


144.5 Mot de passe oublié


Écran 1 : demander l’e-mail.
Écran 2 : confirmer l’envoi sans révéler si un compte existe lorsque cela poserait un risque de sécurité.
Écran 3 : nouveau mot de passe après ouverture du lien si ce parcours est retenu.


Messages courts et factuels.


144.6 Erreurs


Prévoir :
- identifiants incorrects ;
- e-mail mal formé ;
- compte non vérifié ;
- trop de tentatives / limitation temporaire si la solution le prévoit ;
- réseau indisponible ;
- serveur indisponible.


Conserver les champs non sensibles lorsque possible. Ne jamais réafficher un mot de passe en clair après une erreur.


144.7 Session existante


Si une session valide existe, ne pas repasser par l’écran de connexion.


Si l’utilisateur revient après expiration :
- afficher « Votre session a expiré » ;
- proposer la reconnexion ;
- restaurer le contexte précédent lorsque cela est sûr et techniquement possible.


145. Authentification — layout desktop


Frame de référence : 1440 × 1024 px.


Utiliser un contenu centré de largeur raisonnable, environ 420–480 px pour le formulaire.


Éviter les grands panneaux illustratifs décoratifs occupant la moitié de l’écran sans utilité.


Une zone latérale peut être utilisée uniquement si elle porte une vraie information produit, mais la version recommandée reste sobre : identité Myrte + formulaire centré.


Navigation clavier complète obligatoire.


146. Onboarding — layout Figma mobile détaillé


Frame de référence : 390 px.


Objectif : recueillir juste assez de contexte pour que Myrte soit utile immédiatement, sans transformer la première utilisation en questionnaire long.


146.1 Structure commune de chaque étape


- header léger ;
- indicateur de progression discret ;
- titre / question principale ;
- aide courte ;
- zone de réponse ;
- bouton principal sticky « Continuer » ;
- bouton retour lorsque pertinent.


Ne pas afficher « Étape 3 sur 8 » en très gros. Une petite progression suffit.


146.2 Écran Bienvenue


Contenu :
- logo ;
- « Myrte — Bouger à son rythme » ;
- trois phrases maximum expliquant : organiser, observer, ajuster ;
- CTA « Commencer ».


Pas de carrousel marketing.


146.3 Situation actuelle


Afficher les choix sous forme de cartes radio ou lignes sélectionnables :
- pas de pratique actuellement mais envie de commencer / reprendre ;
- reprise récente ;
- pratique irrégulière ;
- pratique stable ;
- autre.


Un seul choix.


146.4 Pourquoi personnel


Textarea courte avec exemple d’aide sous le champ.


Exemple d’aide : « Par exemple : retrouver de l’énergie, reprendre une activité que vous aimez, bouger plus régulièrement… »


Ne pas préremplir le champ.


Mention discrète : « Vous pourrez modifier cette réponse plus tard. »


146.5 Objectif actuel


Même logique : champ libre, exemples non prescriptifs.


Éviter un sélecteur d’objectifs fitness préfabriqués du type « perdre du poids / brûler des calories / performance » comme choix principal.


146.6 Activités


Grille ou liste de 6–10 activités fréquentes maximum, puis « Rechercher » / « Ajouter une activité ».


Sélection multiple possible.


Les activités choisies apparaissent sous forme de sélection claire, sans couleurs différentes par sport.


146.7 Minimum réaliste / rythme normal


Présenter d’abord l’explication, puis deux contrôles distincts.


Exemple :
« Même pendant une semaine difficile, combien de séances aimeriez-vous essayer de préserver ? »
→ minimum réaliste.


Puis :
« Lors d’une semaine normale, quel rythme vous semblerait satisfaisant ? »
→ rythme normal.


Utiliser stepper, select ou boutons numériques accessibles. Éviter un slider imprécis.


Si minimum > rythme normal : message inline calme demandant de vérifier.


146.8 Fin de semaine / bilan


Choix du jour de fin de semaine.


Ensuite :
« Souhaitez-vous un rappel pour votre bilan ? »
- Oui ;
- Plus tard / Non.


La vraie permission système de notification n’est demandée qu’après un choix explicite en faveur du rappel.


146.9 Première action


Dernier écran :
« Votre espace est prêt. »


Actions :
- Primary « Ajouter ma première séance » ;
- Secondary « Voir ma semaine ».


Éviter confettis et score de complétion.


147. Onboarding — desktop


Conserver le même nombre d’étapes et la même logique.


Largeur de contenu recommandée : 560–640 px.


Ne pas mettre deux questions sur une même page uniquement parce que l’écran est plus grand.


L’espace supplémentaire sert à améliorer la respiration et la lisibilité, pas à densifier l’onboarding.


148. États Figma obligatoires — Auth & Onboarding


Auth :
- connexion ;
- création compte ;
- e-mail à vérifier ;
- mot de passe oublié ;
- erreur identifiants ;
- erreur réseau ;
- session expirée ;
- loading ;
- dark mode ;
- desktop.


Onboarding :
- chaque étape principale ;
- retour arrière ;
- activité personnalisée ;
- minimum / rythme incohérents ;
- notification acceptée ;
- notification reportée ;
- première action ;
- dark mode ;
- desktop.


149. Aide et support


Myrte doit disposer d’un espace d’aide minimal mais réel, accessible depuis Profil / Paramètres.


Objectif : résoudre les questions fréquentes sans surcharger l’interface principale.


Contenu prévu :
- Comprendre Myrte ;
- Planifier une séance ;
- Comprendre « À placer » ;
- Renseigner une adaptation ;
- Comprendre les tendances ;
- Gérer le Cercle ;
- Confidentialité et partage ;
- Installer Myrte ;
- Activer les notifications ;
- Données et suppression ;
- Étude / contact du porteur du mémoire pendant l’expérimentation.


Format : articles courts ou accordéons, pas une documentation technique.


Une recherche d’aide n’est pas nécessaire pour le MVP si le nombre de rubriques reste faible.


150. Contact et signalement d’un problème


Prévoir une action « Signaler un problème » ou « Nous contacter ».


Pour l’expérimentation, elle peut ouvrir :
- une adresse de contact ;
- ou un formulaire externe dédié.


Informations utiles à proposer automatiquement sans données personnelles excessives :
- version Myrte ;
- navigateur / type d’appareil de manière générale ;
- identifiant d’erreur si une erreur technique existe.


Ne jamais inclure automatiquement le contenu des séances, notes, ressentis ou informations sociales dans un rapport technique.


151. Informations légales et de transparence — écrans à prévoir


Sans figer ici le contenu juridique final, prévoir des emplacements accessibles pour :
- Mentions légales ;
- Politique de confidentialité ;
- Conditions d’utilisation si retenues ;
- Informations sur les cookies / traceurs si la solution technique en utilise ;
- Informations liées à l’étude et au consentement pour les participants ;
- déclaration ou informations d’accessibilité si elle est produite pour le projet.


Ces pages doivent être accessibles sans compte lorsque leur nature l’exige ou lorsqu’elles servent à informer avant inscription.


Le contenu juridique final devra être vérifié séparément avant mise en production. Le design doit simplement prévoir une présentation lisible, structurée et responsive, et non cacher ces liens dans une police minuscule.


152. Page Accessibilité / préférences d’usage


En complément du respect technique de l’accessibilité, prévoir dans l’aide ou les paramètres une courte page expliquant :
- compatibilité clavier ;
- modes clair / sombre ;
- prise en compte de reduced motion ;
- manière de signaler un problème d’accessibilité.


Ne pas ajouter une série de réglages personnalisés inutiles lorsque le navigateur / système gère déjà correctement la préférence.


153. Pages système


Prévoir des écrans cohérents avec la DA Myrte pour :
- 404 / page introuvable ;
- service momentanément indisponible ;
- maintenance planifiée si nécessaire ;
- lien expiré ou invalide ;
- invitation sociale invalide / déjà traitée ;
- action d’étude expirée.


Ces écrans doivent toujours proposer une sortie :
- Retour à l’Accueil ;
- Réessayer ;
- Se reconnecter ;
- Contacter le support selon le cas.


Éviter les messages humoristiques qui minimisent un problème important ou les illustrations disproportionnées.


154. Footer web public et écrans non authentifiés


Sur les pages publiques / non connectées, prévoir un footer simple :
- Myrte ;
- confidentialité ;
- mentions légales ;
- aide / contact ;
- éventuellement version / année.


Dans l’application connectée, ne pas ajouter un footer lourd sous chaque écran mobile. Les liens correspondants restent accessibles depuis Profil / Paramètres.


155. Règle générale avant audit pré-Figma


À ce stade, tous les écrans structurants doivent avoir :
- objectif ;
- contenu ;
- action principale ;
- actions secondaires ;
- état vide ;
- chargement ;
- erreur ;
- comportement mobile ;
- comportement desktop ;
- clair / sombre ;
- règles d’accessibilité ;
- feedback ;
- règles de confidentialité si nécessaire.


Les prochaines étapes ne doivent plus consister à ajouter des fonctionnalités au fil des idées. Elles doivent prioritairement vérifier, simplifier, résoudre les contradictions et identifier ce qui peut être retiré ou différé.


156. Revue pré-Figma v0.2 — premiers résultats


Une première passe de cohérence a été effectuée sur l’ensemble du cahier des charges avant le démarrage des maquettes de production.


Corrections déjà appliquées :
- distinction explicite entre planification / déplacements et résultat final d’une séance ;
- une séance déplacée reste le même objet et n’est pas comptée comme une nouvelle séance ;
- harmonisation du partage social avec cette nouvelle distinction ;
- navigation mobile maintenue à quatre entrées permanentes, même pendant l’étude ;
- espace Étude déplacé vers un accès temporaire secondaire sur mobile et éventuellement dans la navigation latérale sur desktop ;
- suppression du doublon implicite entre bilan hebdomadaire natif et formulaire externe de recherche ;
- suppression de la note de motivation 1–5 du MVP de base ;
- report de la vue calendrier de l’Historique ;
- retrait de la notion de jalon personnel ;
- réduction de l’ambition hors ligne à un comportement robuste de PWA, cache d’interface et conservation de brouillons plutôt qu’un véritable offline-first ;
- gestion avancée des sessions / appareils sortie du noyau MVP.


157. Périmètre MVP — trois niveaux pour maîtriser la charge


Niveau A — noyau expérimental indispensable
- compte et accès ;
- onboarding ;
- pourquoi, objectif, minimum réaliste et rythme normal ;
- Ma semaine et les trois niveaux de précision temporelle ;
- création / modification / déplacement d’une séance ;
- résultat réel, adaptation, raisons et Feeling Scale ;
- séance spontanée ;
- historique ;
- bilan hebdomadaire ;
- tendances simples et explicables ;
- ajustement décidé par l’utilisateur ;
- Cercle facultatif avec relation acceptée, partage maîtrisé, encouragement et demande volontaire de soutien ;
- espace Étude et traçabilité de version nécessaires au protocole.


Niveau B — qualité produit nécessaire pour tester sérieusement
- responsive mobile + web desktop ;
- design system cohérent ;
- clair / sombre ;
- accessibilité WCAG AA visée ;
- feedback, erreurs, chargements et confirmations ;
- installation PWA ;
- notifications simples et configurables ;
- confidentialité par défaut + exceptions individuelles nécessaires ;
- suppression / export simple des données ;
- sécurité et contrôle d’accès côté serveur.


Niveau C — à intégrer seulement si le planning reste confortable
- interactions sociales plus riches que l’encouragement / demande de soutien ;
- liaison avancée de séances « ensemble » ;
- aperçu très détaillé « vérifier ce que voit quelqu’un » si le même besoin peut d’abord être couvert par un résumé simple ;
- personnalisation très fine de chaque catégorie de notification ;
- fonctions de confort desktop secondaires ;
- duplication de séance / semaine.


Le niveau C n’est pas supprimé du design, mais ne doit jamais mettre en danger la livraison du noyau A + B.


158. Hors MVP confirmé après nettoyage


Sont explicitement différés :
- GPS continu ;
- Strava / Garmin / Apple Health / montres ;
- application native séparée ;
- programme d’entraînement prescriptif ;
- réseau social public ;
- messagerie complète ;
- classements / compétition ;
- gamification avancée ;
- vue calendrier d’Historique ;
- note de motivation supplémentaire ;
- gestion avancée des appareils ;
- offline-first complet ;
- récurrence automatique complexe ;
- analyses avancées non nécessaires à H1/H2.


159. Points à vérifier lors de l’audit externe design / UX


L’audit externe doit challenger le cahier des charges et les premières maquettes sur les points suivants :
- l’interface paraît-elle trop dense malgré les règles prévues ?
- la différence entre prévoir, déplacer, adapter et annuler est-elle comprise sans explication ?
- « À placer » paraît-il aussi légitime qu’une séance datée ?
- les repères minimum / rythme normal sont-ils perçus comme des repères et non des quotas ?
- le bilan reste-t-il réellement court ?
- les tendances sont-elles explicables sans effet boîte noire ?
- la confidentialité sociale est-elle compréhensible sans matrice de permissions anxiogène ?
- la différence entre Ami et Ami proche est-elle claire ?
- l’Accueil est-il utile sans devenir un dashboard ?
- le desktop utilise-t-il correctement l’espace sans créer une autre application ?
- le dark mode garde-t-il la même hiérarchie ?
- le design a-t-il une identité propre sans codes visuels génériques d’application IA / fitness ?
- l’installation PWA et l’activation des notifications sont-elles faciles sans devenir insistantes ?


160. Règle de propreté du Drive pour la suite


Le Drive doit conserver en priorité les versions de référence et non tous les exports intermédiaires.


Règles :
- le cahier des charges Google Doc courant est la source de vérité ;
- lorsqu’une nouvelle version de charte est validée, l’ancienne version de travail peut être supprimée après vérification ;
- pour les livrables DOCX, conserver la version de référence actuelle plutôt que toutes les itérations intermédiaires ;
- éviter les fichiers « test », « copie », « final-final » ou exports temporaires ;
- les fichiers remplacés ne sont conservés que s’ils ont une valeur d’archive réelle ou si aucune version de référence plus récente n’intègre leur contenu.


Cette discipline doit être appliquée après chaque jalon important : audit pré-Figma, validation Figma, début du développement et préparation du rendu final.


161. Revue pré-Figma v0.2 — arbitrages finaux de simplification


La seconde passe de revue confirme que le document est suffisamment complet pour passer en audit externe puis en Figma. Les arbitrages suivants sont verrouillés afin de réduire la complexité sans affaiblir H1 ou H2.


Social et confidentialité
- le partage de « progression par rapport au rythme personnel » est retiré du MVP : il apporte peu à H2 et peut être perçu comme une comparaison de performance ;
- les bilans et tendances complets ne sont pas partageables dans le MVP ;
- le pourquoi personnel et les notes libres restent privés dans le MVP ;
- le ressenti, certaines raisons d’écart et l’objectif peuvent être partagés uniquement par choix explicite ;
- les activités réalisées peuvent apparaître dans le Cercle, mais ne déclenchent pas de push automatique ;
- les notifications sociales du noyau concernent surtout les interactions adressées : encouragement, demande de soutien, demande de relation ;
- la proposition de séance ensemble et la liaison entre deux séances deviennent une extension de niveau C, non nécessaire au premier test de H2.


Planning et états
- « déplacée / reportée » n’est plus traité comme un résultat final ;
- les composants peuvent afficher ce statut tant que le résultat réel n’est pas encore connu ;
- les bilans comptent séparément les résultats finaux et les événements de report ;
- la vue grille calendrier n’est pas requise, y compris sur desktop.


Compte et PWA
- gestion avancée des appareils / sessions non exigée ;
- PWA installable et notifications restent dans le niveau B ;
- pas d’offline-first complet : priorité au cache de l’interface, à la conservation de brouillons et à l’absence de fausse confirmation serveur.


162. Décisions pré-Figma désormais verrouillées


Découverte d’un contact
Pour le MVP, ne pas construire d’annuaire public. Prévoir deux moyens simples :
- lien ou code d’invitation partagé volontairement ;
- recherche par identifiant / pseudo exact lorsque celui-ci est connu.


Éviter l’autocomplétion exposant des utilisateurs inconnus. La recherche par e-mail peut être étudiée techniquement mais n’est pas nécessaire au parcours de référence.


Rappels du noyau MVP
Limiter les notifications personnelles aux usages qui ont une valeur directe :
- rappel d’une séance lorsqu’elle possède un horaire précis et que l’utilisateur a activé « Rappels de séance » : un seul rappel, 30 minutes avant, sans personnalisation du délai dans le MVP ;
- rappel du bilan hebdomadaire ;
- interactions sociales directement adressées.


Une séance « À placer » ou une séance non renseignée apparaît d’abord dans « À faire » dans l’application. Des relances push supplémentaires ne sont pas requises dans le MVP.


Liste initiale d’activités
Prévoir une liste courte inspirée des activités déjà utilisées dans le protocole :
- marche / randonnée ;
- course ;
- vélo ;
- renforcement / musculation ;
- fitness / cours collectif ;
- natation ;
- sport collectif ;
- sport de raquette ;
- danse ;
- sport de combat ;
- mobilité / yoga ;
- autre / activité personnalisée.


Cette liste n’est pas une taxonomie sportive exhaustive. La recherche et l’activité personnalisée permettent de couvrir le reste.


Export des données
Le MVP peut proposer un export structuré JSON comme format de référence, car il conserve correctement les objets imbriqués de Myrte. Un export CSV complémentaire pourra être ajouté plus tard pour certaines listes simples, mais n’est pas nécessaire avant les tests.


163. Décisions pré-Figma désormais arbitrées


Les anciens points ouverts ont été tranchés dans les sections 165 à 170 : règle de détection des tendances, microcopie centrale, stack et authentification, Web Push, brouillons locaux et fréquence des formulaires externes. Les paramètres techniques de détail pourront encore évoluer lors de l’implémentation, mais ils ne constituent plus des zones fonctionnelles indécises.


164. État de sortie de la revue pré-Figma


À l’issue de cette revue :
- aucune contradiction majeure connue ne bloque la conception ;
- les fonctions centrales H1 et H2 sont séparées des extensions de confort ;
- les états de séance disposent d’un modèle cohérent ;
- la navigation mobile est stabilisée ;
- le périmètre PWA / notifications est raisonnable ;
- la confidentialité est simplifiée sans supprimer le contrôle utilisateur ;
- les principaux écrans mobile et desktop sont spécifiés ;
- les cas vides, erreurs, chargement, clair / sombre et accessibilité sont prévus.


Le cahier des charges peut maintenant être considéré comme prêt pour un audit externe UX / UI / accessibilité et pour la création des premières maquettes Figma. Toute nouvelle fonctionnalité proposée après ce jalon doit être traitée comme une évolution et non ajoutée automatiquement au MVP.


165. Tendances — règle de détection verrouillée pour le MVP


La littérature sur les interventions numériques adaptatives soutient l’usage de règles de décision explicites et de variables contextuelles, mais ne fournit pas de seuil universel applicable au cas de Myrte. Le seuil ci-dessous est donc une règle produit transparente à tester pendant l’expérimentation et non un seuil scientifique présenté comme validé.


Fenêtre d’analyse
- fenêtre glissante de 42 jours, soit 6 semaines ;
- aucune tendance automatique avant au moins 21 jours d’utilisation ;
- calcul principal après le bilan hebdomadaire et lors de l’ouverture de Suivi > Tendances, pas après chaque saisie de séance.


Type A — raison récurrente
Une raison peut produire un constat lorsqu’elle a été choisie comme raison principale au moins 3 fois sur les 42 derniers jours, sur au moins 2 semaines distinctes.


Le wording reste factuel et fondé sur le nombre observé. Exemple : « La fatigue a été indiquée comme raison principale 3 fois sur les 6 dernières semaines. » Ne pas écrire « la fatigue vous empêche souvent de pratiquer ».


Type B — contexte de planification récurrent
Pour un contexte comparable — par exemple même moment de journée ou même jour — Myrte exige au moins 4 séances prévues dans la fenêtre de 42 jours.


Un constat peut apparaître si au moins 3 de ces 4 séances, soit 75 % ou plus avec un minimum absolu de 3 occurrences, présentent le même motif général :
- réalisées comme prévu ; ou
- déplacées / annulées / adaptées de manière cohérente avec le contexte analysé.


Le constat affiche toujours le numérateur et le dénominateur. Exemple : « 3 de vos 4 séances prévues le soir ont été déplacées au cours des 6 dernières semaines. »


Dans le premier MVP, les tendances automatiques portent prioritairement sur l’organisation et les raisons d’écart. Le ressenti, la pratique avec quelqu’un ou d’autres variables restent consultables mais ne servent pas à générer des conclusions automatiques afin d’éviter les interprétations causales fragiles.


Gestion de la répétition
- une seule nouvelle tendance est mise en avant à la fois sur l’Accueil ;
- une tendance marquée « Pas pertinent » n’est pas reproposée pendant 6 semaines, sauf changement net du motif ;
- « Je ne sais pas encore » permet une nouvelle présentation après au moins 2 semaines si le motif persiste ;
- une tendance déjà jugée pertinente reste consultable dans Suivi mais n’est pas remontée de façon répétitive ;
- une tendance ayant conduit à un ajustement est marquée comme telle sans prétendre que l’ajustement a causé un résultat ultérieur.


Le moteur doit pouvoir expliquer « Sur quoi cela repose » en listant les occurrences prises en compte. Aucune tendance ne doit être produite par un modèle opaque dans le MVP.


166. Microcopie — règles et libellés de référence


Myrte vouvoie l’utilisateur dans toute l’interface. Le ton est calme, concret, adulte et non culpabilisant. Éviter les points d’exclamation, les slogans motivationnels génériques, « échec », « séance manquée », « retard », « série », « performance » et toute formulation qui fait d’un planning modifié une faute.


Identité
- « Myrte — Bouger à son rythme. »
- présentation courte : « Organisez votre pratique autour de votre quotidien, observez ce qui se passe réellement et ajustez si vous en avez envie. Myrte n’est pas un programme d’entraînement. »


Repères
- « Minimum réaliste » : « Le rythme que vous aimeriez essayer de préserver même pendant une semaine compliquée. »
- « Rythme normal » : « Le rythme qui vous semblerait satisfaisant pendant une semaine habituelle. »


Planning
- « Ajouter une séance » ;
- « Jour + heure » ;
- « Jour uniquement » ;
- « À placer dans la semaine » ;
- état sans contenu : « Rien de prévu pour le moment. » ;
- séance passée sans résultat : « À renseigner » ;
- action : « Comment cette séance s’est-elle passée ? ».


Réponses post-séance
- « Réalisée comme prévu » ;
- « Réalisée avec adaptation » ;
- « Déplacée » ;
- « Annulée ».


Ressenti
Question : « Comment vous êtes-vous senti juste après la séance ? »
Échelle -5 à +5 avec repères verbaux : -5 Très mal, -3 Mal, -1 Plutôt mal, 0 Neutre, +1 Plutôt bien, +3 Bien, +5 Très bien. Les valeurs intermédiaires restent sélectionnables sans nécessiter un libellé différent pour chaque point.


Bilan
- « Qu’est-ce qui vous a aidé ou compliqué votre pratique cette semaine ? »
- « Souhaitez-vous changer quelque chose pour la semaine prochaine ? »
- réponses : « Oui », « Non, je garde comme ça », « Je ne sais pas encore ».


Tendances
- label : « Observation » ;
- question : « Est-ce que ce constat vous paraît pertinent ? » ;
- réponses : « Oui », « Pas vraiment », « Je ne sais pas encore » ;
- action : « Voir sur quoi cela repose » ;
- ajustement : « Souhaitez-vous changer quelque chose ? ».


Social
- « Ajouter quelqu’un » ;
- « Ami » / « Ami proche » ;
- « Encourager » ;
- « J’aurais bien besoin d’un encouragement » ;
- « Envoyer la demande » ;
- « Ce que vous partagez avec cette personne » ;
- « Vérifier ce que voit cette personne ».


PWA et notifications
- « Installer Myrte sur cet appareil » ;
- « Activer les notifications » ;
- « Plus tard » ;
- « Les notifications sont bloquées dans votre navigateur ou votre appareil. » ;
- « Une nouvelle version de Myrte est disponible. » / « Mettre à jour ».


Feedback et erreurs
- succès simple : « Séance ajoutée », « Séance enregistrée », « Bilan enregistré » ;
- réseau : « Impossible d’enregistrer pour le moment. Votre saisie est conservée sur cet appareil. » ;
- accès retiré : « Cette information n’est plus disponible. » ;
- hors ligne : « Vous êtes hors ligne. Les actions nécessitant une connexion sont temporairement indisponibles. »


La microcopie pourra encore être polie pendant les tests, mais les termes fonctionnels ci-dessus constituent le vocabulaire de référence à utiliser dans Figma et dans le code.


167. Stack technique et authentification — décision de référence


Architecture retenue pour le MVP : application web SPA/PWA en TypeScript avec backend Supabase.


Frontend
- React + TypeScript ;
- Vite pour le build ;
- React Router pour la navigation ;
- TanStack Query pour les données serveur, l’invalidation et les états de requête ;
- React Hook Form + Zod pour les formulaires et validations ;
- composants HTML natifs en priorité ; Radix Primitives comme unique bibliothèque générale de primitives accessibles lorsque le comportement natif est insuffisant ;
- design tokens en variables CSS + CSS Modules natifs Vite ; pas de Tailwind, Sass/Less ou CSS-in-JS dans le MVP ;
- pas de Redux prévu : privilégier état local, contexte ciblé et cache serveur ;
- pas de kit de composants pré-stylé type Material UI, Chakra, Ant Design ou shadcn/ui comme source de DA ; packages/ui est construit à partir de Figma et des primitives accessibles ;
- pas de bibliothèque générale d’animation : transitions CSS légères + prefers-reduced-motion ;
- contrôles date/heure natifs au MVP sauf justification UX explicite issue de l’audit/Figma.


PWA
- vite-plugin-pwa ;
- stratégie injectManifest afin de conserver un service worker personnalisé pour le Web Push et le comportement de cache ;
- mise à jour par prompt utilisateur plutôt que rechargement automatique lorsque des formulaires peuvent être en cours.


Backend
- Supabase Postgres ;
- région Supabase retenue : West EU (Paris) / eu-west-3 pour staging et production tant qu’elle reste disponible lors de la création ;
- Supabase Auth ;
- Row Level Security sur toutes les tables exposées ;
- Edge Functions pour les opérations serveur sensibles et l’envoi de notifications ;
- Supabase Cron pour les rappels planifiés ;
- migrations SQL versionnées et tests des règles RLS.


Authentification
- e-mail + mot de passe pour le MVP ;
- vérification de l’adresse e-mail ;
- récupération de mot de passe ;
- pas de Google / Apple / Facebook login dans le MVP ;
- un nom affiché et un identifiant social unique peuvent être définis pour le Cercle ;
- pendant l’expérimentation, un lien ou code d’accès peut permettre d’identifier les comptes participants sans intégrer la recherche publique au produit.


La clé de service Supabase et tous les secrets restent exclusivement côté serveur. Le navigateur n’utilise que la clé publique prévue pour le client et l’accès aux données est borné par les grants et les politiques RLS.


Hébergement frontend recommandé : Netlify, adapté au déploiement d’une SPA Vite/PWA et déjà cohérent avec les habitudes de déploiement du projet. Le backend et les données restent gérés par Supabase.


Les versions exactes des dépendances sont choisies sur leurs versions stables au démarrage du dépôt puis verrouillées dans le lockfile ; le cahier des charges ne fige pas un numéro de version voué à devenir rapidement obsolète.


168. Web Push — architecture retenue


Myrte utilise le Web Push standard du navigateur plutôt qu’un service de notification propriétaire imposé à tous les clients.


Architecture :
- Push API + Notifications API ;
- service worker personnalisé ;
- clés VAPID ;
- une souscription par appareil / installation ;
- table serveur push_subscriptions liée au compte ;
- endpoint, clés de chiffrement, date de création, dernière validation et état de révocation ;
- les abonnements push ne sont jamais exposés aux autres utilisateurs ;
- la clé privée VAPID est conservée uniquement dans les secrets serveur.


Envoi
- Edge Function dédiée ;
- rappels programmés recherchés par un job Cron toutes les 5 minutes ;
- filtrage des préférences et plages de silence côté serveur avant envoi ;
- suppression / désactivation propre des abonnements invalides ;
- deep link vers l’écran concerné.


Permission
La permission système est demandée uniquement après une action explicite de l’utilisateur et après une pré-explication Myrte. Sur iPhone / iPad, Myrte guide d’abord l’installation sur l’écran d’accueil lorsque ce contexte est nécessaire aux notifications Web Push.


Le contenu des notifications reste minimal et ne révèle pas de ressenti, de raison d’annulation ou d’autre information personnelle sur l’écran verrouillé.


Le support Declarative Web Push de WebKit pourra être utilisé plus tard comme amélioration, mais le MVP reste fondé sur le Web Push standard interopérable.


169. Brouillons locaux et comportement hors ligne — décision retenue


IndexedDB est retenu pour la conservation temporaire des saisies non enregistrées, via Dexie pour réduire la complexité et fiabiliser les transactions.


Le stockage local ne devient pas une copie permanente de la base Myrte.


Données locales autorisées dans le MVP :
- formulaire de création / modification de séance en cours ;
- saisie post-séance non enregistrée ;
- bilan hebdomadaire en cours ;
- éventuellement message de demande de soutien en cours avant envoi.


Règles :
- chaque brouillon est associé au compte courant et à son type ;
- suppression immédiate après enregistrement serveur confirmé ;
- suppression lors de la déconnexion ou du changement de compte ;
- expiration automatique après 7 jours sans modification ;
- effacement avec la suppression du compte ;
- pas de mise en cache persistante par défaut des données sociales, ressentis historiques ou historiques complets.


Si l’utilisateur tente d’enregistrer hors ligne, Myrte conserve le brouillon mais n’affiche pas l’action comme synchronisée. Le MVP ne met pas en place de file complexe de mutations synchronisées automatiquement en arrière-plan : après le retour du réseau, l’utilisateur peut reprendre puis enregistrer, avec les données préservées.


Le service worker met principalement en cache l’app shell et les ressources statiques versionnées. Les requêtes authentifiées et les données personnelles utilisent le serveur comme source de vérité.


170. Fréquence des formulaires et contacts de recherche — protocole produit verrouillé


Objectif : ne pas dupliquer dans Google Forms ce que Myrte collecte déjà nativement et limiter la charge participant.


Avant l’accès à Myrte — T0
Un seul formulaire externe principal :
- notice participant ;
- deux consentements obligatoires et non précochés ;
- questionnaire initial.


Le formulaire peut être organisé en sections afin que le questionnaire ne soit accessible qu’après les consentements nécessaires.


Entretiens
Le protocole conserve trois entretiens semi-directifs :
- entretien initial autour du démarrage de l’utilisation ;
- entretien intermédiaire entre la 4e et la 6e semaine ;
- entretien final entre la 8e et la 12e semaine.


Ces entretiens ne sont pas remplacés par des formulaires externes. L’espace Étude peut rappeler leur existence, faciliter l’organisation ou fournir les informations pratiques.


Chaque semaine
Aucun Google Form hebdomadaire. Le bilan natif Myrte constitue le check-in régulier avec les deux questions prévues. Cela évite une double saisie et permet de tester le produit lui-même.


Fin d’étude
Aucun questionnaire externe supplémentaire n’est imposé dans le protocole actuel : l’entretien final constitue la collecte qualitative finale. Si un futur besoin méthodologique justifie un questionnaire final standardisé, il devra être ajouté explicitement au protocole et au Livrable 2 plutôt que glissé dans le produit sans justification.


L’espace Étude sert donc principalement à :
- rappeler les entretiens ou actions de recherche attendues ;
- fournir notice, contact et informations pratiques ;
- montrer la version Myrte testée ;
- ouvrir un formulaire externe uniquement lorsqu’un vrai formulaire du protocole existe.


171. État des décisions avant audit design


Les six décisions précédemment laissées ouvertes sont désormais suffisamment verrouillées pour l’audit et Figma :
- seuil des tendances : règle explicite sur 6 semaines ;
- microcopie : vocabulaire et ton de référence définis ;
- stack / authentification : React + Vite + TypeScript + Supabase, e-mail / mot de passe ;
- Web Push : standard Web Push + VAPID + service worker + Edge Functions / Cron ;
- brouillons : IndexedDB / Dexie, temporaires et limités ;
- formulaires externes : T0 uniquement dans le protocole actuel, bilans hebdomadaires natifs et trois entretiens.


Ces choix peuvent être affinés à la marge après tests ou contraintes d’implémentation, mais aucune de ces décisions ne doit désormais bloquer le démarrage de Figma.


172. Référence technique — modèle métier


Un document technique dédié a été créé : « Myrte — Modèle de données et règles métier — v0.1 ».


Il devient la source de référence pour la traduction du cahier des charges en objets métier, machine d’état des séances, règles d’intégrité, modèle social, confidentialité serveur, instrumentation de l’étude et préparation des politiques RLS.


Décision structurante confirmée : une séance est un objet durable séparant planification, événements de déplacement/report et résultat final. Les interfaces Figma doivent respecter ce modèle et ne jamais traiter un déplacement comme une deuxième séance ou comme un résultat final définitif.


Le cahier des charges reste la source de vérité fonctionnelle/UI ; le document technique devient la source de vérité métier/architecture avant SQL.


173. Interface d’administration / recherche — périmètre


Une interface dédiée sur ordinateur est ajoutée au cahier des charges pour le suivi de l’expérimentation et l’exploitation du produit.


Cette interface n’est pas une partie de l’expérience utilisateur normale. Elle est réservée à un rôle autorisé et doit être pensée d’abord pour desktop.


Objectifs :
- vérifier que l’expérimentation se déroule correctement ;
- suivre l’activité globale sans devoir consulter manuellement chaque compte ;
- repérer les participants inactifs, les actions de recherche en attente ou les erreurs techniques ;
- consulter les données structurées nécessaires à l’analyse H1/H2 ;
- contrôler la version de Myrte utilisée ;
- préparer des exports pseudonymisés ;
- suivre l’état technique du service.


L’interface ne doit pas devenir un outil de surveillance détaillée des utilisateurs.


174. Navigation admin desktop


Navigation latérale dédiée :
- Vue d’ensemble ;
- Participants ;
- Activité ;
- Bilans et tendances ;
- Social / H2 ;
- Étude ;
- Technique ;
- Exports ;
- Paramètres admin.


L’espace admin doit être visuellement distinct de l’application utilisateur, tout en restant cohérent avec l’identité Myrte.


Il n’est pas nécessaire de créer une version mobile complète. Une version responsive minimale peut permettre une consultation d’urgence, mais la référence est 1440 px desktop.


175. Tableau de bord admin — vue d’ensemble


Le dashboard doit répondre rapidement à :
- combien de participants sont actuellement inscrits ;
- combien ont terminé l’onboarding ;
- combien ont utilisé Myrte récemment ;
- combien ont une action d’étude en attente ;
- combien de bilans sont attendus / réalisés ;
- combien de séances ont été créées / renseignées sur la période ;
- combien de tendances ont été générées ;
- combien d’encouragements / demandes de soutien ont eu lieu ;
- quelle version de Myrte est utilisée ;
- existe-t-il des erreurs ou incidents techniques récents.


Les indicateurs sont descriptifs, pas des scores de performance.


Filtres principaux :
- période ;
- version de l’application ;
- statut participant ;
- éventuellement cohorte si plusieurs vagues de test existent.


176. Participants — liste admin


La liste principale utilise en priorité le code pseudonymisé participant.


Colonnes possibles :
- code participant ;
- statut : actif / retiré / terminé ;
- date d’entrée ;
- dernière activité ;
- version actuelle ;
- onboarding terminé ;
- nombre de semaines d’utilisation ;
- bilan de la semaine : fait / à faire ;
- entretien initial / intermédiaire / final ;
- éventuel indicateur technique nécessitant une action.


Éviter d’afficher l’e-mail en permanence. Il peut rester accessible dans une zone séparée uniquement si nécessaire à la gestion du compte ou du recrutement.


Recherche par code participant prioritaire.


177. Fiche participant admin


La fiche participant regroupe les informations nécessaires au suivi du protocole, sans exposer par défaut les contenus privés non utiles.


Blocs recommandés :
1. statut expérimentation ;
2. chronologie d’utilisation ;
3. activité structurée ;
4. bilans ;
5. tendances ;
6. ajustements ;
7. interactions sociales structurées utiles à H2 ;
8. actions Étude ;
9. version Myrte ;
10. incidents techniques éventuels.


Activité structurée :
- nombre de séances prévues ;
- séances réalisées comme prévu ;
- adaptées ;
- annulées ;
- spontanées ;
- événements de report ;
- raisons codées ;
- Feeling Scale ;
- dates / périodes utiles.


H2 :
- nombre d’encouragements envoyés / reçus ;
- demandes de soutien envoyées / reçues ;
- relations sociales actives ;
- pas de lecture automatique du contenu libre des messages dans le dashboard.


Les textes libres personnels ne sont pas affichés par défaut dans cette fiche.


178. Vue Activité / H1


Permet d’observer l’évolution d’un participant ou de l’ensemble de la cohorte.


Visualisations possibles :
- séances planifiées vs réellement réalisées par semaine ;
- adaptations par semaine ;
- reports / annulations ;
- raisons principales ;
- évolution du rythme réel ;
- réponses Feeling Scale sous forme descriptive ;
- ajustements décidés après bilan ou tendance.


Règles :
- pas de « score d’adhésion » ;
- pas de taux de réussite présenté comme jugement ;
- les graphiques doivent rester descriptifs ;
- possibilité d’ouvrir les événements utilisés dans une tendance.


179. Vue Social / H2


Objectif : permettre l’analyse du mécanisme de soutien sans exposer inutilement les conversations.


Indicateurs :
- nombre de relations acceptées ;
- Amis proches déclarés ;
- encouragements envoyés / reçus ;
- demandes de soutien envoyées ;
- demandes ayant reçu une réponse ;
- délais de réponse si utile et justifié ;
- évolution dans le temps.


Ne pas afficher :
- classement des participants les plus sociaux ;
- contenu libre complet des messages dans la vue globale ;
- graphe social public ou exportable sans nécessité de recherche.


180. Vue Étude


Cette section permet de suivre le protocole :
- participants inclus ;
- consentement enregistré / statut vérifié ;
- questionnaire initial ;
- entretien initial ;
- entretien intermédiaire ;
- entretien final ;
- retrait éventuel ;
- version Myrte utilisée pendant chaque phase.


Actions possibles :
- marquer manuellement une étape comme réalisée lorsque nécessaire ;
- ajouter une note administrative séparée des données produit ;
- ouvrir le lien vers l’outil externe concerné ;
- filtrer les participants ayant une étape en retard.


Les notes administratives de suivi ne doivent pas apparaître dans l’application utilisateur.


181. Vue Technique


Afficher uniquement les éléments utiles à l’exploitation :
- version frontend déployée ;
- version / migration de base ;
- dernières migrations ;
- état général de la base et des fonctions si accessible ;
- nombre d’erreurs récentes ;
- erreurs de push ;
- abonnements push invalides ;
- jobs planifiés en erreur ;
- éventuellement consommation des quotas fournisseur.


Ne pas réinventer un outil complet d’observabilité si Netlify / Supabase fournissent déjà l’information. L’interface peut lier vers les consoles externes pour le détail.


182. Exports admin


Prévoir :
- export de recherche pseudonymisé ;
- export par période ;
- export par participant ;
- export global cohorte ;
- JSON comme format de référence ;
- CSV pour certaines tables analytiques si cela facilite l’analyse.


Les exports de recherche ne contiennent pas l’e-mail par défaut.


Le fichier doit inclure :
- version du schéma d’export ;
- date de génération ;
- version de l’algorithme de tendances ;
- période couverte.


183. Alertes admin


Les alertes admin doivent rester peu nombreuses et actionnables.


Exemples :
- participant sans aucune activité depuis plusieurs jours pendant une phase active ;
- bilan attendu non réalisé ;
- entretien / action Étude à organiser ;
- erreur répétée d’enregistrement ;
- fonction ou job serveur en échec ;
- abonnement push invalide ;
- erreur de migration.


Une alerte ne doit pas qualifier un participant de « mauvais utilisateur » ou déclencher automatiquement une relance humaine.


184. Sécurité de l’interface admin


Exigences :
- route / application inaccessible sans rôle admin explicite ;
- aucune sécurité fondée uniquement sur le masquage de l’interface ;
- contrôle serveur / RLS obligatoire ;
- MFA obligatoire pour les comptes admin avant toute utilisation avec des données réelles ;
- session admin courte ou réauthentification pour les actions sensibles ;
- journal des actions administratives sensibles ;
- aucun secret technique affiché dans le navigateur ;
- pas de partage d’un compte admin entre plusieurs personnes.


Actions sensibles nécessitant confirmation :
- retrait / suppression d’un participant ;
- export complet ;
- changement de statut de recherche ;
- suppression de données ;
- toute opération pouvant modifier le protocole.


185. Journal d’audit admin


Prévoir une trace séparée pour les actions administratives sensibles :
- admin_user_id ;
- action_type ;
- target_type ;
- target_id pseudonymisé si possible ;
- timestamp ;
- métadonnées techniques minimales.


Ne pas journaliser le contenu des notes, ressentis ou messages privés.


186. Périmètre MVP admin


MUST :
- authentification admin sécurisée ;
- dashboard cohorte ;
- liste participants ;
- fiche participant structurée ;
- suivi Étude ;
- vue H1 descriptive ;
- vue H2 descriptive ;
- export pseudonymisé ;
- version de l’application ;
- erreurs techniques essentielles.


SHOULD :
- graphiques de période ;
- filtres avancés ;
- alertes actionnables ;
- historique admin ;
- état des notifications / jobs.


COULD :
- temps réel poussé ;
- comparaison de cohortes ;
- annotations de recherche enrichies ;
- dashboards personnalisables.


WON’T :
- lecture générale de tous les messages privés ;
- modification manuelle arbitraire des données sportives d’un participant ;
- surveillance temps réel de chaque action ;
- scoring ou classement des participants ;
- impersonation complète d’un utilisateur.


187. Principe « en direct »


« Voir les informations en direct » signifie :
- données rafraîchies automatiquement lorsque cela apporte une vraie valeur ;
- nouvelles séances / bilans / événements visibles sans recharger manuellement si le coût reste faible ;
- état des actions Étude actualisé rapidement ;
- erreurs importantes visibles rapidement.


Cela ne signifie pas diffuser chaque clic en temps réel.


Pour le MVP, un rafraîchissement automatique périodique ou l’utilisation ciblée de Supabase Realtime sur quelques tables peut suffire. Le choix sera fait en privilégiant simplicité, coût et fiabilité.


188. Écrans Figma admin à prévoir plus tard


Frames desktop prioritaires :
- Admin — Vue d’ensemble ;
- Admin — Participants ;
- Admin — Fiche participant ;
- Admin — H1 / Activité ;
- Admin — H2 / Social ;
- Admin — Étude ;
- Admin — Exports ;
- Admin — Technique / erreurs ;
- Admin — état vide ;
- Admin — erreur ;
- Admin — chargement ;
- Admin — dark mode si le thème est commun à l’application.


L’interface admin doit privilégier la densité utile d’un outil de travail sur ordinateur, tout en restant lisible et accessible.




189. Référence technique — schéma Supabase


Un document technique supplémentaire devient la référence de l’implémentation backend :
« Myrte — Schéma Supabase, RLS et architecture backend — v0.1 ».


Il détaille les tables PostgreSQL, enums, contraintes, index, cascades, vues sociales, vues admin, fonctions transactionnelles, stratégie RLS, instrumentation de l’étude et ordre des migrations.


Conséquences fonctionnelles confirmées :
- une séance spontanée possède un résultat explicite distinct ;
- le blocage social est directionnel et prioritaire ;
- les données sociales sont servies par des vues contrôlées et non par lecture des tables privées ;
- le participant de recherche possède un identifiant pseudonymisé indépendant du cycle de vie du compte produit ;
- l’admin desktop travaille principalement avec participant_code ;
- le passage Supabase Free → Pro ne nécessite pas de changement de modèle.


Le cahier des charges reste la source de vérité produit / UX. Le schéma Supabase devient la source de vérité relationnelle avant migrations.




190. Référence qualité — critères d’acceptation et instrumentation


Un document dédié a été créé : « Myrte — Critères d’acceptation, QA et instrumentation — v0.1 ».


Il fixe les critères de validation fonctionnelle, sécurité, accessibilité, PWA, responsive, administration et protocole de recherche. Il décrit également la whitelist des événements de recherche utiles à H1/H2 ou au suivi du protocole, en distinguant les indicateurs liés aux hypothèses des événements de contexte technique, ainsi que les données explicitement exclues de l’analytics.


Une fonctionnalité n’est plus considérée terminée parce qu’elle s’affiche : elle doit satisfaire son parcours nominal, ses états erreur / vide / chargement, ses permissions serveur, son accessibilité et son instrumentation lorsqu’elle est utile au protocole.


Le Go/No-Go avant expérimentation dépend notamment des tests RLS, de l’export recherche, de la suppression de compte, de la sauvegarde, du SMTP/Auth, de la stabilité PWA, de l’absence de perte de saisie et de la bonne attribution des données pseudonymisées.


191. Cycle de vie des données et sauvegardes


Un document dédié a été créé : « Myrte — Cycle de vie des données, sauvegardes et restauration — v0.1 ».


Il précise le traitement des brouillons, suppressions, relations, données Étude, exports, sauvegardes et restaurations.


Décisions fonctionnelles confirmées :
- retrait de l’étude et suppression du compte sont deux actions distinctes ;
- la suppression d’une donnée produit ne doit pas être contournée uniquement pour conserver des statistiques ;
- l’export utilisateur et l’export recherche sont deux objets différents ;
- aucune donnée réelle ne doit être copiée en staging ;
- les dumps de production sont chiffrés et hors Git ;
- une sauvegarde doit être réellement testée en restauration avant l’expérimentation.


Les durées finales de conservation liées à la recherche seront verrouillées avec la notice participant avant le lancement des tests.




192. Privacy-by-design — minimisation renforcée


Un document dédié a été créé : « Myrte — Confidentialité, RGPD et minimisation des données — v0.1 ».


Décision fonctionnelle importante : Myrte ne sollicite pas volontairement de donnée médicale ou de santé détaillée. La catégorie explicite « douleur / gêne / état physique » est retirée du catalogue de raisons et remplacée par « Je ne me sentais pas en condition », formulation volontairement générale.


Les champs de texte libre pertinents affichent une consigne du type : « Évitez d’indiquer des informations médicales ou de santé détaillées. » Leur contenu n’est pas envoyé dans l’analytics, n’est pas exposé à l’admin par défaut et reste privé sauf règle explicite déjà prévue.


Myrte ne transforme jamais fatigue, Feeling Scale ou autres données comportementales en diagnostic, score de santé ou inférence médicale.


Avant l’expérimentation, la qualification finale du traitement et les documents d’information doivent être validés avec l’établissement / DPO / référent compétent si disponible.


193. Catalogue de raisons — version privacy-by-design


Catalogue de référence :
- temps / emploi du temps ;
- imprévu ;
- fatigue / énergie ;
- manque d’envie / motivation ;
- météo ;
- matériel / lieu / transport ;
- opportunité différente / activité avec quelqu’un ;
- choix personnel de faire autrement ;
- je ne me sentais pas en condition ;
- autre.


Aucune sous-question médicale n’est demandée derrière « Je ne me sentais pas en condition ».


194. Documents participant / consentement — brouillon


Un document de travail a été créé :
« Myrte — Brouillons notice participant, consentement et confidentialité — v0.1 ».


Il prépare :
- notice courte ;
- notice complète ;
- structure T0 ;
- accord de participation ;
- consentement RGPD distinct si cette base légale est confirmée ;
- consentement audio facultatif séparé ;
- parcours retrait étude ;
- politique de confidentialité produit ;
- microcopies privacy.


Ce document est explicitement NON DIFFUSABLE en l’état.


Avant expérimentation, doivent être validés :
- responsable du traitement ;
- base(s) légale(s) ;
- DPO / contact ;
- sous-traitants / transferts ;
- durées ;
- effet du retrait ;
- droits applicables.


La structure fonctionnelle du T0 conserve deux choix séparés et non précochés pour distinguer participation à l’étude et traitement RGPD lorsque cette distinction est juridiquement applicable. L’audio reste toujours un choix séparé et facultatif.