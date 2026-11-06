# Copie documentaire — Myrte — Cycle de vie des données, sauvegardes et restauration — v0.1

Source modifiable : https://docs.google.com/document/d/1Y-S7kZv3_zZlnVI1XqJ6RbIi4p69EXp0ePhFMr93C8Q/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — CYCLE DE VIE DES DONNÉES, SAUVEGARDES ET RESTAURATION — v0.1


Statut : référence opérationnelle avant expérimentation
Date : 5 octobre 2026


1. Objectif


Ce document précise :
- quelles données existent ;
- où elles vivent ;
- combien de temps elles sont conservées techniquement ;
- ce qui se passe lors d’une déconnexion, suppression ou retrait de l’étude ;
- comment sauvegarder et restaurer Myrte ;
- comment éviter qu’une sauvegarde technique devienne une copie non maîtrisée des données de recherche.


Il ne remplace pas la notice participant ni la politique de confidentialité finale. Les durées de conservation liées à la recherche devront rester cohérentes avec ces documents avant le lancement.


2. Catégories de données


A. Données de compte
- e-mail ;
- identifiant Auth ;
- display_name ;
- social_handle ;
- préférences.


B. Données produit personnelles
- pourquoi ;
- objectif ;
- rythme ;
- activités ;
- séances ;
- raisons ;
- ressenti ;
- bilans ;
- tendances ;
- ajustements.


C. Données sociales
- relations ;
- Ami proche ;
- permissions ;
- encouragements ;
- demandes de soutien.


D. Données techniques
- subscriptions Push ;
- notification jobs ;
- version app ;
- erreurs techniques nettoyées ;
- audit admin.


E. Données de recherche
- participant_code ;
- étapes étude ;
- Product/Study events autorisés ;
- exports pseudonymisés ;
- données structurées nécessaires H1/H2.


F. Données locales navigateur
- brouillons Dexie ;
- cache PWA ;
- préférences techniques locales.


3. Source de vérité


Supabase PostgreSQL est la source de vérité des données serveur.


IndexedDB / Dexie n’est jamais la source de vérité d’une donnée déjà confirmée par le serveur.


Un brouillon local :
- protège une saisie ;
- ne vaut pas enregistrement serveur ;
- disparaît après confirmation serveur ou expiration.


4. Brouillons locaux


Types :
- création / édition séance ;
- résultat post-séance ;
- bilan hebdomadaire ;
- demande de soutien si cette protection est conservée.


Durée :
- expiration après 7 jours sans modification.


Suppression :
- après enregistrement serveur confirmé ;
- à la déconnexion ;
- au changement de compte ;
- à la suppression du compte ;
- via action de nettoyage local si proposée.


Le cache PWA d’assets n’est pas supprimé à chaque logout, mais ne doit pas contenir de données privées persistantes.


5. Push subscriptions


Conservation :
jusqu’à :
- révocation ;
- déconnexion si le produit choisit de désactiver le device ;
- abonnement navigateur invalide ;
- suppression compte.


Les subscriptions invalides doivent être marquées révoquées ou supprimées rapidement après erreur de Push définitive.


6. Notification jobs


Pending :
jusqu’à envoi, annulation ou remplacement.


Sent / cancelled :
peuvent être purgés après une courte période opérationnelle une fois qu’ils ne servent plus à diagnostiquer un problème.


Décision MVP :
viser une purge technique autour de 30 jours pour les jobs terminés, paramétrable.


Les informations analytiques utiles restent dans les events de recherche, pas dans notification_jobs.


7. Invite tokens


Durée par défaut recommandée :
7 jours.


Le créateur peut révoquer avant échéance.


Après :
- expiration ;
- max_uses atteint ;
- révocation ;
le token n’est plus utilisable.


Les lignes expirées peuvent être purgées périodiquement après une courte période technique.


8. Erreurs techniques


technical_events ne doit pas devenir une archive permanente.


Décision MVP :
- conservation opérationnelle cible : 30 jours ;
- incidents explicitement liés à une anomalie de recherche peuvent être documentés séparément sans conserver la donnée personnelle brute.


