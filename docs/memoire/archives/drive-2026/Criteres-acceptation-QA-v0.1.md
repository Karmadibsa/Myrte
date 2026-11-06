# Copie documentaire — Myrte — Critères d’acceptation, QA et instrumentation — v0.1

Source modifiable : https://docs.google.com/document/d/149EIWfE7l0DJ1Kql1FoDJ-O5GsXO_A7TKoDOKtnnIq8/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — CRITÈRES D’ACCEPTATION, QA ET INSTRUMENTATION — v0.1


Statut : référence qualité avant Figma final et développement
Date : 5 octobre 2026


Objectif


Ce document définit :
- ce qui doit être vrai pour considérer le MVP fonctionnel ;
- les tests fonctionnels, sécurité, accessibilité, PWA et responsive à prévoir ;
- les critères de validation de H1/H2 ;
- les événements de recherche réellement utiles ;
- ce qui ne doit pas être collecté.


1. Philosophie QA


Un écran ou une fonction n’est pas « terminé » parce qu’il s’affiche.


Une fonction est terminée si :
- son parcours nominal fonctionne ;
- ses erreurs sont gérées ;
- son état vide est cohérent ;
- son chargement est compréhensible ;
- les permissions serveur sont correctes ;
- le clavier et le mobile sont utilisables ;
- aucune donnée privée n’est exposée ;
- les événements de recherche nécessaires sont produits sans surcollecte.


2. Niveaux de tests


A. Unitaires
- fonctions métier pures ;
- calculs de tendances ;
- formatage des périodes ;
- résolution de permissions lorsque testable côté code.


B. Base / intégration
- contraintes SQL ;
- transactions RPC ;
- cascades ;
- RLS ;
- vues sociales ;
- vues admin.


C. E2E
- parcours utilisateur complets ;
- auth ;
- onboarding ;
- séances ;
- bilans ;
- Cercle ;
- paramètres ;
- étude ;
- admin.


D. Accessibilité
- clavier ;
- focus ;
- labels ;
- lecteurs d’écran ;
- contrastes ;
- zoom ;
- reduced motion.


E. PWA
- installation ;
- mise à jour ;
- hors ligne minimal ;
- notifications ;
- retour réseau.


3. Authentification


AC-AUTH-01
Un utilisateur peut créer un compte avec e-mail et mot de passe valides.


AC-AUTH-02
Un compte non vérifié suit le parcours prévu de vérification sans entrer dans un état bloqué sans explication.


AC-AUTH-03
La récupération de mot de passe ne révèle pas si un compte existe lorsque cela crée un risque d’énumération.


AC-AUTH-04
Une session valide évite une reconnexion inutile.


AC-AUTH-05
Après expiration de session, la reconnexion conserve le contexte lorsque cela est raisonnablement possible.


AC-AUTH-06
Aucun mot de passe ni token privé n’est enregistré dans les logs produit.


4. Onboarding


AC-ONB-01
L’utilisateur comprend que Myrte n’est pas un programme d’entraînement.


AC-ONB-02
Il peut définir situation, pourquoi, objectif, activités, minimum réaliste et rythme normal.


AC-ONB-03
minimum réaliste > rythme normal déclenche une erreur inline et empêche validation tant que l’incohérence subsiste.


AC-ONB-04
Toutes les valeurs restent modifiables après onboarding.


AC-ONB-05
Le Cercle et les réglages avancés ne sont pas imposés pendant l’onboarding.


AC-ONB-06
La première séance n’est pas obligatoire pour terminer : « Voir ma semaine » reste disponible.


5. Création d’une séance


AC-SES-01
Activité + niveau de planification suffisent.


AC-SES-02
Jour + heure exige une date et une heure.


AC-SES-03
Jour uniquement n’exige aucune heure.


AC-SES-04
À placer dans la semaine n’exige aucun jour précis.


AC-SES-05
Durée, distance et note restent facultatives.


AC-SES-06
Aucune valeur de durée/distance/heure n’est préremplie comme prescription sans action utilisateur.


AC-SES-07
Une erreur réseau ne crée pas de fausse confirmation.


AC-SES-08
Double clic / double submit ne crée pas deux séances.


6. Déplacement / report


AC-MOVE-01
Déplacer une séance conserve le même session_id.


AC-MOVE-02
Un SessionPlanningEvent est créé.


AC-MOVE-03
La planification courante reflète la nouvelle position.


