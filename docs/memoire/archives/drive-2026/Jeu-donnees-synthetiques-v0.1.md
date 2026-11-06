# Copie documentaire — Myrte — Jeu de données synthétique et scénarios de démonstration — v0.1

Source modifiable : https://docs.google.com/document/d/1btby8GN2xGksHb-xBVV3GXDMRIiBtUGa4bVxgxhJjKA/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — JEU DE DONNÉES SYNTHÉTIQUE ET SCÉNARIOS DE DÉMONSTRATION — v0.1


Statut : référence pour seed local, QA, Figma, captures et démonstration
Date : 5 octobre 2026


1. Objectif


Créer une petite cohorte entièrement fictive permettant de :
- tester tous les parcours importants ;
- déclencher les tendances sans utiliser de vraies données ;
- vérifier H1 / H2 côté interface ;
- tester RLS / partage ;
- alimenter Figma avec un contenu réaliste ;
- préparer screenshots et soutenance ;
- construire supabase/seed.sql plus tard.


Aucune donnée ci-dessous ne correspond à une personne réelle.


2. Principes


- utiliser des prénoms fictifs simples ;
- éviter les données médicales ;
- ne pas copier une vraie semaine d’un participant ;
- chaque profil couvre un cas métier précis ;
- la cohorte doit produire des états variés, pas seulement des parcours « parfaits ».


3. Cohorte synthétique


PTEST01 — Camille
Profil :
- reprise d’activité ;
- activités : course + marche ;
- minimum réaliste : 2 ;
- rythme normal : 3 ;
- Cercle activé ;
- planning surtout jour + heure.


But test :
- parcours nominal ;
- séance réalisée comme prévu ;
- bilan ;
- tendance planning positive suffisamment répétée.


PTEST02 — Hugo
Profil :
- pratique irrégulière ;
- activités : vélo + renforcement ;
- minimum : 1 ;
- normal : 3 ;
- emploi du temps variable ;
- utilise souvent « À placer ».


But test :
- déplacements ;
- séance adaptée ;
- raisons emploi du temps ;
- tendance : séances du soir déplacées.


PTEST03 — Léa
Profil :
- reprise très flexible ;
- activités : marche, natation ;
- minimum : 1 ;
- normal : 2 ;
- beaucoup d’activités spontanées ;
- aucune utilisation du Cercle.


But test :
- fonctionnement complet sans social ;
- spontanées ;
- semaine sans séance planifiée ;
- absence de culpabilisation.


PTEST04 — Sam
Profil :
- débute ;
- activités : fitness / mobilité ;
- minimum : 1 ;
- normal : 2 ;
- Ami proche de Camille ;
- utilise demande d’encouragement.


But test :
- H2 ;
- support request ;
- encouragements ;
- permissions Ami proche.


PTEST05 — Nora
Profil :
- pratique irrégulière ;
- activités : danse + marche ;
- minimum : 1 ;
- normal : 2 ;
- Cercle actif mais confidentialité forte.


But test :
- permissions privées ;
- override individuel ;
- feeling partagé à une personne seulement ;
- why / notes restent privés.


PTEST06 — Yanis
Profil :
- reprise ;
- activités : musculation + vélo ;
- minimum : 2 ;
- normal : 3 ;
- plusieurs adaptations liées à fatigue / énergie.


But test :
- tendance recurring_reason ;
- adaptation durée/intensité ;
- réponse tendance « Oui, pertinent » ;
- ajustement choisi.


PTEST07 — Inès
Profil :
- commence ;
- activités : marche ;
- minimum : 1 ;
- normal : 2 ;
- usage faible / irrégulier.


But test :
- empty states ;
- bilan non réalisé ;
- pas assez de données pour tendances ;
- admin « faible activité » sans jugement.


PTEST08 — Tom
Profil :
- pratique déjà stable, profil exploratoire ;
- activités : course + vélo ;
- minimum : 3 ;
- normal : 4 ;
- organisation stable.


