# Copie documentaire — Myrte — Confidentialité, RGPD et minimisation des données — v0.1

Source modifiable : https://docs.google.com/document/d/1NUl1Pq4WEajPAAmZ3496t2k6coGO9SV7WoDqE57c1DM/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — CONFIDENTIALITÉ, RGPD ET MINIMISATION DES DONNÉES — v0.1


Statut : référence de conception privacy-by-design, à faire valider avant expérimentation
Date : 5 octobre 2026


Sources réglementaires / bonnes pratiques utilisées pour cette version :
- CNIL — « Les durées de conservation des données », mise à jour 2 avril 2026 ;
- CNIL — « Recherche scientifique (hors santé) : les durées de conservation des données », 31 janvier 2022 ;
- CNIL — « Recherche scientifique (hors santé) : anonymisation et pseudonymisation », 13 janvier 2022 ;
- CNIL — « Recherche scientifique (hors santé) : mesures de sécurité et de confidentialité » ;
- CNIL — « Minimiser les données collectées », 27 janvier 2020 ;
- CNIL — « Sécurité : Sauvegarder », 14 mars 2024 ;
- CNIL — « Qu’est-ce qu’une donnée de santé ? » ;
- CNIL — « Données de santé des sportifs », 18 juin 2024 ;
- CNIL — recommandations sur les zones de commentaires libres.


Ce document n’est pas un avis juridique. La qualification finale du traitement, la base légale et les durées de recherche doivent être validées avec l’établissement / DPO / référent compétent avant le lancement.


1. Principe directeur


Myrte applique la minimisation :
collecter uniquement les données nécessaires au fonctionnement, à H1/H2 et au protocole.


Une donnée simplement « intéressante à avoir » n’est pas suffisante.


Le choix par défaut est :
- ne pas collecter ;
- ne pas exposer ;
- ne pas partager ;
- ne pas conserver plus longtemps que nécessaire.


2. Positionnement vis-à-vis des données de santé


Myrte n’est pas une application médicale et n’a pas besoin de connaître :
- diagnostic ;
- pathologie ;
- blessure détaillée ;
- traitement ;
- fréquence cardiaque ;
- tension ;
- poids ;
- sommeil ;
- cycle menstruel ;
- dossier médical ;
- certificat médical ;
- handicap ;
- données biologiques.


La CNIL définit largement les données de santé et rappelle qu’une information collectée par une application peut devenir une donnée de santé lorsqu’elle révèle l’état de santé physique ou mental.


Décision MVP :
Myrte ne sollicite pas volontairement de donnée médicale ou de santé détaillée.


3. Révision du catalogue de raisons


L’ancienne catégorie explicite :
« douleur / gêne / état physique »


est retirée du catalogue de raisons du MVP afin de ne pas inviter l’utilisateur à déclarer une information de santé.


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


« Je ne me sentais pas en condition » reste volontairement général.


Myrte ne demande pas :
« Qu’avez-vous ? »
« Quelle douleur ? »
« Quelle blessure ? »
« Quelle pathologie ? »


4. Fatigue / énergie


La catégorie « fatigue / énergie » est conservée parce qu’elle décrit un contexte quotidien utile à H1 sans demander un diagnostic.


Myrte ne tente pas d’en déduire :
- maladie ;
- trouble ;
- état médical ;
- niveau de santé.


Le moteur de tendances peut constater sa répétition mais ne produit aucune interprétation médicale.


Exemple acceptable :
« La fatigue a été indiquée comme raison principale 3 fois sur les 6 dernières semaines. »


Interdit :
« Vous semblez souffrir d’un problème de fatigue chronique. »


5. Feeling Scale


La Feeling Scale reste une mesure de valence affective post-séance prévue dans le protocole.


Décision :
- ne pas l’utiliser pour diagnostiquer un état mental ;
- ne pas construire de score de santé mentale ;
- ne pas croiser automatiquement cette échelle pour inférer une condition médicale ;
- ne pas envoyer son contenu dans une notification ;
- privée par défaut.


6. Zones de texte libre


Les champs libres restent limités aux endroits où ils ont une vraie valeur :
- why ;
- objectif ;
- intention de séance ;
- précision facultative ;
- bilan hebdomadaire ;
- message court de soutien.


Risque :
un utilisateur peut saisir spontanément une donnée sensible.


Mesures :
- aide visible dans les champs pertinents :
  « Évitez d’indiquer des informations médicales ou de santé détaillées. »
- longueur bornée ;
- pas d’analytics du contenu ;
- pas de recherche full-text globale admin ;
- pas de copie automatique dans les logs ;
- pas de partage social par défaut ;
- possibilité d’édition / suppression par l’utilisateur.


7. Texte libre et recherche


Les exports recherche automatiques excluent par défaut :
- why_text ;
- goal_text libre ;
- intention_note ;
- précision libre de raison ;
- contenu libre du bilan ;
- messages sociaux.