AC-MOVE-04
Le résultat final reste null tant que la séance n’a pas été renseignée.


AC-MOVE-05
Un rappel programmé est annulé/reprogrammé dans la même opération transactionnelle.


AC-MOVE-06
Une séance peut être remise dans « À placer ».


AC-MOVE-07
L’historique ne compte jamais la séance déplacée comme deux séances.


7. Résultat post-séance


AC-RES-01
Une séance prévue propose :
- Réalisée comme prévu ;
- Réalisée avec adaptation ;
- Déplacée ;
- Annulée.


AC-RES-02
« Déplacée » renvoie la séance dans le cycle de planification et ne devient pas résultat final.


AC-RES-03
completed_adapted exige au moins une adaptation renseignée.


AC-RES-04
Une adaptation peut modifier durée, distance, activité, moment, intensité ressentie ou autre.


AC-RES-05
Une raison principale maximum.


AC-RES-06
Zéro à deux raisons secondaires.


AC-RES-07
Le texte libre est facultatif.


AC-RES-08
Feeling Scale seulement lorsqu’une activité a eu lieu.


AC-RES-09
Cancelled interdit Feeling Scale.


AC-RES-10
La correction d’un résultat ne produit pas de doublon.


8. Séance spontanée


AC-SPONT-01
Une activité non prévue peut être ajoutée après coup.


AC-SPONT-02
Elle ne reçoit aucun faux planned_date.


AC-SPONT-03
Elle est considérée comme réalisée, jamais comme anomalie.


AC-SPONT-04
Feeling Scale disponible.


AC-SPONT-05
Aucune raison d’écart demandée par défaut.


9. Ma semaine


AC-WEEK-01
Mobile utilise une liste verticale par jour et une zone À placer.


AC-WEEK-02
Un jour vide reste compact.


AC-WEEK-03
Un statut visible n’est jamais uniquement porté par la couleur.


AC-WEEK-04
Une séance passée non renseignée affiche « À renseigner ».


AC-WEEK-05
Toutes les cartes ouvrent la même fiche séance.


AC-WEEK-06
Desktop conserve la logique de liste et ne devient pas un calendrier horaire.


10. Accueil


AC-HOME-01
L’Accueil répond au minimum à :
- que se passe-t-il cette semaine ;
- quelle est la prochaine séance / action ;
- ai-je quelque chose à faire maintenant.


AC-HOME-02
Pas de score global, taux de réussite ou jauge rouge/verte.


AC-HOME-03
Maximum une tendance mise en avant.


AC-HOME-04
Bloc « À faire » n’apparaît que s’il existe une action réelle.


AC-HOME-05
Pas de dashboard rempli de métriques décoratives.


11. Bilan hebdomadaire


AC-REV-01
Snapshot factuel généré côté serveur.


AC-REV-02
Le snapshot distingue résultats finaux et reports.


AC-REV-03
Les deux questions du protocole sont présentes.


AC-REV-04
L’utilisateur peut répondre qu’il ne souhaite rien changer.


AC-REV-05
Un bilan terminé garde son snapshot historique.


AC-REV-06
Une modification ultérieure d’une séance ne réécrit pas silencieusement le bilan passé.


12. Tendances


AC-TREND-01
Aucune tendance avant 21 jours d’usage.


AC-TREND-02
Fenêtre de 42 jours.


AC-TREND-03
Raison récurrente : au moins 3 occurrences sur au moins 2 semaines.


AC-TREND-04
Contexte planning : au moins 4 situations comparables et 3 suivant le même motif.


AC-TREND-05
Toute tendance expose son numérateur/dénominateur ou ses occurrences.


AC-TREND-06
Aucune formulation causale injustifiée.


AC-TREND-07
Pas pertinent → suppression 6 semaines.


AC-TREND-08
Je ne sais pas encore → reproposition au plus tôt 2 semaines plus tard si motif persiste.


AC-TREND-09
Une tendance pertinente n’est pas poussée de manière répétitive.


AC-TREND-10
Aucune IA opaque nécessaire à la génération.


13. Ajustement


AC-ADJ-01
Myrte n’applique jamais automatiquement un changement de planning.


AC-ADJ-02
L’utilisateur peut garder son organisation.


AC-ADJ-03
Un ajustement effectivement choisi est historisé avec son origine.


AC-ADJ-04
Aucune causalité n’est déduite automatiquement entre ajustement et amélioration ultérieure.