But test :
- Myrte reste utile sans beaucoup d’écarts ;
- réponse bilan « Non, je garde comme ça » ;
- tendances descriptives non problématisantes.


4. Relations sociales fictives


Camille ↔ Sam : Friendship accepted.
Camille classe Sam Ami proche.
Sam classe Camille Ami proche.


Camille ↔ Nora : Friendship accepted.
Camille ne classe pas Nora Ami proche.
Nora classe Camille Ami proche.


Hugo ↔ Camille : Friendship accepted, niveau Ami.


Léa : aucune relation.


Yanis ↔ Sam : demande pending.


Cas blocage de test séparé :
PTEST09 / compte technique fictif peut servir uniquement aux tests négatifs de blocage, sans apparaître dans Figma.


5. Presets de partage — exemple Camille


Amis :
- completed_activity = true
- activity_type = true
- result_status = true
- planned_activity = false
- planned_day = false
- planned_exact_time = false
- duration_distance = false
- moved_cancelled = false
- goal_text = false
- feeling = false
- reasons = false


Amis proches :
- completed_activity = true
- activity_type = true
- result_status = true
- planned_activity = true
- planned_day = true
- planned_exact_time = false
- duration_distance = true
- moved_cancelled = true
- goal_text = false
- feeling = false
- reasons = false


6. Override Nora → Camille


Nora autorise Camille :
- feeling = true.


Le preset Ami proche de Nora garde :
- reasons = false ;
- goal_text = false.


But :
vérifier qu’un override spécifique autorise uniquement le ressenti et rien de plus.


7. Semaine type Camille — parcours nominal


Lundi :
Course — prévue 18:30 — 35 min.
Résultat : completed_as_planned.
Feeling : +3.


Mercredi :
Marche — jour uniquement.
Résultat : completed_as_planned.
Feeling : +2.


Samedi :
Course — À placer dans semaine.
Planifiée samedi matin vendredi soir.
Résultat : completed_adapted.
Prévu 40 min, réel 30 min.
Adaptation : durée.
Raison : fatigue_energy.
Feeling : +1.


Bilan :
« Les séances prévues à l’avance m’ont aidée. »
wants_change = no.


8. Hugo — scénario de déplacements


Fenêtre 6 semaines.


Prévoir au moins quatre séances « soir » comparables :
S1 mardi 18:30 → reportée.
S2 jeudi 19:00 → reportée.
S3 mardi 18:00 → réalisée.
S4 jeudi 18:30 → reportée.


Résultat :
3/4 séances du soir déplacées.


Tendance attendue :
« 3 de vos 4 séances prévues le soir ont été déplacées au cours des 6 dernières semaines. »


Evidence :
les quatre Sessions + trois PlanningEvents.


Ne pas écrire :
« Le soir ne vous convient pas. »


9. Yanis — raison récurrente


Sur 6 semaines :
- adaptation séance A : fatigue_energy primary ;
- annulation séance B : fatigue_energy primary ;
- adaptation séance C : fatigue_energy primary.


Au moins deux semaines distinctes.


Tendance attendue :
« La fatigue a été indiquée comme raison principale 3 fois sur les 6 dernières semaines. »


Yanis répond :
relevant.


Ajustement :
« Prévoir une séance plus courte le jeudi. »


Aucun système ne modifie automatiquement le planning.


10. Léa — semaine spontanée


Aucune séance planifiée.


Samedi :
Marche 50 min spontanée.
Feeling +4.


Dimanche :
Natation spontanée.
Feeling +2.


Accueil :
pas « Vous n’avez rien fait ».


Historique :
2 séances spontanées.


Bilan :
doit pouvoir être réalisé même avec 0 prévue et 2 spontanées.


11. Inès — peu de données


Semaine 1 :
1 marche prévue, annulée, raison imprévu.


Semaine 2 :
aucune séance.


Semaine 3 :
1 marche réalisée.


Attendu :
- aucune tendance automatique ;
- admin peut voir faible activité factuelle ;
- pas d’alerte culpabilisante côté utilisateur.