Les logs fournisseur ont leur propre rétention ; vérifier leur configuration avant l’étude.


9. Admin audit log


Les actions administratives sensibles nécessitent une trace plus longue que les erreurs techniques.


Décision opérationnelle initiale :
- conserver pendant toute la période de l’étude et de son exploitation ;
- durée finale à aligner avec la politique de conservation avant production.


Ne pas utiliser admin_audit_log comme stockage de contenu participant.


10. Données produit ordinaires


Tant que le compte existe :
- les données restent disponibles à l’utilisateur, sauf suppression manuelle.


Une fonctionnalité d’archivage automatique des anciennes séances n’est pas nécessaire : elles restent consultables dans Historique.


Aucune rétention artificiellement courte ne doit effacer l’historique pendant les 8–12 semaines d’étude.


11. Suppression d’une séance


Quand l’utilisateur supprime une séance :
- supprimer la Session selon le mécanisme produit retenu ;
- cascade des détails ;
- mise à jour des résumés courants ;
- une tendance utilisant cette séance devient recalculable / incomplète ;
- ne pas conserver une copie secrète de la séance uniquement pour préserver des statistiques produit.


Pour la recherche :
si un StudyEvent déjà pseudonymisé et prévu au protocole a été enregistré avant la suppression, son traitement doit suivre les règles de consentement / retrait de l’étude. Cette différence doit être expliquée dans la notice finale.


12. Correction de données


Les corrections utilisateur modifient la donnée produit actuelle.


Ne pas conserver un historique détaillé de toutes les anciennes valeurs sauf lorsqu’il sert directement :
- historique de planification ;
- changements de rythme ;
- version / audit nécessaire au protocole.


Les corrections ordinaires ne deviennent pas une surveillance des modifications.


13. Suppression d’une relation


Effets immédiats :
- plus de lecture sociale ;
- overrides inactifs ou supprimés ;
- close_friend flag supprimé/désactivé ;
- notifications sociales liées interrompues.


Les interactions historiques déjà reçues peuvent rester affichées sous forme minimale si nécessaire à la cohérence du destinataire, sans permettre d’ouvrir le profil ou les données actuelles de l’ancien contact.


14. Blocage


Blocage :
- stoppe immédiatement relations et interactions ;
- ne révèle pas la raison à l’autre utilisateur ;
- ne supprime pas nécessairement toutes les traces techniques nécessaires à l’intégrité, mais ces traces ne donnent aucun accès fonctionnel.


15. Suppression de compte — données produit


Déclenche :
- révocation Auth ;
- suppression profile / practice profile ;
- suppression Sessions et détails ;
- suppression bilans / tendances ;
- suppression subscriptions Push ;
- annulation jobs ;
- fin relations ;
- suppression permissions ;
- traitement interactions sociales selon règles de cohérence ;
- suppression brouillons locaux au prochain passage client si nécessaire.


La procédure doit être idempotente : relancer ne doit pas créer un état incohérent.


16. Suppression de compte — étude


Cas A : aucun consentement de conservation de données de recherche après suppression/retrait
→ supprimer les données de recherche concernées conformément à la notice/protocole.


Cas B : conservation pseudonymisée explicitement autorisée
→ StudyParticipant peut rester avec participant_code ;
→ user_id devient null ;
→ supprimer tout lien direct à l’identité produit ;
→ conserver uniquement les données réellement prévues dans le protocole.


Le comportement exact sera verrouillé dans la notice participant finale avant tests.


17. Retrait de l’étude sans suppression du compte


Deux actions distinctes :
- withdraw study ;
- delete Myrte account.


Retrait étude :
- withdrawn_at renseigné ;
- plus de nouvelles actions / événements de recherche ;
- Myrte peut éventuellement rester utilisable comme produit si cette possibilité est retenue ;
- données déjà collectées traitées selon le consentement / notice.


Cette distinction doit être claire dans l’interface Étude.


18. Export utilisateur


Format de référence :
JSON.


