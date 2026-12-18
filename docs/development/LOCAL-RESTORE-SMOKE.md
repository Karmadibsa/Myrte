# Myrte — vérification d'une restauration synthétique PostgreSQL (issue #18)

**Statut au 18/12/2026 :** scripts exécutés une première fois avec succès sur base synthétique locale (voir `docs/operations/RESTORE-PREUVE-2026-12-18.md`) ; la restauration n'est pas encore certifiée : pgTAP sur base restaurée et plan de retour arrière restent à faire. La procédure complète de production demeure celle de `docs/operations/BACKUP-RESTORE.md`.

## Objectif de ce lot

Codex dispose d'un contrôleur de restauration **strictement en lecture seule**, après qu'une restauration réelle a été produite par une personne habilitée sur une base PostgreSQL **locale et jetable**.

- `scripts/local-restore-guard.mjs` exige une connexion `postgresql://` ou `postgres://`, hôte `127.0.0.1` ou `localhost`, port **54322**, et nom de base commençant par `myrte_restore_` ; il rejette `postgres`, `template1`, la base primaire, les URL externes et les URL avec paramètres/fragments.
- `scripts/verify-local-restore.mjs` se connecte uniquement à cette base via `psql`, exécute un **BEGIN TRANSACTION READ ONLY**, puis examine : profils et comptes synthétiques, séances, au moins un bilan, clés étrangères, RLS profils/séances/bilans, existence de RPC essentiels. Toute absence conduit à `RESTORE_SMOKE_FAIL`.
- Le diagnostic standard sort uniquement des **compteurs** et le verdict. Les erreurs brutes `psql`, l'URL de connexion, les mots de passe et les données des participants ne sont pas réémis.
- `scripts/test-local-restore-guard.mjs` couvre le refus des URLs de production, du port non local, de la base principale et des chaînes mal formées. Tests écrits mais non exécutés.

## Préparation contrôlée pour Codex

1. Démarrer Supabase **local** et reconstruire les migrations et seeds synthétiques. Ne pas utiliser des données de participants.
2. Préparer explicitement un **bilan hebdomadaire synthétique** dans la base source locale s'il n'y en a pas : le seed initial en contient zéro, or une preuve de restauration doit couvrir cette table. Utiliser les RPC/contracts et une fixture déterministe ; ne pas inventer de bilan réel.
3. Vérifier les versions de `pg_dump`, `pg_restore`, `createdb` et `psql` correspondantes à PostgreSQL 17. Les binaires ne sont pas nécessairement installés sur Windows ; les préparer avant toute commande.
4. Effectuer une sauvegarde **synthétique** avec `pg_dump` (format personnalisé recommandé) depuis la base locale `postgres`, dans un répertoire temporaire privé. Ne **jamais** inclure cette archive ou les URL de connexion dans une issue, un ZIP de diagnostic, des logs, ou Git.
5. Créer une **nouvelle base locale isolée** portant un nom du type `myrte_restore_smoke_01`, sur le même serveur local ou un PostgreSQL jetable équivalent. Elle ne doit pas exister au préalable ; ne pas utiliser `--clean` ou `--create` sur une cible partagée.
6. Restaurer l'archive dans cette base jetable avec `pg_restore`, en conservant au mieux schémas/fonctions/ACL. Une restauration partielle, avec permissions ou extensions manquantes, **échoue** au contrôle. Ne jamais réinitialiser ou restaurer sur `postgres`.
7. Lancer le test du garde d'URL **sans accès DB** :

```powershell
node --test scripts/test-local-restore-guard.mjs
```

8. Fournir la variable `MYRTE_RESTORE_VERIFY_URL` à l'environnement du **seul processus local** (ne pas la saisir dans une capture, un ticket ou le transcript partageable). Lancer ensuite :

```powershell
node scripts/verify-local-restore.mjs
```

Le programme refusera une autre base, y compris `postgres` sur `localhost:54322`. **Ne pas mettre le mot de passe dans des arguments ou dans une commande enregistrée dans un script versionné.**

## Ce qu'un résultat positif prouve et ne prouve pas

Un `RESTORE_SMOKE_PASS` signifie seulement que la base restaurée existe, contient les **minima synthétiques attendus**, les RLS sont activées sur trois tables, les FK existent et quatre RPC sont repérables.

Cela **ne prouve pas encore** :

- que tous les objets, utilisateurs Auth, ACL et extensions sont restaurés sans écart ;
- que les permissions RLS inter-comptes résistent à de vraies connexions authentifiées ;
- que tous les tests pgTAP et Playwright sont verts ;
- que les sauvegardes réelles, leur fréquence, la sécurité de leur stockage et leur rétention sont opérationnelles ;
- que les valeurs **RPO/RTO** ont été décidées et satisfaites.

Après le smoke, Codex doit exécuter les contrôles d'autorisation inter-utilisateurs et les gates de tests PostgreSQL sur **l'environnement de restauration**, puis produire un compte rendu **expurgé** avec SHA, versions, date, états et preuves. Les faux positifs et tests ignorés interdisent le verdict de certification.

**Aucune commande destructive ni aucun test de restauration n'a été lancé lors de la rédaction.**