14. Cercle — relation


AC-SOC-01
Aucune relation active sans acceptation.


AC-SOC-02
Pas d’annuaire public.


AC-SOC-03
Invitation par lien/code ou recherche identifiant exact.


AC-SOC-04
Une relation retirée révoque immédiatement les nouveaux accès.


AC-SOC-05
Blocage interdit lecture et nouvelle interaction dans les deux sens.


AC-SOC-06
Ami proche est directionnel.


15. Cercle — partage


AC-SHARE-01
Permission absente = privé.


AC-SHARE-02
Résolution :
session override > person override > preset Ami proche > preset Ami > privé.


AC-SHARE-03
Un contact social ne peut jamais SELECT directement une ligne privée contenant plus d’informations que son droit.


AC-SHARE-04
why_text, notes libres, bilans complets et tendances complètes restent privés dans MVP.


AC-SHARE-05
Ressenti / raisons / objectif nécessitent autorisation explicite.


AC-SHARE-06
Jour et heure planifiés sont permissions distinctes.


AC-SHARE-07
« Vérifier ce que voit cette personne » reflète les permissions serveur effectives.


16. Encouragements / H2


AC-H2-01
Un utilisateur peut envoyer un encouragement à une relation autorisée.


AC-H2-02
Un utilisateur peut demander explicitement du soutien à un ou plusieurs Amis proches autorisés.


AC-H2-03
Seuls les destinataires choisis voient la demande.


AC-H2-04
Pas de compteurs publics de popularité.


AC-H2-05
Pas de notification automatique pour annulation, mauvais ressenti ou rythme non atteint.


AC-H2-06
Une activité réalisée peut apparaître dans le Cercle sans push automatique.


17. Notifications


AC-NOTIF-01
Aucune permission système demandée au chargement initial.


AC-NOTIF-02
Pré-permission Myrte avant permission navigateur.


AC-NOTIF-03
Refus système n’empêche pas l’usage de Myrte.


AC-NOTIF-04
Permission bloquée affiche une aide sans boucle de redemande.


AC-NOTIF-05
Rappels noyau :
- séance avec heure précise ;
- bilan hebdomadaire ;
- interaction sociale adressée.


AC-NOTIF-06
Quiet hours respectées côté serveur.


AC-NOTIF-07
Notification n’expose pas de raison/ressenti sensible sur écran verrouillé.


AC-NOTIF-08
Abonnement invalide est désactivé/nettoyé.


18. PWA / hors ligne


AC-PWA-01
Application installable lorsque navigateur compatible.


AC-PWA-02
Installation jamais obligatoire.


AC-PWA-03
CTA masqué lorsqu’installée.


AC-PWA-04
Nouvelle version proposée sans reload forcé pendant une saisie.


AC-OFF-01
App shell déjà chargé reste disponible hors ligne.


AC-OFF-02
Brouillon de séance/bilan conservé localement.


AC-OFF-03
Hors ligne, aucune confirmation « Enregistré » côté serveur.


AC-OFF-04
Retour réseau permet de reprendre puis enregistrer.


AC-OFF-05
Brouillon supprimé après confirmation serveur.


AC-OFF-06
Brouillons expirent après 7 jours.


19. Profil / données


AC-DATA-01
Utilisateur peut comprendre les principales catégories de données stockées.


AC-DATA-02
Export JSON disponible.


AC-DATA-03
Suppression de compte accessible sans dark pattern.


AC-DATA-04
Suppression révoque Push et accès sociaux.


AC-DATA-05
Le traitement des données de recherche après suppression suit le consentement et protocole, pas une règle implicite.


20. Étude


AC-STUDY-01
Participant voit uniquement ses actions de recherche.


AC-STUDY-02
T0 externe : notice + consentements + questionnaire initial.


AC-STUDY-03
Pas de formulaire externe hebdomadaire.


AC-STUDY-04
Bilan hebdomadaire natif Myrte.


AC-STUDY-05
Trois entretiens :
- initial ;
- 4–6 semaines ;
- 8–12 semaines.


AC-STUDY-06
Une action externe n’est pas marquée terminée sans signal fiable ou confirmation.


21. Admin


AC-ADMIN-01
Admin inaccessible sans rôle serveur.


AC-ADMIN-02
service_role absente du navigateur.


AC-ADMIN-03
Dashboard privilégie participant_code.