Contenu :
- profil produit ;
- repères ;
- activités personnalisées ;
- séances ;
- planning events ;
- résultats ;
- raisons ;
- feelings ;
- bilans ;
- tendances / réponses ;
- paramètres sociaux ;
- interactions sociales appartenant au compte ;
- préférences.


Exclure :
- secrets ;
- tokens ;
- données privées d’autres utilisateurs au-delà de ce qui appartient légitimement à l’exporteur ;
- logs techniques internes ;
- données admin.


19. Export recherche


Séparé de l’export utilisateur.


Contient :
- participant_code ;
- données structurées autorisées ;
- version app ;
- algorithm_version ;
- période ;
- version schéma export.


Par défaut :
- pas d’e-mail ;
- pas de nom ;
- pas de texte libre ;
- pas de message social.


20. Sauvegarde technique


Objectif :
restaurer le service après incident.


Contient potentiellement toute la DB.


Accès :
strictement limité.


Une sauvegarde technique n’est pas un export de recherche.


21. Stratégie de backup pendant développement


Local :
aucun backup nécessaire hors code/migrations.


Staging :
données synthétiques uniquement.


Production avant étude :
- backup avant première donnée réelle ;
- test de restauration.


22. Stratégie Free pendant étude


Minimum :
- dump avant migration importante ;
- dump hebdomadaire ;
- export recherche pseudonymisé régulier ;
- test de restauration au moins avant le début réel de l’étude et après modification majeure du mécanisme.


Option recommandée si l’étude devient critique :
automatiser davantage ou passer Supabase Pro pendant la période d’expérimentation.


23. Stratégie avec Supabase Pro


Les sauvegardes fournisseur deviennent une couche supplémentaire.


Conserver quand même :
- migrations Git ;
- export recherche ;
- au moins une sauvegarde externe périodique pendant la phase critique.


Ne pas dépendre d’une seule couche.


24. Backup Windows — futur script


Prévoir dans le repo :
scripts/backup-prod.ps1


Fonctions :
1. vérifier les variables nécessaires ;
2. lancer pg_dump ;
3. compresser ;
4. chiffrer ;
5. nommer avec date/version ;
6. copier vers dossier de sauvegarde ;
7. calculer checksum ;
8. journaliser réussite/échec sans données privées ;
9. supprimer les temporaires en clair.


Un wrapper backup-prod.bat peut lancer PowerShell simplement.


25. Chiffrement backup


Jamais conserver un dump production en clair dans :
- Git ;
- Downloads partagé ;
- dossier public ;
- artifact CI non chiffré.


Approche :
- chiffrement fort avant stockage cloud ;
- clé de déchiffrement séparée de l’archive.


Solution retenue : age avec chiffrement par clé/recipient. Le script chiffre le dump avant toute copie cloud. La clé privée de déchiffrement reste hors Git et hors Google Drive ; conserver au moins une copie dans un stockage de secrets approprié et une solution de récupération séparée.


26. Emplacements backup


Emplacements retenus :
- copie locale temporaire/chiffrée pendant l’opération ;
- copie cloud chiffrée dans My Drive > « Myrte — Backups chiffrés — PRIVÉ ».
Aucun fichier en clair ne doit être copié dans ce dossier Drive.


Éviter :
- dépôt GitHub ;
- partage public ;
- répertoire général avec documents non sensibles.


27. Nommage


myrte_<env>_<YYYY-MM-DD_HH-mm>_<schema-version>.dump.age


Exemple :
myrte_prod_2026-11-15_22-00_0018.dump.age


Jamais inclure un participant ou e-mail dans le nom.


28. Manifest backup


Pour chaque backup :
- filename ;
- timestamp ;
- env ;
- app version ;
- dernière migration ;
- checksum ;
- méthode chiffrement ;
- statut restauration testée oui/non.


Le manifest ne contient pas de données personnelles.


29. Restauration — exercice obligatoire


Avant étude :
- créer base de test vide ;
- restaurer un dump ;
- lancer migrations si nécessaire ;
- vérifier Auth / profils selon limites export/restauration Supabase ;
- vérifier séances / bilans ;
- lancer tests d’intégrité ;
- comparer compteurs attendus.


