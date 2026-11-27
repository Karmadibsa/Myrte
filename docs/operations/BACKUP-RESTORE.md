# Backup / restauration — gate pré-production Myrte

Ce document décrit **ce qu'il faut prouver**, pas une sauvegarde déjà validée.

Tant qu'un environnement réel n'a pas été sauvegardé puis restauré avec succès, la capacité de restauration reste **NON VALIDÉE**.

## Périmètre

À vérifier selon l'environnement Supabase réellement retenu :

- base PostgreSQL ;
- schéma `auth` et comptes synthétiques nécessaires au test ;
- fonctions / configuration serveur nécessaires au fonctionnement ;
- secrets gérés hors base ;
- éventuel Storage si Myrte en utilise un jour.

Le MVP actuel ne doit pas introduire un stockage de fichiers utilisateurs simplement pour satisfaire cette procédure.

## Principes

- ne jamais tester une restauration avec des données réelles de participant ;
- utiliser uniquement un environnement local/staging synthétique ;
- ne jamais copier de secret dans un dump, ticket, log ou capture ;
- une sauvegarde non restaurée n'est pas une preuve ;
- la procédure doit être répétable par une autre personne.

## Avant expérimentation réelle

Documenter explicitement :

- mécanisme de sauvegarde utilisé par l'environnement Supabase retenu ;
- fréquence réelle des sauvegardes ;
- rétention disponible ;
- personne responsable de déclencher/restaurer ;
- emplacement des preuves d'exécution ;
- RPO/RTO acceptés pour Myrte.

Ne pas inventer de RPO/RTO dans le code : ils doivent être décidés en fonction de l'exploitation réelle.

## Test de restauration minimal

Sur un environnement synthétique :

1. créer un jeu de données de test identifiable :
   - utilisateur synthétique ;
   - profil ;
   - séance planifiée ;
   - résultat ;
   - bilan hebdomadaire ;
   - au moins une préférence sociale/notification pertinente ;
2. relever des invariants de contrôle :
   - nombre de lignes ;
   - identifiants synthétiques ;
   - quelques valeurs métier attendues ;
3. produire la sauvegarde avec le mécanisme réellement retenu ;
4. restaurer dans un environnement isolé ;
5. vérifier :
   - migrations/schéma présents ;
   - utilisateur synthétique accessible selon le mécanisme d'auth retenu ;
   - relations FK intactes ;
   - données métier attendues présentes ;
   - RLS/GRANT toujours applicables ;
   - fonctions/RPC critiques disponibles ;
6. exécuter ensuite au minimum :
   - tests DB applicables ;
   - smoke applicatif ;
   - lecture propriétaire d'une séance ;
   - lecture d'un bilan ;
   - vérification qu'un autre utilisateur synthétique ne lit pas ces données ;
7. documenter le résultat.

## Ce qui ne doit pas être considéré comme une restauration valide

- seulement vérifier qu'un fichier dump existe ;
- seulement ouvrir le dump ;
- restaurer dans la même base sans isolement ;
- restaurer puis ne vérifier que le nombre total de tables ;
- ignorer Auth/RLS/RPC ;
- utiliser un dump contenant des données réelles ;
- conclure “OK” sans date, environnement et résultat observé.

## Preuve à conserver

Créer un compte-rendu daté contenant :

- environnement source ;
- environnement cible ;
- mécanisme de sauvegarde ;
- heure de début/fin ;
- version applicative / SHA Git ;
- résultat de la restauration ;
- commandes ou procédure utilisées ;
- tests exécutés après restauration ;
- écarts rencontrés ;
- décision finale : `PASS` / `FAIL` / `PASS avec exception acceptée`.

Ne jamais inclure :

- mot de passe ;
- service role ;
- clé VAPID privée ;
- token ;
- donnée réelle de participant.

## Après changement important de schéma

Rejouer un test de restauration après :

- changement majeur de version PostgreSQL/Supabase ;
- changement du mécanisme de backup ;
- modification substantielle du schéma ou des extensions ;
- changement de stratégie Auth/Storage ;
- incident ayant remis en cause la fiabilité des sauvegardes.

## Statut actuel

À la date du `2026-11-27` :

- **Smoke test de restauration locale isolée (`PASS`) :** exécuté via `pg_dump` sur la base locale synthétique puis restauration dans une base isolée `myrte_restore_verify` et vérification par `node scripts/verify-local-restore.mjs` (commit `0f5b468`) → verdict `RESTORE_SMOKE_PASS` (`db_isolated: true`, `auth_fixture_count: 8`, `profile_fixture_count: 7`, `session_count: 12`, `weekly_review_count: 1`, `foreign_key_count: 65`, `rls_and_core_rpc_present: true`), base temporaire et dump supprimés après contrôle ;
- **Gate #10 pré-production / production (`OUVERTE` avant `J0`) :** le test complet de sauvegarde/restauration (incluant exécution `pgTAP` post-restauration) reste à rejouer sur le projet Supabase de production réel une fois sa région UE provisionnée avant l’ouverture `J0`.