AC-ADMIN-04
Pas de lecture générale des messages privés.


AC-ADMIN-05
Pas de classement des participants.


AC-ADMIN-06
Export recherche sans e-mail par défaut.


AC-ADMIN-07
Action sensible journalisée.


AC-ADMIN-08
Suppression / changement statut / export complet demandent confirmation.


AC-ADMIN-09
Polling 30–60 s suffit pour MVP ; Realtime seulement ciblé.


22. Responsive


Références :
- 360 ;
- 390/393 ;
- 768 ;
- 1024 ;
- 1440.


Tests minimum :
- aucune action inaccessible à 360 ;
- aucun texte tronqué critique ;
- zoom 200 % sans perte fonctionnelle ;
- desktop utilise l’espace sans modifier les concepts ;
- drawer se replie proprement sur écrans plus étroits.


23. Accessibilité


A11Y-01
Contraste texte normal >= 4.5:1.


A11Y-02
Texte large >= 3:1.


A11Y-03
Focus visible partout.


A11Y-04
Navigation clavier complète desktop.


A11Y-05
Aucune information uniquement par couleur.


A11Y-06
Labels visibles sur formulaires.


A11Y-07
Erreurs liées programmatiquement aux champs.


A11Y-08
Cibles tactiles proches de 44×44 px lorsque possible.


A11Y-09
Reduced motion respecté.


A11Y-10
Overlays fermables via Escape desktop et focus restauré.


A11Y-11
Feeling Scale entièrement utilisable clavier/lecteur d’écran.


A11Y-12
Dark mode respecte les mêmes exigences.


24. Sécurité


SEC-01
RLS activée sur toutes les tables utilisateur exposées.


SEC-02
Autre utilisateur sans relation : refus.


SEC-03
Relation sans permission : refus.


SEC-04
Override false : refus.


SEC-05
Block : refus total.


SEC-06
Utilisateur non auth : refus données privées.


SEC-07
Modification d’une donnée d’un autre utilisateur : refus.


SEC-08
Fonctions SECURITY DEFINER fixent search_path.


SEC-09
Secrets uniquement serveur.


SEC-10
Aucun token/secret dans logs.


SEC-11
Tests négatifs RLS automatisés.


SEC-12
Compte admin protégé par MFA AAL2 obligatoire avant toute utilisation avec des données réelles.


25. Performance — objectifs MVP


Pas de SLA artificiel, mais objectifs UX de développement sur connexion normale :


- navigation locale / shell : immédiate perceptuellement ;
- chargement d’une semaine simple : viser < 1 s côté réseau/backend hors latence extrême ;
- enregistrement séance : retour UI rapide avec état loading clair ;
- aucune requête N+1 évidente ;
- pagination pour historique long ;
- listes sociales bornées ;
- dashboard admin borné par période.


Tester avec 50 comptes de démonstration avant expérimentation si possible.


26. Compatibilité navigateur


Cible prioritaire :
- Chrome / Chromium récent ;
- Firefox récent ;
- Safari récent ;
- iOS Safari en contexte PWA lorsque Web Push testé.


Le produit essentiel doit rester utilisable sans installation PWA ni notifications.


27. Instrumentation H1 — données nécessaires


Question H1 :
la comparaison prévu / réel / contexte aide-t-elle à comprendre et ajuster son organisation ?


Données structurées utiles :
- séance planifiée ;
- précision de planification ;
- report ;
- résultat ;
- adaptation ;
- raison ;
- bilan hebdomadaire réalisé ;
- réponse « souhaite changer ? » ;
- ajustement appliqué ;
- tendance présentée ;
- réponse à tendance.


Signaux exploratoires :
- participant identifie mieux des raisons récurrentes ;
- participant identifie des créneaux plus ou moins compatibles ;
- participant réalise des ajustements de lui-même ;
- participant utilise « garder comme ça » lorsque rien ne nécessite changement ;
- participant est capable d’expliquer son organisation en entretien.


Ne pas réduire H1 à :
- plus de séances ;
- meilleur taux de conformité ;
- moins d’annulations.


28. Instrumentation H2 — données nécessaires


Question H2 :
un cercle choisi soutient-il motivation / continuité sans compétition ?


Données structurées :
- relation acceptée ;
- Ami proche ;
- encouragement envoyé/reçu ;
- demande de soutien ;
- réponse à demande ;
- usage / non-usage volontaire du Cercle.