12. Tom — pratique stable


Sur 4 semaines :
majorité réalisée comme prévu.
Peu de raisons.


Bilan type :
« Rien de particulier cette semaine. »
« Non, je garde comme ça. »


Myrte ne doit pas inventer un problème.


13. Sam — demande de soutien


Sam clique :
« J’aurais bien besoin d’un encouragement ».


Destinataire :
Camille.


Message facultatif :
« Petite motivation pour ma séance de demain. »


Camille reçoit notification si activée.
Camille répond :
quick_reaction = courage.


Attendu :
- aucune autre personne voit la demande ;
- pas de compteur public ;
- pas de messagerie infinie.


14. Scénario permissions


A. Hugo voit Camille :
- activité réalisée ;
- type activité ;
- résultat ;
- pas planning.


B. Sam voit Camille :
- activité prévue ;
- jour ;
- pas heure exacte ;
- durée/distance ;
- reports ;
- pas feeling ;
- pas reasons.


C. Camille voit Nora :
- selon presets Nora ;
- feeling true par override ;
- reasons false.


Tests :
les vues sociales doivent renvoyer exactement ce niveau.


15. Scénario suppression relation


Camille retire Hugo.


Attendu immédiatement :
- Hugo ne voit plus nouvelles données ;
- lien direct fiche Camille social refusé ;
- notifications mutuelles stoppées ;
- ancienne relation status removed.


16. Scénario blocage


Compte PTEST09 bloque PTEST10.


Attendu :
- aucun résultat recherche exact social_handle si la règle l’exige ;
- pas de demande ;
- pas de lecture ;
- pas d’encouragement ;
- message générique.


17. Scénario offline


Camille commence un bilan.
Coupe réseau.
Écrit la réponse.
Clique enregistrer.


Attendu :
- pas de completed_at serveur ;
- message « saisie conservée sur cet appareil » ;
- draft Dexie.


Réseau revient.
Reprise formulaire.
Enregistre.
Attendu :
- completed_at serveur ;
- suppression draft.


18. Scénario session expiration


Hugo remplit un résultat.
Session Auth expire avant submit.


Attendu :
- saisie préservée localement ;
- demande reconnexion ;
- après reconnexion, reprise ;
- pas de double Session.


19. Scénario notification


Session Camille :
mardi 18:30.
Rappel 30 min avant si réglage retenu.


Déplacement :
jeudi 19:00.


Attendu :
- job mardi annulé ;
- job jeudi créé/reprogrammé ;
- une seule notification future.


20. Scénario PWA update


Camille est sur formulaire bilan.
Nouvelle version détectée.


Attendu :
- bannière discrète ;
- pas de refresh automatique ;
- « Mettre à jour » disponible ;
- si saisie non sauvegardée, protection avant reload.


21. Scénario Étude


PTEST01 :
- initial_form completed ;
- interview_initial completed ;
- interview_mid available ;
- interview_final upcoming.


Accueil :
« À faire » peut montrer entretien intermédiaire / action Étude si réellement attendue.


Étude :
montre état clair.


22. Dashboard admin synthétique


Cohorte :
8 participants.
Exemples d’indicateurs :
- 8 inscrits ;
- 7 onboarding terminé ;
- 6 actifs dans les 7 derniers jours ;
- 5 bilans courant complétés ;
- 1 entretien intermédiaire à organiser ;
- 1 participant sans activité récente ;
- versions : 7 sur v0.9.0, 1 sur v0.8.2.


Ces nombres sont purement synthétiques et servent aux maquettes / tests.


23. Admin participant — Hugo


Code :
PTEST02.


Afficher :
- 6 semaines usage ;
- sessions prévues ;
- 3 reports soir ;
- tendance générée ;
- bilan ;
- version.


Ne pas afficher en dashboard :
- why complet ;
- notes libres ;
- messages privés.


24. Admin H1 — dataset


Préparer pour chaque semaine :
- planned_count ;
- completed_as_planned ;
- completed_adapted ;
- cancelled ;
- spontaneous ;
- rescheduled_events ;
- reasons.


