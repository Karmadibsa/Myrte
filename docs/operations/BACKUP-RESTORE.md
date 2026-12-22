# Sauvegarde et restauration de Myrte

L'offre gratuite de Supabase ne fournit **aucune sauvegarde**. Myrte a donc la sienne, chiffrée, lancée à la main.

> **État au 22/12/2026.** Répétition complète réussie en local sur données synthétiques (voir « Preuve du 22/12/2026 »). La même répétition sur un vrai projet Supabase jetable reste à faire avant le premier participant.

## Sauvegarder

Sur le PC d'Axel, Docker démarré et projet Supabase lié : double-cliquer sur `scripts\sauvegarder-production.bat`. Lecture seule sur la base.

- Le fichier va dans `Myrte-sauvegardes`, dans le dossier personnel, hors du dépôt. Il est chiffré (AES-256-GCM) et rien n'est écrit en clair.
- La **phrase secrète** (12 caractères au moins) se garde dans un gestionnaire de mots de passe, **jamais sur le même ordinateur** que les copies. Perdue, elle rend les sauvegardes illisibles. Toujours utiliser la même.
- Les fichiers de plus de 30 jours sont supprimés à chaque sauvegarde. **Si les sauvegardes s'arrêtent, rien ne les supprime plus** : 31 jours après la dernière, lancer `node scripts/backup-prod.mjs purge --dir <dossier>`, sans quoi la durée promise aux participants n'est plus tenue.
- **Rythme conseillé :** une fois par semaine pendant la liste d'attente, chaque jour pendant la collecte, et avant toute migration. L'offre Pro de Supabase le fait seule, chaque jour, avec 7 jours d'historique.

**Contenu :** comptes, double authentification, données de l'app et de l'étude. **Absents :** les fichiers photo (l'app affiche alors une photo manquante), les connexions ouvertes (chacun se reconnecte), les secrets.

## Restaurer après un incident

Toujours vers un **nouveau projet**, jamais par-dessus le projet actif. Avec le feu vert d'Axel.

1. Créer un projet à Francfort, puis `supabase db push` avec les migrations du jour de la sauvegarde. Les migrations recréent les règles d'accès, le stockage et les tâches planifiées, qu'une sauvegarde de données ne contient pas.
2. `node scripts/backup-prod.mjs open <fichier> | psql "<connexion du nouveau projet>" --single-transaction -v ON_ERROR_STOP=1`. Une erreur annule tout.
3. **Rejouer les suppressions** demandées depuis la sauvegarde (comptes supprimés, retraits de l'étude), sinon ces données reviendraient.
4. Refaire les réglages d'authentification et les secrets ([`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md)), en dernier ceux du coffre : sans eux, aucun e-mail ne peut partir par erreur.
5. Changer l'adresse et la clé dans Netlify, republier, contrôler, puis seulement supprimer l'ancien projet.

**Retour arrière d'une migration :** écrire la migration inverse avant d'appliquer. Si elle ne suffit pas, restaurer comme ci-dessus.

## Répéter la restauration

`node scripts/restore-drill.mjs --reset-local` : empreinte de chaque table, sauvegarde chiffrée, base locale reconstruite à vide, restauration, comparaison, tests pgTAP. La base locale est effacée.

## Preuve du 22/12/2026

Base locale synthétique, migrations 0001 à 0140, PostgreSQL 17 : `RESTORE_DRILL_PASS`. 79 tables et 35 087 lignes identiques, 140 fichiers et 1 437 tests pgTAP réussis **sur la base restaurée**, restauration en 1 seconde.

**Objectifs proposés, à valider par Axel :** perdre au plus un jour de données pendant la collecte (une semaine avant), et reprendre en moins d'une journée.

---

# Règles d'une preuve valable

## Périmètre

À vérifier selon l'environnement Supabase réellement retenu :

- base PostgreSQL ;
- schéma `auth` et comptes synthétiques nécessaires au test ;
- fonctions / configuration serveur nécessaires au fonctionnement ;
- secrets gérés hors base ;
- photos du bucket privé `post-photos` (non sauvegardées, voir plus haut).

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