À explorer en entretien :
- soutien perçu ;
- sentiment de pression éventuel ;
- utilité des encouragements ;
- raisons de ne pas utiliser le Cercle ;
- taille effective du cercle ;
- préférence pour certains proches.


Ne pas réduire H2 à :
- nombre d’amis ;
- nombre de réactions ;
- activité sociale élevée.


29. Product events autorisés


Whitelist stricte :
- onboarding_completed
- session_created
- session_rescheduled
- session_result_recorded
- session_adapted
- spontaneous_session_created
- weekly_review_completed
- trend_shown
- trend_marked_relevant
- trend_marked_not_relevant
- trend_marked_unsure
- adjustment_applied
- friendship_accepted
- encouragement_sent
- support_request_sent
- pwa_installed si fiable
- notifications_enabled si fiable
- study_action_completed si géré dans Myrte avec un signal fiable ou une confirmation explicite.
Les événements pwa_installed, notifications_enabled et study_action_completed décrivent le contexte technique ou protocolaire de l’expérimentation. Ils ne constituent pas, à eux seuls, des indicateurs directs de H1 ou H2.


30. Données explicitement exclues des événements analytics


- contenu why_text ;
- goal_text libre ;
- intention_note ;
- précision libre de raison ;
- réponse libre du bilan ;
- messages sociaux ;
- mot de passe ;
- tokens ;
- contenu de notification ;
- pages vues génériques ;
- clics génériques ;
- mouvements de souris ;
- frappe clavier ;
- localisation GPS.


31. Analyse descriptive prévue


Pas de statistique inférentielle nécessaire pour l’échantillon principal.


Pour chaque participant :
- chronologie synthétique ;
- prévu / réel par semaine ;
- reports / adaptations / annulations ;
- raisons principales ;
- bilans ;
- tendances présentées ;
- ajustements ;
- usage social ;
- verbatims entretiens.


Cohorte :
- fréquences descriptives ;
- médianes / étendues si utiles ;
- profils d’usage ;
- comparaison qualitative de trajectoires ;
- mise en relation prudente avec les entretiens.


32. Critère de réussite du MVP comme projet


Le MVP est considéré démontrable si :
- les parcours P1–P6, P8 et P9 fonctionnent ;
- 3–5 utilisateurs représentatifs minimum peuvent le tester ;
- le noyau ne nécessite pas intervention manuelle du développeur à chaque usage ;
- les données nécessaires à H1/H2 sont récupérables ;
- aucun problème de sécurité critique connu ;
- les états principaux mobile/desktop sont utilisables ;
- les participants comprennent les mécanismes sans explication constante.


33. Go / No-Go avant expérimentation


GO uniquement si :
- RLS testée ;
- export recherche validé ;
- suppression compte testée ;
- restauration / backup externe testable ;
- Auth + SMTP fonctionnels ;
- PWA stable ;
- aucune perte de brouillon connue sur parcours principal ;
- tendances vérifiées sur jeux de données synthétiques ;
- consentement / T0 finalisé ;
- admin permet de suivre le protocole ;
- version applicative enregistrée ;
- erreurs critiques corrigées.


NO-GO si :
- un utilisateur peut voir les données d’un autre sans permission ;
- séance déplacée dupliquée ;
- données de recherche non reliables au bon participant ;
- permissions de partage incohérentes ;
- perte fréquente de saisie ;
- Feeling Scale mal implémentée ;
- app inutilisable sans notifications ;
- absence de moyen d’exporter / sauvegarder les données d’étude.


34. Suite


Ce document doit être relu après :
- audit UX / UI ;
- Figma ;
- première migration SQL ;
- premier prototype fonctionnel.


Les critères ne doivent être assouplis que si une décision est explicitement justifiée et documentée.




35. Référence data lifecycle / backup


Le document « Myrte — Cycle de vie des données, sauvegardes et restauration — v0.1 » devient la référence pour les scénarios QA liés à :
- suppression compte ;
- retrait étude ;
- expiration brouillons ;
- purge logs / jobs ;
- backup ;
- restauration ;
- export utilisateur ;
- export recherche.


Avant expérimentation, un exercice réel de restauration devient un critère Go supplémentaire.




36. Jeu synthétique QA


Le document « Myrte — Jeu de données synthétique et scénarios de démonstration — v0.1 » fournit les fixtures de référence pour valider les critères du présent document.