Graphiques possibles :
- barres empilées descriptives par semaine ;
- distribution raisons ;
- timeline ajustements.


Pas de score de réussite.


25. Admin H2 — dataset


Par participant :
- accepted friends ;
- close friend flags ;
- encouragements sent / received ;
- support requests sent ;
- responded.


Pas de ranking.


26. Cas tendance « Pas pertinent »


Créer une tendance Hugo secondaire.
Réponse :
not_relevant.


Attendu :
suppressed_until = generated_at + 6 semaines.


27. Cas tendance « Je ne sais pas »


Créer une tendance Camille.
Réponse unsure.


Attendu :
reproposition au plus tôt après 2 semaines et seulement si motif persiste.


28. Cas résultat corrigé


Session initialement cancelled par erreur.
Utilisateur corrige en completed_as_planned.


Attendu :
- résultat courant correct ;
- feeling devient possible ;
- pas de deuxième Session ;
- event recherche minimal si correction nécessaire à interprétation, sans conserver tout l’ancien contenu privé.


29. Cas export utilisateur


Exporter PTEST01.


Vérifier :
- ses données présentes ;
- pas données privées Sam/Hugo ;
- pas tokens ;
- pas Push keys ;
- pas admin logs.


30. Cas export recherche


Exporter cohorte.


Vérifier :
- participant_code ;
- événements ;
- données H1/H2 ;
- version ;
- aucun e-mail ;
- aucun texte libre privé.


31. Cas delete account avec conservation étude


Compte synthétique participant.


Après delete :
- auth user supprimé ;
- produit supprimé ;
- StudyParticipant.user_id null ;
- participant_code reste ;
- uniquement données pseudonymisées autorisées restent.


32. Cas delete account sans conservation étude


Attendu :
- produit supprimé ;
- données recherche concernées supprimées / rendues non conservées selon protocole final.


33. Cas Admin unauthorized


PTEST01 ouvre URL admin.


Attendu :
- Auth normal possible ;
- rôle admin absent ;
- aucun chargement de donnée ;
- message accès non autorisé / retour app ;
- aucun détail sur dashboard.


34. Cas Admin researcher


Compte ATEST01 role researcher_admin.


Attendu :
- cohort overview ;
- participants pseudonymisés ;
- study ;
- exports autorisés ;
- pas forcément actions techniques privilégiées.


35. Cas Admin technical


Compte ATEST02 role technical_admin.


Attendu :
- versions ;
- errors ;
- jobs ;
- technique ;
- pas automatiquement accès aux verbatims de recherche.


36. Jeu de données Figma


Les mêmes profils fictifs servent aux maquettes.


Règles :
- toujours utiliser les mêmes noms / activités lorsque possible ;
- éviter lorem ipsum ;
- utiliser des contenus suffisamment courts et réalistes ;
- ne jamais copier des réponses d’un vrai questionnaire participant.


37. Seed SQL futur


supabase/seed.sql devra créer :
- reason_catalog ;
- activity_types ;
- faux profils ;
- faux sessions ;
- relations ;
- trends ;
- study participants ;
- admins fictifs local uniquement.


Pour Auth local, utiliser le mécanisme recommandé par Supabase CLI au moment du développement.


38. Seeds par scénario


Si seed.sql devient trop gros :
- seed/base.sql
- seed/scenario_h1.sql
- seed/scenario_h2.sql
- seed/admin.sql


Mais garder la commande reset simple.


39. Stabilité


Les IDs de seed importants peuvent être UUID fixes afin que :
- Playwright trouve les mêmes objets ;
- screenshots restent cohérents ;
- tests RLS soient reproductibles.


Jamais réutiliser ces IDs en production.


40. Prochaine étape


Ce jeu permet maintenant :
- Figma réaliste ;
- QA ;
- futurs tests automatisés ;
- création du seed SQL ;
- démonstration soutenance.


Il devra être adapté seulement si le cahier des charges change réellement.