Un backup jamais restauré n’est pas considéré comme vérifié.


30. RPO / RTO MVP


Aucun SLA commercial n’est promis.


Objectifs internes raisonnables pendant étude :


RPO cible :
ne pas perdre plus d’environ une semaine via backup externe, et beaucoup moins si Pro / backups fournisseur sont activés.


Pour une période d’étude sensible, viser un backup plus fréquent si nécessaire.


RTO :
restauration manuelle possible dans la journée en cas d’incident majeur.


Ces objectifs servent l’organisation du projet et ne sont pas des garanties contractuelles utilisateur.


31. Incident base


Si incident :
1. arrêter les écritures si nécessaire ;
2. ne pas écraser la dernière sauvegarde saine ;
3. identifier dernière version DB ;
4. récupérer logs minimaux ;
5. restaurer vers environnement isolé ;
6. valider ;
7. basculer / corriger ;
8. documenter impact participants ;
9. consigner version et période affectées.


32. Incident fuite potentielle


Priorité :
- révoquer accès/secret concerné ;
- stopper exposition ;
- préserver preuves techniques nécessaires ;
- ne pas copier inutilement plus de données ;
- évaluer données/personnes concernées ;
- suivre obligations applicables avec les responsables compétents.


Ne pas improviser une communication juridique dans le code ou le dashboard.


33. Sauvegarde des formulaires externes


Google Forms / outil T0 :
- export contrôlé avant / pendant l’étude selon besoin ;
- accès limité ;
- correspondance identité ↔ participant séparée ;
- ne pas importer automatiquement toutes les réponses dans Myrte si aucune valeur fonctionnelle.


34. Entretiens


Audio si consentement séparé.


Règle protocole actuelle :
- audio facultatif ;
- transcription vérifiée ;
- suppression de l’audio après transcription vérifiée selon le protocole retenu.


Les fichiers audio ne passent pas par Supabase Myrte.


35. Données de démonstration


Toujours synthétiques.


Ne jamais cloner la production en staging pour « tester rapidement ».


Si un bug n’apparaît qu’avec une structure réelle :
reproduire manuellement un cas synthétique minimal.


36. Purges automatiques


Jobs potentiels :
- purge invite_tokens expirés ;
- purge notification_jobs terminés ;
- purge technical_events > durée opérationnelle ;
- purge brouillons gérée côté client ;
- nettoyage push invalides.


Pas de purge automatique des données produit/recherche sans règle validée.


37. Paramètres à verrouiller avant expérimentation


Encore à confirmer dans notice / politique finale :
- durée exacte de conservation des données de recherche ;
- sort des données déjà collectées en cas de retrait ;
- durée admin_audit_log ;
- fréquence opérationnelle retenue : au minimum hebdomadaire pendant l’étude + avant chaque migration importante ;
- emplacement cloud retenu : My Drive > « Myrte — Backups chiffrés — PRIVÉ » ;
- durée des éventuels enregistrements audio/transcriptions.


Ces paramètres ne bloquent pas Figma mais bloquent le Go final de l’étude.


38. Critères Go backup / data lifecycle


GO si :
- delete account testé ;
- withdraw study testé ;
- backup production réalisable ;
- restauration testée ;
- exports utilisateur/recherche distincts ;
- aucun dump dans Git ;
- données locales supprimées au logout ;
- logs ne contiennent pas textes privés ;
- politique finale cohérente avec notice participant.


39. État


Le cycle de vie technique des données est suffisamment spécifié pour le développement.


Les seules décisions restantes concernent principalement les durées finales liées au protocole / information participant et doivent être verrouillées avant le lancement de l’expérimentation.




40. Versioning des notices / preuves


Le document « Myrte — Brouillons notice participant, consentement et confidentialité — v0.1 » prévoit un versioning explicite des notices et formulaires.


À terme, la preuve de consentement / participation doit pouvoir relier :
- participant concerné ;
- version de notice ;
- version formulaire ;
- date/heure ;
- choix de chaque case.


Ne pas conserver davantage d’éléments techniques uniquement « au cas où » sans nécessité documentée.