Les entretiens qualitatifs et verbatims sont traités séparément selon le protocole.


Si un texte libre doit réellement être exploité dans l’analyse :
- nécessité explicite ;
- extraction limitée ;
- pseudonymisation ;
- revue humaine ;
- absence d’inclusion automatique dans un dataset technique général.


8. Finalités — séparation


Finalité produit :
permettre à l’utilisateur d’organiser, observer et ajuster sa pratique.


Finalité sociale :
permettre un soutien choisi entre contacts.


Finalité technique :
sécurité, disponibilité, fonctionnement, diagnostic d’erreurs.


Finalité recherche :
évaluer H1/H2 dans le cadre du mémoire.


Ces finalités ne doivent pas être mélangées dans un consentement vague unique.


9. Consentement recherche


Le consentement recherche :
- action positive ;
- non précoché ;
- spécifique ;
- éclairé ;
- retirable simplement.


Le protocole actuel prévoit deux cases obligatoires distinctes lorsque les traitements le nécessitent.


Le retrait doit pouvoir être demandé en ligne / simplement si le consentement a été recueilli en ligne.


10. Compte produit et étude


Créer un compte Myrte et participer à l’étude sont deux notions distinctes.


Pendant l’expérimentation, l’étude peut être nécessaire pour accéder à la version de test distribuée, mais l’information doit distinguer :
- création du compte ;
- traitement produit ;
- traitement recherche.


Le StudyParticipant constitue la couche recherche pseudonymisée.


11. Responsable de traitement


La notice finale doit identifier clairement :
- responsable de traitement ;
- coordonnées ;
- éventuel DPO / contact données personnelles ;
- finalités ;
- base(s) légale(s) ;
- catégories de données ;
- destinataires ;
- sous-traitants pertinents ;
- transferts éventuels ;
- durées ;
- droits ;
- modalités d’exercice ;
- réclamation CNIL.


Le responsable exact ne doit pas être inventé dans l’application avant validation avec l’établissement / cadre du mémoire.


12. Pseudonymisation


participant_code = identifiant de recherche principal.


Exemple :
P01.


La correspondance identité ↔ P01 :
- séparée du dataset analytique ;
- accès restreint ;
- supprimée dès qu’elle n’est plus nécessaire au suivi / recontact.


Important :
pseudonymisé ≠ anonymisé.


Les données P01 restent des données personnelles tant qu’une réidentification reste possible.


13. Anonymisation


Une réelle anonymisation peut permettre une conservation sans durée RGPD, mais elle doit être véritablement irréversible en pratique.


Myrte ne qualifiera pas abusivement de « données anonymes » un simple export où le nom a été remplacé par P01.


14. Durées produit


Compte actif :
données produit conservées tant que nécessaires au service et jusqu’à suppression par l’utilisateur, sous réserve de la politique finale.


Après suppression :
suppression selon cycle de vie déjà documenté.


Brouillons :
7 jours maximum sans modification.


Invite token :
7 jours par défaut.


Technical events :
cible 30 jours.


Notification jobs terminés :
cible 30 jours.


15. Durée de recherche — proposition de travail


La CNIL exige qu’une durée soit déterminée à partir de l’objectif et donne comme exemple possible, dans certains projets de recherche, 3 ans à compter de la fin de collecte pour permettre analyse et production des résultats.


Proposition Myrte à faire valider avant étude :
- dataset de recherche pseudonymisé : 3 ans maximum après la fin de la collecte ;
- suppression / anonymisation plus tôt si aucune utilité scientifique ou académique ne justifie le maintien ;
- aucune conservation indéfinie par défaut.


Cette durée est un choix de projet à valider, pas une durée légale universelle.


16. Correspondance identité ↔ participant


La table / fichier de correspondance doit avoir une durée plus courte que le dataset pseudonymisé.


Proposition :
- conservation jusqu’à la fin des entretiens + période nécessaire aux corrections / exercice de droits ;
- suppression dès qu’aucun recontact n’est requis.


La date exacte sera fixée avec le protocole final.


17. Consentements / preuve


Les preuves de consentement doivent être conservées suffisamment longtemps pour démontrer le consentement pendant la période où les données sont traitées.


La durée précise est à faire valider avec l’établissement / DPO et ne doit pas être inventée uniquement pour aligner un chiffre avec le dataset.


18. Sauvegardes


Les sauvegardes ont le même niveau de sensibilité que les données source.


Règles :
- chiffrement ;
- accès restreint ;
- copie distincte ;
- test de restauration ;
- politique de rétention ;
- purge des backups arrivés à échéance.


CNIL recommande de tester régulièrement les sauvegardes et leur restauration, et de ne pas conserver toutes les copies au même endroit.


19. Stratégie de sauvegarde cible


Pendant expérimentation :
- base active chez Supabase ;
- sauvegarde externe chiffrée ;
- au moins une copie distincte de l’environnement principal ;
- test de restauration.