Il contient notamment :
- tendance 3 reports sur 4 séances du soir ;
- raison fatigue 3 fois sur au moins 2 semaines ;
- semaine uniquement spontanée ;
- faible usage sans tendance ;
- demande de soutien ;
- permissions Ami / Ami proche / override ;
- suppression relation / blocage ;
- offline / session expirée ;
- notification reprogrammée ;
- PWA update ;
- Étude ;
- admin ;
- exports ;
- suppression compte.


Ces scénarios devront être transformés progressivement en tests automatiques.


37. Critères privacy-by-design supplémentaires


PRIV-01
Aucun écran ne sollicite diagnostic, pathologie, blessure détaillée, traitement ou autre donnée médicale non nécessaire.


PRIV-02
La raison « Je ne me sentais pas en condition » ne déclenche aucune sous-question médicale.


PRIV-03
Les champs libres pertinents affichent une consigne de ne pas saisir d’informations médicales ou de santé détaillées.


PRIV-04
Aucun texte libre n’est copié dans les Product/Study events.


PRIV-05
Aucune vue admin globale n’expose les textes libres personnels.


PRIV-06
Fatigue / énergie peut être utilisée comme raison descriptive, mais aucune inférence médicale n’est produite.


PRIV-07
Feeling Scale ne sert à aucun score ou diagnostic de santé mentale.


PRIV-08
Export recherche automatique exclut par défaut tous les textes libres.


PRIV-09
Avant expérimentation, la notice et la qualification du traitement sont revues avec l’établissement / DPO / référent compétent si disponible.


PRIV-10
Les environnements local/staging utilisent exclusivement des données synthétiques.


38. Backlog et Definition of Done


Le document « Myrte — Plan de développement et backlog — v0.1 » reprend les critères du présent document comme Definition of Ready / Definition of Done par feature.


Aucune issue fonctionnelle ne doit être considérée terminée si ses critères d’acceptation applicables, tests de permissions, états UI et exigences privacy ne sont pas couverts.


39. Critères threat model supplémentaires


SEC-13
Toute vue exposée utilise security_invoker=true ou équivalent sûr.


SEC-14
Les GRANT anon/authenticated sont explicitement testés en plus des policies RLS.


SEC-15
Toute fonction SECURITY DEFINER possède search_path fixé et EXECUTE limité.


SEC-16
Admin aal1 est refusé ; admin aal2 + rôle valide est autorisé.


SEC-17
Aucun rôle critique ne dépend de raw_user_meta_data.


SEC-18
Service worker ne met jamais en cache Data API/Auth/RPC.


SEC-19
Logout supprime tous les brouillons du compte courant.


SEC-20
CSP et anti-clickjacking présents sur staging/production.


SEC-21
Aucun texte utilisateur n’est interprété comme HTML/Markdown dans le MVP.


SEC-22
Invitation expirée/révoquée/max uses est inutilisable.


SEC-23
Une URL / ID modifiée côté client ne permet jamais un accès supplémentaire.


SEC-24
Un export admin complet nécessite aal2, confirmation et trace d’audit.


SEC-25
Realtime non nécessaire reste désactivé sur tables sensibles.


SEC-26
Un test de logout offline confirme l’absence de données privées dans Cache Storage.




40. QA information / consentement


PRIV-11
Aucune case de consentement / participation n’est précochée.


PRIV-12
Les finalités distinctes ne sont pas regroupées dans une case vague.


PRIV-13
Le consentement audio est séparé et facultatif.


PRIV-14
La notice courte permet d’accéder à la notice complète avant validation.


PRIV-15
Le retrait de l’étude est accessible par une modalité simple.


PRIV-16
Retrait étude et suppression compte sont présentés comme deux actions distinctes.


PRIV-17
Toute version de consentement enregistrée est associée à une version de notice/formulaire.


PRIV-18
Aucune version participant n’est publiée tant que responsable, base légale, durée et contact droits restent en placeholder.




41. Audit qualité web pré-production


La future issue GitHub « Audit qualité web » devient un contrôle QA de niveau système, complémentaire aux tests automatisés.


Elle ne remplace pas les critères du présent document : elle vérifie leur manifestation dans le dépôt réellement construit et dans l’environnement auditable.


Avant Go final :
- aucun P0 ouvert ;
- tout P1 soit corrigé, soit explicitement accepté avec justification documentée ;
- tous les points non vérifiables listés comme tels, jamais transformés en OK.