Approche 3-2-1 à viser autant que raisonnablement possible pour les phases critiques.


20. Staging / développement


Interdiction de cloner la production avec données réelles pour tester.


Local / staging :
- PTEST uniquement ;
- aucun vrai e-mail participant sauf comptes de test contrôlés ;
- aucune vraie note / ressenti.


21. Social et confidentialité


Valeur absente = privé.


Le propriétaire garde le contrôle.


Privé par défaut :
- why ;
- notes ;
- Feeling ;
- raisons ;
- objectif libre ;
- bilans ;
- tendances.


Certains éléments peuvent être explicitement partagés selon le cahier des charges, mais les contenus les plus personnels ne deviennent jamais visibles uniquement parce qu’une relation est « Ami proche ».


22. Admin


L’admin n’est pas un accès général aux contenus privés.


Par défaut :
- données structurées ;
- participant_code ;
- métriques H1/H2 ;
- actions étude ;
- erreurs techniques.


Pas de lecture globale :
- messages ;
- why ;
- notes ;
- verbatims ;
- informations médicales.


23. Logs


Interdit dans logs :
- mots de passe ;
- tokens ;
- VAPID auth ;
- session cookies ;
- why ;
- messages ;
- réponses de bilan ;
- détail médical ;
- contenu libre.


Logs autorisés :
- code erreur ;
- route logique ;
- app version ;
- timestamp ;
- user_id technique si strictement nécessaire ;
- metadata limitée.


24. Cookies / traceurs


MVP :
ne pas installer de tracker marketing ou analytics tiers si aucune nécessité.


Si Myrte fonctionne uniquement avec :
- Auth ;
- stockage fonctionnel ;
- instrumentation serveur strictement nécessaire au produit / recherche ;


la nécessité d’une bannière cookies doit être évaluée selon les technologies réellement utilisées, et non ajoutée par automatisme.


Toute introduction future de Sentry, analytics ou autre SDK doit déclencher une nouvelle revue privacy / traceurs.


25. Sous-traitants techniques prévus


À confirmer au lancement :
- Supabase ;
- Netlify ;
- Resend ;
- Google Forms / Workspace pour le protocole externe ;
- éventuellement GitHub pour code uniquement, jamais données participants.


Pour chacun :
- vérifier région / transferts ;
- DPA / conditions ;
- minimisation ;
- configuration de sécurité.


26. Point de vigilance majeur — qualification santé


Le projet cherche à étudier l’organisation d’une activité physique, pas à produire une connaissance médicale.


Cependant, la qualification RGPD dépend des données réellement traitées et de la finalité.


Avant expérimentation :
- faire vérifier le dispositif par le DPO / référent de l’école si disponible ;
- confirmer que le formulaire, les libellés et les entretiens n’introduisent pas de données de santé non nécessaires ;
- si des données de santé deviennent nécessaires, réévaluer la base légale et le cadre applicable au lieu de continuer silencieusement avec le modèle actuel.


27. Critères Go privacy


GO seulement si :
- notice participant finale ;
- responsable / contact identifiés ;
- bases légales identifiées ;
- consentements séparés si nécessaires ;
- durées annoncées ;
- sous-traitants listés ;
- droits expliqués ;
- retrait simple ;
- suppression testée ;
- exports vérifiés ;
- backup chiffré ;
- aucune collecte médicale explicite non nécessaire ;
- champs libres avertissent de ne pas saisir de détail médical ;
- DPO / établissement consulté si possible sur la qualification finale.


28. Décision générale


Myrte doit rester un produit d’accompagnement à l’organisation de la pratique, non un collecteur de données de santé.


Si une fonctionnalité future exige poids, fréquence cardiaque, sommeil, blessure, diagnostic, traitement ou autre donnée révélant clairement un état de santé, elle ne doit pas être ajoutée comme une simple extension produit : elle déclenche une nouvelle analyse privacy / réglementaire.




29. Référence sécurité


Le document « Myrte — Threat model et sécurité applicative — v0.1 » définit les mesures techniques de protection des catégories de données décrites ici.


Points privacy directement renforcés :
- schéma private pour données internes ;
- RLS + grants minimaux ;
- MFA admin ;
- cache PWA sans données privées ;
- backups chiffrés ;
- exports pseudonymisés ;
- logs minimisés ;
- données sociales retournées colonne par colonne selon permission.




30. Brouillons d’information participant


Le document « Myrte — Brouillons notice participant, consentement et confidentialité — v0.1 » traduit les principes privacy-by-design en textes participant.


Il ne doit pas être considéré comme définitif avant validation des éléments organisationnels et juridiques listés dans le document.


Principe de présentation retenu :
- information courte et compréhensible ;
- notice détaillée accessible ;
- choix distincts ;
- aucune case précochée ;
- retrait simple ;
- consentement audio séparé et facultatif.